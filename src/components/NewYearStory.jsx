// 신년운세 결과 — 청명 선생이 읽어 주는 어두운 긴 글 (2026-12-03 사용자 지시: 홍선 도령 이야기 레포트와 같은 UI)
// 풀이 받기는 NewYearMonthly 와 같음(newyear·ny2·ny3·nym1·nym2 동시, 기억한 풀이 재사용). 지금은 모두 무료라(products.js FREE_ALL)
// 결제 카드 없이 로그인 회원에게 바로 — 비회원은 로그인 안내(서버도 로그인 회원만 풀어 줌).
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENT_KO } from '../lib/saju.js';
import { NEXT_YEAR } from '../lib/topics.js';
import { streamReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import { peekFresh, clearFresh } from '../lib/storage.js';
import { dosaById, portraitSrc } from '../lib/dosas.js';
import { myName, withName } from '../lib/callName.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from './Markdown.jsx';
import StepsAnalyze from './StepsAnalyze.jsx';
import ResultShare from './ShareRow.jsx';
import { splitSections } from './NewYearMonthly.jsx';

const KEY = 'newyearMonth';
const PARTS = ['newyear', 'ny2', 'ny3', 'nym1', 'nym2'];
const clean = (t = '') => {
  let s = String(t).replace(/```(?:json)?[\s\S]*?```/g, '');
  const open = s.indexOf('```');
  return open >= 0 ? s.slice(0, open) : s;
};
const EASY = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };

export default function NewYearStory({ chart, input, member, openLogin }) {
  const navigate = useNavigate();
  const host = dosaById('cheongmyeong');
  const [parts, setParts] = useState({});
  const [fresh, setFresh] = useState(peekFresh);
  useEffect(() => clearFresh(), []);

  const load = async () => {
    const memo = localParts(input, KEY);
    const have = Object.fromEntries(PARTS.filter((id) => memo[id]).map((id) => [id, { text: memo[id], status: 'done' }]));
    let todo = PARTS.filter((id) => !have[id]);
    if (todo.length) {
      const srv = await serverParts(input, KEY);
      todo.forEach((id) => {
        if (srv[id]) {
          have[id] = { text: srv[id], status: 'done' };
          rememberPart(input, KEY, id, srv[id]);
        }
      });
      todo = todo.filter((id) => !have[id]);
    }
    setParts(have);
    if (todo.length) trackEvent('reading_start', { topic: 'newyear' });
    await Promise.all(
      todo.map(async (id) => {
        const update = (patch) => setParts((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
        update({ text: '', status: 'loading' });
        const r = await streamReading({ input, topic: id, onText: (text) => update({ text }) }).catch(() => ({ error: '네트워크 연결을 확인해 주세요.' }));
        update({ text: r.text || '', status: r.error ? 'error' : 'done', error: r.error, end: r.end });
        if (!r.error && r.text && !r.end) rememberPart(input, KEY, id, r.text, { member: true });
      })
    );
  };
  useEffect(() => {
    if (member) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);

  const yearSecs = useMemo(() => ['newyear', 'ny2', 'ny3'].flatMap((id) => splitSections(clean(parts[id]?.text))), [parts]);
  const yearLead = useMemo(() => clean(parts.newyear?.text).split(/^##\s+/m)[0].trim(), [parts.newyear?.text]);
  const months = useMemo(() => ['nym1', 'nym2'].flatMap((id) => splitSections(clean(parts[id]?.text))).map((m) => ({ ...m, title: m.title.replace(/^\d{4}년\s*/, '') })), [parts]);
  const intro = yearLead || yearSecs[0]?.text || '';
  const rest = yearLead ? yearSecs : yearSecs.slice(1);
  const loading = PARTS.some((id) => parts[id]?.status === 'loading');
  const failed = PARTS.map((id) => parts[id]).find((p) => p?.status === 'error' || (p?.status === 'done' && p.end && p.end !== 'refusal'));
  const ready = intro.length > 60 || months.length > 0 || Boolean(failed);

  const dm = chart.dayMaster;
  const ny = chart.nextSeun;
  const name = myName();
  const who = name ? `${name}님` : '당신';
  const call = (t) => withName(t, name);
  const style = { '--ring': host.tone[0], '--ring-deep': host.tone[1] };
  const strong = Object.keys(EASY).reduce((a, e) => (chart.elements[e] > chart.elements[a] ? e : a), 'wood');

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
  const steps = [
    { doing: '여덟 글자 펼치는 중', done: <><b>{dm.ko}{ELEMENT_KO[dm.element]}</b>의 기운으로 태어났어요</> },
    { doing: `${NEXT_YEAR}년 하늘의 기운 읽는 중`, done: <>{NEXT_YEAR}년은 <b>{ny.ganzhi}({ny.ko})년</b>이에요</> },
    { doing: '두 기운이 만나는 곳 찾는 중', done: <><b>{EASY[strong]}</b> 기운이 많은 사주와 새해의 기운을 맞춰 봤어요</> },
    { doing: '열두 달을 하나씩 짚는 중', done: <>달마다의 흐름을 짚었어요</> },
    { doing: '청명 선생이 한 해를 정리하는 중', done: <>한 해의 이야기를 펼칠 준비가 됐어요</> },
  ];

  if (member === false) {
    return (
      <div className="srep nm-rep" style={style}>
        {Top}
        <article className="srep-body">
          <h1 className="srep-title">로그인하면 {NEXT_YEAR} 신년운세를 바로 풀어 드려요</h1>
          <p className="srep-wait">신년운세는 회원에게 무료로 열려 있어요.</p>
          <button type="button" className="nm-rep-main" onClick={() => openLogin?.(`로그인하면 청명 선생이 ${NEXT_YEAR} 신년운세를 바로 풀어 드려요.`)}>
            로그인하고 신년운세 보기
          </button>
        </article>
      </div>
    );
  }
  if (!member) return <div className="srep" style={style}>{Top}</div>; // 로그인 확인 전
  if (fresh) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze dosaId="cheongmyeong" who={`청명 선생이 ${NEXT_YEAR}년을 읽고 있어요`} list={steps} ready={ready} onDone={() => { setFresh(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  return (
    <div className="srep nm-rep" style={style}>
      {Top}
      <article className="srep-body">
        <p className="srep-who">
          {name ? `${name} · ` : ''}
          {NEXT_YEAR} 신년운세
        </p>
        <h1 className="srep-title">
          {who}의 {NEXT_YEAR}년,
          <br />
          {ny.ganzhi}({ny.ko})년의 흐름
        </h1>
        <figure className="srep-art">
          <img src={portraitSrc(host, 'face')} alt={`${host.name} 그림`} decoding="async" />
        </figure>
        {intro ? (
          <div className="srep-intro">
            <Markdown text={call(intro)} terms={false} />
          </div>
        ) : (
          <p className="srep-wait">청명 선생이 한 해의 흐름을 읽고 있어요…</p>
        )}
        <blockquote className="srep-quote">
          {dm.ko}{ELEMENT_KO[dm.element]}의 사람, {ny.ganzhi}년을 만나다
        </blockquote>
        {rest.map((x) => (
          <section key={x.title} className="srep-sec">
            <h2>{x.title}</h2>
            <Markdown text={call(x.text)} terms={false} />
          </section>
        ))}
        {months.length > 0 && (
          <section className="srep-sec">
            <h2>{NEXT_YEAR}년 달마다의 흐름</h2>
            {months.map((m) => (
              <div key={m.title} className="srep-month">
                <h3>{m.title}</h3>
                <Markdown text={call(m.text)} terms={false} />
              </div>
            ))}
          </section>
        )}
        {loading && intro && <p className="srep-wait">이어지는 이야기를 쓰고 있어요…</p>}
        {failed && (
          <div className="notice">
            <p>{failed.error || END_MESSAGES[failed.end] || END_MESSAGES.error}</p>
            <button type="button" className="btn-ghost" onClick={load}>
              다시 받기
            </button>
          </div>
        )}

        <section className="srep-sec nm-rep-next">
          <h2>더 알고 싶다면</h2>
          <button type="button" className="nm-rep-main" onClick={() => navigate('/story/today')}>
            오늘의 운세 보기
          </button>
          <button type="button" className="nm-rep-sub" onClick={() => navigate('/story/life')}>
            평생 사주 — 성향·재물·직업·연애와 10년마다 바뀌는 흐름
          </button>
        </section>
        <ResultShare
          title="신년운세를 나눠 보세요"
          path="/story/newyear"
          kakao={{ title: `청명 선생이 본 나의 ${NEXT_YEAR} 신년운세`, description: '내 사주로 본 한 해의 흐름과 달마다의 운이에요. 나도 볼까요?', button: '신년운세 보기' }}
        />
      </article>
    </div>
  );
}
