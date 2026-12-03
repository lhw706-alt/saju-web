// 신년운세 결과 — 청명 선생이 읽어 주는 어두운 긴 글 (2026-12-03 사용자 지시: 평생 사주와 같은 방식)
// 맛보기(newyear — 돌아보기·미리보기·올해의 한 줄)는 누구나 → 나머지 장(ny2·ny3·nym1·nym2)은 '전체 보기' → 로그인 → 처음 한 번 휴대폰 인증 → 열림.
// 장마다 '제N장 · 풀이 목록 · 청명 선생 한마디' + 계산값 그림(올해의 기운 카드·열두 달 흐름). 전체 보기 칸이 보이면 나머지를 서버가 미리 만들어 둠.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENT_KO } from '../lib/saju.js';
import { NEXT_YEAR } from '../lib/topics.js';
import { streamReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import { peekFresh, clearFresh } from '../lib/storage.js';
import { dosaById, portraitSrc, productArtSrc } from '../lib/dosas.js';
import { forServer, myName, withName } from '../lib/callName.js';
import { trackEvent } from '../lib/analytics.js';
import { fmtWon } from '../lib/products.js';
import { useUnlock } from '../lib/useUnlock.jsx';
import Markdown from './Markdown.jsx';
import StepsAnalyze from './StepsAnalyze.jsx';
import ResultShare from './ShareRow.jsx';
import { splitSections } from './NewYearMonthly.jsx';
import { ChapterCard, LockCard, SummaryBox, PayPackage, SaveRow, BookTeaser } from './LifeVisuals.jsx';
import { YearCard, MonthsFlow, newyearSummary } from './PairVisuals.jsx';

const KEY = 'newyearMonth';
const PREVIEW = ['newyear'];
const PARTS = ['newyear', 'ny2', 'ny3', 'nym1', 'nym2'];
const REST = PARTS.filter((id) => !PREVIEW.includes(id));
const clean = (t = '') => {
  let s = String(t).replace(/```(?:json)?[\s\S]*?```/g, '');
  const open = s.indexOf('```');
  return open >= 0 ? s.slice(0, open) : s;
};
const EASY = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };

// 장 구성 — title 은 풀이 글의 ## 제목과 같아야 그 글이 들어감
const CH = [
  { part: 'newyear', title: `${NEXT_YEAR - 1}년 돌아보기`, items: ['한 해 동안 나를 움직인 기운', '많았을 법한 순간', '남은 숙제'], say: '새해를 보기 전에, 지나온 한 해부터 짚어 봅시다.' },
  { part: 'newyear', title: `${NEXT_YEAR}년 미리보기`, items: ['한 해의 큰 흐름', '계절마다의 흐름', '힘을 쓸 일과 조심할 일'], say: '내년 바람이 어느 쪽에서 부는지 함께 봅시다.', visual: 'year' },
  { part: 'ny2', title: '재물운', items: ['들어오는 돈의 흐름', '돈이 붙는 때', '새는 곳 막기'], say: '돈은 들어올 때보다 머물 때를 알아야 합니다.', hooks: [`${NEXT_YEAR}년 돈이 들어오는 길`, '나도 모르게 새는 곳', '큰돈을 움직이기 좋은 때'] },
  { part: 'ny2', title: '일·학업운', items: ['일에서 힘 받는 때', '자리를 옮길 기운', '실력을 쌓을 곳'], say: '한 해 동안 어디에 힘을 실을지 정해 봅시다.', hooks: ['인정받기 쉬운 때', '자리를 옮겨도 되는지', '올해 꼭 배워 둘 것'] },
  { part: 'ny2', title: '연애·결혼운', items: ['인연이 드는 때', '관계가 깊어지는 때', '조심할 마음'], say: '인연도 때를 타고 옵니다.', hooks: ['새 인연이 들어오는 계절', '지금 관계가 깊어지는 때', '마음이 흔들리기 쉬운 달'] },
  { part: 'ny3', title: '가족운', items: ['집안의 분위기', '챙겨야 할 사람', '가족과 함께할 일'], say: '가까운 사람일수록 한 해의 흐름을 같이 탑니다.', hooks: ['올해 더 챙겨야 할 가족', '집안에 생기기 쉬운 변화', '가족과 함께하면 좋은 일'] },
  { part: 'ny3', title: '귀인과 악연', items: ['도움이 되는 사람', '만나기 쉬운 곳', '거리를 둘 관계'], say: '누구를 곁에 두느냐가 한 해를 바꿉니다.', hooks: ['나를 끌어 줄 사람의 모습', '그 사람을 만나기 쉬운 곳', '멀리해야 할 관계의 신호'] },
  { part: 'ny3', title: '질문에 대한 답', items: ['지금 고민에 대한 답', '해 볼 일 두 가지'], say: '마음에 품은 질문에 답을 드리지요.', hooks: ['내 고민에 대한 청명 선생의 답', `${NEXT_YEAR}년에 해 볼 일 두 가지`] },
  { part: 'nym', title: `${NEXT_YEAR}년 달마다의 흐름`, items: ['1월부터 12월까지', '힘 받는 달과 쉬어 갈 달', '그달에 할 일'], say: '열두 달을 하나씩 짚어 드리겠습니다.', visual: 'months', hooks: ['힘 받는 달 세 개', '쉬어 가야 할 달', '달마다 해 두면 좋은 일'] },
];

export default function NewYearStory({ chart, input, member, openLogin }) {
  const navigate = useNavigate();
  const host = dosaById('cheongmyeong');
  const [parts, setParts] = useState({});
  const [fresh, setFresh] = useState(peekFresh);
  useEffect(() => clearFresh(), []);
  const { gate, open, unlock, modal, won } = useUnlock({ member, openLogin, item: KEY, input: { ...forServer(input), year: NEXT_YEAR }, loginReason: `로그인하면 ${NEXT_YEAR} 신년운세를 끝까지 볼 수 있어요. 계정이 없으면 바로 가입할 수 있어요.` });
  const started = useRef(new Set());

  const load = async (ids) => {
    const memo = localParts(input, KEY);
    const have = Object.fromEntries(ids.filter((id) => memo[id]).map((id) => [id, { text: memo[id], status: 'done' }]));
    let todo = ids.filter((id) => !have[id]);
    if (todo.length && member) {
      const srv = await serverParts(input, KEY);
      todo.forEach((id) => {
        if (srv[id]) {
          have[id] = { text: srv[id], status: 'done' };
          rememberPart(input, KEY, id, srv[id]);
        }
      });
      todo = todo.filter((id) => !have[id]);
    }
    setParts((p) => ({ ...p, ...have }));
    if (todo.length) trackEvent('reading_start', { topic: 'newyear' });
    await Promise.all(
      todo.map(async (id) => {
        const update = (patch) => setParts((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
        update({ text: '', status: 'loading' });
        const r = await streamReading({ input, topic: id, onText: (text) => update({ text }) }).catch(() => ({ error: '네트워크 연결을 확인해 주세요.' }));
        update({ text: r.text || '', status: r.error ? 'error' : 'done', error: r.error, end: r.end });
        if (!r.error && r.text && !r.end) rememberPart(input, KEY, id, r.text, { member: Boolean(member) });
      })
    );
  };
  // 맛보기는 누구나, 열리면 나머지도 (열릴 때 진행 중인 요청은 그대로)
  useEffect(() => {
    if (!gate) return;
    const ids = (open ? PARTS : PREVIEW).filter((id) => !started.current.has(id));
    ids.forEach((id) => started.current.add(id));
    if (ids.length) load(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate]);
  // 전체 보기 칸이 보이면 나머지 장을 서버가 미리 만들어 둠 (글은 안 옴)
  const prefetched = useRef(false);
  const prefetch = () => {
    if (prefetched.current || open) return;
    prefetched.current = true;
    const memo = localParts(input, KEY);
    REST.filter((id) => !memo[id]).forEach((id) =>
      fetch('/api/reading', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input: forServer(input), topic: id, prefetch: true }) }).catch(() => {})
    );
  };
  useEffect(() => {
    if (gate !== 'locked' || fresh) return undefined;
    const el = document.getElementById('srep-pay');
    if (!el || !('IntersectionObserver' in window)) return prefetch();
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (prefetch(), io.disconnect()), { rootMargin: '0px 0px 300px 0px' });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate, fresh]);
  const openAll = () => {
    prefetch();
    unlock();
  };
  const wasOpen = useRef(open);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    if (open && !wasOpen.current && gate) setOpening(true);
    wasOpen.current = open;
  }, [open, gate]);

  const secs = useMemo(() => Object.fromEntries(['newyear', 'ny2', 'ny3'].map((id) => [id, splitSections(clean(parts[id]?.text))])), [parts]);
  const yearLead = useMemo(() => clean(parts.newyear?.text).split(/^##\s+/m)[0].trim(), [parts.newyear?.text]);
  const months = useMemo(() => ['nym1', 'nym2'].flatMap((id) => splitSections(clean(parts[id]?.text))).map((m) => ({ ...m, title: m.title.replace(/^\d{4}년\s*/, '') })), [parts]);
  const oneLine = (secs.newyear || []).find((x) => /한 줄/.test(x.title))?.text || '';
  const shown = open ? PARTS : PREVIEW;
  const loading = shown.some((id) => parts[id]?.status === 'loading');
  const failed = shown.map((id) => parts[id]).find((p) => p?.status === 'error' || (p?.status === 'done' && p.end && p.end !== 'refusal'));
  const ready = PREVIEW.every((id) => parts[id] && parts[id].status !== 'loading'); // 글이 다 써진 뒤에 보여 줌 (2026-12-03)
  const restDone = REST.every((id) => parts[id] && parts[id].status !== 'loading');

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

  if (!gate) return <div className="srep" style={style}>{Top}</div>; // 로그인 확인 전
  if (opening) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze
          dosaId="cheongmyeong"
          who="청명 선생이 나머지 장을 펼치고 있어요"
          maxMs={50000}
          list={[
            { doing: '재물·일·연애 펼치는 중', done: <>재물·일·연애</> },
            { doing: '가족·귀인·질문 펼치는 중', done: <>가족·귀인·질문에 대한 답</> },
            { doing: '열두 달 펼치는 중', done: <>달마다의 흐름</> },
          ]}
          ready={restDone}
          onDone={() => {
            setOpening(false);
            setTimeout(() => document.getElementById('ny-rest')?.scrollIntoView({ block: 'start' }), 60);
          }}
        />
        {modal}
      </div>
    );
  }
  if (fresh) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze dosaId="cheongmyeong" who={`청명 선생이 ${NEXT_YEAR}년을 읽고 있어요`} list={steps} ready={ready} maxMs={58000} onDone={() => { setFresh(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  const textOf = (c) => {
    if (c.part === 'nym') return null;
    return (secs[c.part] || []).find((x) => x.title.replace(/\s/g, '') === c.title.replace(/\s/g, ''))?.text || '';
  };

  return (
    <div className="srep nm-rep" style={style}>
      {Top}
      <article className={`srep-body${open ? ' sbook lfv-print' : ''}`}>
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
        {yearLead && parts.newyear?.status !== 'loading' ? (
          <div className="srep-intro">
            <Markdown text={call(yearLead)} terms={false} />
          </div>
        ) : null}
        <blockquote className="srep-quote">{oneLine ? call(oneLine) : `${dm.ko}${ELEMENT_KO[dm.element]}의 사람, ${ny.ganzhi}년을 만나다`}</blockquote>

        {CH.map((c, i) => {
          const locked = c.part !== 'newyear' && !open;
          const txt = textOf(c);
          const st = c.part === 'nym' ? parts.nym1 : parts[c.part];
          return (
            <Fragment key={c.title}>
            {i === 2 && !open && <BookTeaser item="newyear" dosa={host} art={productArtSrc('newyear')} title={`${NEXT_YEAR} 신년운세 풀이 책`} chapters={CH.map((x) => x.title)} who={who} />}
            <section id={i === 2 ? 'ny-rest' : undefined} className="srep-sec lfv-sec">
              <ChapterCard no={i + 1} title={c.title} items={c.items} say={c.say} dosa="cheongmyeong" />
              {c.visual === 'year' && <YearCard chart={chart} year={NEXT_YEAR} />}
              {c.visual === 'months' && <MonthsFlow chart={chart} year={NEXT_YEAR} open={open} onOpen={openAll} />}
              {locked ? (
                <div className="lfv-peek">
                  <p className="srep-blur" aria-hidden="true">
                    {who}의 {EASY[strong]} 기운이 {ny.ganzhi}년을 만나면 {c.title}에서 힘을 받는 때와 조심할 때가 분명히 갈려요. 청명 선생이 달과 계절을 짚어 드려요.
                  </p>
                  <LockCard hooks={c.hooks} label={`${c.title} 펼쳐 보기`} onOpen={openAll} />
                </div>
              ) : c.part === 'nym' ? (
                months.length > 0 && parts.nym1?.status !== 'loading' && parts.nym2?.status !== 'loading' ? (
                  months.map((m) => (
                    <div key={m.title} className="srep-month">
                      <h3>{m.title}</h3>
                      <Markdown text={call(m.text)} terms={false} />
                    </div>
                  ))
                ) : (
                  st?.status === 'loading' && <p className="srep-wait">청명 선생이 이 장을 쓰고 있어요…</p>
                )
              ) : txt && st?.status !== 'loading' ? (
                <div className="lfv-text">
                  <Markdown text={call(txt)} terms={false} />
                </div>
              ) : (
                st?.status === 'loading' && <p className="srep-wait">청명 선생이 이 장을 쓰고 있어요…</p>
              )}
            </section>
            </Fragment>
          );
        })}
        {failed && (
          <div className="notice">
            <p>{failed.error || END_MESSAGES[failed.end] || END_MESSAGES.error}</p>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const ids = shown.filter((id) => parts[id]?.status !== 'loading' && (parts[id]?.status === 'error' || parts[id]?.end));
                load(ids);
              }}
            >
              다시 받기
            </button>
          </div>
        )}

        <SummaryBox title={`${who}의 ${NEXT_YEAR}년 요약`} groups={newyearSummary(chart, NEXT_YEAR)} open={open} />
        {!open ? (
          <PayPackage
            dosa={host}
            eyebrow={won > 0 ? `${NEXT_YEAR} 신년운세 전체 풀이` : `${NEXT_YEAR} 신년운세 전체 풀이 · 지금은 무료`}
            title={`청명 선생의 ${NEXT_YEAR} 신년운세 풀이 책`}
            lead={`여기까지는 맛보기예요. 풀이 책에서는 청명 선생이 ${NEXT_YEAR}년의 기운과 ${who}의 여덟 글자를 함께 놓고, 재물·일·연애·가족·귀인부터 열두 달까지 끝까지 써 드려요.`}
            chapters={CH.map((c) => c.title)}
            perChar={700}
            won={won}
            cta={`내 ${NEXT_YEAR}년 끝까지 읽기`}
            onPay={openAll}
            member={member}
          />
        ) : (
          restDone && <SaveRow />
        )}

        {/* 2026-12-03 사용자 지시: 유료 풀이 끝에서 다른 풀이로 보내지 않음. 공유는 모든 장을 다 받은 뒤에만 */}
        {open && !loading && restDone && (
          <ResultShare
            title="신년운세를 나눠 보세요"
            path="/story/newyear"
            kakao={{ title: `청명 선생이 본 나의 ${NEXT_YEAR} 신년운세`, description: '내 사주로 본 한 해의 흐름과 달마다의 운이에요. 나도 볼까요?', button: '신년운세 보기' }}
          />
        )}
        {modal}
      </article>
    </div>
  );
}
