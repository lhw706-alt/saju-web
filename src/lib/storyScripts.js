// 이야기로 보는 맛보기 사주 (2026-12-02 사용자 지시 — 시범: 홍선 도령 연애·재회)
// 사용자 결정: 맛보기는 '고정 대본 + 계산값'(풀이 비용 0원), 맛보기만 무료 · 전체 풀이는 결제 후 휴대폰 화면 + PDF 책.
// 대본 = 도사 말투(캐릭터라 해요체 규칙 예외). 공포 예언·재회 장담·상대 조종법은 쓰지 않음(AI 풀이 규칙과 같음).
// 구조: intro(입력 전 맞이 대사) · beats(chart) → [{ say }, { ask: [{ label, reply }] }, …] — ask 는 손님 답, 고르면 reply 를 도사가 이어 말함.
import { STEM_INFO, BRANCH_INFO } from './iljoo.js';
import { ELEMENT_KO } from './saju.js';

const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b); // 받침 있으면 a
const EL_WORD = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
const PEACH = ['子', '午', '卯', '酉']; // 도화 — 사람을 끄는 기운이 있다고 흔히 보는 글자

// 계산값에서 이야기에 쓸 것만 뽑음
export function storyFacts(chart) {
  const ps = Object.values(chart.pillars).filter(Boolean);
  const branches = ps.map((p) => p.branch);
  const g = chart.gods || {};
  const n = (...ks) => ks.reduce((s, k) => s + (g[k] || 0), 0);
  const male = chart.input.gender === 'male';
  const lover = male ? n('정재', '편재') : n('정관', '편관'); // 흔히 보는 인연의 별 (남성 재성 · 여성 관성)
  const loverGods = male ? ['정재', '편재'] : ['정관', '편관'];
  const els = Object.entries(chart.elements).sort((a, b) => b[1] - a[1]);
  const dm = chart.dayMaster;
  const dayBr = chart.pillars.day.branch;
  return {
    male,
    dm,
    stem: STEM_INFO[dm.stem],
    day: { branch: dayBr, ...BRANCH_INFO[dayBr], god: chart.pillars.day.branchGod },
    peach: branches.filter((b) => PEACH.includes(b)).length,
    lover,
    express: n('식신', '상관'),
    self: n('비견', '겁재'),
    strong: els[0][0],
    missing: els.filter(([, v]) => v === 0).map(([e]) => e),
    seun: chart.seun,
    seunLover: loverGods.includes(chart.seun.stemGod) || loverGods.includes(chart.seun.branchGod),
    seunExpress: ['식신', '상관'].includes(chart.seun.stemGod) || ['식신', '상관'].includes(chart.seun.branchGod),
    daeun: chart.currentDaeun,
  };
}

const loveBeats = (f) => [
  { say: `자, 보자… 당신의 날 글자는 ${f.dm.stem}(${f.dm.ko}). 태어난 날, 하늘이 당신에게 '${f.stem.image}'의 기운을 줬네요.` },
  { say: `${f.stem.desc} 그래서 연애할 때도 이 결이 그대로 나와요.` },
  { ask: [
    { label: '맞아요, 저 그래요', reply: '역시. 부채 펼치기도 전에 보였다니까요.' },
    { label: '음… 잘 모르겠어요', reply: '본인은 원래 잘 몰라요. 옆 사람이 더 잘 알지.' },
  ] },
  { say: `이제 마음이 머무는 자리, 일지를 볼게요. 거긴 ${f.day.animal}의 자리 — ${f.day.scene}의 기운이에요.` },
  { say: `가까운 사람에게는 ${f.day.trait}${josa(f.day.trait, '을', '를')} 보여 주는 사람이라는 뜻이죠. 처음엔 몰라도 오래 볼수록 드러나요.` },
  f.peach > 0
    ? { say: `그리고… 사주에 도화 글자가 ${f.peach}개 보이네요. 사람 눈을 끄는 기운이에요. 본인만 모르고 주변은 다 아는 타입.` }
    : { say: '도화 글자는 눈에 띄지 않아요. 대신 첫인상보다 두 번째, 세 번째 만남에서 마음을 얻는 쪽이에요. 천천히 스며드는 인연이요.' },
  f.lover >= 2
    ? { say: `${f.male ? '재성' : '관성'}, 그러니까 흔히 인연의 별이라고 보는 글자가 ${f.lover}개나 돼요. 인연이 들고 나는 일이 많은 사주예요. 그만큼 고르는 눈이 중요하고요.` }
    : f.lover === 1
      ? { say: `인연의 별(${f.male ? '재성' : '관성'})이 딱 하나 있어요. 많지는 않아도 한 사람에게 마음을 오래 두는 결이에요.` }
      : { say: `인연의 별(${f.male ? '재성' : '관성'})이 원국에 드러나 있지 않아요. 걱정할 건 아니에요 — 운에서 들어올 때 인연이 또렷해지는 사주라는 뜻이에요.` },
  { ask: [
    { label: '그럼 올해는요?', reply: '좋아요, 올해 이야기를 해 볼게요.' },
    { label: '조금 더 들려주세요', reply: '급하긴. 그럼 올해 흐름부터 봐요.' },
  ] },
  f.seunLover
    ? { say: `${f.seun.year}년은 ${f.seun.ko}년. 당신에게 인연의 별이 들어오는 해예요. 새로운 사람이 눈에 들어오기 쉬운 때죠.` }
    : f.seunExpress
      ? { say: `${f.seun.year}년은 ${f.seun.ko}년. 표현하는 기운이 들어오는 해라, 마음을 말로 꺼내기 좋아요. 먼저 다가가는 쪽이 유리하고요.` }
      : { say: `${f.seun.year}년은 ${f.seun.ko}년. 인연을 서두르기보다 나를 정리하기 좋은 해예요. 이때 다듬은 모습으로 다음 인연을 맞게 돼요.` },
  { say: '여기까지가 맛보기예요. 그 사람이 어떤 기질인지, 언제 마음이 움직이는지, 내가 관계에서 자꾸 반복하는 습관까지는… 부채를 끝까지 펼쳐야 보여요.' },
];

const reunionBeats = (f) => [
  { say: `먼저 당신부터. 날 글자가 ${f.dm.stem}(${f.dm.ko}), ${f.stem.image}의 기운이네요.` },
  { say: `${f.stem.care} 관계가 끝날 때도 이 버릇이 남아요.` },
  { ask: [
    { label: '…맞아요', reply: '그래서 아직 마음이 그 자리에 있는 거예요.' },
    { label: '저는 다 정리했어요', reply: '정리한 사람은 이 문을 열지 않아요. 괜찮아요, 천천히 봐요.' },
  ] },
  { say: `마음의 자리, 일지는 ${f.day.animal}. ${f.day.trait}${josa(f.day.trait, '이', '가')} 있는 자리라, 한 번 정을 준 사람을 쉽게 지우지 못해요.` },
  f.self >= 3
    ? { say: '자존심의 기운(비견·겁재)이 꽤 세요. 먼저 연락하고 싶어도 손이 멈추는 이유가 거기 있어요.' }
    : f.express >= 2
      ? { say: '마음을 말로 꺼내는 기운(식신·상관)이 있어요. 하고 싶은 말이 남았다면, 그건 아직 끝나지 않았다는 뜻이기도 해요.' }
      : { say: '마음을 쉽게 드러내지 않는 결이에요. 상대도 당신 마음을 다 알지 못한 채 헤어졌을 수 있어요.' },
  { say: `기운으로 보면 ${ELEMENT_KO[f.strong]}(${EL_WORD[f.strong]})의 힘이 가장 세요.${f.missing.length ? ` ${f.missing.map((e) => EL_WORD[e]).join('·')} 기운은 비어 있고요.` : ''} 지난 관계에서 부딪힌 지점이 대개 이 균형에서 나와요.` },
  { ask: [
    { label: '다시 이어질 수 있을까요?', reply: '그 답은 장담으로 줄 수 없어요. 대신 흐름은 보여 줄게요.' },
    { label: '언제쯤 연락이 올까요?', reply: '시기는 운에서 봐야 해요. 올해부터 봐요.' },
  ] },
  f.seunLover || f.seunExpress
    ? { say: `${f.seun.year}년, ${f.seun.ko}년은 사람 사이에 말이 오가기 쉬운 해예요. 지난 인연의 소식이 들려오기 쉬운 흐름이죠. 다만 다시 만나도 같은 이유로 멀어지지 않으려면 준비가 필요해요.` }
    : { say: `${f.seun.year}년, ${f.seun.ko}년은 안으로 다지는 해예요. 붙잡기보다 나를 먼저 세우면, 다음 흐름에서 관계를 다시 볼 눈이 생겨요.` },
  { say: '여기까지가 맛보기예요. 연락이 닿기 쉬운 달, 마음을 정리하기 좋은 때, 다시 만난다면 달라져야 할 것까지는… 붉은 실을 끝까지 따라가 봐야 해요.' },
];

export const STORIES_BY_ITEM = {
  love: {
    dosa: 'hongseon',
    topic: 'love',
    title: '연애 사주',
    cta: '홍선 도령에게 연애 사주 보기',
    intro: ['어서 와요. 표정 보니 누구 생각 중이네.', '말 안 해도 돼요. 부채 한 번 펼치면 그 사람 마음 결이 보이니까.', '태어난 날만 알려 줘요. 나머진 내가 읽을게요.'],
    beats: loveBeats,
    book: { title: '연애 사주 풀이 책', points: ['관계에서 드러나는 나의 모습', '잘 맞는 사람의 기질', '관계에서 조심할 습관', '대운·세운으로 본 인연의 흐름'] },
  },
  reunion: {
    dosa: 'hongseon',
    topic: 'reunion',
    title: '재회 사주',
    cta: '홍선 도령에게 재회 사주 보기',
    intro: ['끝난 줄 알았는데… 아직이죠?', '괜찮아요. 끊어진 실도 어디서 끊겼는지 알면 보이는 게 있어요.', '당신이 태어난 날부터 알려 줘요.'],
    beats: reunionBeats,
    book: { title: '재회 사주 풀이 책', points: ['내가 끌리고 멀어지는 패턴', '다시 이어지기 쉬운 기운과 어려운 기운', '연락이 닿기 쉬운 시기와 정리하기 좋은 시기', '다시 만난다면 달라져야 할 태도'] },
  },
};
export const STORY_ITEMS = Object.keys(STORIES_BY_ITEM);
