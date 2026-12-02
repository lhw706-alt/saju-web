// 이야기로 보는 맛보기 사주 (2026-12-02 사용자 지시 — 시범: 홍선 도령 연애·재회)
// 사용자 결정: 맛보기는 '고정 대본 + 계산값'(풀이 비용 0원), 맛보기만 무료 · 전체 풀이는 결제 후 휴대폰 화면 + PDF 책.
// 대본 = 도사 말투(캐릭터라 해요체 규칙 예외). 공포 예언·재회 장담·상대 조종법은 쓰지 않음(AI 풀이 규칙과 같음).
// 구조: intro(입력 전 맞이 대사) · beats(chart) → [{ say }, { ask: [{ label, reply }] }, …] — ask 는 손님 답, 고르면 reply 를 도사가 이어 말함.
import { STEM_INFO, BRANCH_INFO } from './iljoo.js';
import { ELEMENT_KO, STEMS, BRANCHES, STEM_ELEMENT, BRANCH_ELEMENT, STEM_YANG, BRANCH_YANG, tenGod } from './saju.js';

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
      `연인과 배우자의 자리로 보는 일지는 ${f.day.branch}(${f.day.animal}), ${f.day.scene}의 기운이에요. 가까운 사람에게는 ${f.day.trait}${josa(f.day.trait, '을', '를')} 보여 주는 사람이에요. 처음 만난 사람은 잘 모르고, 오래 곁에 있는 사람일수록 이 모습을 알아봐요.`,
      LOVE_GOD[f.day.god] || '',
    ].filter(Boolean),
    habit: [EL_HABIT[f.strong], ...f.missing.map((e) => EL_MISS[e])],
  };
}

function loveReport(f) {
  const b = base(f);
  const loverGods = f.male ? ['정재', '편재'] : ['정관', '편관'];
  const months = monthsOf(f);
  const match = STEMS[(STEMS.indexOf(f.dm.stem) + 5) % 10]; // 천간합
  const star = f.male ? '재성' : '관성';
  return {
    quote: `“${f.stem.care}” 연애가 늘 같은 자리에서 멈췄다면, 그 이유는 태어난 날에 이미 적혀 있어요.`,
    sections: [
      { h: '타고난 연애의 결', ps: b.temper },
      { h: '마음이 머무는 자리', ps: b.palace },
      {
        h: '사람을 끄는 기운',
        ps: [
          f.peach > 0
            ? `사주에 도화(子·午·卯·酉) 글자가 ${f.peach}개 있어요. 사람의 눈을 끄는 기운이라, 본인은 몰라도 주변에서는 먼저 알아봐요. 다만 끌리는 사람이 많을수록 고르는 눈이 더 중요해져요.`
            : '도화 글자는 눈에 띄지 않아요. 대신 첫인상보다 두 번째, 세 번째 만남에서 마음을 얻는 쪽이에요. 천천히 스며드는 인연이 오래가요.',
          f.lover >= 2
            ? `흔히 인연의 별로 보는 ${star}이 ${f.lover}개나 있어요. 인연이 들고 나는 일이 많은 사주라, 만남 자체보다 오래 갈 사람을 알아보는 눈이 연애운을 가늠해요.`
            : f.lover === 1
              ? `인연의 별(${star})이 딱 하나 있어요. 많지 않은 대신 한 사람에게 마음을 오래 두는 결이에요.`
              : `인연의 별(${star})이 원국에 드러나 있지 않아요. 걱정할 일은 아니에요. 운에서 그 별이 들어올 때 인연이 또렷해지는 사주라는 뜻이에요.`,
        ],
      },
      { h: '연애에서 되풀이되는 습관', ps: b.habit },
      {
        h: `${f.seun.year}년의 연애 흐름`,
        ps: [
          f.seunLover
            ? `${f.seun.year}년은 ${f.seun.ko}년. 당신에게 인연의 별이 들어오는 해예요. 새로운 사람이 눈에 들어오기 쉽고, 이미 곁에 있는 사람과의 관계도 한 단계 달라지기 쉬운 때예요.`
            : f.seunExpress
              ? `${f.seun.year}년은 ${f.seun.ko}년. 표현하는 기운이 들어오는 해라 마음을 말로 꺼내기 좋아요. 기다리기보다 먼저 다가가는 쪽이 유리해요.`
              : `${f.seun.year}년은 ${f.seun.ko}년. 인연을 서두르기보다 나를 정리하기 좋은 해예요. 이때 다듬은 모습으로 다음 인연을 맞게 돼요.`,
        ],
      },
    ],
    locked: [
      { label: '나와 잘 맞는 사람', value: `‘${STEM_INFO[match].image}’ 같은 사람 — ${STEM_INFO[match].desc}` },
      { label: '앞으로 1년, 인연의 별이 뜨는 달', value: monthText(months.filter((x) => loverGods.includes(x.stemGod) || loverGods.includes(x.branchGod))), note: MONTH_NOTE },
      { label: '앞으로 1년, 마음이 흔들리기 쉬운 달', value: monthText(months.filter((x) => CLASH(x.branch, f.day.branch))), note: MONTH_NOTE },
    ],
  };
}

function reunionReport(f) {
  const b = base(f);
  const months = monthsOf(f);
  const has = (x, gods) => gods.includes(x.stemGod) || gods.includes(x.branchGod);
  return {
    quote: `“${f.stem.care}” 끝난 관계가 자꾸 마음에 남는 이유도, 바로 여기에 있어요.`,
    sections: [
      { h: '관계가 끝나도 남는 버릇', ps: [...b.temper, '관계가 끝난 뒤에도 이 결은 그대로 남아요. 그래서 헤어진 이유보다 함께 좋았던 장면이 더 오래 마음에 머물러요.'] },
      { h: '정을 거두지 못하는 자리', ps: [...b.palace, '한 번 정을 준 사람을 쉽게 지우지 못하는 것도 이 자리 때문이에요.'] },
      {
        h: '먼저 연락하지 못하는 이유',
        ps: [
          f.self >= 3
            ? '자존심의 기운(비견·겁재)이 꽤 세요. 먼저 연락하고 싶어도 손이 멈추는 이유가 거기 있어요. 지는 것 같은 마음이 들면 하고 싶은 말도 삼켜 버려요.'
            : f.express >= 2
              ? '마음을 말로 꺼내는 기운(식신·상관)이 있어요. 하고 싶은 말이 아직 남았다면, 그건 이 관계가 마음속에서 끝나지 않았다는 뜻이기도 해요.'
              : '마음을 쉽게 드러내지 않는 결이에요. 상대도 당신의 마음을 다 알지 못한 채 헤어졌을 수 있어요.',
        ],
      },
      { h: '지난 관계에서 부딪힌 지점', ps: b.habit },
      {
        h: `${f.seun.year}년의 흐름`,
        ps: [
          f.seunLover || f.seunExpress
            ? `${f.seun.year}년, ${f.seun.ko}년은 사람 사이에 말이 오가기 쉬운 해예요. 지난 인연의 소식이 들려오기 쉬운 흐름이에요. 다만 다시 만나더라도 같은 이유로 멀어지지 않으려면 준비가 필요해요.`
            : `${f.seun.year}년, ${f.seun.ko}년은 안으로 다지는 해예요. 붙잡기보다 나를 먼저 세우면, 다음 흐름에서 관계를 다시 볼 눈이 생겨요.`,
          '다시 이어질지는 사주가 장담할 수 없어요. 대신 언제 마음이 움직이기 쉬운지, 무엇을 바꾸면 같은 끝을 피할 수 있는지는 볼 수 있어요.',
        ],
      },
    ],
    locked: [
      { label: '앞으로 1년, 말이 오가기 쉬운 달', value: monthText(months.filter((x) => has(x, ['식신', '상관']))), note: MONTH_NOTE },
      { label: '앞으로 1년, 마음을 정리하기 좋은 달', value: monthText(months.filter((x) => ['정인', '편인'].includes(x.branchGod))), note: MONTH_NOTE },
      { label: '다시 만난다면 바꿔야 할 한 가지', value: EL_FIX[f.strong] },
    ],
  };
}

export const STORIES_BY_ITEM = {
  love: {
    dosa: 'hongseon',
    topic: 'love',
    title: '연애 사주',
    cta: '홍선 도령에게 연애 사주 보기',
    intro: ['어서 와요. 표정 보니 누구 생각 중이네.', '말 안 해도 돼요. 부채 한 번 펼치면 그 사람 마음 결이 보이니까.', '태어난 날만 알려 줘요. 나머진 내가 읽을게요.'],
    beats: loveBeats,
    report: loveReport,
    head: '연애 사주 풀이',
    book: { title: '연애 사주 풀이 책', points: ['관계에서 드러나는 나의 모습', '잘 맞는 사람의 기질', '관계에서 조심할 습관', '대운·세운으로 본 인연의 흐름'] },
  },
  reunion: {
    dosa: 'hongseon',
    topic: 'reunion',
    title: '재회 사주',
    cta: '홍선 도령에게 재회 사주 보기',
    intro: ['끝난 줄 알았는데… 아직이죠?', '괜찮아요. 끊어진 실도 어디서 끊겼는지 알면 보이는 게 있어요.', '당신이 태어난 날부터 알려 줘요.'],
    beats: reunionBeats,
    report: reunionReport,
    head: '재회 사주 풀이',
    book: { title: '재회 사주 풀이 책', points: ['내가 끌리고 멀어지는 패턴', '다시 이어지기 쉬운 기운과 어려운 기운', '연락이 닿기 쉬운 시기와 정리하기 좋은 시기', '다시 만난다면 달라져야 할 태도'] },
  },
};
export const STORY_ITEMS = Object.keys(STORIES_BY_ITEM);
