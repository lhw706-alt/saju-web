// 신년운세 장마다의 계산 그림 (2026-12-03 사용자 참고 이미지 — 그대로 따라 하지 않고 먹 바탕 + 청명 선생 색)
// 값은 모두 src/lib/newyearCalc.js (서버 풀이에도 같은 값이 들어감). 잠긴 동안은 일부만 보이고 나머지는 흐림.
import { monthFlowOf } from './PairVisuals.jsx';
import { hardMonths, yearGrade, areaScores, samjaeOf, wealthOf, WEALTH_KIND, loveMonths, gwiinOf, conditionMonths, GRADES, EASY_EL } from '../lib/newyearCalc.js';

const Blur = ({ on, children }) => (
  <span className={on ? 'is-blur' : undefined} aria-hidden={on || undefined}>
    {children}
  </span>
);

// 1장 · 지난해 버거웠던 때
export function HardMonths({ chart, year, open }) {
  const ms = hardMonths(chart, year);
  return (
    <section className="nyv-hard">
      <p className="nyv-lead">
        {String(year).slice(2)}년을 먼저 보니
        <br />
        <em>이때</em> 많이 버거우셨겠어요
      </p>
      <div className="nyv-hard-card">
        <span className="nyv-seal" aria-hidden="true">
          難
        </span>
        <p className="nyv-hard-h">{year}년, 마음이 무거웠던 때</p>
        <ol>
          {ms.map((m, i) => (
            <li key={m.month}>
              <b>
                <Blur on={!open && i > 0}>{m.month}</Blur>월
              </b>
              <span>{m.why}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="lfv-note">그해 달마다의 간지가 내 일간·태어난 날 글자와 부딪힌 정도로 계산했어요.</p>
    </section>
  );
}

// 2장 · 총운 등급 + 분야별 운 + 삼재
const Coins = ({ v }) => (
  <span className="nyv-coins" role="img" aria-label={`5점 만점에 ${v}점`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <i key={n} className={v >= n ? 'is-full' : v >= n - 0.5 ? 'is-half' : ''} />
    ))}
  </span>
);
const AREA_ICON = {
  money: 'M4 9h16v10H4zM4 9l3-4h10l3 4M12 12v4M10 14h4',
  love: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  work: 'M4 8h16v11H4zM9 8V6a1 1 0 011-1h4a1 1 0 011 1v2M4 13h16',
  study: 'M3 9l9-4 9 4-9 4zM7 11v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4',
  health: 'M12 20s-6-3.6-6-9V6l6-2 6 2v5c0 5.4-6 9-6 9zM9 12h6M12 9v6',
};
export function GradeView({ chart, year, who }) {
  const g = yearGrade(chart, year);
  const areas = areaScores(chart, year);
  const sj = samjaeOf(chart, year);
  return (
    <section className="nyv-grade">
      <p className="nyv-lead">
        {year}년 {who}의 총운은
        <br />
        <em>{g.grade}</em>이에요
      </p>
      <div className="nyv-moon" aria-hidden="true">
        <i />
        <b>{g.grade}</b>
        <small>
          {g.seun.ganzhi} · {g.seun.ko}년
        </small>
      </div>
      <p className="nyv-grade-line">{g.line}</p>
      <ul className="nyv-chips" aria-label="총운 등급 칸">
        {GRADES.map((x) => (
          <li key={x} className={x === g.grade ? 'is-on' : ''}>
            {x}
          </li>
        ))}
      </ul>
      <div className="nyv-scroll">
        <ul className="nyv-areas">
          {areas.map((a) => (
            <li key={a.key}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <path d={AREA_ICON[a.key]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <span>{a.name}</span>
              <Coins v={a.v} />
            </li>
          ))}
        </ul>
        <p className="nyv-samjae">
          {year}년 삼재 여부 <b className={sj.on ? 'is-on' : ''}>{sj.kind}</b>
        </p>
        <p className="nyv-samjae-sub">{sj.on ? `${sj.animal}띠의 ${sj.kind}예요. 겁낼 일은 아니고, 벌이기보다 정리하며 조심해서 가는 해예요.` : `${sj.animal}띠는 ${year}년 삼재에 들지 않아요.`}</p>
      </div>
      <p className="lfv-note">그해의 간지가 내 일간·태어난 날 글자와 어떤 사이인지로 계산했어요. 삼재는 태어난 해의 띠로 보는 전통 계산이에요.</p>
    </section>
  );
}

// 3장 · 재물 점수 게이지 + 버는·지키는·새는 해 + 3년 흐름
export function WealthGauge({ chart, year, open, onOpen }) {
  const w = wealthOf(chart, year);
  const ang = Math.PI * (1 - w.score / 100);
  const R = 92;
  const nx = 120 + Math.cos(ang) * (R - 20);
  const ny = 112 - Math.sin(ang) * (R - 20);
  const arc = (from, to) => {
    const a1 = Math.PI * (1 - from);
    const a2 = Math.PI * (1 - to);
    return `M${120 + Math.cos(a1) * R} ${112 - Math.sin(a1) * R} A${R} ${R} 0 0 1 ${120 + Math.cos(a2) * R} ${112 - Math.sin(a2) * R}`;
  };
  return (
    <section className="nyv-wealth">
      <p className="lfv-eyebrow">財運 · {year}년</p>
      <h3 className="lfv-sub">{year}년 재물운 리포트</h3>
      <svg className="nyv-gauge" viewBox="0 0 240 132" role="img" aria-label={`재물운 ${w.score}점`}>
        <path d={arc(0, 1)} className="nyv-gauge-bg" />
        <path d={arc(0, w.score / 100)} className="nyv-gauge-on" />
        {Array.from({ length: 21 }, (_, i) => {
          const a = Math.PI * (1 - i / 20);
          const r1 = R - 14;
          const r2 = R - (i % 5 === 0 ? 24 : 19);
          return <line key={i} x1={120 + Math.cos(a) * r1} y1={112 - Math.sin(a) * r1} x2={120 + Math.cos(a) * r2} y2={112 - Math.sin(a) * r2} className="nyv-tick" />;
        })}
        <line x1="120" y1="112" x2={nx} y2={ny} className="nyv-needle" />
        <circle cx="120" cy="112" r="6" className="nyv-hub" />
        <text x="16" y="128" className="nyv-gauge-end">0</text>
        <text x="224" y="128" className="nyv-gauge-end" textAnchor="end">100</text>
      </svg>
      <p className="nyv-score">
        {w.score}
        <small>점</small>
      </p>
      <ul className="nyv-kinds">
        {['earn', 'keep', 'leak'].map((k) => (
          <li key={k} className={k === w.kind ? 'is-on' : ''}>
            <i aria-hidden="true">{k === 'earn' ? '入' : k === 'keep' ? '守' : '漏'}</i>
            {WEALTH_KIND[k].name}
          </li>
        ))}
      </ul>
      <p className="nyv-kind-line">
        <b>올해는 {WEALTH_KIND[w.kind].name}예요.</b> {WEALTH_KIND[w.kind].line}
      </p>
      <div className="nyv-3y" role="img" aria-label="3년 재물 흐름">
        {w.years.map((y, i) => (
          <div key={y.year} className={!open && i > 0 ? 'is-hidden' : ''}>
            <span>{y.score}</span>
            <i style={{ height: `${y.score}%` }} />
            <small>{y.year}</small>
          </div>
        ))}
      </div>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          3년 재물 흐름 보기
        </button>
      )}
      <p className="lfv-note">그해의 간지에 들어온 돈의 기운(재성·식상)과 새는 기운(비겁)으로 계산한 점수예요. 다른 사람과 비교한 순위가 아니에요.</p>
    </section>
  );
}

// 6장 · 달마다의 연애 흐름 (선 그래프)
export function LoveLine({ chart, year, open, onOpen }) {
  const ms = loveMonths(chart, year);
  const W = 300;
  const H = 120;
  const x = (i) => 12 + (i * (W - 24)) / 11;
  const y = (v) => H - 8 - (v / 100) * (H - 26);
  const pts = ms.map((m, i) => `${x(i)},${y(m.v)}`).join(' ');
  const peak = ms.reduce((a, m, i) => (m.v > ms[a].v ? i : a), 0);
  const best = [...ms].sort((a, b) => b.v - a.v).slice(0, 2).sort((a, b) => a.month - b.month);
  const low = ms.filter((m) => m.clash);
  return (
    <section className="nyv-love">
      <p className="lfv-eyebrow">緣 · {year}년 연애</p>
      <h3 className="lfv-sub">달마다의 연애 흐름</h3>
      <svg className="nyv-line" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={`${year}년 달마다의 연애 흐름`}>
        <defs>
          <linearGradient id="nyv-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ring, #6f8fc0)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--ring, #6f8fc0)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ms.map((m, i) => (
          <line key={m.month} x1={x(i)} y1="8" x2={x(i)} y2={H - 8} className="nyv-grid" />
        ))}
        <polygon points={`${x(0)},${H - 8} ${pts} ${x(11)},${H - 8}`} fill="url(#nyv-area)" />
        <polyline points={pts} className="nyv-pl" />
        {ms.map((m, i) => (
          <circle key={m.month} cx={x(i)} cy={y(m.v)} r="3" className="nyv-dot" />
        ))}
        <path d={`M${x(peak)} ${y(ms[peak].v) - 6} c-3 -4 -9 -2 -6 3 l6 5 l6 -5 c3 -5 -3 -7 -6 -3z`} className="nyv-heart" transform="translate(0 -6)" />
        {ms.map((m, i) => (
          <text key={m.month} x={x(i)} y={H + 12} textAnchor="middle" className="nyv-mon">
            {m.month}
          </text>
        ))}
      </svg>
      <ul className="lfv-keys">
        {best.map((m) => (
          <li key={m.month} className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{m.month}월</b>
              <em>마음이 열리는 달</em>
              <span>{m.why}</span>
            </p>
          </li>
        ))}
        {low.slice(0, 1).map((m) => (
          <li key={`l${m.month}`} className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{m.month}월</b>
              <em className="is-down">말을 아낄 달</em>
              <span>마음자리가 흔들려 오해가 생기기 쉬워요</span>
            </p>
          </li>
        ))}
      </ul>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          연애가 열리는 달 보기
        </button>
      )}
      <p className="lfv-note">그달 기운에 인연의 별·도화가 들어오는지, 태어난 날 글자와 합·충이 생기는지로 계산했어요.</p>
    </section>
  );
}

// 7장 · 귀인 프로필 (근거 있는 것만 — 띠·기운·만나기 쉬운 곳·도움 받는 달)
export function GwiinView({ chart, year, open }) {
  const g = gwiinOf(chart, year);
  const rows = [
    ['귀인의 띠', `${g.animals.join('·')}띠`, false],
    ['귀인의 기운', `${EASY_EL[g.el]} 기운 — ${g.vibe}`, false],
    ['만나기 쉬운 곳', g.place, true],
    ['도움 받기 쉬운 달', g.months.length ? g.months.map((m) => `${m}월`).join(' · ') : '고르게', true],
  ];
  return (
    <section className="nyv-scroll nyv-gwiin">
      <p className="nyv-paper-h">귀인 프로필</p>
      <dl>
        {rows.map(([k, v, lock]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>
              <Blur on={!open && lock}>{v}</Blur>
            </dd>
          </div>
        ))}
      </dl>
      <p className="nyv-paper-note">귀인의 띠는 일간으로 보는 전통 귀인(천을귀인) 계산이에요. 그 띠의 사람만 귀인이라는 뜻은 아니에요.</p>
    </section>
  );
}

// 8장 · 컨디션 달력 (병 이름·몸 부위 없이)
const COND = { care: '무리 주의', rest: '쉼이 필요', good: '회복이 빠른', mid: '보통' };
export function ConditionView({ chart, year, open }) {
  const ms = conditionMonths(chart, year);
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">康 · {year}년 컨디션</p>
      <h3 className="lfv-sub">열두 달 컨디션 달력</h3>
      <ul className="nyv-cond">
        {ms.map((m, i) => (
          <li key={m.month} className={`is-${m.kind}${!open && i >= 4 ? ' is-hidden' : ''}`}>
            <b>{m.month}월</b>
            <span>{COND[m.kind]}</span>
          </li>
        ))}
      </ul>
      <p className="lfv-legend">
        <span className="is-care">무리 주의</span>
        <span className="is-rest">쉼이 필요</span>
        <span className="is-good">회복이 빠른</span>
      </p>
      <p className="lfv-note">의학적 진단이 아니라, 그달 기운이 태어난 날 글자를 흔드는지로 본 생활 리듬이에요.</p>
    </section>
  );
}

// 요약 상자 (SummaryBox groups)
export function newyearSummary2(chart, year) {
  const g = yearGrade(chart, year);
  const sj = samjaeOf(chart, year);
  const w = wealthOf(chart, year);
  const lm = loveMonths(chart, year);
  const gw = gwiinOf(chart, year);
  const top = [...lm].sort((a, b) => b.v - a.v).slice(0, 2).sort((a, b) => a.month - b.month);
  return [
    { h: `${year}년 총운`, items: [`${g.seun.ganzhi}(${g.seun.ko})년 — ${g.grade}, ${g.line}`, `삼재: ${sj.kind}`], lock: { label: '분야별로 가장 좋은 운', value: [...areaScores(chart, year)].sort((a, b) => b.v - a.v)[0].name } },
    { h: '돈과 마음', items: [`재물 ${w.score}점 · ${WEALTH_KIND[w.kind].name}`], lock: { label: '마음이 열리는 달', value: top.map((m) => `${m.month}월`).join(' · ') } },
    { h: '사람', items: [`귀인의 띠: ${gw.animals.join('·')}띠`], lock: { label: '도움 받기 쉬운 달', value: gw.months.map((m) => `${m}월`).join(' · ') || '고르게' } },
  ];
}

// 맛보기 끝 '풀이 책 미리 보기' (BookPreview) — 장마다 보이는 한 줄 + 흐린 실제 계산값 문장
export function newyearPreview(chart, year, who) {
  const a = Object.fromEntries(areaScores(chart, year).map((x) => [x.key, x.v]));
  const w = wealthOf(chart, year);
  const lm = loveMonths(chart, year);
  const top = [...lm].sort((x, y) => y.v - x.v).slice(0, 2).sort((x, y) => x.month - y.month).map((m) => `${m.month}월`);
  const gw = gwiinOf(chart, year);
  const cm = conditionMonths(chart, year);
  const ms = monthFlowOf(chart, year);
  const up = ms.filter((m) => m.kind === 'up').map((m) => `${m.month}월`);
  const down = ms.filter((m) => m.kind === 'down').map((m) => `${m.month}월`);
  const g = yearGrade(chart, year);
  const care = cm.filter((m) => m.kind !== 'mid' && m.kind !== 'good').map((m) => `${m.month}월`);
  const mo = (list, none) => (list.length ? list.join('·') : none);
  return {
    chapters: [
      { h: '3장. 재물운', line: `${who}의 ${year}년 재물 점수는 ${w.score}점, ${WEALTH_KIND[w.kind].name}예요.`, hidden: `${WEALTH_KIND[w.kind].line} 3년을 이어 보면 ${w.years.map((y) => `${y.year}년 ${y.score}점`).join(', ')}이라, 돈을 크게 움직일 해와 지켜야 할 해가 갈려요.`, n: 5 },
      { h: '4장. 직업운', line: `일·명예운은 5점 중 ${a.work}점이에요.`, hidden: `일이 풀리는 달은 ${mo(up, '고르게 이어지고')}, 숨을 고를 달은 ${mo(down, '따로 없어요')}. 자리를 옮기거나 새로 시작할지 이 흐름에 맞춰 짚어 드려요.`, n: 5 },
      { h: '5장. 합격운과 당첨운', line: `학업·계약운은 5점 중 ${a.study}점이에요.`, hidden: `시험·응모·계약은 ${mo(up, '고른 달')}에 힘을 받아요. 실력으로 붙는 쪽인지 때를 타는 쪽인지도 여덟 글자로 갈려요.`, n: 5 },
      { h: '6장. 연애운', line: `연애운은 5점 중 ${a.love}점, 마음이 열리는 달이 따로 있어요.`, hidden: `${year}년 마음이 열리는 달은 ${top.join('·')}이에요. 이때 다가오는 인연의 모습과, 피하면 좋은 인연의 신호를 같이 짚어 드려요.`, n: 5 },
      { h: '7장. 가족과 귀인', line: `${year}년 ${who}을 도울 귀인은 ${EASY_EL[gw.el]} 기운의 사람이에요.`, hidden: `${gw.vibe}이고, ${gw.place}에서 만나기 쉬워요. 도움 받기 쉬운 달은 ${mo(gw.months.map((m) => `${m}월`), '한 해 고르게')}이에요.`, n: 5 },
      { h: '8장. 건강과 컨디션', line: `건강운은 5점 중 ${a.health}점이에요.`, hidden: `컨디션을 아껴 써야 할 달은 ${mo(care, '따로 없고')}예요. 무리하기 쉬운 습관과 나에게 맞는 쉬는 법을 짚어 드려요.`, n: 3 },
      { h: '9장. 분기별 운세', line: `열두 달 중 힘 받는 달이 ${up.length}개, 쉬어 갈 달이 ${down.length}개예요.`, hidden: `힘 받는 달은 ${mo(up, '없고')}, 쉬어 갈 달은 ${mo(down, '없어요')}. 분기마다 힘을 쓸 일과 조심할 일을 나눠 드려요.`, n: 6 },
      { h: '10장. 길흉육조', line: `${year}년은 ${g.grade} — ${g.line}예요.`, hidden: `올해 찾아올 좋은 일 세 가지와 조심할 일 세 가지, 복을 부르는 작은 습관, 그리고 마음에 품은 질문에 대한 답까지 청명 선생이 적어 드려요.`, n: 4 },
    ],
    after: ['언제 달리고 언제 쉬어야 할지, 열두 달이 달력처럼 손에 잡혀요.', '돈이 새는 곳과 들어오는 때를 알고 한 해 쓸 돈을 미리 정할 수 있어요.', '도와줄 사람과 거리를 둘 사람을 미리 알아볼 수 있어요.', 'PDF 책으로 저장해 두고 새해 내내 다시 꺼내 볼 수 있어요.'],
  };
}
