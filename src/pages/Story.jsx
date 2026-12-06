// 이야기로 보는 맛보기 사주 /story/:item (2026-12-02 사용자 지시 — 시범: 홍선 도령 연애·재회)
// 흐름: 들어옴(도사가 움직이며 맞이하는 대사) → '홍선 도령에게 연애 사주 보기' → /start?go=1 정보 입력 → /story/:item?s=1 이야기 맛보기
//       (고정 대본 + 계산값, 풀이 비용 0원 — src/lib/storyScripts.js) → 끝에 전체 풀이 책(결제) /result?v=book&t=:item
// 움직임: 지금은 그림 연출(천천히 다가오기·숨쉬듯 흔들림·꽃잎). dosas.js 의 video: true 면 public/dosa/v/<id>.mp4 를 같은 자리에 깜(나중에 교체).
// 화면 모양은 도사 대화(DosaTalk)의 .dtalk 를 같이 씀.
import { useEffect, useMemo, useRef, useState } from 'react';
import { rememberStory } from '../lib/recentStory.js';
import { createPortal } from 'react-dom';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { dosaById, portraitSrc, portraitVideo } from '../lib/dosas.js';
import { STORIES_BY_ITEM, INTRO_ONLY } from '../lib/storyScripts.js';
import { dayInRange } from '../components/DayReport.jsx';
import { ymdOf } from '../lib/topics.js';
import { computeSaju } from '../lib/saju.js';
import { loadInput, saveTopic } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';
import { useKeyboardSafe } from '../lib/useKeyboardSafe.js';
import StoryReport from '../components/StoryReport.jsx';
import DomainStory, { DOMAIN_ITEMS } from '../components/DomainStory.jsx';
import DosaStage from '../components/DosaStage.jsx';
import StepForm from '../components/StepForm.jsx';
import AskStep from '../components/AskStep.jsx';
import NameAskForm from '../components/NameAskForm.jsx';
import TarotAskForm, { TAROT_SETUP } from '../components/TarotAskForm.jsx';
import { ASKS } from '../lib/asks.js';
import { saveInput, markFresh, savePartner } from '../lib/storage.js';
import { loadMatchNames, saveMatchNames } from '../components/MatchStory.jsx';
import { guestCanView, markGuestView } from '../lib/history.js';
import { useOutletContext } from 'react-router-dom';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const STORY_KEY = 'saju:story'; // 입력을 마치면 이 이야기로 돌아옴 (Start.jsx 가 읽음)

// 한 줄씩 한 글자씩 (마침표 뒤엔 잠깐 쉼)
function useTyping(line) {
  const [shown, setShown] = useState(0);
  useEffect(() => setShown(reduced() ? line.length : 0), [line]);
  useEffect(() => {
    if (shown >= line.length) return;
    const ch = line[shown - 1];
    const id = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 300 : '.?!…,—'.includes(ch) ? 240 : 38);
    return () => clearTimeout(id);
  }, [shown, line]);
  return [shown, shown < line.length, () => setShown(line.length)];
}

// 도사 무대: 그림(또는 영상) + 움직임 + 꽃잎
// 솔직함 안내 — 도사 대사(말투가 도사마다 달라 어색함)가 아니라 시작 버튼 위 사이트 문구로 (2026-12-03 사용자 지시)
const HONEST_NOTE = '듣기 좋은 말만 골라 드리지 않아요. 여덟 글자에 보이는 그대로, 약한 곳도 솔직하게 짚어 드려요.';

export default function Story() {
  const { item } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { auth, openLogin } = useOutletContext() || {};
  // 회원 이름(가입 때 받은 이름)을 '불러 드릴 이름' 칸에 미리 채움 (2026-12-03 — 처리방침 ③). 예전 닉네임 회원은 비워 둠
  const memberName = auth?.user?.nameSet ? auth.user.nick : '';
  // 입력도 이 어두운 도사 화면 안에서 (2026-12-03 사용자 지시 — 흰 /start 화면으로 나가지 않음)
  const [asking, setAsking] = useState(false);
  const talkRef = useRef(null);
  useKeyboardSafe(talkRef, { on: asking }); // 이름 칸 등에 커서가 가면 키보드 위로 올려 보여 줌 (2026-12-05)
  const [pending, setPending] = useState(null); // 생년월일까지 받고 추가 질문을 기다리는 입력 (2026-12-03)
  const [pairMe, setPairMe] = useState(null); // 사주 궁합: 먼저 받은 내 정보 (2026-12-03)
  const [pairNames] = useState(loadMatchNames); // 이름 궁합에서 넘어왔으면 두 이름을 미리 채움
  const [day, setDay] = useState(''); // 지정일 운세: 운세를 볼 날 (2026-12-03)
  const [dayOk, setDayOk] = useState(false);
  const [dayErr, setDayErr] = useState(false);
  const st = STORIES_BY_ITEM[item] || INTRO_ONLY[item];
  const dosa = st && dosaById(st.dosa);
  const input = params.get('s') === '1' ? loadInput() : null;
  const chart = useMemo(() => {
    if (!input) return null;
    try {
      return computeSaju(input);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input && JSON.stringify(input)]);

  // 대사 목록: 입력 전 맞이 대사만 (입력 뒤엔 대화 대신 레포트 StoryReport — 2026-12-02 사용자 지시)
  const beats = useMemo(() => (st?.intro || []).map((say) => ({ say })), [st]);
  const [n, setN] = useState(0);
  const [reply, setReply] = useState(null); // 손님이 고른 답에 도사가 이어 하는 말
  const beat = beats[n] || {};
  const line = reply ?? beat.say ?? beats[n - 1]?.say ?? ''; // 손님 답 고르는 동안엔 앞 대사를 남겨 둠 (빈 상자 방지)
  const [shown, typing, finish] = useTyping(line);
  const last = n >= beats.length - 1 && !reply;
  const done = last && !typing && !beat.ask;
  const boxRef = useRef(null);

  useEffect(() => {
    if (!st) return;
    trackEvent(chart ? 'story_start' : 'story_open', { item });
    if (chart) rememberStory(item);
    setN(0);
    setReply(null);
  }, [item, !!chart]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (done && chart) trackEvent('story_done', { item });
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: 'smooth' });
  }, [done, n, reply]);

  if (!st) return <Navigate to="/" replace />;
  if (params.get('s') === '1' && !chart) return <Navigate to={`/story/${item}`} replace />;
  if (chart && !st.report) return <Navigate to={st.startPath || '/'} replace />;
  if (chart && DOMAIN_ITEMS.includes(item)) return <DomainStory item={item} st={st} dosa={dosa} chart={chart} input={input} />; // 2026-12-03: 궁합·신년운세 방식 (결혼운·가족 사주)
  if (chart) return <StoryReport item={item} st={st} dosa={dosa} chart={chart} input={input} />;

  const next = () => {
    if (typing) return finish();
    if (reply) {
      setReply(null);
      setN((x) => Math.min(x + 1, beats.length - 1));
      return;
    }
    if (beat.ask) return; // 답을 골라야 넘어감
    if (n < beats.length - 1) setN(n + 1);
  };
  const answer = (a) => {
    trackEvent('story_answer', { item, step: n });
    setReply(a.reply);
  };
  const begin = () => {
    trackEvent('story_cta', { item });
    if (st.startPath) return navigate(st.startPath); // 이름 궁합처럼 생년월일이 필요 없는 풀이
    if (!st.nameForm && !st.tarotForm) saveTopic(st.topic);
    setAsking(true);
  };
  const submitIn = (input) => {
    // 비회원은 서로 다른 사람 2명까지 (Start.jsx 와 같은 규칙)
    if (!auth?.user) {
      if (!guestCanView(input)) {
        trackEvent('guest_limit');
        openLogin?.(`${dosa.name}${(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 기운을 아끼는 중이에요. 로그인하면 계속 사주를 볼 수 있어요.`);
        return;
      }
      markGuestView(input);
    }
    if (ASKS[item]) return setPending(input); // 추가 질문 먼저
    finishIn(input);
  };
  const finishIn = (input) => {
    setPending(null);
    trackEvent('saju_submit', { time_known: input.timeKnown ? 'yes' : 'no', topic: item });
    saveInput(input);
    markFresh();
    setAsking(false);
    navigate(st.after ? `${st.after}${st.pickDate ? `&d=${day}` : ''}` : `/story/${item}?s=1`); // 천둥도사 무료·평생 사주·하루 운세는 원래 결과 화면으로
  };
  // 사주 궁합: 나 → 상대 → 추가 질문 → /result?v=match (이름은 화면에서만 — 서버로 가는 상대 정보엔 넣지 않음)
  const finishPair = (ask) => {
    const { name: pn, ...p } = pending;
    setPending(null);
    saveMatchNames({ me: pairMe.name, partner: pn });
    trackEvent('saju_submit', { time_known: pairMe.timeKnown && p.timeKnown ? 'yes' : 'no', topic: 'match' });
    saveInput(ask ? { ...pairMe, ask } : pairMe);
    savePartner(p);
    markFresh();
    setAsking(false);
    navigate(st.after);
  };
  const skip = () => {
    // 손님 답 자리는 건너뛰지 않음 — 그 앞 마지막 말까지
    setReply(null);
    let k = n;
    while (k < beats.length - 1 && !beats[k].ask) k += 1;
    setN(k);
  };

  return createPortal(
    <div className="dtalk is-story" ref={talkRef} style={{ '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] }}>
      <DosaStage dosa={dosa} item={item} />
      <button type="button" className="dtalk-close" onClick={() => navigate(-1)} aria-label="나가기">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      {asking ? (
        <div className="dtalk-box is-form">
          <p className="dtalk-name">
            {dosa.name} <span>{dosa.hanja}</span>
          </p>
          <div className="dtalk-form">
            {st.tarotForm ? (
              <TarotAskForm
                onSubmit={(v) => {
                  try {
                    sessionStorage.setItem(TAROT_SETUP, JSON.stringify(v));
                  } catch {}
                  navigate('/tarot?go=1');
                }}
              />
            ) : st.nameForm ? (
              <NameAskForm
                onSubmit={(info) => {
                  try {
                    sessionStorage.setItem('saju:name-input', JSON.stringify(info));
                  } catch {}
                  navigate('/name-match?run=1');
                }}
              />
            ) : st.pair ? (
              pending ? (
                <AskStep set="match" onDone={finishPair} />
              ) : !pairMe ? (
                <>
                  <p className="dtalk-step">1 / 2 · 먼저 당신의 생년월일시를 알려 주세요</p>
                  <StepForm key="me" preview askName initial={pairNames.me ? { name: pairNames.me } : memberName ? { name: memberName } : undefined} onSubmit={(x) => setPairMe(x)} submitLabel="다음" />
                </>
              ) : (
                <>
                  <p className="dtalk-step">2 / 2 · 이제 상대의 생년월일시를 알려 주세요</p>
                  <StepForm key="partner" preview askName nameQ="상대는 어떻게 불러 드릴까요?" nameSub="" showSaved={false} initial={pairNames.partner ? { name: pairNames.partner } : undefined} onSubmit={(x) => setPending(x)} submitLabel="다음" />
                </>
              )
            ) : st.pickDate && !dayOk ? (
              <form
                className="steps card"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!dayInRange(day)) return setDayErr(true);
                  setDayOk(true);
                }}
              >
                <h2 className="step-q">운세를 볼 날을 골라 주세요</h2>
                <p className="step-name-sub">오늘부터 1년 안의 날을 고를 수 있어요.</p>
                <input
                  type="date"
                  className={`step-name-in${dayErr ? ' is-error' : ''}`}
                  value={day}
                  min={ymdOf(new Date())}
                  max={ymdOf(new Date(Date.now() + 365 * 864e5))}
                  onChange={(e) => {
                    setDay(e.target.value);
                    setDayErr(false);
                  }}
                  aria-invalid={dayErr}
                />
                {dayErr && <p className="field-msg">운세를 볼 날을 골라 주세요.</p>}
                <div className="steps-nav">
                  <button type="submit" className="btn-primary">
                    다음
                  </button>
                </div>
              </form>
            ) : pending ? (
              <AskStep set={item} onDone={(ask) => finishIn(ask ? { ...pending, ask } : pending)} />
            ) : (
              <StepForm preview askName initial={memberName ? { name: memberName } : undefined} onSubmit={submitIn} submitLabel="다음" />
            )}
          </div>
          <button type="button" className="dtalk-skip" onClick={() => setAsking(false)}>
            이야기로 돌아가기
          </button>
        </div>
      ) : (
      <div className="dtalk-box" ref={boxRef}>
        <p className="dtalk-name">
          {dosa.name} <span>{dosa.hanja}</span>
        </p>
        <button type="button" className={`dtalk-line${beat.strong && !reply ? ' is-strong' : ''}`} onClick={next} aria-live="polite" disabled={done || (beat.ask && !reply && !typing)}>
          <span className="visually-hidden">{line}</span>
          <span aria-hidden="true">
            {line.slice(0, shown)}
            <span className="dtalk-rest">{line.slice(shown)}</span>
          </span>
          {!typing && !done && !(beat.ask && !reply) && <span className="dtalk-next" aria-hidden="true">▾</span>}
        </button>

        {beat.ask && !reply && !typing && (
          <div className="dtalk-asks">
            <ul>
              {beat.ask.map((a) => (
                <li key={a.label}>
                  <button type="button" onClick={() => answer(a)}>
                    <span>{a.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {done && (
          <div className="dtalk-asks">
            <p className="dtalk-honest">{st.nameForm ? HONEST_NOTE.replace('여덟 글자에', '이름 소리에') : st.tarotForm ? HONEST_NOTE.replace('여덟 글자에', '카드에') : HONEST_NOTE}</p>
            <button type="button" className="dstory-cta" onClick={begin}>
              {st.startCta || st.cta}
            </button>
          </div>
        )}
        {!done && !(beat.ask && !reply) && (
          <button type="button" className="dtalk-skip" onClick={skip}>
            건너뛰기
          </button>
        )}
      </div>
      )}
    </div>,
    document.body, // 머리 메뉴·아래 탭 위로 (main 안이면 가려짐)
  );
}
