// 무료 사주 (2026-11-15 사용자 지시) — 풀이 비용을 아주 적게 쓰는 기본 사주. 다시 찾아오게(리텐션) 만드는 맛보기.
// 2026-12-03 사용자 지시: 홍선 도령 이야기 레포트와 같은 어두운 긴 글(.srep) — 일간 도장·오행 막대·사실 칸 같은 '결과값' 대신 글로.
// 들어올 때 한 번 '읽는 중' 화면(StepsAnalyze, 실제 계산값). 천둥도사 풀이는 짧은 한 편(topics.js FREE_TOPIC)만 받고 풀이 기억하기로 다시 부르지 않음.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENTS, ELEMENT_KO } from '../lib/saju.js';
import { streamReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import { saveTopic, peekFresh, clearFresh } from '../lib/storage.js';
import { NEXT_YEAR } from '../lib/topics.js';
import { dosaById, portraitSrc, faceSrc } from '../lib/dosas.js';
import { myName, withName } from '../lib/callName.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from './Markdown.jsx';
import StepsAnalyze from './StepsAnalyze.jsx';
import WispIntro, { WispEmbers, wispStart } from './WispIntro.jsx';
import ResultShare from './ShareRow.jsx';

const KEY = 'free';
const FENCE = String.fromCharCode(96).repeat(3);
const ELEMENT_HANJA = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const PLAIN = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };

// 맨 앞 json { keyword, color, number } 과 본문(## 묶음)을 나눔
function split(text = '') {
  const m = text.match(new RegExp(`${FENCE}json\\s*([\\s\\S]*?)${FENCE}`));
  let data = null;
  if (m) {
    try {
      data = JSON.parse(m[1]);
    } catch {
      data = null;
    }
  }
  let body = text.replace(new RegExp(`${FENCE}json[\\s\\S]*?(${FENCE}|$)`), '');
  const open = body.indexOf(FENCE);
  if (open >= 0) body = body.slice(0, open);
  const parts = body.split(/^##\s+(.+)$/m);
  const lead = (parts[0] || '').trim();
  const sections = [];
  for (let i = 1; i < parts.length; i += 2) sections.push({ title: parts[i].trim(), text: (parts[i + 1] || '').trim() });
  return { data, lead, sections };
}

export default function FreeReport({ chart, input, member, image }) {
  const navigate = useNavigate();
  const host = dosaById('cheondung');
  const name = myName();
  const [st, setSt] = useState({ text: '', status: 'loading', error: '', end: null });
  const [reading, setReading] = useState(peekFresh);
  const [lit, setLit] = useState(wispStart); // 도깨비불: 0 보는 중 · 1 펼치는 중 · 2 다 펼침 (결제창에서 돌아오면 2 — 다시 안 보임)
  const started = useRef(false);
  useEffect(() => clearFresh(), []);

  const load = async (fresh = false) => {
      let memo = fresh ? null : localParts(input, KEY)[KEY];
      if (!memo && member && !fresh) {
        memo = (await serverParts(input, KEY))[KEY];
        if (memo) rememberPart(input, KEY, KEY, memo);
      }
      if (memo && !fresh) return setSt({ text: memo, status: 'done', error: '', end: null });
      setSt({ text: '', status: 'loading', error: '', end: null });
      trackEvent('reading_start', { topic: KEY });
      const r = await streamReading({ input, topic: KEY, onText: (text) => setSt((x) => ({ ...x, text })) }).catch(() => ({ error: '네트워크 연결을 확인해 주세요.' }));
      setSt({ text: r.text || '', status: r.error ? 'error' : 'done', error: r.error || '', end: r.end || null });
      if (!r.error && r.text && !r.end) rememberPart(input, KEY, KEY, r.text, { member });
      trackEvent(r.error ? 'reading_fail' : 'reading_done', { topic: KEY });
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dm = chart.dayMaster;
  const sorted = [...ELEMENTS].sort((a, b) => chart.elements[b] - chart.elements[a]);
  const strong = sorted[0];
  const missing = ELEMENTS.filter((e) => chart.elements[e] === 0);
  const pillars = ['year', 'month', 'day', 'hour'].map((k) => chart.pillars[k]).filter(Boolean);
  const yang = pillars.reduce((n, p) => n + (p.stemYang ? 1 : 0) + (p.branchYang ? 1 : 0), 0);
  const total = pillars.length * 2;
  const { data, lead, sections } = useMemo(() => split(st.text), [st.text]);
  const intro = lead || sections[0]?.text || '';
  const rest = lead ? sections : sections.slice(1);
  const call = (t) => withName(t, name);
  const who = name ? `${name}님` : '당신';

  const steps = useMemo(
    () => [
      { doing: '여덟 글자 펼치는 중', done: <><b>{chart.pillars.day.stem}{chart.pillars.day.branch}</b>일에 태어난 <b>{chart.animal}띠</b>예요</> },
      { doing: '타고난 기운 찾는 중', done: <><b>{dm.ko}{ELEMENT_KO[dm.element]}</b> — {image}의 기운이에요</> },
      { doing: '다섯 기운 세어 보는 중', done: <><b>{PLAIN[strong]}</b> 기운이 가장 많아요</> },
      { doing: '비어 있는 자리 살피는 중', done: missing.length ? <><b>{missing.map((e) => PLAIN[e]).join('·')}</b> 기운이 비어 있어요</> : <>다섯 기운이 모두 들어 있어요</> },
      { doing: '천둥도사가 한마디 고르는 중', done: <>여덟 글자를 다 읽었어요</> },
    ],
    [chart, dm, image, strong, missing]
  );

  const go = (topic, path) => {
    trackEvent('content_click', { content: topic, from: 'free_saju' });
    if (path) return navigate(path);
    saveTopic(topic);
    navigate('/start');
  };
  const style = { '--ring': host.tone[0], '--ring-deep': host.tone[1] };

  if (reading) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze dosaId="cheondung" item="free" who="천둥도사가 여덟 글자를 한 자씩 읽고 있어요" list={steps} ready={!!intro || st.status !== 'loading'} onDone={() => { setReading(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  return (
    <div className={`srep nm-rep${lit ? ' is-lit' : ''}`} style={style}>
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
      {lit > 0 && <WispEmbers element={chart.dayMaster.element} />}
      {lit < 2 && <WispIntro chart={chart} name={name} tone={host.tone[0]} who={host.name} onOpen={() => setLit(1)} onDone={() => setLit(2)} />}
      <article className="srep-body">
        <p className="srep-who">{name ? `${name} · ` : ''}무료 사주</p>
        <h1 className="srep-title">
          {who}은 {dm.ko}{ELEMENT_KO[dm.element]},
          <br />
          {image}의 기운
        </h1>
        <figure className="srep-art">
          <img src={faceSrc(host, 'free')} alt={`${host.name} 그림`} decoding="async" />
        </figure>
        {intro ? (
          <div className="srep-intro">
            <Markdown text={call(intro)} terms={false} />
          </div>
        ) : (
          st.status === 'loading' && <p className="srep-wait">천둥도사가 여덟 글자를 읽고 있어요…</p>
        )}
        {data?.keyword && <blockquote className="srep-quote">{data.keyword}</blockquote>}

        <section className="srep-sec">
          <h2>여덟 글자에서 읽은 것</h2>
          <p>
            {who}은 <strong>{chart.pillars.day.stem}{chart.pillars.day.branch}</strong>일에 태어난 <strong>{chart.animal}띠</strong>예요. 타고난 바탕은 <strong>{dm.ko}{ELEMENT_KO[dm.element]}</strong>, {image}의 기운이에요.
          </p>
          <p>
            다섯 기운 가운데 <strong>{PLAIN[strong]}({ELEMENT_HANJA[strong]})</strong> 기운이 가장 많고
            {missing.length ? <>, <strong>{missing.map((e) => `${PLAIN[e]}(${ELEMENT_HANJA[e]})`).join('·')}</strong> 기운은 비어 있어요.</> : <>, 다섯 기운이 모두 들어 있어요.</>} 밝게 드러나는 양의 글자는 {yang}개, 안으로 머무는 음의 글자는 {total - yang}개예요.
          </p>
          {(data?.color || data?.number) && (
            <p>
              {data?.color && <>나에게 맞는 색은 <strong>{data.color}</strong></>}
              {data?.color && data?.number ? ', ' : ''}
              {data?.number && <>행운의 숫자는 <strong>{data.number}번</strong></>}
              이에요.
            </p>
          )}
        </section>

        {rest.map((x) => (
          <section key={x.title} className="srep-sec">
            <h2>{x.title}</h2>
            <Markdown text={call(x.text)} terms={false} />
          </section>
        ))}
        {st.status === 'error' && (
          <div className="notice">
            <p>{st.error}</p>
            <button type="button" className="btn-ghost" onClick={() => load(true)}>
              다시 받기
            </button>
          </div>
        )}
        {st.end && <p className="notice">{END_MESSAGES[st.end]}</p>}

        <section className="srep-sec nm-rep-next">
          <h2>더 알고 싶다면</h2>
          <button type="button" className="nm-rep-main" onClick={() => go('overall', '/story/life')}>
            평생 사주 — 성향·재물·직업·연애와 10년마다 바뀌는 흐름
          </button>
          <button type="button" className="nm-rep-sub" onClick={() => go('newyear', '/story/newyear')}>
            {NEXT_YEAR} 신년운세 — 한 해의 흐름과 달마다의 운
          </button>
        </section>
        <ResultShare
          ready={st.status !== 'loading'}
          title="무료 사주를 나눠 보세요"
          path="/story/free"
          item="free"
          kakao={{ title: `나는 ${dm.ko}${ELEMENT_KO[dm.element]} 일간이래요`, description: `${image}의 기운을 타고났대요. 나도 무료로 내 사주를 볼까요?`, button: '무료 사주 보기' }}
        />
      </article>
    </div>
  );
}
