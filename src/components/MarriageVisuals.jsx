// 결혼운 계산 그림 (2026-12-03 사용자 지시: 월하 아씨 결혼운도 궁합·신년운세처럼 장마다 계산 그림)
// 모두 여덟 글자와 그해·그달의 간지로 계산한 값 — 지어낸 수치 없음.
import { seunOf } from '../lib/saju.js';
import { BRANCH_INFO } from '../lib/iljoo.js';
import { GROUP_OF } from '../lib/storyLong.js';
import { aheadMonths, isClash } from '../lib/storyScripts.js';

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const HAP = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' }; // 육합
const SAMHAP = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
const SEAT = {
  self: { name: '나와 닮은 기운', line: '친구처럼 말이 통하는 사람과 편해요' },
  give: { name: '챙겨 주는 기운', line: '내가 돌볼 수 있는 사람과 정이 깊어져요' },
  wealth: { name: '꾸려 가는 기운', line: '생활력 있는 사람과 집이 안정돼요' },
  power: { name: '나를 다스리는 기운', line: '믿음직하고 어른스러운 사람에게 기대요' },
  mind: { name: '나를 채워 주는 기운', line: '말없이 알아주는 사람 곁에서 쉬어요' },
};
const loverGods = (chart) => (chart.input.gender === 'male' ? ['정재', '편재'] : ['정관', '편관']);
const Blur = ({ on, children }) => (
  <span className={on ? 'is-blur' : undefined} aria-hidden={on || undefined}>
    {children}
  </span>
);

// 1장 · 배우자 자리 프로필 — 태어난 날의 지지(일지) + 인연의 별·도화 개수 + 편하게 맞물리는 띠
export function SpouseSeat({ chart, f, open }) {
  const br = chart.pillars.day.branch;
  const info = BRANCH_INFO[br];
  const seat = SEAT[GROUP_OF[f.day.god]] || SEAT.self;
  const hap = HAP[br];
  const sam = (SAMHAP.find((g) => g.includes(br)) || []).filter((b) => b !== br);
  const clash = BRANCHES[(BRANCHES.indexOf(br) + 6) % 12];
  const lover = f.lover;
  const rows = [
    ['배우자 자리', `${br}(${info.animal}) — ${info.scene}`, false],
    ['그 자리의 기운', `${seat.name} · ${seat.line}`, false],
    ['인연의 별', lover === 0 ? '여덟 글자엔 없어요 — 운에서 들어올 때 또렷해져요' : `${lover}개 — ${lover >= 2 ? '인연이 들고 나는 일이 많아요' : '한 사람에게 오래 마음을 둬요'}`, false],
    ['사람을 끄는 글자(도화)', f.peach ? `${f.peach}개` : '없어요 — 두 번째 만남에서 마음을 얻어요', false],
    ['편하게 맞물리는 띠', `${BRANCH_INFO[hap].animal}띠 · ${sam.map((b) => BRANCH_INFO[b].animal).join('·')}띠`, true],
    ['자리가 흔들리는 띠', `${BRANCH_INFO[clash].animal}띠 — 끌림은 크지만 부딪힘도 커요`, true],
  ];
  return (
    <section className="nyv-scroll nyv-gwiin mrv-seat">
      <p className="nyv-paper-h">배우자 자리 프로필</p>
      <p className="mrv-seat-big" aria-hidden="true">
        {br}
      </p>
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
      <p className="nyv-paper-note">
        배우자 자리는 태어난 날의 아래 글자, 인연의 별은 {chart.input.gender === 'male' ? '남성에게 재성(정재·편재)' : '여성에게 관성(정관·편관)'}으로 보는 흔한 기준이에요. 띠는 합·충으로 본 결이지, 그 띠만 맞는다는 뜻은 아니에요.
      </p>
    </section>
  );
}

// 5장 · 앞으로 10년 결혼 흐름 — 그해에 인연의 별이 오는지(+2씩), 배우자 자리와 합(+2)·충(−2)
const Y_KIND = {
  up: { label: '인연', line: '관계가 한 걸음 나아가기 쉬운 해' },
  mid: { label: '다지기', line: '서두르지 않고 나를 정리하기 좋은 해' },
  down: { label: '흔들림', line: '마음이 흔들려 큰 결정은 천천히 할 해' },
};
export const marriageYears = (chart) => {
  const y0 = new Date().getFullYear() + 1;
  const lg = loverGods(chart);
  const br = chart.pillars.day.branch;
  return Array.from({ length: 10 }, (_, i) => {
    const s = seunOf(chart.dayMaster.stem, y0 + i);
    const yb = s.ganzhi[1];
    const pt = (lg.includes(s.stemGod) ? 2 : 0) + (lg.includes(s.branchGod) ? 2 : 0) + (HAP[br] === yb ? 2 : 0) - (isClash(br, yb) ? 2 : 0);
    const kind = pt >= 2 ? 'up' : pt < 0 ? 'down' : 'mid';
    return { ...s, pt, kind, why: [lg.includes(s.stemGod) || lg.includes(s.branchGod) ? '인연의 별이 들어와요' : '', HAP[br] === yb ? '배우자 자리와 합이 돼요' : '', isClash(br, yb) ? '배우자 자리와 부딪혀요' : ''].filter(Boolean).join(' · '), h: Math.max(18, Math.min(100, 46 + pt * 12)) };
  });
};
export function MarriageYears({ chart, open, onOpen }) {
  const ys = marriageYears(chart);
  const SHOW = open ? ys.length : 3;
  const keys = [ys.find((y) => y.kind === 'up'), ys.find((y) => y.kind === 'down')].filter(Boolean).sort((a, b) => a.year - b.year);
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">婚 · 결혼 이야기가 움직이는 해</p>
      <h3 className="lfv-sub">앞으로 10년 결혼 흐름</h3>
      <div className="lfv-bars" role="img" aria-label="앞으로 10년 결혼 흐름 막대">
        {ys.map((y, i) => (
          <div key={y.year} className={`lfv-col is-${y.kind}${i >= SHOW ? ' is-hidden' : ''}`}>
            {y.kind === 'up' && i < SHOW && <span className="lfv-tag">인연</span>}
            <i style={{ height: `${y.h}%` }} />
            <span className="lfv-yr">’{String(y.year).slice(2)}</span>
          </div>
        ))}
      </div>
      <p className="lfv-legend">
        <span className="is-up">인연</span>
        <span className="is-mid">다지기</span>
        <span className="is-down">흔들림</span>
      </p>
      {keys.length > 0 && (
        <>
          <h4 className="lfv-mini">꼭 기억해 둘 해</h4>
          <ul className="lfv-keys">
            {keys.map((y) => (
              <li key={y.year} className={open ? '' : 'is-blur'} aria-hidden={!open}>
                <p>
                  <b>{y.year}년</b>
                  <em className={`is-${y.kind}`}>{Y_KIND[y.kind].label}</em>
                  <span>{Y_KIND[y.kind].line}</span>
                </p>
                <small>
                  그해의 기운 {y.ko}({y.ganzhi}){y.why ? ` — ${y.why}` : ''}
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 7년 흐름 보기
        </button>
      )}
      <p className="lfv-note">그해 간지에 인연의 별이 있는지, 태어난 날 아래 글자(배우자 자리)와 합·충이 생기는지로 계산했어요. 결혼 시기를 장담하는 숫자는 아니에요.</p>
    </section>
  );
}

// 5장 · 앞으로 12달 — 맛보기 요약의 '결혼 이야기가 움직이기 쉬운 달'과 같은 계산(절기 달)
export function MarriageMonths({ f, open, onOpen }) {
  const good = ['정관', '편관', '정재', '편재'];
  const ms = aheadMonths(f).map((x) => {
    const g = good.includes(x.stemGod) || good.includes(x.branchGod);
    const c = isClash(x.branch, f.day.branch);
    const v = Math.max(8, Math.min(100, 50 + (good.includes(x.stemGod) ? 22 : 0) + (good.includes(x.branchGod) ? 22 : 0) - (c ? 34 : 0)));
    return { ...x, g, c, v };
  });
  if (!ms.length) return null;
  const SHOW = open ? 12 : 3;
  const W = 300;
  const H = 120;
  const x = (i) => 12 + (i * (W - 24)) / Math.max(1, ms.length - 1);
  const y = (v) => H - 8 - (v / 100) * (H - 26);
  const vis = ms.slice(0, SHOW);
  const pts = vis.map((m, i) => `${x(i)},${y(m.v)}`).join(' ');
  const best = ms.filter((m) => m.g && !m.c).slice(0, 2);
  const care = ms.filter((m) => m.c).slice(0, 1);
  return (
    <section className="nyv-love">
      <p className="lfv-eyebrow">月 · 앞으로 열두 달</p>
      <h3 className="lfv-sub">달마다의 결혼 흐름</h3>
      <svg className="nyv-line" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="앞으로 열두 달 결혼 흐름">
        <defs>
          <linearGradient id="mrv-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ring, #c46a7a)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--ring, #c46a7a)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ms.map((m, i) => (
          <line key={`${m.y}-${m.m}`} x1={x(i)} y1="8" x2={x(i)} y2={H - 8} className="nyv-grid" />
        ))}
        {vis.length > 1 && <polygon points={`${x(0)},${H - 8} ${pts} ${x(vis.length - 1)},${H - 8}`} fill="url(#mrv-area)" />}
        <polyline points={pts} className="nyv-pl" />
        {vis.map((m, i) => (
          <circle key={`${m.y}-${m.m}`} cx={x(i)} cy={y(m.v)} r="3" className="nyv-dot" />
        ))}
        {!open && <text x={(x(SHOW - 1) + x(ms.length - 1)) / 2} y={H / 2} textAnchor="middle" className="mrv-q">? ? ?</text>}
        {ms.map((m, i) => (
          <text key={`${m.y}-${m.m}`} x={x(i)} y={H + 12} textAnchor="middle" className="nyv-mon">
            {m.m}
          </text>
        ))}
      </svg>
      <ul className="lfv-keys">
        {best.map((m) => (
          <li key={`${m.y}-${m.m}`} className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{m.m}월</b>
              <em>관계가 나아가기 쉬운 달</em>
              <span>약속의 기운이 들어와요</span>
            </p>
          </li>
        ))}
        {care.map((m) => (
          <li key={`c${m.y}-${m.m}`} className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{m.m}월</b>
              <em className="is-down">큰 결정은 미룰 달</em>
              <span>배우자 자리가 흔들려 오해가 생기기 쉬워요</span>
            </p>
          </li>
        ))}
      </ul>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 아홉 달 보기
        </button>
      )}
      <p className="lfv-note">절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 그달 기운에 인연·약속의 별이 들어오는지, 배우자 자리와 부딪치는지로 계산했어요.</p>
    </section>
  );
}
