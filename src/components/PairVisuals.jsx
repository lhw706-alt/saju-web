// 사주 궁합·신년운세 그림 구역 (2026-12-03 사용자 지시 — 평생 사주와 같은 방식: 장마다 그림 구역 + 잠긴 장)
// 모두 여덟 글자 계산값으로만 그림 (지어낸 숫자 없음, 풀이 비용 0원). 쓰는 모양(.lfv-*)은 LifeVisuals 와 같음.
import { ELEMENTS, ELEMENT_HANJA, STEM_ELEMENT, seunOf, monthsOf } from '../lib/saju.js';
import { GROUPS, LEVEL } from './LifeVisuals.jsx';

const EASY = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
const EL_COLOR = { wood: '#6fa58c', fire: '#d07a6a', earth: '#c9a24c', metal: '#b9bcc4', water: '#6f8fc0' };
const GROUP_OF = { 비견: 'self', 겁재: 'self', 식신: 'give', 상관: 'give', 편재: 'wealth', 정재: 'wealth', 편관: 'power', 정관: 'power', 편인: 'mind', 정인: 'mind' };
const gcount = (chart, x) => x.gods.reduce((s, k) => s + ((chart.gods || {})[k] || 0), 0);

// ── 사주 궁합 ──

// 다섯 기운을 두 사람 나란히
export function PairElements({ a, b, nameA, nameB }) {
  const max = Math.max(4, ...ELEMENTS.flatMap((e) => [a.elements[e], b.elements[e]]));
  const fill = ELEMENTS.filter((e) => a.elements[e] === 0 && b.elements[e] > 0).concat(ELEMENTS.filter((e) => b.elements[e] === 0 && a.elements[e] > 0));
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">五行 · 두 사람의 다섯 기운</p>
      <h3 className="lfv-sub">서로 무엇을 채워 줄까</h3>
      <p className="lfv-pair-key">
        <span className="is-a">{nameA}</span>
        <span className="is-b">{nameB}</span>
      </p>
      <ul className="lfv-pair">
        {ELEMENTS.map((e) => (
          <li key={e} style={{ '--c': EL_COLOR[e] }}>
            <span className="lfv-medal is-sm">{ELEMENT_HANJA[e]}</span>
            <div>
              <span className="lfv-bar is-a">
                <i style={{ width: `${Math.max(4, (a.elements[e] / max) * 100)}%` }} />
              </span>
              <span className="lfv-bar is-b">
                <i style={{ width: `${Math.max(4, (b.elements[e] / max) * 100)}%` }} />
              </span>
            </div>
            <em>
              {a.elements[e]} · {b.elements[e]}
            </em>
          </li>
        ))}
      </ul>
      <p className="lfv-gline is-center">
        {fill.length
          ? `한 사람에게 비어 있는 ${[...new Set(fill)].map((e) => EASY[e]).join('·')} 기운을 다른 사람이 갖고 있어요. 곁에 있으면 서로의 빈자리가 채워지는 사이예요.`
          : '두 사람의 기운이 비슷하게 퍼져 있어요. 말이 잘 통하는 대신, 같은 곳에서 함께 막히기도 해요.'}
      </p>
    </section>
  );
}

// 성향 다섯 가지를 두 사람 나란히
export function PairGods({ a, b, nameA, nameB }) {
  return (
    <section className="lfv-gods">
      <p className="lfv-eyebrow">十星 · 두 사람의 성향</p>
      <h3 className="lfv-sub">닮은 곳과 다른 곳</h3>
      <p className="lfv-pair-key">
        <span className="is-a">{nameA}</span>
        <span className="is-b">{nameB}</span>
      </p>
      <ul>
        {GROUPS.map((x) => {
          const na = gcount(a, x);
          const nb = gcount(b, x);
          return (
            <li key={x.key} style={{ '--c': x.color }}>
              <span className="lfv-medal">{x.hanja}</span>
              <div>
                <p className="lfv-gname">
                  <b>{x.name}</b>
                  <small>{x.sub}</small>
                  <em>
                    {LEVEL[Math.min(na, 3)]} · {LEVEL[Math.min(nb, 3)]}
                  </em>
                </p>
                <span className="lfv-bar is-a">
                  <i style={{ width: `${Math.max(6, (Math.min(na, 4) / 4) * 100)}%` }} />
                </span>
                <span className="lfv-bar is-b">
                  <i style={{ width: `${Math.max(6, (Math.min(nb, 4) / 4) * 100)}%` }} />
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// 태어난 날 글자끼리의 관계 (천간합·오행 생극, 지지 육합·충)
const STEM_HAP = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
const BR_HAP = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const BR_CHUNG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const GEN = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const pairIn = (list, x, y) => list.some((p) => p === x + y || p === y + x);
export function DayBond({ a, b, nameA, nameB }) {
  const { sa, sb, ba, bb, stem, branch } = bondOf(a, b, nameA, nameB);
  return <DayBondView sa={sa} sb={sb} ba={ba} bb={bb} stem={stem} branch={branch} nameA={nameA} nameB={nameB} />;
}
export function bondOf(a, b, nameA, nameB) {
  const sa = a.pillars.day.stem;
  const sb = b.pillars.day.stem;
  const ba = a.pillars.day.branch;
  const bb = b.pillars.day.branch;
  const ea = STEM_ELEMENT[sa];
  const eb = STEM_ELEMENT[sb];
  const stem = pairIn(STEM_HAP, sa, sb)
    ? { tag: '합', line: '서로를 끌어당기는 짝이에요. 처음부터 낯설지 않은 사이예요.' }
    : ea === eb
      ? { tag: '같은 기운', line: '같은 기운끼리라 생각이 잘 통하고, 그만큼 고집도 부딪혀요.' }
      : GEN[ea] === eb
        ? { tag: `${nameA} → ${nameB}`, line: `${nameA}님이 ${nameB}님을 북돋아 주는 흐름이에요.` }
        : GEN[eb] === ea
          ? { tag: `${nameB} → ${nameA}`, line: `${nameB}님이 ${nameA}님을 북돋아 주는 흐름이에요.` }
          : { tag: '다듬는 사이', line: '한 사람이 다른 사람을 다듬어 주는 사이라, 자극이 되면서도 가끔 날이 서요.' };
  const branch = pairIn(BR_HAP, ba, bb)
    ? { tag: '합', line: '생활 속 리듬이 맞물려서 함께 있으면 편해요.' }
    : pairIn(BR_CHUNG, ba, bb)
      ? { tag: '충', line: '생활 리듬이 정반대라, 서로 다른 점을 배우되 부딪히는 날도 있어요.' }
      : ba === bb
        ? { tag: '같은 글자', line: '생활하는 방식이 닮아서 말하지 않아도 아는 게 많아요.' }
        : { tag: '무난', line: '크게 끌리지도 부딪히지도 않는 생활 리듬이에요. 맞춰 가는 만큼 가까워져요.' };
  return { sa, sb, ba, bb, stem, branch };
}
function DayBondView({ sa, sb, ba, bb, stem, branch, nameA, nameB }) {
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">日柱 · 태어난 날 글자끼리</p>
      <h3 className="lfv-sub">두 사람이 만나는 결</h3>
      <div className="lfv-bond">
        <div>
          <b>{sa}{ba}</b>
          <small>{nameA}</small>
        </div>
        <span>⟷</span>
        <div>
          <b>{sb}{bb}</b>
          <small>{nameB}</small>
        </div>
      </div>
      <ul className="lfv-keys">
        <li>
          <p>
            <b className="is-sm">마음의 결</b>
            <em>{stem.tag}</em>
          </p>
          <small className="is-line">{stem.line}</small>
        </li>
        <li>
          <p>
            <b className="is-sm">생활의 결</b>
            <em>{branch.tag}</em>
          </p>
          <small className="is-line">{branch.line}</small>
        </li>
      </ul>
    </section>
  );
}

// 앞으로 10년, 두 사람 함께 — 그해 기운이 두 사람 모두에게 어떤 해인지
const Y_PT = { 편재: 1, 정재: 2, 식신: 2, 상관: 0, 정관: 2, 편관: -1, 정인: 2, 편인: 0, 비견: 0, 겁재: -2 };
const ypt = (s) => (Y_PT[s.stemGod] || 0) + (Y_PT[s.branchGod] || 0);
export const pairYearsOf = (a, b) => {
  const y0 = new Date().getFullYear() + 1;
  return Array.from({ length: 10 }, (_, i) => {
    const sa = seunOf(a.dayMaster.stem, y0 + i);
    const sb = seunOf(b.dayMaster.stem, y0 + i);
    const pt = ypt(sa) + ypt(sb);
    return { year: y0 + i, ganzhi: sa.ganzhi, ko: sa.ko, pt, kind: pt >= 4 ? 'up' : pt <= 0 ? 'down' : 'mid', h: Math.max(16, Math.min(100, 40 + pt * 8)) };
  });
};
export function PairYears({ a, b, open, onOpen }) {
  const ys = pairYearsOf(a, b);
  const SHOW = open ? 10 : 3;
  const best = [...ys].sort((x, y) => y.pt - x.pt)[0];
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">時 · 두 사람의 앞으로 10년</p>
      <h3 className="lfv-sub">함께 움직이기 좋은 해</h3>
      <div className="lfv-bars" role="img" aria-label="두 사람의 앞으로 10년 흐름 막대">
        {ys.map((y, i) => (
          <div key={y.year} className={`lfv-col is-${y.kind}${i >= SHOW ? ' is-hidden' : ''}`}>
            <i style={{ height: `${y.h}%` }} />
            <span className="lfv-yr">’{String(y.year).slice(2)}</span>
          </div>
        ))}
      </div>
      <p className="lfv-legend">
        <span className="is-up">함께 힘 받는 해</span>
        <span className="is-mid">보통</span>
        <span className="is-down">서로 챙길 해</span>
      </p>
      <ul className="lfv-keys">
        <li className={open ? '' : 'is-blur'} aria-hidden={!open}>
          <p>
            <b>{best.year}년</b>
            <em>가장 좋은 해</em>
            <span>큰일을 함께 정하기 좋은 때</span>
          </p>
          <small>
            그해의 기운 {best.ko}({best.ganzhi})
          </small>
        </li>
      </ul>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 7년 보기
        </button>
      )}
      <p className="lfv-note">그해의 간지가 두 사람의 일간과 각각 어떤 사이인지 더해서 계산했어요.</p>
    </section>
  );
}

// ── 신년운세 ──

const YEAR_LINE = {
  self: { name: '나다움', line: '내 힘으로 밀고 나가는 해예요. 혼자 결정할 일이 많아져요.' },
  give: { name: '표현', line: '드러내고 펼치는 해예요. 말과 솜씨가 기회를 불러요.' },
  wealth: { name: '현실 감각', line: '돈과 실속이 크게 움직이는 해예요. 들어오는 만큼 나가는 길도 살펴야 해요.' },
  power: { name: '책임감', line: '자리와 책임이 커지는 해예요. 인정받는 만큼 어깨도 무거워져요.' },
  mind: { name: '생각', line: '배우고 채우는 해예요. 서두르기보다 실력을 쌓을 때예요.' },
};
export function YearCard({ chart, year }) {
  const s = seunOf(chart.dayMaster.stem, year);
  const g1 = GROUP_OF[s.stemGod];
  const g2 = GROUP_OF[s.branchGod];
  return (
    <section className="lfv-hero is-year">
      <p className="lfv-eyebrow">歲運 · {year}년의 기운</p>
      <h2 className="lfv-brush">
        {s.ganzhi} · {s.ko}년
      </h2>
      <p className="lfv-hero-intro">
        나에게 {year}년은 <b>{YEAR_LINE[g1].name}</b>
        {g2 !== g1 && (
          <>
            과 <b>{YEAR_LINE[g2].name}</b>
          </>
        )}
        의 해예요.
      </p>
      <p className="lfv-rare">
        {YEAR_LINE[g1].line}
        {g2 !== g1 && (
          <>
            <br />
            {YEAR_LINE[g2].line}
          </>
        )}
      </p>
    </section>
  );
}

// 열두 달 흐름 (월건이 내 일간과 어떤 사이인지)
const M_PT = Y_PT;
export const monthFlowOf = (chart, year) =>
  monthsOf(chart.dayMaster.stem, year).map((m) => {
    const pt = (M_PT[m.stemGod] || 0) + (M_PT[m.branchGod] || 0);
    return { ...m, pt, kind: pt >= 3 ? 'up' : pt <= 0 ? 'down' : 'mid', h: Math.max(16, Math.min(100, 40 + pt * 12)) };
  });
export function MonthsFlow({ chart, year, open, onOpen }) {
  const ms = monthFlowOf(chart, year);
  const SHOW = open ? 12 : 3;
  const best = ms.filter((m) => m.kind === 'up').slice(0, 3);
  const care = ms.filter((m) => m.kind === 'down').slice(0, 3);
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">月運 · {year}년 열두 달</p>
      <h3 className="lfv-sub">달마다의 흐름</h3>
      <div className="lfv-bars is-12" role="img" aria-label={`${year}년 달마다의 흐름 막대`}>
        {ms.map((m, i) => (
          <div key={m.month} className={`lfv-col is-${m.kind}${i >= SHOW ? ' is-hidden' : ''}`}>
            <i style={{ height: `${m.h}%` }} />
            <span className="lfv-yr">{m.month}월</span>
          </div>
        ))}
      </div>
      <p className="lfv-legend">
        <span className="is-up">힘 받는 달</span>
        <span className="is-mid">보통</span>
        <span className="is-down">쉬어 갈 달</span>
      </p>
      <ul className="lfv-keys">
        {best.length > 0 && (
          <li className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{best.map((m) => `${m.month}월`).join(' · ')}</b>
              <em>힘 받는 달</em>
            </p>
          </li>
        )}
        {care.length > 0 && (
          <li className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{care.map((m) => `${m.month}월`).join(' · ')}</b>
              <em className="is-down">쉬어 갈 달</em>
            </p>
          </li>
        )}
      </ul>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 9달 보기
        </button>
      )}
      <p className="lfv-note">그달의 간지가 내 일간과 어떤 사이인지로 계산했어요. 절기로 달이 바뀌어서 그달 초순(4~8일 무렵)부터예요.</p>
    </section>
  );
}

// 요약 상자용 (계산값)
export function matchSummary(a, b, nameA, nameB) {
  const bond = bondOf(a, b, nameA, nameB);
  const ys = pairYearsOf(a, b);
  const best = [...ys].sort((x, y) => y.pt - x.pt)[0];
  const care = ys.filter((y) => y.kind === 'down').map((y) => `${y.year}년`);
  const fillA = ELEMENTS.filter((e) => a.elements[e] === 0 && b.elements[e] > 0).map((e) => EASY[e]);
  const fillB = ELEMENTS.filter((e) => b.elements[e] === 0 && a.elements[e] > 0).map((e) => EASY[e]);
  return [
    { h: '두 사람의 바탕', items: [`${nameA}: ${a.dayMaster.ko}의 ${EASY[a.dayMaster.element]} 기운`, `${nameB}: ${b.dayMaster.ko}의 ${EASY[b.dayMaster.element]} 기운`], lock: { label: '서로 채워 주는 기운', value: fillA.length || fillB.length ? `${fillA.length ? `${nameB}님이 ${nameA}님에게 ${fillA.join('·')}` : ''}${fillA.length && fillB.length ? ' · ' : ''}${fillB.length ? `${nameA}님이 ${nameB}님에게 ${fillB.join('·')}` : ''}` : '채워 주기보다 같은 기운을 나누는 사이예요.' } },
    { h: '만나는 결', items: [`마음의 결: ${bond.stem.tag}`], lock: { label: '생활의 결', value: `${bond.branch.tag} — ${bond.branch.line}` } },
    { h: '함께할 때', items: ['앞으로 10년 두 사람의 흐름을 계산했어요.'], lock: { label: '가장 좋은 해 · 서로 챙길 해', value: `${best.year}년 / ${care.slice(0, 2).join('·') || '없음'}` } },
  ];
}
export function newyearSummary(chart, year) {
  const s = seunOf(chart.dayMaster.stem, year);
  const g = GROUP_OF[s.stemGod];
  const ms = monthFlowOf(chart, year);
  const up = ms.filter((m) => m.kind === 'up').map((m) => `${m.month}월`);
  const down = ms.filter((m) => m.kind === 'down').map((m) => `${m.month}월`);
  return [
    { h: `${year}년의 기운`, items: [`${s.ganzhi}(${s.ko})년 — 나에게는 ${YEAR_LINE[g].name}의 해`, YEAR_LINE[g].line], lock: { label: '힘 받는 달', value: up.join('·') || '고르게 흐르는 해' } },
    { h: '조심할 것', items: ['쉬어 갈 달에는 큰 결정을 미루는 게 좋아요.'], lock: { label: '쉬어 갈 달', value: down.join('·') || '크게 쉬어 갈 달은 없어요' } },
  ];
}
