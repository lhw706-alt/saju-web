// 사주 궁합 결과 — 월하 아씨가 읽어 주는 어두운 긴 글 (2026-12-03 사용자 지시: 이름 궁합 결과와 같은 UI)
// 점수 원·키워드 칩·두 사람 카드 같은 '결과값' 없이 이야기 레포트(.srep) 모양. 풀이 받기는 MatchReport 와 같음(match1·match2 동시, 기억한 풀이 재사용).
// 들어올 때 한 번 '읽는 중' 화면(StepsAnalyze) — 단계 글은 두 사람의 실제 계산값.
import ReadProgress from './ReadProgress.jsx';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENT_KO, ELEMENTS } from '../lib/saju.js';
import { streamReading, prefetchReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, matchTopic, rememberPart, serverParts } from '../lib/history.js';
import { peekFresh, clearFresh, loadPartnerName } from '../lib/storage.js';
import { MATCH_PARTS } from '../lib/topics.js';
import { dosaById, portraitSrc, faceSrc, productArtSrc } from '../lib/dosas.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from './Markdown.jsx';
import Writing from './Writing.jsx';
import StepsAnalyze from './StepsAnalyze.jsx';
import WispIntro, { WispEmbers, wispStart } from './WispIntro.jsx';
import ResultShare from './ShareRow.jsx';
import { useUnlock } from '../lib/useUnlock.jsx';
import { ChapterCard, LockCard, SummaryBox, PayPackage, SaveRow, BookTeaser, BookPreview, PrintCover } from './LifeVisuals.jsx';
import { PairElements, PairGods, DayBond, PairYears, matchSummary } from './PairVisuals.jsx';
import { forServer } from '../lib/callName.js';
import AskMore from './AskMore.jsx';
import { fmtWon } from '../lib/products.js';

// 2026-12-03 사용자 지시: 사주 궁합은 유료 — 앞부분(match1 맛보기)은 누구나, 뒷부분(match2)은 전체 보기 → 로그인 → 휴대폰 인증 뒤.
const LOCKED = ['잘 맞는 점', '서로 조심할 점', '함께하면 좋은 시기', '한 줄 조언'];
// 장 구성 (2026-12-03 사용자 지시 — 평생 사주와 같은 방식: 장마다 목차·월하 아씨 한마디·그림 구역, 뒷부분은 잠긴 장)
const M_CH = [
  { part: 'match1', title: '두 사람의 타고난 기질', items: ['서로의 성격', '닮은 곳과 다른 곳', '처음 끌린 이유'], say: '같은 날 태어나지 않았으니 다른 게 당연하지요. 어디가 다른지부터 봐요.', visual: PairGods },
  { part: 'match1', title: '오행으로 본 조화', items: ['두 사람의 다섯 기운', '서로 채워 주는 기운', '함께 모자란 기운'], say: '붉은 실은 빈자리를 채우는 쪽으로 이어진답니다.', visual: PairElements },
  { part: 'match1', title: '일간과 지지의 관계', items: ['마음의 결', '생활의 결', '가까워지는 방식'], say: '태어난 날의 글자끼리 만나면 두 사람의 결이 보여요.', visual: DayBond },
  { part: 'match2', title: '잘 맞는 점', items: ['함께 있으면 편한 순간', '서로를 키워 주는 힘', '오래 가는 이유'], say: '좋은 점은 알고 있어야 더 아껴 쓸 수 있어요.', hooks: ['둘이 있을 때 가장 빛나는 순간', '서로에게 가장 고마운 점', '말하지 않아도 통하는 부분'] },
  { part: 'match2', title: '서로 조심할 점', items: ['자주 부딪히는 지점', '서운함이 쌓이는 방식', '다툰 뒤 푸는 법'], say: '실이 엉키는 곳을 알면 끊어지지 않게 풀 수 있지요.', hooks: ['같은 일로 되풀이되는 다툼', '한 사람만 참고 있는 부분', '말 한마디로 풀리는 순간'] },
  { part: 'match2', title: '함께하면 좋은 시기', items: ['함께 힘 받는 해', '서로 챙겨야 할 해', '큰일을 정하기 좋은 때'], say: '때를 알면 같은 일도 훨씬 수월해요.', visual: PairYears, hooks: ['큰일을 함께 정하기 좋은 해', '서로를 더 챙겨야 하는 해', '관계가 한 단계 깊어지는 때'] },
  { part: 'match2', title: '한 줄 조언', items: ['두 사람에게 건네는 말'], say: '마지막으로 두 분께 꼭 드리고 싶은 말이 있어요.', hooks: ['월하 아씨가 두 사람에게 남기는 한마디'] },
];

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
  const [lit, setLit] = useState(wispStart); // 도깨비불: 0 보는 중 · 1 펼치는 중 · 2 다 펼침 (결제창에서 돌아오면 2 — 다시 안 보임)
  const abortRef = useRef(null);
  const started = useRef(new Set());
  useEffect(() => clearFresh(), []);
  const { gate, open, unlock, modal, won } = useUnlock({ member, openLogin, item: 'match', input: { ...forServer(me), partner }, loginReason: '로그인하면 두 사람의 궁합을 끝까지 볼 수 있어요. 계정이 없으면 바로 가입할 수 있어요.' });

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
    // 2026-12-04: 손님이 결제창을 띄웠을 때만 (useUnlock onPayStart)
    if (prefetched.current || open || parts.match2) return;
    prefetched.current = true;
    prefetchReading({ input: me, partner, topic: 'match2' });
  };
  useEffect(() => {
    if (gate !== 'locked' || reading) return undefined;
    // 결제창이 뜨면(PayButton payFor → 'saju:pay-start') 나머지 장을 서버가 미리 만들기 시작 — 돌아왔을 때 기다리지 않게
    const go = () => prefetch();
    window.addEventListener('saju:pay-start', go);
    return () => window.removeEventListener('saju:pay-start', go);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate, reading]);
  const openAll = () => {
    unlock(); // 결제 꺼짐이면 '결제 준비 중', 켜지면 결제창
  };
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
          dosaId="wolha" item="match"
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
        <StepsAnalyze dosaId="wolha" item="match" who="월하 아씨가 두 사람의 여덟 글자를 나란히 읽고 있어요" list={steps} maxMs={58000} ready={p1.status !== 'loading'} onDone={() => { setReading(false); window.scrollTo(0, 0); }} />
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
    <div className={`srep nm-rep${lit ? ' is-lit' : ''}`} style={style}>
      {Top}
      {lit > 0 && <WispEmbers element={meChart.dayMaster.element} />}
      {lit > 1 && <ReadProgress color={host.tone[0]} />}
      {lit < 2 && <WispIntro chart={meChart} name={nameA} partner={{ chart: partnerChart, name: nameB }} tone={host.tone[0]} who={host.name} onOpen={() => setLit(1)} onDone={() => setLit(2)} />}
      <article className={`srep-body${open ? ' sbook lfv-print' : ''}`}>
        {open && <PrintCover item="match" dosa={host} title="사주 궁합 풀이 책" people={[{ name: nameA, chart: meChart }, { name: nameB, chart: partnerChart }]} />}
        <p className="srep-who">
          {nameA} · {nameB} · 사주 궁합
        </p>
        <h1 className="srep-title">
          {nameA}님과 {nameB}님,
          <br />두 사람의 여덟 글자
        </h1>
        <figure className="srep-art">
          <img src={faceSrc(host, 'match')} alt={`${host.name} 그림`} decoding="async" />
        </figure>
        {intro && p1.status !== 'loading' ? (
          <div className="srep-intro">
            <Markdown text={intro} terms={false} />
          </div>
        ) : (
          member !== null && p1.status === 'loading' && <p className="srep-wait">월하 아씨가 두 사람의 여덟 글자를 읽고 있어요…</p>
        )}
        {keys.length > 0 && <blockquote className="srep-quote">{keys.join(' · ')}</blockquote>}
        {M_CH.map((c, i) => {
          const locked = c.part === 'match2' && !open;
          const r = c.part === 'match1' ? r1 : r2;
          const sec = r.sections.find((x) => x.title.replace(/\s/g, '') === c.title.replace(/\s/g, ''));
          const V = c.visual;
          return (
            <Fragment key={c.title}>
            <section id={i === 3 ? 'mt-rest' : undefined} className="srep-sec lfv-sec">
              <ChapterCard no={i + 1} title={c.title} items={c.items} say={c.say} dosa="wolha" />
              {V && <V a={meChart} b={partnerChart} nameA={nameA} nameB={nameB} open={open} onOpen={openAll} />}
              {locked ? (
                <div className="lfv-peek">
                  <p className="srep-blur" aria-hidden="true">
                    {nameA}님의 {EASY[strongest(meChart)]} 기운과 {nameB}님의 {EASY[strongest(partnerChart)]} 기운이 만나는 자리에서 두 사람만의 결이 분명하게 드러나요. 월하 아씨가 여덟 글자를 근거로 짚어 드려요.
                  </p>
                  <LockCard hooks={c.hooks} label={`${c.title} 펼쳐 보기`} onOpen={openAll} />
                </div>
              ) : sec && (c.part === 'match1' ? p1 : p2).status !== 'loading' ? (
                <div className="lfv-text">
                  <Markdown text={sec.text} terms={false} />
                </div>
              ) : (
                (c.part === 'match1' ? p1 : p2).status === 'loading' && <Writing text="월하 아씨가 이 장을 쓰고 있어요" />
              )}
            </section>
            </Fragment>
          );
        })}
        <EndNote part={p1} id="match1" />
        {open && <EndNote part={p2} id="match2" />}
        <SummaryBox title={`${nameA}님과 ${nameB}님의 궁합 요약`} groups={matchSummary(meChart, partnerChart, nameA, nameB)} open={open} />
        {/* 맛보기 끝 — 연애·재회와 같은 순서 (2026-12-03) */}
        {!open && <BookTeaser item="match" dosa={host} art={productArtSrc('match')} title="사주 궁합 풀이 책" chapters={M_CH.map((x) => x.title)} who={`${nameA}님과 ${nameB}님`} />}
        {!open && (
          <BookPreview
            title="사주 궁합 풀이 책"
            chapters={M_CH.slice(3).map((c, i) => ({ h: `${i + 4}장. ${c.title}`, line: `${c.hooks[0]}${c.hooks[1] ? `, ${c.hooks[1]}` : ''}까지 짚어 드려요.`, hidden: `${nameA}님의 ${EASY[strongest(meChart)]} 기운과 ${nameB}님의 ${EASY[strongest(partnerChart)]} 기운이 만나는 자리에서 ‘${c.title}’의 결이 분명하게 드러나요. 월하 아씨가 두 사람의 여덟 글자를 근거로 장면처럼 짚어 드려요.`, more: `이 장 전체 약 850자 · 풀이 ${c.items.length}개` }))}
            after={['같은 일로 되풀이되는 다툼의 이유가 보여요.', '서로 서운했던 부분을 말로 꺼낼 실마리가 생겨요.', '함께 큰일을 정하기 좋은 해를 미리 알 수 있어요.', 'PDF 책으로 저장해 두 사람이 함께 읽을 수 있어요.']}
          />
        )}
        {!open ? (
          <PayPackage
            dosa={host}
            item="match"
            eyebrow={won > 0 ? '사주 궁합 전체 풀이' : '사주 궁합 전체 풀이 · 지금은 무료'}
            title="월하 아씨의 사주 궁합 풀이 책"
            lead={`여기까지는 맛보기예요. 풀이 책에서는 월하 아씨가 두 사람의 여덟 글자를 나란히 놓고, 잘 맞는 점·조심할 점·함께하면 좋은 때까지 끝까지 써 드려요.`}
            chapters={M_CH.map((c) => c.title)}
            perChar={600}
            won={won}
            cta="두 사람의 이야기 끝까지 읽기"
            onPay={openAll}
            member={member}
          />
        ) : (
          p2.status === 'done' && <SaveRow />
        )}

        {/* 유료 풀이 끝에서 다른 곳으로 보내지 않음, 공유는 다 받은 뒤에만 (2026-12-03 사용자 지시) */}
        {open && p2.status === 'done' && <AskMore paid="match" dosaId="wolha" input={me} partner={partner} who="두 사람" />}
        {open && p2.status === 'done' && <ResultShare
          title="궁합을 나눠 보세요"
          path="/story/match"
          item="match"
          names={[nameA, nameB]}
          kakao={{ title: '월하 아씨의 사주 궁합', description: '두 사람의 생년월일로 보는 궁합. 우리 궁합도 볼까요?', button: '궁합 보러 가기' }}
        />}
        {modal}
      </article>
    </div>
  );
}
