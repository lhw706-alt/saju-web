// 신년운세 결과 — 청명 선생이 읽어 주는 어두운 긴 글 (2026-12-03 사용자 지시: 평생 사주와 같은 방식)
// 맛보기(newyear — 지난해 돌아보기·총운)는 누구나 → 나머지 장(nyw·nyl·nyf·nyq1·nyq2, 2026-12-03 참고 이미지로 10장)은 '전체 보기' → 로그인 → 처음 한 번 휴대폰 인증 → 열림.
// 장마다 '제N장 · 풀이 목록 · 청명 선생 한마디' + 계산값 그림(올해의 기운 카드·열두 달 흐름). 전체 보기 칸이 보이면 나머지를 서버가 미리 만들어 둠.
import ReadProgress from './ReadProgress.jsx';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ELEMENT_KO } from '../lib/saju.js';
import { NEXT_YEAR } from '../lib/topics.js';
import { streamReading, prefetchReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import { peekFresh, clearFresh } from '../lib/storage.js';
import { dosaById, portraitSrc, faceSrc, productArtSrc } from '../lib/dosas.js';
import { forServer, myName, withName } from '../lib/callName.js';
import { trackEvent } from '../lib/analytics.js';
import { fmtWon } from '../lib/products.js';
import { useUnlock } from '../lib/useUnlock.jsx';
import Markdown from './Markdown.jsx';
import Writing from './Writing.jsx';
import StepsAnalyze from './StepsAnalyze.jsx';
import WispIntro, { WispEmbers, wispStart } from './WispIntro.jsx';
import ResultShare from './ShareRow.jsx';
import { splitSections } from './NewYearMonthly.jsx';
import { ChapterCard, LockCard, SummaryBox, PayPackage, SaveRow, BookTeaser, BookPreview, PrintCover } from './LifeVisuals.jsx';
import { MonthsFlow } from './PairVisuals.jsx';
import AskMore from './AskMore.jsx';
import { HardMonths, GradeView, WealthGauge, LoveLine, GwiinView, ConditionView, newyearSummary2, newyearPreview } from './NewYearVisuals.jsx';

const KEY = 'newyearMonth';
const PREVIEW = ['newyear'];
const PARTS = ['newyear', 'nyw', 'nyl', 'nyf', 'nyq1', 'nyq2'];
const REST = PARTS.filter((id) => !PREVIEW.includes(id));
const clean = (t = '') => {
  let s = String(t).replace(/```(?:json)?[\s\S]*?```/g, '');
  const open = s.indexOf('```');
  return open >= 0 ? s.slice(0, open) : s;
};
const EASY = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };

// 장 구성 — title 은 풀이 글의 ## 제목과 같아야 그 글이 들어감
const CH = [
  { part: 'newyear', title: `${NEXT_YEAR - 1}년 돌아보기`, items: ['한 해 동안 나를 움직인 기운', '유난히 버거웠던 때', '그래서 남은 것'], say: '새해를 보기 전에, 지나온 한 해부터 같이 짚어 봐요.', visual: 'hard' },
  { part: 'newyear', title: `${NEXT_YEAR}년 총운`, alt: '미리보기', items: ['나의 총운 등급', '분야별 운 한눈에', '삼재와 한 해의 큰 흐름', '힘을 쓸 일과 조심할 일'], say: '내년 바람이 어느 쪽에서 부는지, 등급부터 알려 드릴게요.', visual: 'grade' },
  { part: 'nyw', title: '재물운', items: [`${NEXT_YEAR}년, 내 재물운은 몇 점일까`, '돈이 들어오는 때와 모이는 방식', '나도 모르게 새는 곳', `${NEXT_YEAR}~${NEXT_YEAR + 2}년 재물 흐름`, '계약·문서 앞에서 볼 것'], say: '버는 것보다 새는 구멍부터 막아야 남아요. 지갑부터 들여다볼게요.', visual: 'wealth', hooks: ['돈이 들어오는 달', '나도 모르게 새는 곳', `${NEXT_YEAR}~${NEXT_YEAR + 2}년 3년 흐름`, '도장 찍기 전에 볼 것'] },
  { part: 'nyw', title: '직업운', items: ['좋은 달과 조심할 달', '내가 인정받는 방식', '새로 시작해도 되는 해일까', '일에서 만나는 귀인과 악연', '평판과 자리'], say: '열심히 하는데 제자리 같다면, 인정받는 때가 따로 있어요.', hooks: ['일이 풀리는 달', '옮겨도 되는 해인지', '나를 끌어 줄 사람과 멀리할 사람'] },
  { part: 'nyl', title: '합격운과 당첨운', items: ['도전해 볼 만한 시험과 응모', '실력파일까 운이 따르는 쪽일까', '학업·시험운', '붙기 좋은 달, 조심할 달', '운을 올리는 환경'], say: '시험도 응모도 운이 들어올 때 해야 해요. 붙기 좋은 달을 짚어 드릴게요.', hooks: ['나의 승부 스타일', '붙기 좋은 달', '운을 올리는 공부 환경'] },
  { part: 'nyl', title: '연애운', items: ['나에게 오는 인연', '피하면 좋은 인연', '달마다의 연애 흐름', '마음이 열리는 달', '막히는 달과 그 이유'], say: '잡아야 할 인연과 걸러야 할 인연이 있어요. 미리 알려 드릴게요.', visual: 'love', hooks: ['나에게 오는 인연의 모습', '피하면 좋은 인연', '마음이 막히는 달과 이유'] },
  { part: 'nyf', title: '가족과 귀인', items: ['집안의 분위기', '올해 더 챙길 사람', '나를 도울 귀인의 모습', '귀인을 만나기 쉬운 곳과 때', '거리를 둘 관계'], say: '누구를 곁에 두느냐가 한 해를 바꿔요.', visual: 'gwiin', hooks: ['올해 더 챙길 가족', '귀인을 만나기 쉬운 곳과 때', '거리를 둘 관계의 신호'] },
  { part: 'nyf', title: '건강과 컨디션', items: ['컨디션이 떨어지기 쉬운 때', '무리하기 쉬운 습관', '나에게 맞는 쉬는 법'], say: '몸이 보내는 신호를 미리 알면 덜 지쳐요.', visual: 'cond', hooks: ['무리하기 쉬운 습관', '나에게 맞는 쉬는 법'] },
  { part: 'nyq', title: '분기별 운세', items: ['1~3월, 1분기', '4~6월, 2분기', '7~9월, 3분기', '10~12월, 4분기'], say: '열두 달, 언제 달리고 언제 쉴지 분기마다 짚어 드릴게요.', visual: 'months', hooks: ['분기마다 힘 받는 일', '분기마다 조심할 일'] },
  { part: 'nyq2', title: '길흉육조', items: ['올해 찾아올 좋은 일 세 가지', '조심할 일 세 가지', '복을 부르는 작은 습관', '마음에 품은 질문에 대한 답'], say: '좋은 일과 조심할 일, 달력에 적어 두고 자주 꺼내 보세요.', hooks: ['올해 찾아올 좋은 일 세 가지', '조심할 일 세 가지', '내 질문에 대한 청명 선생의 답'] },
];

export default function NewYearStory({ chart, input, member, openLogin }) {
  const navigate = useNavigate();
  const host = dosaById('cheongmyeong');
  const [parts, setParts] = useState({});
  const [fresh, setFresh] = useState(peekFresh);
  const [lit, setLit] = useState(wispStart); // 도깨비불: 0 보는 중 · 1 펼치는 중 · 2 다 펼침 (결제창에서 돌아오면 2 — 다시 안 보임)
  useEffect(() => clearFresh(), []);
  const { gate, open, unlock, modal, won } = useUnlock({ member, openLogin, item: KEY, input: forServer(input), loginReason: `로그인하면 ${NEXT_YEAR} 신년운세를 끝까지 볼 수 있어요. 계정이 없으면 바로 가입할 수 있어요.` });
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
    // 2026-12-04: 손님이 결제창을 띄웠을 때만 (useUnlock onPayStart)
    if (prefetched.current || open) return;
    prefetched.current = true;
    const memo = localParts(input, KEY);
    REST.filter((id) => !memo[id]).forEach((id) =>
      prefetchReading({ input, topic: id })
    );
  };
  useEffect(() => {
    if (gate !== 'locked' || fresh) return undefined;
    // 결제창이 뜨면(PayButton payFor → 'saju:pay-start') 나머지 장을 서버가 미리 만들기 시작 — 돌아왔을 때 기다리지 않게
    const go = () => prefetch();
    window.addEventListener('saju:pay-start', go);
    return () => window.removeEventListener('saju:pay-start', go);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate, fresh]);
  const openAll = () => {
    unlock(); // 결제 꺼짐이면 '결제 준비 중', 켜지면 결제창
  };
  const wasOpen = useRef(open);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    if (open && !wasOpen.current && gate) setOpening(true);
    wasOpen.current = open;
  }, [open, gate]);

  const secs = useMemo(() => Object.fromEntries(['newyear', 'nyw', 'nyl', 'nyf', 'nyq2'].map((id) => [id, splitSections(clean(parts[id]?.text))])), [parts]);
  const yearLead = useMemo(() => clean(parts.newyear?.text).split(/^##\s+/m)[0].trim(), [parts.newyear?.text]);
  const months = useMemo(() => ['nyq1', 'nyq2'].flatMap((id) => splitSections(clean(parts[id]?.text))).filter((m) => /분기/.test(m.title)), [parts]);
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
          dosaId="cheongmyeong" item="newyear"
          who="청명 선생이 나머지 장을 펼치고 있어요"
          maxMs={50000}
          list={[
            { doing: '재물·직업 펼치는 중', done: <>재물운·직업운</> },
            { doing: '합격·연애 펼치는 중', done: <>합격운·연애운</> },
            { doing: '가족·귀인·건강 펼치는 중', done: <>가족과 귀인·건강</> },
            { doing: '분기별 운세와 길흉육조 펼치는 중', done: <>분기별 운세·길흉육조</> },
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
        <StepsAnalyze dosaId="cheongmyeong" item="newyear" who={`청명 선생이 ${NEXT_YEAR}년을 읽고 있어요`} list={steps} ready={ready} maxMs={58000} onDone={() => { setFresh(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  const textOf = (c) => {
    if (c.part === 'nyq') return null;
    const list = secs[c.part] || [];
    const norm = (t) => t.replace(/\s/g, '');
    return (list.find((x) => norm(x.title) === norm(c.title)) || (c.alt && list.find((x) => x.title.includes(c.alt))))?.text || '';
  };

  return (
    <div className={`srep nm-rep${lit ? ' is-lit' : ''}`} style={style}>
      {Top}
      {lit > 0 && <WispEmbers element={chart.dayMaster.element} />}
      {lit > 1 && <ReadProgress color={host.tone[0]} />}
      {lit < 2 && <WispIntro chart={chart} name={name} tone={host.tone[0]} who={host.name} onOpen={() => setLit(1)} onDone={() => setLit(2)} />}
      <article className={`srep-body${open ? ' sbook lfv-print' : ''}`}>
        {open && <PrintCover item="newyear" dosa={host} title={`${NEXT_YEAR} 신년운세 풀이 책`} who={who} chart={chart} />}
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
          <img src={faceSrc(host, 'newyear')} alt={`${host.name} 그림`} decoding="async" />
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
          const st = c.part === 'nyq' ? parts.nyq1 : parts[c.part];
          return (
            <Fragment key={c.title}>
            <section id={i === 2 ? 'ny-rest' : undefined} className="srep-sec lfv-sec">
              <ChapterCard no={i + 1} title={c.title} items={c.items} say={c.say} dosa="cheongmyeong" />
              {c.visual === 'hard' && <HardMonths chart={chart} year={NEXT_YEAR - 1} open={open} />}
              {c.visual === 'grade' && <GradeView chart={chart} year={NEXT_YEAR} who={who} />}
              {c.visual === 'wealth' && <WealthGauge chart={chart} year={NEXT_YEAR} open={open} onOpen={openAll} />}
              {c.visual === 'love' && <LoveLine chart={chart} year={NEXT_YEAR} open={open} onOpen={openAll} />}
              {c.visual === 'gwiin' && <GwiinView chart={chart} year={NEXT_YEAR} open={open} />}
              {c.visual === 'cond' && <ConditionView chart={chart} year={NEXT_YEAR} open={open} />}
              {c.visual === 'months' && <MonthsFlow chart={chart} year={NEXT_YEAR} open={open} onOpen={openAll} />}
              {locked ? (
                <div className="lfv-peek">
                  <p className="srep-blur" aria-hidden="true">
                    {who}의 {EASY[strong]} 기운이 {ny.ganzhi}년을 만나면 {c.title}에서 힘을 받는 때와 조심할 때가 분명히 갈려요. 청명 선생이 달과 계절을 짚어 드려요.
                  </p>
                  <LockCard hooks={c.hooks} label={`${c.title} 펼쳐 보기`} onOpen={openAll} />
                </div>
              ) : c.part === 'nyq' ? (
                months.length > 0 && parts.nyq1?.status !== 'loading' && parts.nyq2?.status !== 'loading' ? (
                  months.map((m) => (
                    <div key={m.title} className="srep-month">
                      <h3>{m.title}</h3>
                      <Markdown text={call(m.text)} terms={false} />
                    </div>
                  ))
                ) : (
                  st?.status === 'loading' && <Writing text="청명 선생이 이 장을 쓰고 있어요" />
                )
              ) : txt && st?.status !== 'loading' ? (
                <div className="lfv-text">
                  <Markdown text={call(txt)} terms={false} />
                </div>
              ) : (
                st?.status === 'loading' && <Writing text="청명 선생이 이 장을 쓰고 있어요" />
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

        <SummaryBox title={`${who}의 ${NEXT_YEAR}년 요약`} groups={newyearSummary2(chart, NEXT_YEAR)} open={open} />
        {/* 맛보기 끝 — 연애·재회와 같은 순서: 요약 → PDF 모자이크 → 풀이 책 미리 보기 → 읽고 나면 → 결제 영역 (2026-12-03) */}
        {!open && <BookTeaser item="newyear" dosa={host} art={productArtSrc('newyear')} title={`${NEXT_YEAR} 신년운세 풀이 책`} chapters={CH.map((x) => x.title)} who={who} />}
        {!open &&
          (() => {
            const pv = newyearPreview(chart, NEXT_YEAR, who);
            return <BookPreview title={`${NEXT_YEAR} 신년운세 풀이 책`} chapters={pv.chapters.map((c) => ({ ...c, line: call(c.line), hidden: call(c.hidden), more: `이 장 전체 약 1,700자 · 풀이 ${c.n}개` }))} after={pv.after} />;
          })()}
        {!open ? (
          <PayPackage
            dosa={host}
            item="newyearMonth"
            eyebrow={won > 0 ? `${NEXT_YEAR} 신년운세 전체 풀이` : `${NEXT_YEAR} 신년운세 전체 풀이 · 지금은 무료`}
            title={`청명 선생의 ${NEXT_YEAR} 신년운세 풀이 책`}
            lead={`여기까지는 맛보기예요. 풀이 책에서는 청명 선생이 ${NEXT_YEAR}년의 기운과 ${who}의 여덟 글자를 함께 놓고, 재물·직업·합격·연애·가족과 귀인·건강부터 분기별 운세와 길흉육조까지 열 장으로 끝까지 써 드려요.`}
            chapters={CH.map((c) => c.title)}
            perChar={1600}
            won={won}
            cta={`내 ${NEXT_YEAR}년 끝까지 읽기`}
            onPay={openAll}
            member={member}
          />
        ) : (
          restDone && <SaveRow />
        )}

        {/* 2026-12-03 사용자 지시: 유료 풀이 끝에서 다른 풀이로 보내지 않음. 공유는 모든 장을 다 받은 뒤에만 */}
        {open && !loading && restDone && (<>
          <AskMore paid="newyearMonth" dosaId="cheongmyeong" input={input} who={who} />
          <ResultShare
            title="신년운세를 나눠 보세요"
            path="/story/newyear"
            item="newyear"
            kakao={{ title: `청명 선생이 본 나의 ${NEXT_YEAR} 신년운세`, description: '내 사주로 본 한 해의 흐름과 달마다의 운이에요. 나도 볼까요?', button: '신년운세 보기' }}
          />
        </>)}
        {modal}
      </article>
    </div>
  );
}
