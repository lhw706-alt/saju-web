// 신년운세 계산값 (2026-12-03 사용자 참고 이미지 — 청명 선생 신년운세를 평생 사주처럼).
// 화면 그림과 서버 풀이(yearFacts)가 같은 값을 쓰도록 한 곳에 둠. 모두 세운·월건과 내 일간·일지·띠의 관계로만 계산(지어낸 통계·순위 없음).
// 참고 이미지의 '상위 40%'·귀인의 키·MBTI·직업·사는 곳·몸 그림 장기 표시·'사고수'는 근거가 없거나 규칙(공포 예언·질병)에 걸려 쓰지 않음.
import { seunOf, monthsOf, STEM_ELEMENT, BRANCH_ELEMENT, ELEMENTS } from './saju.js';

const ANIMAL = { 子: '쥐', 丑: '소', 寅: '호랑이', 卯: '토끼', 辰: '용', 巳: '뱀', 午: '말', 未: '양', 申: '원숭이', 酉: '닭', 戌: '개', 亥: '돼지' };
const CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const HAP = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const DOHWA = new Set(['子', '午', '卯', '酉']);
const pairIn = (list, x, y) => list.some((p) => p === x + y || p === y + x);
export const EASY_EL = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
const GEN_BY = { wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal' }; // 나를 낳아 주는 기운
const PT = { 편재: 1, 정재: 2, 식신: 2, 상관: 0, 정관: 2, 편관: -1, 정인: 2, 편인: 0, 비견: 0, 겁재: -2 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const half = (v) => Math.round(v * 2) / 2;
const godsOf = (x) => [x.stemGod, x.branchGod];
const has = (x, ...g) => godsOf(x).some((k) => g.includes(k));
const branchOf = (gz) => gz[1];

const clashDay = (chart, gz) => pairIn(CHUNG, branchOf(gz), chart.pillars.day.branch);
const hapDay = (chart, gz) => pairIn(HAP, branchOf(gz), chart.pillars.day.branch);

// 1장 · 지난해 버거웠던 달 3개 (점수가 낮은 달, 이유는 그달 기운으로)
const HARD = [
  [(c, m) => clashDay(c, m.ganzhi), '생활 리듬과 컨디션이 흔들렸던 때'],
  [(c, m) => has(m, '겁재'), '돈과 사람 문제로 마음이 쓰였던 때'],
  [(c, m) => has(m, '편관'), '책임과 압박이 한꺼번에 몰렸던 때'],
  [(c, m) => has(m, '상관'), '말 한마디로 부딪히기 쉬웠던 때'],
  [(c, m) => has(m, '편인'), '생각이 많아 쉽게 지쳤던 때'],
  [(c, m) => has(m, '비견'), '애쓰는 만큼 티가 나지 않던 때'],
];
export function hardMonths(chart, year) {
  const ms = monthsOf(chart.dayMaster.stem, year).map((m) => ({ ...m, pt: PT[m.stemGod] + PT[m.branchGod] - (clashDay(chart, m.ganzhi) ? 2 : 0) }));
  return [...ms]
    .sort((a, b) => a.pt - b.pt || a.month - b.month)
    .slice(0, 3)
    .sort((a, b) => a.month - b.month)
    .map((m) => ({ month: m.month, ganzhi: m.ganzhi, ko: m.ko, why: (HARD.find(([f]) => f(chart, m)) || [0, '마음먹은 만큼 풀리지 않던 때'])[1] }));
}

// 2장 · 총운 등급 (흉·대흉 같은 겁주는 이름은 쓰지 않음 — 가장 낮은 칸은 '평')
export const GRADES = ['대길', '길', '중길', '소길', '말길', '평'];
const GRADE_LINE = {
  대길: '바라던 일이 손에 잡히는 해',
  길: '차곡차곡 쌓은 것이 빛을 보는 해',
  중길: '오래 품어 온 바람이 조금씩 결실을 맺는 해',
  소길: '작은 기쁨이 이어지며 길이 열리는 해',
  말길: '서두르지 않을수록 끝이 좋은 해',
  평: '쉬어 가며 힘을 모아 두는 해',
};
export function yearGrade(chart, year) {
  const s = seunOf(chart.dayMaster.stem, year);
  const fills = [STEM_ELEMENT[s.ganzhi[0]], BRANCH_ELEMENT[s.ganzhi[1]]].some((e) => chart.elements[e] === 0);
  const pt = PT[s.stemGod] + PT[s.branchGod] + (hapDay(chart, s.ganzhi) ? 1 : 0) - (clashDay(chart, s.ganzhi) ? 2 : 0) + (fills ? 1 : 0);
  const grade = pt >= 5 ? '대길' : pt >= 3 ? '길' : pt >= 2 ? '중길' : pt >= 1 ? '소길' : pt >= 0 ? '말길' : '평';
  return { seun: s, pt, grade, line: GRADE_LINE[grade], fills, clash: clashDay(chart, s.ganzhi), hap: hapDay(chart, s.ganzhi) };
}

// 분야별 운 (1~5, 0.5 단위)
const partnerGods = (chart) => (chart.input?.gender === 'female' ? ['정관', '편관'] : ['정재', '편재']);
export function areaScores(chart, year) {
  const s = seunOf(chart.dayMaster.stem, year);
  const g = godsOf(s);
  const sum = (tbl) => g.reduce((a, k) => a + (tbl[k] || 0), 0);
  const clash = clashDay(chart, s.ganzhi);
  const pg = partnerGods(chart);
  const love = 2.5 + g.filter((k) => pg.includes(k)).length + (DOHWA.has(s.ganzhi[1]) ? 0.5 : 0) + (hapDay(chart, s.ganzhi) ? 0.5 : 0) - (clash ? 0.5 : 0);
  return [
    { key: 'money', name: '재물운', v: 2.5 + sum({ 정재: 1, 편재: 1, 식신: 0.5, 상관: 0.25, 겁재: -1, 비견: -0.5 }) },
    { key: 'love', name: '연애운', v: love },
    { key: 'work', name: '일·명예운', v: 2.5 + sum({ 정관: 1, 편관: 0.5, 정인: 0.5, 상관: -0.5, 겁재: -0.5 }) },
    { key: 'study', name: '학업·계약운', v: 2.5 + sum({ 정인: 1, 편인: 0.5, 정관: 0.5, 겁재: -0.5, 편재: -0.25 }) },
    { key: 'health', name: '건강운', v: 3 - (clash ? 1 : 0) + sum({ 편관: -0.5, 정인: 0.5, 편인: 0.25 }) },
  ].map((a) => ({ ...a, v: clamp(half(a.v), 1, 5) }));
}

// 삼재 (태어난 해의 띠 기준 전통 계산)
const SAMJAE = [
  ['申子辰', '寅卯辰'],
  ['寅午戌', '申酉戌'],
  ['巳酉丑', '亥子丑'],
  ['亥卯未', '巳午未'],
];
export function samjaeOf(chart, year) {
  const yb = chart.pillars.year.branch;
  const sb = seunOf(chart.dayMaster.stem, year).ganzhi[1];
  const row = SAMJAE.find(([g]) => g.includes(yb));
  const i = row ? row[1].indexOf(sb) : -1;
  return { animal: ANIMAL[yb], kind: i < 0 ? '무삼재' : ['들삼재', '눌삼재', '날삼재'][i], on: i >= 0 };
}

// 3장 · 재물 점수와 버는 해·지키는 해·새는 해
const WP = { 정재: 2, 편재: 1.5, 식신: 1.5, 상관: 0.5, 정관: 0.5, 정인: 0.5, 편인: 0, 편관: -0.5, 비견: -1, 겁재: -2 };
const wscore = (s) => Math.round(clamp(55 + (WP[s.stemGod] + WP[s.branchGod]) * 8, 20, 96));
export const WEALTH_KIND = {
  earn: { name: '버는 해', line: '돈이 들어오는 길이 넓어지는 해예요. 큰돈보다 꾸준히 들어오는 돈을 잘 모아 두세요.' },
  keep: { name: '지키는 해', line: '새로 벌기보다 가진 것을 지키고 다질 때 남는 해예요. 계약·문서를 꼼꼼히 볼수록 좋아요.' },
  leak: { name: '새는 해', line: '들어오는 만큼 나가는 길도 넓은 해예요. 빌려주는 돈·충동 지출부터 막아 두세요.' },
};
export function wealthOf(chart, year) {
  const s = seunOf(chart.dayMaster.stem, year);
  const wp = WP[s.stemGod] + WP[s.branchGod];
  const kind = has(s, '비견', '겁재') && wp < 1 ? 'leak' : wp >= 1.5 && has(s, '정재', '편재', '식신', '상관') ? 'earn' : 'keep';
  const years = [0, 1, 2].map((i) => {
    const y = seunOf(chart.dayMaster.stem, year + i);
    return { year: year + i, ganzhi: y.ganzhi, ko: y.ko, score: wscore(y) };
  });
  return { score: wscore(s), kind, years };
}

// 6장 · 달마다의 연애 흐름
export function loveMonths(chart, year) {
  const pg = partnerGods(chart);
  return monthsOf(chart.dayMaster.stem, year).map((m) => {
    const star = (pg.includes(m.stemGod) ? 1 : 0) + (pg.includes(m.branchGod) ? 1.5 : 0);
    const peach = DOHWA.has(m.ganzhi[1]) ? 1 : 0;
    const hap = hapDay(chart, m.ganzhi) ? 1 : 0;
    const clash = clashDay(chart, m.ganzhi) ? 1 : 0;
    const v = Math.round(clamp(38 + (star + peach + hap - clash) * 13, 12, 96));
    const why = star ? '그달 기운에 인연의 별이 들어와요' : hap ? '그달 기운이 내 마음자리와 손을 잡아요' : peach ? '사람의 눈길을 끄는 기운(도화)이 들어와요' : clash ? '마음자리가 흔들려 오해가 생기기 쉬워요' : '잔잔하게 흐르는 달이에요';
    return { month: m.month, ganzhi: m.ganzhi, v, why, clash: Boolean(clash) };
  });
}

// 7장 · 귀인 (천을귀인 — 일간 기준 전통 표)
const GWIIN = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '巳卯', 癸: '巳卯', 辛: '寅午' };
const VIBE = { wood: '배우고 가르치길 좋아하는, 곧고 따뜻한 사람', fire: '밝고 말이 시원한, 사람을 모으는 사람', earth: '묵직하고 믿음직한, 잘 들어 주는 사람', metal: '원칙이 분명하고 일 처리가 깔끔한 사람', water: '아는 것이 많고 생각이 깊은, 부드러운 사람' };
const PLACE = { wood: '배움터·책·스터디 모임', fire: '모임·행사·온라인에서 이어지는 자리', earth: '오래 다닌 동네·익숙한 단골 자리', metal: '일터·제도와 서류가 오가는 자리', water: '여행·이동 중·늦은 저녁 대화 자리' };
export function gwiinOf(chart, year) {
  const br = GWIIN[chart.dayMaster.stem] || '';
  const el = GEN_BY[chart.dayMaster.element];
  const months = monthsOf(chart.dayMaster.stem, year).filter((m) => br.includes(m.ganzhi[1]) || m.stemGod === '정인').map((m) => m.month);
  return { animals: [...br].map((b) => ANIMAL[b]), el, vibe: VIBE[el], place: PLACE[el], months: [...new Set(months)].slice(0, 3) };
}

// 8장 · 컨디션 (병 이름 없이 — 일지 충은 무리 주의, 편관은 쉼이 필요, 인성은 회복)
export function conditionMonths(chart, year) {
  return monthsOf(chart.dayMaster.stem, year).map((m) => ({
    month: m.month,
    kind: clashDay(chart, m.ganzhi) ? 'care' : has(m, '편관') ? 'rest' : has(m, '정인', '편인') ? 'good' : 'mid',
  }));
}

// 서버 풀이용 — 화면에 나가는 계산값과 글이 어긋나지 않게 (saju-reading.mjs 가 신년운세 요청 앞에 붙임)
export function yearFacts(chart, year) {
  const g = yearGrade(chart, year);
  const a = areaScores(chart, year);
  const sj = samjaeOf(chart, year);
  const w = wealthOf(chart, year);
  const lm = loveMonths(chart, year);
  const gw = gwiinOf(chart, year);
  const cm = conditionMonths(chart, year);
  const top = [...lm].sort((x, y) => y.v - x.v).slice(0, 2).sort((x, y) => x.month - y.month).map((m) => `${m.month}월`);
  const low = lm.filter((m) => m.clash).map((m) => `${m.month}월`);
  const ms = monthsOf(chart.dayMaster.stem, year).map((m) => `${m.month}월 ${m.ganzhi}(${m.ko}) 천간 ${m.stemGod}·지지 ${m.branchGod}`).join(' / ');
  return [
    `[${year}년 신년운세 — 화면에 그대로 나가는 계산값. 글에서 등급·점수·달을 말할 땐 반드시 이 값과 맞춘다]`,
    `${year - 1}년 버거웠을 달: ${hardMonths(chart, year - 1).map((m) => `${m.month}월(${m.why})`).join(', ')}`,
    `${year}년 총운 등급: ${g.grade} (${g.line}) — 등급 칸은 ${GRADES.join('·')}`,
    `분야별 운(5점 만점): ${a.map((x) => `${x.name} ${x.v}`).join(', ')}`,
    `삼재: ${sj.animal}띠 — ${sj.kind}`,
    `재물: ${w.score}점, ${WEALTH_KIND[w.kind].name} / 3년 흐름 ${w.years.map((y) => `${y.year}년 ${y.score}점`).join(', ')}`,
    `연애가 열리는 달: ${top.join('·')}${low.length ? ` / 마음자리가 흔들리는 달: ${low.join('·')}` : ''}`,
    `귀인: 전통적으로 귀인으로 보는 띠 ${gw.animals.join('·')}띠, 나를 북돋는 ${EASY_EL[gw.el]} 기운의 사람, 도움 받기 쉬운 달 ${gw.months.map((m) => `${m}월`).join('·') || '고르게'}`,
    `컨디션 조심할 달: ${cm.filter((m) => m.kind === 'care').map((m) => `${m.month}월`).join('·') || '없음'} / 쉼이 필요한 달: ${cm.filter((m) => m.kind === 'rest').map((m) => `${m.month}월`).join('·') || '없음'}`,
    `달마다의 월건: ${ms}`,
  ].join('\n');
}
export { ELEMENTS };
