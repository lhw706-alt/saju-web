// 사주 궁합 결과 — 월하 아씨가 읽어 주는 어두운 긴 글 (2026-12-03 사용자 지시: 이름 궁합 결과와 같은 UI)
// 점수 원·키워드 칩·두 사람 카드 같은 '결과값' 없이 이야기 레포트(.srep) 모양. 풀이 받기는 MatchReport 와 같음(match1·match2 동시, 기억한 풀이 재사용).
// 들어올 때 한 번 '읽는 중' 화면(StepsAnalyze) — 단계 글은 두 사람의 실제 계산값.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENT_KO, ELEMENTS } from '../lib/saju.js';
import { streamReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, matchTopic, rememberPart, serverParts } from '../lib/history.js';
import { peekFresh, clearFresh, loadPartnerName } from '../lib/storage.js';
import { MATCH_PARTS } from '../lib/topics.js';
import { dosaById, portraitSrc } from '../lib/dosas.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from './Markdown.jsx';
import StepsAnalyze from './StepsAnalyze.jsx';
import ResultShare from './ShareRow.jsx';
import { useUnlock } from '../lib/useUnlock.jsx';
import { forServer } from '../lib/callName.js';
import { fmtWon } from '../lib/products.js';

// 2026-12-03 사용자 지시: 사주 궁합은 유료 — 앞부분(match1 맛보기)은 누구나, 뒷부분(match2)은 전체 보기 → 로그인 → 휴대폰 인증 뒤.
const LOCKED = ['잘 맞는 점', '서로 조심할 점', '함께하면 좋은 시기', '한 줄 조언'];

const PART_IDS = MATCH_PARTS.map((p) => p.id);
const NAMES_KEY = 'saju:match-names'; // 화면에서 부를 두 사람 이름 — 이 탭에만, 서버로 보내지 않음
export const loadMatchNames = () => {
  try {
    return JSON.parse(sessionStorage.getItem(NAMES_KEY) || 'null') || {};
  } catch {
    return {};
  }
};
export const saveMatchNames = (v) => {
  try {
    sessionStorage.setItem(NAMES_KEY, JSON.stringify(v));
  } catch {}
};

function split(text) {
  let data = null;
  let body = text.replace(/```(?:json)?\s*([\s\S]*?)```/, (_, j) => {
    try {
      data = JSON.parse(j);
    } catch {
      data = null;
    }
    return '';
  });
  const open = body.indexOf('```');
  if (open >= 0) body = body.slice(0, open);
  const sections = [];
  const parts = body.split(/^##\s+(.+)$/m);
  const lead = (parts[0] || '').trim();
  for (let i = 1; i < parts.length; i += 2) sections.push({ title: parts[i].trim(), text: (parts[i + 1] || '').trim() });
  return { data, lead, sections };
}
const EASY = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
const strongest = (chart) => ELEMENTS.reduce((a, e) => (chart.elements[e] > chart.elements[a] ? e : a), ELEMENTS[0]);

export default function MatchStory({ me, partner, meChart, partnerChart, member, openLogin }) {
  const navigate = useNavigate();
  const host = dosaById('wolha');
  const names = loadMatchNames();
  const nameA = names.me || me.name || '나';
  const nameB = loadPartnerName() || names.partner || '상대';
  const topic = matchTopic(partner);
  const [parts, setParts] = useState(() => {
    const saved = localParts(me, topic);
    return Object.fromEntries(PART_IDS.filter((id) => saved[id]).map((id) => [id, { text: saved[id], status: 'done', error: '', end: null }]));
  });
  const [reading, setReading] = useState(peekFresh);
  const abortRef = useRef(null);
  const started = useRef(new Set());
  useEffect(() => clearFresh(), []);
  const { gate, open, unlock, modal, won } = useUnlock({ member, openLogin, item: 'match', loginReason: '로그인하면 두 사람의 궁합을 끝까지 볼 수 있어요. 계정이 없으면 바로 가입할 수 있어요.' });

  const run = (ids) => {
    const ctrl = abortRef.current || new AbortController();
    abortRef.current = ctrl;
    trackEvent('reading_start', { topic: 'match' });
    ids.forEach((id) => started.current.add(id));
    ids.forEach(async (id) => {
      const update = (patch) => setParts((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
      update({ text: '', status: 'loading', error: '', end: null });
      try {
        const r = await streamReading({ input: me, partner, topic: id, signal: ctrl.signal, onText: (text) => update({ text }) });
        update({ text: r.text, status: r.error ? 'error' : 'done', error: r.error || '', end: r.end, login: r.login });
        if (!r.error && r.text && !r.end) rememberPart(me, topic, id, r.text, { member, partner });
        trackEvent(r.error ? 'reading_fail' : 'reading_done', { topic: id, end: r.end || 'ok' });
      } catch (e) {
        if (e.name !== 'AbortError') update({ status: 'error', error: '네트워크 연결을 확인하고 다시 시도해 주세요.' });
      }
    });
  };
  const retry = (id) => {
    abortRef.current = null;
    run([id]);
  };

  // 맛보기(match1)는 누구나, 열리면 match2 도. 열릴 때 진행 중인 요청은 끊지 않음
  useEffect(() => {
    if (!gate) return undefined; // 로그인 확인 전
    const t = setTimeout(async () => {
      let todo = (open ? PART_IDS : MATCH_PARTS.filter((x) => x.preview).map((x) => x.id)).filter((id) => !parts[id] && !started.current.has(id));
      if (!todo.length) return;
      if (member) {
        const srv = await serverParts(me, topic);
        const found = todo.filter((id) => srv[id]);
        if (found.length) {
          setParts((p) => ({ ...p, ...Object.fromEntries(found.map((id) => [id, { text: srv[id], status: 'done', error: '', end: null }])) }));
          found.forEach((id) => rememberPart(me, topic, id, srv[id], { partner }));
          todo = todo.filter((id) => !srv[id]);
        }
      }
      if (todo.length) run(todo);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate]);
  useEffect(
    () => () => {
      abortRef.current?.abort();
      abortRef.current = null;
    },
    []
  );
  // 2026-12-03: 로그인·인증 뒤 또 기다리지 않게 — 전체 보기 칸이 보이면 뒷부분을 서버가 미리 만들어 둠(글은 안 옴)
  const prefetched = useRef(false);
  const prefetch = () => {
    if (prefetched.current || open || parts.match2) return;
    prefetched.current = true;
    fetch('/api/reading', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input: forServer(me), partner, topic: 'match2', prefetch: true }) }).catch(() => {});
  };
  useEffect(() => {
    if (gate !== 'locked' || reading) return undefined;
    const el = document.getElementById('srep-pay');
    if (!el || !('IntersectionObserver' in window)) return prefetch();
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (prefetch(), io.disconnect()), { rootMargin: '0px 0px 300px 0px' });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate, reading]);
  const wasOpen = useRef(open);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    if (open && !wasOpen.current && gate) setOpening(true);
    wasOpen.current = open;
  }, [open, gate]);

  const p1 = parts.match1 || { status: 'loading', text: '' };
  const p2 = parts.match2 || { status: 'loading', text: '' };
  const r1 = useMemo(() => split(p1.text || ''), [p1.text]);
  const r2 = useMemo(() => split(p2.text || ''), [p2.text]);
  const intro = r1.lead || r1.sections[0]?.text || '';
  const rest1 = r1.lead ? r1.sections : r1.sections.slice(1);
  const keys = r1.data?.keywords?.slice(0, 3) || [];

  const dmA = meChart.dayMaster;
  const dmB = partnerChart.dayMaster;
  const steps = useMemo(
    () => [
      { doing: `${nameA}님의 여덟 글자 펼치는 중`, done: <><b>{nameA}</b>님은 <b>{dmA.ko}{ELEMENT_KO[dmA.element]}</b> 기운으로 태어났어요</> },
      { doing: `${nameB}님의 여덟 글자 펼치는 중`, done: <><b>{nameB}</b>님은 <b>{dmB.ko}{ELEMENT_KO[dmB.element]}</b> 기운으로 태어났어요</> },
      { doing: '두 사람의 다섯 기운 맞춰 보는 중', done: <>{nameA}님은 <b>{EASY[strongest(meChart)]}</b>, {nameB}님은 <b>{EASY[strongest(partnerChart)]}</b> 기운이 가장 많아요</> },
      { doing: '두 사람의 날 글자가 만나는 결 보는 중', done: <>두 사람의 날 글자가 만나는 결을 읽었어요</> },
      { doing: '붉은 실이 이어진 곳 찾는 중', done: <>두 사람의 궁합을 다 읽었어요</> },
    ],
    [nameA, nameB, dmA, dmB, meChart, partnerChart]
  );

  const Top = (
    <div className="srep-top">
      <button type="button" onClick={() => navigate('/')} aria-label="나가기">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      <p>
        {host.name} <span>{host.hanja}</span>
      </p>
    </div>
  );
  const style = { '--ring': host.tone[0], '--ring-deep': host.tone[1] };

  if (!gate) return <div className="srep" style={style}>{Top}</div>; // 로그인 확인 전
  if (opening) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze
          dosaId="wolha"
          who="월하 아씨가 나머지 이야기를 펼치고 있어요"
          maxMs={50000}
          list={[
            { doing: '잘 맞는 점과 조심할 점 펼치는 중', done: <>잘 맞는 점과 조심할 점</> },
            { doing: '함께하면 좋은 시기 펼치는 중', done: <>함께하면 좋은 시기와 한 줄 조언</> },
          ]}
          ready={p2.status !== 'loading'}
          onDone={() => {
            setOpening(false);
            setTimeout(() => document.getElementById('mt-rest')?.scrollIntoView({ block: 'start' }), 60);
          }}
        />
        {modal}
      </div>
    );
  }
  if (reading) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze dosaId="wolha" who="월하 아씨가 두 사람의 여덟 글자를 나란히 읽고 있어요" list={steps} ready={!!intro || p1.status !== 'loading'} onDone={() => { setReading(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  const EndNote = ({ part, id }) =>
    part.status === 'error' || (part.status === 'done' && part.end && part.end !== 'refusal') ? (
      <div className="notice">
        <p>{part.status === 'error' ? part.error : END_MESSAGES[part.end] || END_MESSAGES.error}</p>
        <button type="button" className="btn-ghost" onClick={() => retry(id)}>
          이 부분 다시 받기
        </button>
      </div>
    ) : null;

  return (
    <div className="srep nm-rep" style={style}>
      {Top}
      <article className="srep-body">
        <p className="srep-who">
          {nameA} · {nameB} · 사주 궁합
        </p>
        <h1 className="srep-title">
          {nameA}님과 {nameB}님,
          <br />두 사람의 여덟 글자
        </h1>
        <figure className="srep-art">
          <img src={portraitSrc(host, 'face')} alt={`${host.name} 그림`} decoding="async" />
        </figure>
        {intro ? (
          <div className="srep-intro">
            <Markdown text={intro} terms={false} />
          </div>
        ) : (
          member !== null && p1.status === 'loading' && <p className="srep-wait">월하 아씨가 두 사람의 여덟 글자를 읽고 있어요…</p>
        )}
        {keys.length > 0 && <blockquote className="srep-quote">{keys.join(' · ')}</blockquote>}
        {rest1.map((x) => (
          <section key={x.title} className="srep-sec">
            <h2>{x.title}</h2>
            <Markdown text={x.text} terms={false} />
          </section>
        ))}
        <EndNote part={p1} id="match1" />
        <div id="mt-rest" />
        {open ? (
          <>
            {r2.sections.map((x) => (
              <section key={x.title} className="srep-sec">
                <h2>{x.title}</h2>
                <Markdown text={x.text} terms={false} />
              </section>
            ))}
            {p2.status === 'loading' && <p className="srep-wait">이어지는 이야기를 쓰고 있어요…</p>}
            <EndNote part={p2} id="match2" />
          </>
        ) : (
          <>
            {LOCKED.map((t) => (
              <section key={t} className="srep-sec lfp-lock">
                <h2>{t}</h2>
                <p className="srep-blur" aria-hidden="true">
                  {nameA}님의 {EASY[strongest(meChart)]} 기운과 {nameB}님의 {EASY[strongest(partnerChart)]} 기운이 만나는 자리에서 {t === '함께하면 좋은 시기' ? '두 사람에게 좋은 해와 조심할 해가 갈려요.' : '두 사람만의 결이 분명하게 드러나요.'} 월하 아씨가 여덟 글자를 근거로 짚어 드려요.
                </p>
              </section>
            ))}
            <section className="srep-pay lfp-pay" id="srep-pay">
              <p className="srep-pay-eyebrow">사주 궁합 전체 풀이</p>
              <h2>두 사람의 나머지 이야기를 이어서 읽어 보세요</h2>
              <p className="srep-pay-lead">서로 잘 맞는 점, 부딪히기 쉬운 곳, 함께 움직이면 좋은 해, 그리고 두 사람에게 건네는 한 줄 조언까지 월하 아씨가 끝까지 읽어 드려요.</p>
              <ol className="lfp-list">
                {LOCKED.map((t, i) => (
                  <li key={t}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {t}
                  </li>
                ))}
              </ol>
              <button type="button" className="nm-rep-main" onClick={() => { prefetch(); unlock(); }}>
                {won > 0 ? `사주 궁합 전체 보기 · ${fmtWon(won)}` : '사주 궁합 전체 보기'}
              </button>
              <p className="srep-pay-note">{member ? '처음 한 번만 휴대폰 인증을 하면 바로 열려요.' : '로그인(계정이 없으면 가입)하고, 처음 한 번 휴대폰 인증을 하면 바로 열려요.'}</p>
            </section>
          </>
        )}

        {/* 유료 풀이 끝에서 다른 곳으로 보내지 않음, 공유는 다 받은 뒤에만 (2026-12-03 사용자 지시) */}
        {open && p2.status === 'done' && <ResultShare
          title="궁합을 나눠 보세요"
          path="/story/match"
          kakao={{ title: '월하 아씨의 사주 궁합', description: '두 사람의 생년월일로 보는 궁합. 우리 궁합도 볼까요?', button: '궁합 보러 가기' }}
        />}
        {modal}
      </article>
    </div>
  );
}
