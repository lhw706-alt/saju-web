// 평생 사주 화면의 그림 구역 (2026-12-03 사용자 지시 — 참고 이미지처럼 섹션을 나누고 디자인을 심되 그대로 따라 하지 않기)
// 모두 여덟 글자 계산값으로만 그림 (풀이 비용 0원, 지어낸 숫자 없음). 글 풀이는 LifeReport 가 넣음.
// · 성향 머리(일주 별명 + 소개 + 60가지 중 하나)  · 성향 다섯 가지 막대(십성 무리별 개수)
// · 장 머리(제N장 · 풀이 목록 · 천둥도사 한마디)  · 잠긴 장 상자  · 10년 재물 흐름  · 10년 몸 컨디션 흐름
import { ELEMENT_KO, seunOf, STEMS, BRANCHES } from '../lib/saju.js';
import { myName } from '../lib/callName.js';
import { iljooInfo, STEM_INFO, BRANCH_INFO } from '../lib/iljoo.js';
import { useEffect, useRef, useState, Fragment } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router-dom';
import { portraitSrc } from '../lib/dosas.js';
import DosaFace from './DosaFace.jsx';
import RefundNote from './RefundNote.jsx';
import PriceOffer, { PriceInline } from './PriceOffer.jsx';
import { trackEvent } from '../lib/analytics.js';
import { setPaySummary } from '../lib/pay.js';
import { useGuestPay } from './PayButton.jsx';
import { useBookTheme, BookCoverArt } from './StoryBook.jsx';

// ── 장 구성 (topics.js REPORT_PARTS 의 ### 제목과 같은 순서) ──
export const CHAPTERS = {
  s1: { no: 1, title: '타고난 사주와 기본 성향', items: ['사주팔자의 구성', '오행의 균형', '음양의 구성', '일간으로 본 기질', '십성으로 본 재능과 사회성', '용신과 희신'], say: '바탕부터 보자. 나머지 장은 모두 여기서 갈라져 나온다.' },
  s2: { no: 2, title: '재물운', items: ['타고난 재물복', '돈을 버는 방식', '사업운과 직장운', '재산을 모으는 성향', '소비와 지출 습관', '재물운이 강해지는 시기'], say: '돈이 들어오는 길과 새는 구멍, 둘 다 짚어 주마.' },
  s3: { no: 3, title: '직업운', items: ['타고난 직업 적성', '조직형인가 독립형인가', '사업가와 직장인 중 어울리는 길', '일에서의 강점과 약점', '이직과 커리어 변화의 흐름', '일에서 주목할 시기'], say: '어떤 자리에 앉아야 네가 가장 빛나는지 보자.' },
  s4: { no: 4, title: '연애운과 결혼운', items: ['타고난 연애 성향', '끌리는 배우자 유형', '연애에서의 장점과 단점', '결혼에 대한 생각', '배우자복', '결혼생활에서 신경 쓸 점'], say: '누구에게 끌리고, 누구와 오래 가는지는 따로 있다.' },
  s5: { no: 5, title: '건강운', items: ['오행으로 본 몸의 균형', '타고난 체력과 생활 습관', '스트레스를 다루는 방식', '건강관리에 신경 쓸 시기'], say: '몸은 기운을 담는 그릇이다. 어디를 아껴 써야 하는지 보자.' },
  s6: { no: 6, title: '가족운과 대인관계', items: ['부모와의 관계', '형제자매와의 관계', '자녀운', '주변 사람과의 관계', '귀인운', '관계에서의 강점과 주의점'], say: '곁의 사람은 힘이 되기도, 짐이 되기도 하지.' },
  s7: { no: 7, title: '인생의 전반적인 흐름', items: ['초년운', '중년운', '말년운', '인생의 주요 전환점', '운이 오르는 시기와 조심할 시기'], say: '십 년마다 바람이 바뀐다. 언제 돛을 올릴지 보자.' },
};

// 잠긴 장 상자에 넣는 '궁금해지는 물음' (장 목차와 겹치지 않게)
const HOOKS = {"s2":["타고난 재물 그릇은 얼마나 클까?","나도 모르게 돈이 새는 습관","돈이 붙는 나만의 버는 방식","재물이 크게 움직이는 나이"],"s3":["회사에 맞는 사람일까, 내 일을 할 사람일까?","오래 버티는 자리와 금방 지치는 자리","일에서 자꾸 반복하는 실수","자리를 옮기기 좋은 때"],"s4":["상대가 먼저 알아보는 나의 매력","연애를 어긋나게 하는 내 버릇","오래 함께 갈 사람의 결","결혼 이야기가 무르익기 쉬운 때"],"s5":["내 몸에서 먼저 챙겨야 할 곳","스트레스가 쌓이면 나타나는 신호","나에게 맞는 쉬는 법","무리하지 말아야 할 해"],"s6":["부모님과 나 사이의 거리","나를 끌어 주는 귀인의 모습","멀리해야 할 사람의 신호","관계에서 내가 자주 지치는 이유"],"s7":["지금까지 걸어온 흐름의 의미","지금 서 있는 10년은 어떤 때일까","인생이 크게 바뀌는 전환점","운이 오를 때 꼭 잡아야 할 것"]};

export function ChapterHead({ k }) {
  return <ChapterCard {...CHAPTERS[k]} />;
}
// 공용 장 머리 (사주 궁합·신년운세도 씀 — 2026-12-03)
export function ChapterCard({ no, title, items, say, dosa = 'cheondung', label }) {
  const c = { no, title, items, say };
  return (
    <header className="lfv-ch">
      <span className="lfv-ch-no">{label || `제 ${c.no}장`}</span>
      <h2>{c.title}</h2>
      <ol>
        {c.items.map((x, i) => (
          <li key={x}>
            <b>풀이 {i + 1}</b>
            {x}
          </li>
        ))}
      </ol>
      <div className="lfv-say">
        <DosaFace id={dosa} size="sm" />
        <p>{c.say}</p>
      </div>
    </header>
  );
}

// 잠긴 장: 자물쇠 + 이 장에서 풀어 드리는 것 + 전체 보기
export function LockBox({ k, onOpen }) {
  const c = CHAPTERS[k];
  return <LockCard hooks={HOOKS[k] || c.items} label={`${c.title} 펼쳐 보기`} onOpen={onOpen} />;
}
export function LockCard({ hooks, label, onOpen }) {
  return (
    <div className="lfv-lock">
      <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
        <rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="15.2" r="1.5" fill="#0d0c0b" />
      </svg>
      <p className="lfv-lock-title">이런 이야기를 더 풀어 드려요</p>
      <ul>
        {hooks.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <button type="button" onClick={onOpen}>
        {label}
      </button>
    </div>
  );
}

// ── 성향 머리: 일주 별명 ──
// 2026-12-05 사용자 지시: 한 번에 글이 너무 많고 어려운 말(天性·일주·바탕)이 많음 → 덩어리로 나눈 카드.
// 같은 날 2차: 디자인 시스템(먹 바탕·금빛·조선신명조 제목)에 맞춰 왼쪽 정렬·카드 안 칸 나누기, 1.7% 는 60칸 점 그림.
const EL_TONE = { wood: '#7fd6a2', fire: '#f0906a', earth: '#e2bf72', metal: '#d8e0f0', water: '#7fb0f0' };
export function TypeHero({ chart, who }) {
  const gz = chart.pillars.day.stem + chart.pillars.day.branch;
  const info = iljooInfo(gz);
  const st = STEM_INFO[gz[0]];
  const br = BRANCH_INFO[gz[1]];
  const idx = (STEMS.indexOf(gz[0]) * 6 + Math.floor(BRANCHES.indexOf(gz[1]) / 2)) % 60; // 60칸 중 내 자리 (모양만)
  return (
    <section className="lfv-type" style={{ '--tone': EL_TONE[st.el] || '#d9b86a' }}>
      <header className="lfv-type-head">
        <span className="lfv-type-eyebrow">{who}의 타고난 모습</span>
        <h2 className="lfv-type-title">{info.nickname}</h2>
        <p className="lfv-type-desc">{st.desc}</p>
      </header>
      <dl className="lfv-type-list">
        <div>
          <dt>타고난 성품</dt>
          <dd><b className="is-tone">{st.image}</b></dd>
        </div>
        <div>
          <dt>태어난 날의 기운</dt>
          <dd><b>{br.animal}</b> · {br.trait}</dd>
        </div>
        <div className="is-good">
          <dt>잘하는 것</dt>
          <dd>{st.good}</dd>
        </div>
        <div className="is-care">
          <dt>조심할 것</dt>
          <dd>{st.care}</dd>
        </div>
      </dl>
      <div className="lfv-type-rare">
        <div className="lfv-type-dots" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => <i key={i} className={i === idx ? 'is-me' : ''} />)}
        </div>
        <p>
          <b>1.7%</b>
          <span>태어난 날의 결 60가지 중 {who}의 결은 하나뿐이에요.</span>
        </p>
      </div>
    </section>
  );
}

// ── 성향 다섯 가지 (십성 무리별 개수 — 천간 + 지지 본기, 일간 제외) ──
export const GROUPS = [
  { key: 'self', hanja: '比', name: '나다움', sub: '주체성 · 자기 기준', gods: ['비견', '겁재'], color: '#6fa58c',
    lines: ['남의 말에 쉽게 흔들릴 수 있어 내 기준을 먼저 세워 두면 좋아요.', '필요할 땐 내 목소리를 내지만 크게 고집하진 않아요.', '내 생각을 지키면서도 남과 손발을 맞출 줄 알아요.', '내 방식이 분명해서 맡기기보다 직접 하는 쪽이 편해요.'] },
  { key: 'give', hanja: '食', name: '표현', sub: '말솜씨 · 재능', gods: ['식신', '상관'], color: '#d07a6a',
    lines: ['생각을 말로 꺼내기보다 속으로 정리하는 편이에요.', '꼭 필요할 때만 솜씨를 꺼내는 편이에요.', '말과 손재주로 사람을 즐겁게 할 줄 알아요.', '하고 싶은 말과 생각이 넘쳐서 드러낼 곳이 있어야 숨통이 트여요.'] },
  { key: 'wealth', hanja: '財', name: '현실 감각', sub: '돈 · 실속', gods: ['편재', '정재'], color: '#c9a24c',
    lines: ['돈보다 의미를 먼저 보는 편이라 계산은 따로 챙겨야 해요.', '꼭 필요한 곳엔 쓰고 나머지는 무던한 편이에요.', '숫자와 실속을 놓치지 않는 눈이 있어요.', '기회를 보는 눈이 빨라 벌이도 씀씀이도 큰 편이에요.'] },
  { key: 'power', hanja: '官', name: '책임감', sub: '약속 · 명예', gods: ['편관', '정관'], color: '#7f94b8',
    lines: ['정해진 틀보다 스스로 정한 규칙이 더 잘 맞아요.', '맡은 일은 끝까지 해내는 책임감이 있어요.', '약속과 체면을 소중히 여겨서 믿음을 얻어요.', '기대와 책임을 많이 짊어지는 편이라 내려놓는 연습이 필요해요.'] },
  { key: 'mind', hanja: '印', name: '생각', sub: '배움 · 깊이', gods: ['편인', '정인'], color: '#a184b8',
    lines: ['머리로 따지기보다 몸으로 부딪쳐 배우는 쪽이에요.', '필요한 건 빨리 익혀서 바로 써먹어요.', '한 번 더 생각하고 움직이는 신중함이 있어요.', '생각이 깊고 많아서 결정을 미루다 때를 놓치지 않게 조심해요.'] },
];
// 갈래마다 몇 글자인지(0·1·2·3+)를 말로만 — 개수·'없음' 은 쓰지 않음 (2026-12-05 사용자 지시: '0개 · 없음' 이 좀 그래 보임). 0개 = 지금은 조용한 '고요' (사용자 선택 5번)
export const LEVEL = ['고요', '잔잔', '선명', '짙음'];

export function GodsBoard({ chart }) {
  const g = chart.gods || {};
  const cnt = GROUPS.map((x) => x.gods.reduce((s, k) => s + (g[k] || 0), 0));
  const top = Math.max(1, ...cnt); // 막대 끝 = 이 사람의 가장 많은 갈래
  const ties = cnt.filter((n) => n === top).length; // 가장 많은 갈래가 셋 이상 같으면 '강점' 표시 안 함(한두 가지만 돋보이게)
  return (
    <section className="lfv-gods">
      <p className="lfv-eyebrow">十星 · 성향 다섯 가지</p>
      <h3 className="lfv-sub">여덟 글자에 담긴 다섯 가지 힘</h3>
      <ul>
        {GROUPS.map((x, i) => {
          const n = cnt[i];
          const lv = Math.min(n, 3);
          const best = n > 0 && n === top && ties <= 2;
          return (
            <li key={x.key} className={best ? 'is-top' : undefined} style={{ '--c': x.color }}>
              <span className="lfv-medal">{x.hanja}</span>
              <div>
                <p className="lfv-gname">
                  <b>{x.name}</b>
                  <small>{x.sub}</small>
                  {best && <span className="lfv-top">강점</span>}
                  <em aria-label={`${n}글자`}>{LEVEL[lv]}</em>
                </p>
                <span className="lfv-bar">
                  <i style={{ width: `${Math.max(6, (n / top) * 100)}%` }} />
                </span>
                <p className="lfv-gline">{x.lines[lv]}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="lfv-note">일간을 뺀 일곱 글자(시각을 모르면 다섯 글자)가 어느 갈래에 몇 개 있는지로 봤어요.</p>
    </section>
  );
}

// ── 앞으로 10년: 그해의 기운(세운)이 내 일간과 어떤 사이인지로 계산 ──
const yearsAhead = (chart, n = 10) => {
  const y0 = new Date().getFullYear() + 1;
  return Array.from({ length: n }, (_, i) => seunOf(chart.dayMaster.stem, y0 + i));
};
const W_PT = { 편재: 2, 정재: 2, 식신: 1, 상관: 1, 비견: -1, 겁재: -2 };
const WEALTH = {
  up: { label: '기회', line: '들어오는 돈의 길이 넓어지는 해' },
  mid: { label: '보통', line: '지키는 만큼 남는 해' },
  down: { label: '주의', line: '나가는 돈을 단단히 묶어야 하는 해' },
};

export const wealthYears = (chart) =>
  yearsAhead(chart).map((s) => {
    const pt = (W_PT[s.stemGod] || 0) + (W_PT[s.branchGod] || 0);
    const kind = pt >= 2 ? 'up' : pt <= -1 ? 'down' : 'mid';
    return { ...s, pt, kind, h: Math.max(18, Math.min(100, 50 + pt * 16)) };
  });
export function WealthFlow({ chart, open, onOpen }) {
  const ys = wealthYears(chart);
  const SHOW = open ? ys.length : 4;
  const keyYears = [ys.find((y) => y.kind === 'down'), ys.find((y) => y.kind === 'up')].filter(Boolean).sort((a, b) => a.year - b.year);
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">財運 · 돈이 들어오고 새는 때</p>
      <h3 className="lfv-sub">앞으로 10년 재물 흐름</h3>
      <div className="lfv-bars" role="img" aria-label="앞으로 10년 재물 흐름 막대">
        {ys.map((y, i) => (
          <div key={y.year} className={`lfv-col is-${y.kind}${i >= SHOW ? ' is-hidden' : ''}`}>
            {y.kind === 'down' && i < SHOW && <span className="lfv-tag">주의</span>}
            <i style={{ height: `${y.h}%` }} />
            <span className="lfv-yr">’{String(y.year).slice(2)}</span>
          </div>
        ))}
      </div>
      <p className="lfv-legend">
        <span className="is-up">기회</span>
        <span className="is-mid">보통</span>
        <span className="is-down">주의</span>
      </p>
      <h4 className="lfv-mini">꼭 기억해 둘 해</h4>
      <ul className="lfv-keys">
        {keyYears.map((y, i) => (
          <li key={y.year} className={!open && i > 0 ? 'is-blur' : ''} aria-hidden={!open && i > 0}>
            <p>
              <b>{y.year}년</b>
              <em className={`is-${y.kind}`}>{WEALTH[y.kind].label}</em>
              <span>{WEALTH[y.kind].line}</span>
            </p>
            <small>
              그해의 기운 {y.ko}({y.ganzhi}) — {y.stemGod}·{y.branchGod}의 해
            </small>
          </li>
        ))}
      </ul>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 6년 흐름 보기
        </button>
      )}
      <p className="lfv-note">그해의 간지가 내 일간과 어떤 사이인지(돈의 별·표현의 별은 기회, 경쟁의 별은 주의)로 계산했어요.</p>
    </section>
  );
}

// ── 앞으로 10년 몸 컨디션: 그해 지지가 내 일지와 부딪치면(충) 무리 주의, 나를 누르는 기운(관성)이면 쉼이 필요 ──
const CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
const HEALTH = {
  good: { label: '컨디션 좋음', icon: '♥' },
  rest: { label: '쉼이 필요', icon: '☾' },
  care: { label: '무리 주의', icon: '!' },
};
export function HealthFlow({ chart, open, onOpen }) {
  const dayBr = chart.pillars.day.branch;
  const ys = yearsAhead(chart).map((s) => {
    const br = s.ganzhi[1];
    const kind = CLASH[dayBr] === br ? 'care' : ['편관', '정관'].includes(s.branchGod) ? 'rest' : 'good';
    return { ...s, kind };
  });
  const SHOW = open ? ys.length : 5;
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">康 · 미리 살피는 몸 관리</p>
      <h3 className="lfv-sub">앞으로 10년 컨디션 흐름</h3>
      <ol className="lfv-dots">
        {ys.map((y, i) => (
          <li key={y.year} className={`is-${y.kind}${i >= SHOW ? ' is-hidden' : ''}`}>
            <span>{i < SHOW ? HEALTH[y.kind].icon : ''}</span>
            <small>{y.year}</small>
          </li>
        ))}
      </ol>
      <p className="lfv-legend">
        <span className="is-good">컨디션 좋음</span>
        <span className="is-rest">쉼이 필요</span>
        <span className="is-care">무리 주의</span>
      </p>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 5년 보기
        </button>
      )}
      <p className="lfv-note">그해의 기운이 태어난 날의 글자와 부딪치는지, 나를 누르는 기운인지로 본 생활 리듬이에요. 병을 진단하거나 예측하지 않아요.</p>
    </section>
  );
}

// ── 풀이 요약 + 풀이 책 결제 영역 (2026-12-03 사용자 지시: 연애 사주처럼 마지막에 '사주 요약' → '풀이 책' 결제) ──
// 평생 사주·사주 궁합·신년운세가 같이 씀. 결제 버튼은 열기 흐름(로그인 → 처음 한 번 휴대폰 인증 → 열림)으로 감.
const Check = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 12.2l2.6 2.6L16 9.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// groups: [{ h, items: [문장], lock?: { label, value } }] — 잠겼으면 lock 값은 흐리게(그 사람의 실제 계산값)
export function SummaryBox({ title, groups, open }) {
  return (
    <section className="srep-sum" aria-label={title}>
      <p className="srep-sum-title">{title}</p>
      {groups.map((g) => (
        <div key={g.h} className="srep-sum-group">
          <h3>{g.h}</h3>
          <ul>
            {g.items.map((t, i) => (
              <li key={`${i}-${t}`}>{t}</li>
            ))}
            {g.lock && (
              <li className="is-lock">
                <span>{g.lock.label}</span>
                <span className={open ? '' : 'srep-blur'} aria-hidden={!open}>
                  {g.lock.value}
                </span>
              </li>
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}

// chapters: 장 이름 목록, perChar: 장마다 대략 글자 수
export function PayPackage({ dosa, item, eyebrow, title, lead, chapters, perChar = 900, won, cta, onPay, member, button, note }) {
  const payRef = useRef(null);
  const [seen, setSeen] = useState(false);
  // 아래 고정 결제 버튼은 위쪽 '거의 다 왔어요'가 보일 때만 — 다시 올라가 그 표시가 사라지면 같이 내려감 (2026-12-06 사용자 지시, ReadProgress 가 saju:near 를 알림)
  const [far, setFar] = useState(() => typeof window !== 'undefined' && !!window.__sajuNear);
  useEffect(() => {
    const on = (e) => setFar(!!e.detail);
    window.addEventListener('saju:near', on);
    return () => window.removeEventListener('saju:near', on);
  }, []);
  useEffect(() => {
    const el = payRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((es) => setSeen(es.some((e) => e.isIntersecting)), { rootMargin: '0px 0px -40% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // 맛보기를 끝까지 읽어 결제 칸이 보이면 한 번 = 맛보기 끝(story_done) — 관리자 통계·메타 픽셀 ViewContent (2026-12-04)
  const doneSent = useRef(false);
  useEffect(() => {
    if (!seen || doneSent.current) return;
    doneSent.current = true;
    const item = location.pathname.startsWith('/story/') ? location.pathname.split('/')[2] : new URLSearchParams(location.search).get('v') || '';
    trackEvent('story_done', { item });
  }, [seen]);
  const by = `${dosa.name}${(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 쓰는`;
  const total = Math.round((chapters.length * perChar) / 500) * 500;
  setPaySummary(item, { dosa, title, chapters, total }); // 비회원 결제 창의 '받는 풀이' 압축판 (2026-12-06)
  const guestOn = useGuestPay();
  return (
    <>
      <section className="srep-pay" ref={payRef} style={{ '--t0': dosa.tone[0], '--t1': dosa.tone[1], '--t2': dosa.tone[2] }} id="srep-pay" aria-label={title}>
        <p className="srep-pay-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="srep-pay-lead">{lead}</p>
        <p className="srep-pay-lead">듣기 좋은 말로 덮어 두지 않아요. 여덟 글자에 보이는 그대로, 약한 곳은 약하다고 짚어 드려요.</p>
        <div className="srep-pkg">
          <div className="srep-pkg-cover">
            <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />
            <div>
              <p className="srep-pkg-by">{by}</p>
              <p className="srep-pkg-title">{title}</p>
              <p className="srep-pkg-stats">
                <span>{chapters.length}장</span>
                <span>약 {total.toLocaleString()}자</span>
                <span>PDF 저장</span>
              </p>
            </div>
          </div>
          <ol className="srep-pkg-list">
            {chapters.map((x, i) => (
              <li key={x}>
                <span className="srep-pkg-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="srep-pkg-tx">{x}</span>
              </li>
            ))}
          </ol>
          <ul className="srep-pkg-extra">
            <li>
              <Check /> {myName() ? `${myName()}님만을` : '나만을'} 위한 전체 풀이
            </li>
            <li>
              <Check /> PDF 책 저장 · {member ? '마이페이지에서 언제든 다시 보기' : guestOn ? '회원은 마이페이지 보관 · 비회원은 PDF로 저장' : '로그인하면 마이페이지에 보관'}
            </li>
          </ul>
          {item && won > 0 ? (
            <PriceOffer item={item} won={won} />
          ) : (
            <p className="srep-pkg-price">
              <span>결제 금액</span>
              <strong>{won > 0 ? `${won.toLocaleString()}원` : '무료'}</strong>
            </p>
          )}
        </div>
        {button || (<div className="paybtn srep-paybtn">
          <button type="button" className="pay-cta" onClick={() => onPay?.()} disabled={member === null}>
            <span>{member || (guestOn && won > 0) ? cta : `로그인하고 ${cta}`}</span>
            <span className="pay-cta-price">
              {won > 0 ? <PriceInline item={item} won={won} compact /> : <b>무료</b>}
            </span>
          </button>
          {won > 0 && <RefundNote />}
        </div>)}
      </section>
      {/* 포털로 body 에 — 위 칸에 transform 이 있으면 position: fixed 가 화면이 아닌 칸 기준이 돼 버튼이 안 보였음 (2026-12-06) */}
      {createPortal(<div className={`srep-sticky${seen || !far ? ' is-hidden' : ''}`} style={{ '--t0': dosa.tone[0], '--t1': dosa.tone[1], '--t2': dosa.tone[2] }}>
        <button type="button" onClick={() => payRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <span>{cta}</span>
          {won > 0 && <span className="srep-sticky-price"><PriceInline item={item} won={won} compact /></span>}
        </button>
      </div>, document.body)}
    </>
  );
}

// 다 열린 뒤: PDF 로 저장 (인쇄 — styles.css '평생 사주 PDF')
export function SaveRow({ label = 'PDF 책으로 저장' }) {
  const member = !!(useOutletContext() || {}).auth?.user; // 비회원은 마이페이지가 없음 (2026-12-17)
  return (
    <div className="lfv-save no-print">
      <button type="button" onClick={() => window.print()}>
        {label}
      </button>
      <p>모든 장이 나온 뒤 저장 창에서 ‘PDF로 저장’을 골라 주세요. {member ? '마이페이지 › 풀이 기록에도 남아요.' : '비회원 결제 풀이는 마이페이지에 남지 않으니 PDF로 꼭 저장해 두세요.'}</p>
    </div>
  );
}

// 평생 사주 요약 (계산값만)
const EASY_EL = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
export function lifeSummary(chart) {
  const els = Object.entries(chart.elements).sort((a, b) => b[1] - a[1]);
  const weak = els.filter(([, n]) => n === 0).map(([e]) => EASY_EL[e]);
  const g = chart.gods || {};
  const counts = GROUPS.map((x) => ({ x, n: x.gods.reduce((s, k) => s + (g[k] || 0), 0) })).sort((a, b) => b.n - a.n);
  const top = counts[0];
  const gz = chart.pillars.day.stem + chart.pillars.day.branch;
  const w = wealthYears(chart);
  const up = w.filter((y) => y.kind === 'up').map((y) => `${y.year}년`);
  const down = w.filter((y) => y.kind === 'down').map((y) => `${y.year}년`);
  const dy = chart.currentDaeun;
  return [
    { h: '타고난 바탕', items: [`${chart.dayMaster.ko}${ELEMENT_KO[chart.dayMaster.element]} 일간 — ${iljooInfo(gz).nickname}`, `가장 많은 기운: ${EASY_EL[els[0][0]]}(${els[0][1]}개)`], lock: { label: '채워 두면 좋은 기운', value: weak.length ? `${weak.join('·')} 기운 — 비어 있어서 생활에서 일부러 채워 두면 균형이 잡혀요.` : `${EASY_EL[els[els.length - 1][0]]} 기운 — 가장 적어서 일부러 챙기면 균형이 잡혀요.` } },
    { h: '성향', items: [`가장 큰 힘: ${top.x.name}(${top.x.sub})`, top.x.lines[Math.min(top.n, 3)]], lock: { label: '가장 약한 곳', value: `${counts[counts.length - 1].x.name} — ${counts[counts.length - 1].x.lines[Math.min(counts[counts.length - 1].n, 3)]}` } },
    { h: '흐름', items: [dy ? `지금의 10년: ${dy.startYear}~${dy.endYear}년 (${dy.ko})` : '아직 첫 10년 흐름이 시작되기 전이에요.'], lock: { label: '돈이 크게 움직이는 해 · 조심할 해', value: `기회 ${up.slice(0, 3).join('·') || '없음'} / 주의 ${down.slice(0, 3).join('·') || '없음'}` } },
  ];
}

// ── 풀이 책 미리 보기 — 모자이크 (2026-12-03 사용자 지시: 유료 풀이 중간에 'PDF 책이 이미 준비되어 있다'는 섹션) ──
// 실제 책 쪽을 흉내 낸 종이(글 줄·장 머리·그림·막대)를 여러 장 흩어 놓고 흐리게. 글은 읽을 수 없음(일부러).
// 실제 풀이 책 PDF 쪽 캡처(public/book/<이야기>-1~4.jpg, 2026-12-03 사용자 지시) — 이름·글은 미리보기용 예시 글이라 실제 개인 정보 없음.
// 아직 책이 없는 평생 사주·궁합·신년운세는 같은 도사의 이야기 책으로 임시(천둥도사 → 건강, 월하 아씨 → 결혼, 청명 선생 → 올해). 실제 예시가 생기면 여기만 바꿈.
const BOOK_SHOT = {}; // 2026-12-03: 평생 사주·궁합·신년운세도 실제로 펼친 책을 찍음 (예전엔 같은 도사의 이야기 책으로 임시)
const SHOT_ITEMS = new Set(['love', 'reunion', 'health', 'spirit', 'marriage', 'remarry', 'child', 'family', 'money', 'career', 'year', 'month', 'life', 'match', 'newyear']);
const shotOf = (item) => {
  const k = BOOK_SHOT[item] || item;
  return SHOT_ITEMS.has(k) ? k : null;
};

export function BookTeaser({ item, dosa, art, title, chapters = [], who = '당신' }) {
  const shot = shotOf(item);
  const pics = [art, portraitSrc(dosa, 'card'), portraitSrc(dosa, 'face')].filter(Boolean);
  const kinds = ['head', 'text', 'pic', 'pic', 'text', 'chart', 'text', 'head', 'text', 'chart', 'pic', 'text', 'head', 'text', 'pic'];
  const cols = [0, 1, 2, 3, 4].map((c) => kinds.slice(c * 3, c * 3 + 3));
  return (
    <section className="lbt" aria-label="풀이 책 미리 보기">
      <div className="lbt-frame" aria-hidden="true">
      <div className="lbt-wall">
        {cols.map((col, c) => (
          <div key={c} className="lbt-col" style={{ marginTop: `${[24, -40, 10, -60, 30][c]}px` }}>
            {col.map((k, i) => {
              const n = c * 3 + i;
              return (
                shot ? (
                  <div key={i} className="lbt-page is-shot">
                    <img src={`/book/${shot}-${((n * 3) % 4) + 1}.jpg`} alt="" decoding="async" loading="lazy" />
                  </div>
                ) : (
                <div key={i} className={`lbt-page is-${k}`}>
                  {k === 'head' && (
                    <>
                      <span className="lbt-no">제 {(n % Math.max(chapters.length, 1)) + 1}장</span>
                      <b>{chapters[n % Math.max(chapters.length, 1)] || title}</b>
                    </>
                  )}
                  {k === 'pic' && pics.length > 0 && <img src={pics[n % pics.length]} alt="" decoding="async" loading="lazy" />}
                  {k === 'chart' && (
                    <span className="lbt-bars">
                      {[60, 85, 40, 70, 95, 50].map((h, j) => (
                        <i key={j} style={{ height: `${h}%` }} />
                      ))}
                    </span>
                  )}
                  <span className="lbt-lines" />
                </div>
                )
              );
            })}
          </div>
        ))}
      </div>
      </div>
      <div className="lbt-cap">
        <p className="lbt-eyebrow">PDF 풀이 책</p>
        <h2>
          {who}만을 위한 풀이 책
          <br />
          {chapters.length}장이 준비되어 있어요
        </h2>
        <p>전체 보기를 누르면 바로 펼쳐지고, PDF 책으로 저장해 두고 언제든 다시 볼 수 있어요.</p>
      </div>
    </section>
  );
}

// 맛보기 끝 '풀이 책 미리 보기' + '풀이 책을 읽고 나면' — 연애·재회 이야기 레포트(StoryReport)와 같은 모양 (2026-12-03 사용자 지시)
// chapters = [{ h, line, hidden, more }] — line 은 보이는 한 줄, hidden 은 흐리게 가린 실제 계산값 문장(결제 영역으로 이동 버튼)
const LockIc = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8.2 10.5V8a3.8 3.8 0 017.6 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);
const NUM_KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
export function BookPreview({ title, chapters, after = [] }) {
  const toPay = () => document.getElementById('srep-pay')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <>
      <section className="srep-sec srep-chapters" aria-label="풀이 책 미리 보기">
        <p className="srep-tag">풀이 책 미리 보기</p>
        <h2>
          {title}에 담긴 {NUM_KO[chapters.length] || chapters.length} 장
        </h2>
        {chapters.map((c) => (
          <div key={c.h} className="srep-ch">
            <h3>{c.h}</h3>
            <p>{c.line}</p>
            <div className="srep-hide">
              <p className="srep-blur" aria-hidden="true">
                {c.hidden}
              </p>
              <button type="button" className="srep-hide-btn" onClick={toPay}>
                <span className="srep-hide-top">
                  <LockIc /> 풀이 책에서 이어져요
                </span>
                <span className="srep-hide-more">{c.more}</span>
              </button>
            </div>
          </div>
        ))}
      </section>
      {after.length > 0 && (
        <section className="srep-sec srep-after">
          <h2>풀이 책을 읽고 나면</h2>
          <ul>
            {after.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
export const LIFE_HOOKS = HOOKS;

// PDF 표지 (인쇄할 때만) — 이야기 풀이 책(StoryBook)과 같은 도사 색 표지 (2026-12-03)
// people = [{ name, chart }] 이면 두 사람을 한 줄씩 (사주 궁합)
const whoLine = (c) => `${c.input.year}년생 · ${c.input.gender === 'female' ? '여성' : '남성'} · ${c.dayMaster.ko}${ELEMENT_KO[c.dayMaster.element]} 일간`;
export function PrintCover({ item, dosa, title, who, chart, people }) {
  const vars = useBookTheme(dosa);
  const d = new Date();
  return (
    <header className="sbook-cover print-only" style={vars}>
      <BookCoverArt item={item} d={dosa} />
      <p className="sbook-by">
        {dosa.name} <span>{dosa.hanja}</span>
      </p>
      <h1>{title}</h1>
      {people ? (
        <div className="sbook-cpair">
          {people.map((p, i) => (
            <Fragment key={i}>
              {i > 0 && <p className="sbook-cpair-and">그리고</p>}
              <p className="sbook-cpair-name">{p.name}님</p>
              <p className="sbook-who">{whoLine(p.chart)}</p>
            </Fragment>
          ))}
        </div>
      ) : (
        <p className="sbook-who">
          {who} · {whoLine(chart)}
        </p>
      )}
      <p className="sbook-date">
        {d.getFullYear()}년 {d.getMonth() + 1}월 {d.getDate()}일 · 사주천문
      </p>
    </header>
  );
}
