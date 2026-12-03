import { NEXT_YEAR } from './topics.js';
// 이야기로 보는 맛보기 사주 (2026-12-02 사용자 지시 — 시범: 홍선 도령 연애·재회)
// 사용자 결정: 맛보기는 '고정 대본 + 계산값'(풀이 비용 0원), 맛보기만 무료 · 전체 풀이는 결제 후 휴대폰 화면 + PDF 책.
// 대본 = 도사 말투(캐릭터라 해요체 규칙 예외). 공포 예언·재회 장담·상대 조종법은 쓰지 않음(AI 풀이 규칙과 같음).
// 구조: intro(입력 전 맞이 대사) · beats(chart) → [{ say }, { ask: [{ label, reply }] }, …] — ask 는 손님 답, 고르면 reply 를 도사가 이어 말함.
import { STEM_INFO, BRANCH_INFO } from './iljoo.js';
import { CORE, PALACE, GROUP_OF, GROUP_NAME, topGroup, loveWarning, reunionWarning, CHARM, AFFECTION } from './storyLong.js';
import { ELEMENT_KO, STEMS, BRANCHES, STEM_ELEMENT, BRANCH_ELEMENT, STEM_YANG, BRANCH_YANG, tenGod } from './saju.js';
import { STORY_DOMAINS } from './stories/index.js';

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
    nextSeun: chart.nextSeun,
    seunLover: loverGods.includes(chart.seun.stemGod) || loverGods.includes(chart.seun.branchGod),
    seunExpress: ['식신', '상관'].includes(chart.seun.stemGod) || ['식신', '상관'].includes(chart.seun.branchGod),
    daeun: chart.currentDaeun,
    gods: g,
  };
}

const loveBeats = (f) => [
  { say: `자, 보자… 당신의 날 글자는 ${f.dm.stem}(${f.dm.ko}). 태어난 날, 하늘이 당신에게 '${f.stem.image}'의 기운을 줬네요.` },
  { say: `${f.stem.desc} 그래서 연애할 때도 이 결이 그대로 나와요.` },
  { ask: [
    { label: '맞아요, 저 그래요', reply: '역시. 부채 펼치기도 전에 보였다니까요.' },
    { label: '음… 잘 모르겠어요', reply: '본인은 원래 잘 몰라요. 옆 사람이 더 잘 알지.' },
  ] },
  { say: `이제 마음이 머무는 자리를 볼게요. 거긴 ${f.day.animal}의 자리 — ${f.day.scene}의 기운이에요.` },
  { say: `가까운 사람에게는 ${f.day.trait}${josa(f.day.trait, '을', '를')} 보여 주는 사람이라는 뜻이죠. 처음엔 몰라도 오래 볼수록 드러나요.` },
  f.peach > 0
    ? { say: `그리고… 사주에 도화 글자가 ${f.peach}개 보이네요. 사람 눈을 끄는 기운이에요. 본인만 모르고 주변은 다 아는 타입.` }
    : { say: '도화 글자는 눈에 띄지 않아요. 대신 첫인상보다 두 번째, 세 번째 만남에서 마음을 얻는 쪽이에요. 천천히 스며드는 인연이요.' },
  f.lover >= 2
    ? { say: `흔히 인연의 별이라고 보는 글자가 ${f.lover}개나 돼요. 인연이 들고 나는 일이 많은 사주예요. 그만큼 고르는 눈이 중요하고요.` }
    : f.lover === 1
      ? { say: `인연의 별이 딱 하나 있어요. 많지는 않아도 한 사람에게 마음을 오래 두는 결이에요.` }
      : { say: `인연의 별이 여덟 글자에 드러나 있지 않아요. 걱정할 건 아니에요 — 운에서 들어올 때 인연이 또렷해지는 사주라는 뜻이에요.` },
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
  { say: `마음이 머무는 자리는 ${f.day.animal}. ${f.day.trait}${josa(f.day.trait, '이', '가')} 있는 자리라, 한 번 정을 준 사람을 쉽게 지우지 못해요.` },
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

// ── 이야기 레포트 (2026-12-02 사용자 지시: 입력 뒤엔 대화 대신 다크 화면의 긴 글 레포트 → 중요한 몇 가지는 흐리게 → 아래 결제) ──
// 모두 계산값 + 고정 문장(풀이 비용 0원). 흐리게 가린 값도 실제 계산값이고, 결제하면 풀이 책 맨 앞에 그대로 보여 줌(StoryBook).
const CLASH = (a, b) => Math.abs(BRANCHES.indexOf(a) - BRANCHES.indexOf(b)) === 6; // 충
// 그해 절기 달 12개 (寅월 = 양력 2월 초부터). 월간은 연간에서 오호둔으로.
function yearMonths(gz, sajuYear, dayStem) {
  const start = ((STEMS.indexOf(gz[0]) % 5) * 2 + 2) % 10;
  return Array.from({ length: 12 }, (_, k) => {
    const s = STEMS[(start + k) % 10];
    const b = BRANCHES[(2 + k) % 12];
    const m = ((k + 1) % 12) + 1;
    return { y: m === 1 ? sajuYear + 1 : sajuYear, m, branch: b, stemGod: tenGod(dayStem, STEM_ELEMENT[s], STEM_YANG(s)), branchGod: tenGod(dayStem, BRANCH_ELEMENT[b], BRANCH_YANG[b]) };
  });
}
// 지금 달부터 앞으로 12달 (12월에 '올해 달'을 보여 주면 거의 다 지난 달이라 — 2026-12-02)
function monthsOf(f, now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600 * 1000);
  const cur = kst.getUTCFullYear() * 12 + kst.getUTCMonth(); // 0-based 달
  const all = [...yearMonths(f.seun.ganzhi, f.seun.year, f.dm.stem), ...(f.nextSeun ? yearMonths(f.nextSeun.ganzhi, f.nextSeun.year, f.dm.stem) : [])];
  return all.filter((x) => {
    const v = x.y * 12 + (x.m - 1);
    return v >= cur && v < cur + 12;
  });
}
export const aheadMonths = (f, now) => monthsOf(f, now); // 결혼운 계산 그림이 같이 씀 (2026-12-03)
export const isClash = CLASH;
const monthText = (list) => {
  if (!list.length) return '앞으로 1년 안에는 뚜렷한 달이 없어요';
  return list.map((x, i) => (i === 0 || list[i - 1].y !== x.y ? `${x.y}년 ${x.m}월` : `${x.m}월`)).join(' · ');
};
const MONTH_NOTE = '절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요.';

const EL_LOVE = {
  wood: '나무의 사람은 관계도 함께 자라는 것으로 여겨요. 같이 계획을 세우고 앞으로 나아갈 때 마음이 깊어지고, 제자리걸음인 관계에서는 쉽게 답답해해요.',
  fire: '불의 사람은 마음이 뜨거워지는 속도가 빨라요. 좋아하면 숨기지 못하고 표현도 크지만, 돌아오는 반응이 미지근하면 금세 서운함이 쌓여요.',
  earth: '흙의 사람은 믿음이 쌓여야 마음을 열어요. 한 번 곁을 내주면 오래 지키지만, 변화를 요구받으면 말없이 버티다 혼자 지칠 때가 있어요.',
  metal: '쇠의 사람은 기준이 분명해요. 아니다 싶으면 일찍 선을 긋고, 맞다 싶으면 누구보다 의리 있게 곁을 지켜요.',
  water: '물의 사람은 상대의 마음을 먼저 읽어요. 깊이 이해하는 만큼 속마음은 늦게 꺼내서, 상대가 당신을 다 안다고 느끼기까지 시간이 걸려요.',
};
const LOVE_GOD = {
  비견: '이 자리에 나와 닮은 기운(비견)이 앉아 있어요. 친구 같은 연인, 대등한 관계가 편하고 한쪽이 기대기만 하는 관계는 오래 버티지 못해요.',
  겁재: '이 자리에 겨루는 기운(겁재)이 있어요. 관계 안에서도 주도권이 자주 오가서, 티격태격하는 것이 곧 애정 표현이 되기도 해요.',
  식신: '이 자리에 베푸는 기운(식신)이 있어요. 챙겨 주고 함께 먹고 웃는 평범한 시간에서 사랑을 느끼는 편이에요.',
  상관: '이 자리에 말과 감각의 기운(상관)이 있어요. 대화가 통하는 사람에게 끌리고, 지루하게 굳은 관계는 견디기 어려워해요.',
  편재: '이 자리에 넓게 오가는 기운(편재)이 있어요. 활동적이고 사람을 잘 사귀어서, 연애도 겪으면서 배우는 타입이에요.',
  정재: '이 자리에 차곡차곡 쌓는 기운(정재)이 있어요. 화려한 이벤트보다 꾸준함과 약속을 지키는 모습에 마음이 가요.',
  편관: '이 자리에 긴장과 끌림의 기운(편관)이 있어요. 쉽지 않은 사람에게 오히려 마음이 가고, 강렬한 관계를 겪기 쉬워요.',
  정관: '이 자리에 바른 기운(정관)이 있어요. 믿을 수 있고 책임감 있는 사람에게 끌리며, 관계에도 분명한 약속을 바라요.',
  편인: '이 자리에 생각이 깊은 기운(편인)이 있어요. 혼자만의 시간이 꼭 필요해서, 그걸 이해해 주는 사람과 오래가요.',
  정인: '이 자리에 보살핌의 기운(정인)이 있어요. 따뜻하게 받아 주는 사람에게 마음을 열고, 관계에서 안정감을 가장 중요하게 여겨요.',
};
const EL_HABIT = {
  wood: '나무 기운이 가장 세서, 관계도 내 뜻대로 키워 가려는 마음이 커져요. 상대의 속도를 기다려 주는 것이 숙제예요.',
  fire: '불 기운이 가장 세서, 시작은 뜨겁지만 식는 것도 빠르다는 오해를 받기 쉬워요. 감정의 온도를 고르게 하는 연습이 도움이 돼요.',
  earth: '흙 기운이 가장 세서, 안정을 지키려다 하고 싶은 말을 삼켜요. 쌓아 두지 말고 작게, 자주 말하는 편이 관계를 살려요.',
  metal: '쇠 기운이 가장 세서, 옳고 그름을 먼저 따지게 돼요. 맞는 말보다 마음을 알아주는 한마디가 먼저 필요해요.',
  water: '물 기운이 가장 세서, 생각이 많아 혼자 결론을 내리기 쉬워요. 짐작 대신 물어보는 습관이 오해를 줄여요.',
};
const EL_MISS = {
  wood: '나무 기운이 비어 있어 관계를 먼저 이끌어 가는 힘이 약할 수 있어요.',
  fire: '불 기운이 비어 있어 좋아하는 마음을 겉으로 드러내는 게 서툴 수 있어요.',
  earth: '흙 기운이 비어 있어 관계의 중심을 잡기 어렵고 마음이 쉽게 흔들릴 수 있어요.',
  metal: '쇠 기운이 비어 있어 끊어야 할 때 끊지 못하고 정에 끌려가기 쉬워요.',
  water: '물 기운이 비어 있어 상대의 속마음을 헤아리는 데 시간이 걸릴 수 있어요.',
};
const EL_FIX = {
  wood: '내 계획에 상대를 맞추지 말고, 상대의 속도에 한 걸음 늦춰 걷기',
  fire: '서운함을 바로 쏟아내지 말고, 하루 묵힌 뒤 한 문장으로 전하기',
  earth: '괜찮은 척 참지 말고, 불편한 것을 작을 때 말하기',
  metal: '옳고 그름을 따지기 전에, 상대 마음을 먼저 한 번 짚어 주기',
  water: '혼자 짐작해 결론 내리지 말고, 확인하고 묻기',
};

function base(f) {
  const el = f.dm.element;
  return {
    temper: [
      `당신의 날 글자는 ${f.dm.stem}(${f.dm.ko}${ELEMENT_KO[el]}), ‘${f.stem.image}’의 기운이에요. ${f.stem.desc}`,
      EL_LOVE[el],
      `연애에서 빛나는 점은 이거예요. ${f.stem.good} 반대로, ${f.stem.care}`,
    ],
    palace: [
      `연인과 배우자를 보는 마음의 자리는 ${f.day.branch}(${f.day.animal}), ${f.day.scene}의 기운이에요. 가까운 사람에게는 ${f.day.trait}${josa(f.day.trait, '을', '를')} 보여 주는 사람이에요. 처음 만난 사람은 잘 모르고, 오래 곁에 있는 사람일수록 이 모습을 알아봐요.`,
      LOVE_GOD[f.day.god] || '',
    ].filter(Boolean),
    habit: [EL_HABIT[f.strong], ...f.missing.map((e) => EL_MISS[e])],
  };
}

// 맛보기 레포트 묶음 (StoryReport 가 그림) — 2026-12-02 사용자 지시로 길고 깊게 (src/lib/storyLong.js)
const CHAPTERS = {
  love: ['1장. 내 연애의 결과 되풀이되는 패턴', '2장. 끌리는 사람, 곁에 두면 지치는 사람', '3장. 나와 잘 맞는 인연과 만나기 쉬운 때', '4장. 오래 가는 관계를 위해', '5장. 끌림과 애정 표현의 결'],
  reunion: ['1장. 내가 끌리고 멀어지는 패턴', '2장. 지난 관계에서 엇갈린 지점', '3장. 다시 이어지기 쉬운 기운과 시기', '4장. 다시 만난다면, 혹은 놓아준다면'],
};
export const BOOK_CHAPTERS = CHAPTERS;

function common(f, kind) {
  const g = topGroup(f.gods);
  const core = CORE[g];
  const pal = PALACE[GROUP_OF[f.day.god]] || PALACE.self;
  const months = monthsOf(f);
  const dayIdx = BRANCHES.indexOf(f.day.branch);
  const clash = BRANCHES[(dayIdx + 6) % 12];
  const match = STEMS[(STEMS.indexOf(f.dm.stem) + 5) % 10]; // 천간합
  const b = base(f);
  return { g, core, pal, months, clash, match, b };
}

function loveReport(f) {
  const { g, core, pal, months, clash, match, b } = common(f, 'love');
  const loverGods = f.male ? ['정재', '편재'] : ['정관', '편관'];
  const loverMonths = monthText(months.filter((x) => loverGods.includes(x.stemGod) || loverGods.includes(x.branchGod)));
  const shakeMonths = monthText(months.filter((x) => CLASH(x.branch, f.day.branch)));
  const matchText = `‘${STEM_INFO[match].image}’ 같은 사람 — ${STEM_INFO[match].desc}`;
  const ch = CHAPTERS.love;
  return {
    hook: core.hook,
    quote: `“${f.stem.care}” 연애가 늘 같은 자리에서 멈췄다면, 그 이유는 태어난 날에 이미 적혀 있어요.`,
    intro: core.intro,
    base: { h: '당신의 여덟 글자에서 먼저 읽은 것', ps: [...b.temper, ...b.palace] },
    stories: [
      { tag: '첫 번째 이야기', h: core.h, ps: core.ps, steps: core.steps },
      { tag: '두 번째 이야기', h: pal.h, ps: pal.ps, q: pal.q },
      { tag: '세 번째 이야기', h: '상대가 먼저 알아보는 당신의 매력', ps: [...CHARM[f.dm.element].ps, f.peach > 0 ? `사주에 도화의 기운이 ${f.peach}개 있어서, 이 매력이 처음 만난 자리에서부터 드러나요.` : '도화가 드러나 있지 않아 첫인상은 잔잔한 편이에요. 대신 두세 번 만났을 때 이 매력이 또렷해져요.'], hiddenLabel: '애정 표현과 스킨십의 결', hidden: AFFECTION[g] },
    ],
    warning: { tag: '조심할 것', ...loveWarning(f) },
    year: { h: `${f.seun.year}년의 연애 흐름`, ps: [f.seunLover ? `${f.seun.year}년은 ${f.seun.ko}년. 당신에게 인연의 별이 들어오는 해예요. 새로운 사람이 눈에 들어오기 쉽고, 곁에 있는 사람과의 관계도 한 단계 달라지기 쉬워요.` : f.seunExpress ? `${f.seun.year}년은 ${f.seun.ko}년. 표현하는 기운이 들어오는 해라 마음을 말로 꺼내기 좋아요. 기다리기보다 먼저 다가가는 쪽이 유리해요.` : `${f.seun.year}년은 ${f.seun.ko}년. 인연을 서두르기보다 나를 정리하기 좋은 해예요. 이때 다듬은 모습으로 다음 인연을 맞게 돼요.`] },
    summary: [
      { h: '타고난 장점', items: [f.stem.good.replace(/요\.$/, '요'), ...core.good, `매력 포인트: ${CHARM[f.dm.element].point}`, ...(f.peach > 0 ? [`사람의 눈을 끄는 도화의 기운 ${f.peach}개`] : [])], lock: { label: '나와 잘 맞는 사람의 기질', value: matchText } },
      { h: '연애에서 엇나가기 쉬운 것', items: core.bad, lock: { label: '앞으로 1년, 마음이 흔들리기 쉬운 달', value: shakeMonths } },
      { h: '풀이 책에서 여는 것', items: ch, lock: { label: '앞으로 1년, 인연의 별이 뜨는 달', value: loverMonths } },
    ],
    chapters: [
      { h: ch[0], ps: [`${GROUP_NAME[g]}이 가장 많은 당신의 연애에서 같은 장면이 왜 되풀이되는지, 타고난 기운 ${f.dm.stem}(${f.dm.ko})과 지금 지나고 있는 10년 큰 흐름까지 함께 놓고 풀어요.`], hidden: `${f.daeun ? `지금의 ${f.daeun.ko} 대운이 이 패턴을 어떻게 키우거나 누그러뜨리는지, ` : ''}그리고 다음 연애에서 같은 끝을 피하려면 무엇을 먼저 바꿔야 하는지 구체적인 순서로 담았어요.` },
      { h: ch[1], ps: [`당신이 유독 끌리는 사람의 기질과, 그 끌림이 좋은 인연으로 이어질 때와 지치는 관계로 흐를 때를 나눠서 봐요.`], hidden: `마음이 머무는 자리 ${f.day.branch}(${f.day.animal})와 부딪히는 ${clash}(${BRANCH_INFO[clash].animal})의 기운이 강한 사람은 처음엔 강하게 끌리지만 오래 곁에 두면 지치기 쉬워요. 그런 사람을 알아보는 신호와 만났을 때의 태도까지 담았어요.` },
      { h: ch[2], ps: ['당신의 여덟 글자와 가장 잘 어울리는 사람의 기질, 그리고 그 사람을 만나기 쉬운 때를 10년 큰 흐름·올해의 흐름으로 봐요.'], hidden: `가장 잘 맞는 사람은 ${matchText} 앞으로 1년 중 인연의 별이 뜨는 달 — ${loverMonths}.` },
      { h: ch[3], ps: ['인연을 만난 뒤 관계를 오래 지키는 법 — 다툼이 생길 때 당신에게 맞는 대화법과 결혼까지 생각할 때 볼 것을 담았어요.'], hidden: `당신에게 가장 필요한 한 가지는 “${EL_FIX[f.strong]}”예요. 이걸 지키는 구체적인 방법과 홍선 도령의 마지막 한마디까지 이어져요.` },
      { h: ch[4], ps: ['상대가 먼저 알아보는 당신의 매력 포인트와, 가까워지는 속도·거리감이 어떤 결인지 봐요.'], hidden: `당신의 매력은 ${CHARM[f.dm.element].point}에서 가장 잘 드러나요. 그 매력을 살리는 작은 습관, 그리고 애정 표현과 스킨십에서 내가 편한 거리와 상대에게 맞추는 법까지 담았어요.` },
    ],
    after: ['같은 연애가 왜 되풀이됐는지, 내 사주의 말로 설명할 수 있게 돼요.', '끌리는 사람과 곁에 두면 지치는 사람을 미리 구별하는 기준이 생겨요.', '앞으로 1년 중 마음을 열어 볼 달과 한 박자 쉬어 갈 달을 알게 돼요.', '다음 연애에서 하나만 바꾼다면 무엇을 바꿀지 분명해져요.'],
    locked: [
      { label: '나와 잘 맞는 사람', value: matchText },
      { label: '앞으로 1년, 인연의 별이 뜨는 달', value: loverMonths, note: MONTH_NOTE },
      { label: '앞으로 1년, 마음이 흔들리기 쉬운 달', value: shakeMonths, note: MONTH_NOTE },
    ],
  };
}

function reunionReport(f) {
  const { core, pal, months, b } = common(f, 'reunion');
  const has = (x, gods) => gods.includes(x.stemGod) || gods.includes(x.branchGod);
  const talkMonths = monthText(months.filter((x) => has(x, ['식신', '상관'])));
  const settleMonths = monthText(months.filter((x) => ['정인', '편인'].includes(x.branchGod)));
  const ch = CHAPTERS.reunion;
  return {
    hook: '끝난 줄 알았는데, 왜 아직 그 사람이 생각날까요',
    quote: `“${f.stem.care}” 끝난 관계가 자꾸 마음에 남는 이유도, 바로 여기에 있어요.`,
    intro: ['헤어지고 나서 괜찮은 줄 알았어요.', '그런데 문득 그 사람이 좋아하던 노래가 들리면, 그날의 대화가 다시 떠올라요.', '“그때 내가 다르게 했다면.”', '그 생각이 쉽게 멈추지 않는 이유가 당신의 여덟 글자 안에 있어요. 그리고 그 안에는, 그 관계가 왜 그렇게 흘러갔는지도 함께 적혀 있어요.'],
    base: { h: '당신의 여덟 글자에서 먼저 읽은 것', ps: [...b.temper, ...b.palace, '한 번 정을 준 사람을 쉽게 지우지 못하는 것도 이 자리 때문이에요.'] },
    stories: [
      { tag: '첫 번째 이야기', h: core.h, ps: [...core.ps, '지난 관계도 아마 이 흐름 위에 있었을 거예요. 그래서 다시 만나든, 새로 시작하든 이 결을 먼저 알아야 같은 끝을 피할 수 있어요.'], steps: core.steps },
      { tag: '두 번째 이야기', h: pal.h, ps: [...pal.ps, '그 사람에게 끌렸던 이유도 여기서 시작됐을 수 있어요.'], q: pal.q },
    ],
    warning: { tag: '조심할 것', ...reunionWarning(f) },
    year: { h: `${f.seun.year}년의 흐름`, ps: [f.seunLover || f.seunExpress ? `${f.seun.year}년, ${f.seun.ko}년은 사람 사이에 말이 오가기 쉬운 해예요. 지난 인연의 소식이 들려오기 쉬운 흐름이에요. 다만 다시 만나더라도 같은 이유로 멀어지지 않으려면 준비가 필요해요.` : `${f.seun.year}년, ${f.seun.ko}년은 안으로 다지는 해예요. 붙잡기보다 나를 먼저 세우면, 다음 흐름에서 관계를 다시 볼 눈이 생겨요.`, '다시 이어질지는 사주가 장담할 수 없어요. 대신 언제 마음이 움직이기 쉬운지, 무엇을 바꾸면 같은 끝을 피할 수 있는지는 볼 수 있어요.'] },
    summary: [
      { h: '관계에서 빛나는 점', items: [f.stem.good.replace(/요\.$/, '요'), ...core.good], lock: { label: '다시 만난다면 바꿔야 할 한 가지', value: EL_FIX[f.strong] } },
      { h: '지난 관계에서 엇갈렸을 것', items: core.bad, lock: { label: '앞으로 1년, 마음을 정리하기 좋은 달', value: settleMonths } },
      { h: '풀이 책에서 여는 것', items: ch, lock: { label: '앞으로 1년, 말이 오가기 쉬운 달', value: talkMonths } },
    ],
    chapters: [
      { h: ch[0], ps: ['당신이 어떤 사람에게 끌리고, 어떤 순간에 마음이 멀어지는지 — 여덟 글자의 성향과 마음이 머무는 자리로 그 패턴을 끝까지 따라가요.'], hidden: `${f.daeun ? `지금의 ${f.daeun.ko} 대운에서 ` : ''}이 패턴이 지난 관계에 어떻게 드러났을지, 그리고 다음 관계에서 같은 장면이 오면 어떻게 하면 좋은지 담았어요.` },
      { h: ch[1], ps: ['상대의 사주 없이 볼 수 있는 것만 봐요. 당신 쪽에서 관계가 엇갈리기 쉬웠던 지점과 그 이유예요.'], hidden: `가장 센 ${ELEMENT_KO[f.strong]}(${EL_WORD[f.strong]}) 기운과 ${f.missing.length ? `비어 있는 ${f.missing.map((e) => EL_WORD[e]).join('·')} 기운이` : '기운의 균형이'} 관계에서 어떤 말과 행동으로 나왔는지, 그때 상대는 어떻게 느꼈을지를 풀어요.` },
      { h: ch[2], ps: ['다시 이어지기 쉬운 기운과 어려운 기운, 그리고 10년 큰 흐름·올해의 흐름으로 본 시기를 봐요.'], hidden: `말이 오가기 쉬운 달 — ${talkMonths}. 마음을 정리하기 좋은 달 — ${settleMonths}. 그 달에 무엇을 하면 좋은지도 담았어요.` },
      { h: ch[3], ps: ['다시 만난다면 무엇이 달라져야 하는지, 놓아준다면 어떻게 마음을 정리하면 좋은지 두 갈래로 봐요.'], hidden: `당신에게 가장 필요한 한 가지는 “${EL_FIX[f.strong]}”예요. 이걸 지키는 구체적인 방법과 홍선 도령의 마지막 한마디까지 이어져요.` },
    ],
    after: ['그 사람에게 왜 끌렸고 왜 멀어졌는지, 내 쪽의 이유를 알게 돼요.', '다시 연락해 볼 만한 달과 마음을 정리하기 좋은 달을 알게 돼요.', '다시 만난다면 무엇이 달라져야 하는지 분명해져요.', '이어지든 놓아주든, 내가 고른 선택이라는 확신이 생겨요.'],
    locked: [
      { label: '앞으로 1년, 말이 오가기 쉬운 달', value: talkMonths, note: MONTH_NOTE },
      { label: '앞으로 1년, 마음을 정리하기 좋은 달', value: settleMonths, note: MONTH_NOTE },
      { label: '다시 만난다면 바꿔야 할 한 가지', value: EL_FIX[f.strong] },
    ],
  };
}

export const STORIES_BY_ITEM = {
  love: {
    dosa: 'hongseon',
    topic: 'love',
    title: '연애 사주',
    startCta: '홍선 도령에게 연애 사주 보기',
    intro: ['어서 와요. 표정 보니 누구 생각 중이네.', '말 안 해도 돼요. 부채 한 번 펼치면 그 사람 마음 결이 보이니까.', '태어난 날만 알려 줘요. 나머진 내가 읽을게요.'],
    beats: loveBeats,
    report: loveReport,
    head: '연애 사주 풀이',
    cta: '내 사랑의 흐름 끝까지 읽기',
    book: { title: '연애 사주 풀이 책', points: CHAPTERS.love },
  },
  reunion: {
    dosa: 'hongseon',
    topic: 'reunion',
    title: '재회 사주',
    startCta: '홍선 도령에게 재회 사주 보기',
    intro: ['끝난 줄 알았는데… 아직이죠?', '괜찮아요. 끊어진 실도 어디서 끊겼는지 알면 보이는 게 있어요.', '당신이 태어난 날부터 알려 줘요.'],
    beats: reunionBeats,
    report: reunionReport,
    head: '재회 사주 풀이',
    cta: '다시 이어질지 끝까지 읽기',
    book: { title: '재회 사주 풀이 책', points: CHAPTERS.reunion },
  },
};

// ── 다른 도사 풀이: 대본(src/lib/stories)을 같은 레포트 모양으로 (2026-12-02 사용자 지시) ──
function domainReport(c, f) {
  const g = topGroup(f.gods);
  const core = c.core[g];
  const pal = c.palace[GROUP_OF[f.day.god]] || c.palace.self;
  const months = monthsOf(f);
  const has = (x, gods) => gods.includes(x.stemGod) || gods.includes(x.branchGod);
  const goodM = monthText(months.filter((x) => has(x, c.months.good)));
  const careM = monthText(months.filter((x) => (c.months.care === 'clash' ? CLASH(x.branch, f.day.branch) : has(x, c.months.care))));
  const yearGood = [f.seun.stemGod, f.seun.branchGod].some((x) => c.months.good.includes(x));
  const fill = (s) => String(s).replaceAll('{year}', String(f.seun.year)).replaceAll('{yearKo}', f.seun.ko);
  const el = f.dm.element;
  const ch = c.chapters;
  return {
    hook: c.hook[g],
    quote: `“${f.stem.care}” 이 한 줄이 ${c.title}에서도 그대로 드러나요.`,
    intro: c.lead,
    base: {
      h: '당신의 여덟 글자에서 먼저 읽은 것',
      ps: [`당신의 날 글자는 ${f.dm.stem}(${f.dm.ko}${ELEMENT_KO[el]}), ‘${f.stem.image}’의 기운이에요. ${f.stem.desc}`, c.element[el], `빛나는 점은 이거예요. ${f.stem.good} 반대로, ${f.stem.care}`, c.strong[f.strong], ...f.missing.map((e) => c.missing[e])],
    },
    stories: [
      { tag: '첫 번째 이야기', h: core.h, ps: core.ps, steps: core.steps },
      { tag: '두 번째 이야기', h: pal.h, ps: pal.ps, q: pal.q },
    ],
    warning: { tag: '조심할 것', ...c.warning[f.strong] },
    year: { h: `${f.seun.year}년의 흐름`, ps: [fill(yearGood ? c.year.good : c.year.calm)] },
    summary: [
      { h: c.summaryHeads[0], items: [f.stem.good.replace(/요\.$/, '요'), ...core.good], lock: { label: '당신에게 가장 필요한 한 가지', value: c.fix[f.strong] } },
      { h: c.summaryHeads[1], items: core.bad, lock: { label: `앞으로 1년, ${c.months.careLabel}`, value: careM } },
      { h: '풀이 책에서 여는 것', items: ch.map((x) => x.h), lock: { label: `앞으로 1년, ${c.months.goodLabel}`, value: goodM } },
    ],
    chapters: ch.map((x) => ({ h: x.h, ps: [x.teaser], hidden: x.hidden })),
    after: c.after,
    locked: [
      { label: `앞으로 1년, ${c.months.goodLabel}`, value: goodM, note: MONTH_NOTE },
      { label: `앞으로 1년, ${c.months.careLabel}`, value: careM, note: MONTH_NOTE },
      { label: '당신에게 가장 필요한 한 가지', value: c.fix[f.strong] },
    ],
  };
}
for (const [item, c] of Object.entries(STORY_DOMAINS)) {
  STORIES_BY_ITEM[item] = {
    dosa: c.dosa,
    topic: item,
    title: c.title,
    startCta: c.startCta,
    intro: c.intro,
    beats: () => [],
    report: (f) => domainReport(c, f),
    head: c.head,
    cta: c.cta,
    book: { title: `${c.title} 풀이 책`, points: c.chapters.map((x) => x.h) },
    months: c.months,
  };
  CHAPTERS[item] = c.chapters.map((x) => x.h);
}
// 이름 궁합 (2026-12-03 사용자 지시: 연애·재회처럼 홍선 도령이 먼저 맞이) — 이름만 쓰는 풀이라 맞이 뒤 /name-match 입력으로 바로
STORIES_BY_ITEM.namematch = {
  dosa: 'hongseon',
  topic: 'namematch',
  title: '이름 궁합',
  startCta: '홍선 도령에게 이름 궁합 보기',
  nameForm: true, // 2026-12-03: 대화 창 안에서 이름 입력 → /name-match?run=1 로 바로 분석
  intro: ['오, 이름 두 개 들고 왔구나. 얼굴에 다 쓰여 있어요.', '생년월일 몰라도 돼요. 이름 소리만으로도 둘 사이 결이 꽤 보이거든요.', '당신 이름이랑 그 사람 이름, 부채 위에 올려 봐요.'],
  beats: () => [],
};
export const STORY_ITEMS = Object.keys(STORIES_BY_ITEM);

// 천둥도사 풀이도 다른 도사처럼 '대화 → 창 안 입력'으로 (2026-12-03 사용자 지시) — 맛보기 레포트·풀이 책 없이 입력 뒤 원래 결과 화면(after)으로.
// STORIES_BY_ITEM 과 따로 둠: 후기·풀이 기록·책 화면이 이야기 상품으로 오해하지 않게.
export const INTRO_ONLY = {
  free: {
    dosa: 'cheondung',
    topic: 'free',
    title: '무료 사주',
    startCta: '천둥도사에게 무료 사주 보기',
    after: '/result?v=free',
    intro: ['왔느냐. 처음 보는 얼굴이구나.', '여덟 글자 중 가장 굵은 획 몇 개만 먼저 짚어 주마. 큰 줄기는 금방 보인다.'],
  },
  // 사주 궁합 (2026-12-03 사용자 지시: 이름 궁합에서 넘어올 때도 월하 아씨 대화창 → 창 안 입력 → 어두운 긴 글 결과)
  match: {
    dosa: 'wolha',
    topic: 'match',
    title: '사주 궁합',
    pair: true, // 두 사람 입력 (Story.jsx)
    startCta: '월하 아씨에게 사주 궁합 보기',
    after: '/result?v=match',
    intro: ['달이 밝은 밤이네요. 잘 오셨어요.', '이름 소리로 본 것보다 한 겹 더 깊이, 두 사람이 태어난 날의 여덟 글자를 나란히 놓아 볼게요.', '어디서 붉은 실이 단단하게 이어지고, 어디서 엉키기 쉬운지 같이 따라가 봐요.'],
  },
  life: {
    dosa: 'cheondung',
    topic: 'overall',
    title: '평생 사주',
    startCta: '천둥도사에게 평생 사주 보기',
    after: '/result?v=life',
    intro: ['왔느냐. 오늘은 길게 보자.', '타고난 성향부터 재물·일·사람, 그리고 십 년마다 바뀌는 흐름까지 한 장씩 펼쳐 주마.'],
  },
  // 하루 운세·신년운세도 흰 /start 입력 화면 대신 도사 대화 창 안에서 (2026-12-03 사용자 지시 '이런 페이지 있으면 일괄 수정')
  today: {
    dosa: 'seorin',
    topic: 'today',
    title: '오늘의 운세',
    startCta: '서린 천기에게 오늘의 운세 보기',
    after: '/result?v=day&t=today',
    intro: ['왔군요. 오늘 하늘의 기운은 벌써 자리를 잡았어요.', '그 기운이 당신의 여덟 글자와 어떻게 만나는지, 아침·오후·밤으로 나눠 읽어 드릴게요.'],
  },
  tomorrow: {
    dosa: 'seorin',
    topic: 'tomorrow',
    title: '내일의 운세',
    startCta: '서린 천기에게 내일의 운세 보기',
    after: '/result?v=day&t=tomorrow',
    intro: ['내일이 궁금해서 왔군요.', '미리 알면 준비할 수 있죠. 내일 하늘의 기운과 당신의 여덟 글자를 맞춰 볼게요.'],
  },
  date: {
    dosa: 'seorin',
    topic: 'date',
    title: '지정일 운세',
    pickDate: true, // 운세를 볼 날을 먼저 고름 (Story.jsx)
    startCta: '서린 천기에게 그날의 운세 보기',
    after: '/result?v=day&t=date',
    intro: ['중요한 날이 있군요.', '그날 하늘에 어떤 기운이 도는지, 당신과는 어떻게 만나는지 미리 짚어 드릴게요.'],
  },
  newyear: {
    dosa: 'cheongmyeong',
    topic: 'newyear',
    title: `${NEXT_YEAR} 신년운세`,
    startCta: '청명 선생에게 신년운세 보기',
    after: '/result?v=newyear',
    intro: ['어서 오세요. 해가 바뀌는 길목이네요.', '올해를 돌아보고, 새해의 재물·일·사람·달마다의 흐름까지 차례로 풀어 드릴게요.'],
  },
};
// 입력 없이 바로 보는 풀이도 도사 대화 먼저 (2026-12-03 사용자 지시 '모든 도사 진행을 대화·다크로') — 시작 버튼이 startPath 로
INTRO_ONLY.tarot = {
  dosa: 'seoa',
  title: '타로',
  startCta: '별아기 서아에게 타로 보기',
  tarotForm: true, // 2026-12-03: 분야·장수·질문을 대화 창 안에서 고른 뒤 /tarot?go=1 (Story.jsx)
  intro: ['안녕하세요! 오늘은 어떤 마음으로 왔어요?', '카드는 정답을 정해 주진 않아요. 지금 마음이 어디로 기울어 있는지 비춰 줄 뿐이에요.', '궁금한 걸 하나 떠올리고, 카드를 골라 봐요.'],
  beats: () => [],
};
INTRO_ONLY.tti = {
  dosa: 'seorin',
  title: '오늘의 띠별 운세',
  startCta: '서린 천기에게 띠별 운세 보기',
  startPath: '/tti',
  intro: ['오늘 하늘의 기운은 열두 띠에게 조금씩 다르게 닿아요.', '생년월일을 몰라도 괜찮아요. 띠와 태어난 해만으로 오늘의 결을 읽어 드릴게요.'],
  beats: () => [],
};
// 예전 /start 로 들어온 주제 → 같은 풀이의 도사 대화 창 (없으면 null)
export const storyItemOfTopic = (t) => {
  if (!t) return null;
  const hit = (o) => Object.keys(o).find((k) => (o[k].topic || k) === t);
  return hit(INTRO_ONLY) || hit(STORIES_BY_ITEM) || null;
};
