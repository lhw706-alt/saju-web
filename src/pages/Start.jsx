import { useEffect, useState } from 'react';
import AskStep from '../components/AskStep.jsx';
import { Navigate, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { storyItemOfTopic } from '../lib/storyScripts.js';
import StepForm from '../components/StepForm.jsx';
import StartIntro from '../components/StartIntro.jsx';
import { CONTENTS } from '../lib/contents.js';
import { dosaOfItem } from '../lib/dosas.js';
import { introOf } from '../lib/intros.js';
import { saveInput, savePartner, peekTopic, markFresh } from '../lib/storage.js';
import { topicById } from '../lib/topics.js';
import { trackEvent } from '../lib/analytics.js';
import { guestCanView, markGuestView, pairKey } from '../lib/history.js';
import { isDayTopic } from '../lib/topics.js';
import { presetMain } from '../lib/presetText.js';
import { ShareButtons } from '../components/ShareRow.jsx';
import { dayInRange } from '../components/DayReport.jsx';
import { ymdOf } from '../lib/topics.js';

// 콘텐츠를 고른 뒤 생년월일시를 넣는 화면 (메인에서는 입력 폼을 뺐다).
// 입력은 한 항목씩 순서대로 묻는 단계형(StepForm). 궁합은 나 → 상대 두 번 입력.
export default function Start() {
  const topic = topicById(peekTopic());
  // 2026-12-03 사용자 지시: 흰 입력 화면 대신 그 풀이를 맡은 도사의 대화 창(/story/:item) 안에서 입력 — 도사 창이 있는 주제는 모두 그쪽으로
  const storyItem = storyItemOfTopic(topic?.id);
  // 주제가 없거나 도사 창이 없는 주제면 천둥도사 무료 사주 대화로 (흰 입력 화면은 쓰지 않음 — StartForm 은 예전 코드로 남겨 둠)
  void StartForm;
  return <Navigate to={`/story/${storyItem || 'free'}`} replace />;
}

function StartForm({ topic, navigate }) {
  const isMatch = topic?.id === 'match';
  // 입력 전 소개(두루마리 + 예시 풀이) — 2026-11-22 사용자 지시. [시작]을 누르면 ?go=1 (뒤로 가기로 소개에 돌아옴)
  const [params] = useSearchParams();
  const intro = introOf(topic?.id);
  const showIntro = !!intro && params.get('go') !== '1';
  // 로그인 회원이 마이페이지에 등록한 내 사주 정보 → 입력 첫 화면에서 '내 정보'로 미리 선택
  const { auth, openLogin, notify } = useOutletContext();
  const [mine, setMine] = useState(null);
  const [me, setMe] = useState(null); // 궁합: 먼저 입력한 내 정보
  const [pending, setPending] = useState(null); // 추가 질문을 기다리는 입력 (2026-12-03)
  const [invite, setInvite] = useState(null); // 궁합 초대 링크 토큰 (상대가 직접 입력)
  const [inviting, setInviting] = useState(false);
  // 지정일 운세: 운세를 볼 날을 이 화면에서 고름 (2026-11-14 사용자 지시 — 결과 화면에서 고르지 않게)
  const isPick = topic?.id === 'date';
  const [day, setDay] = useState('');
  const [dayErr, setDayErr] = useState(false);
  const maxDay = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 365);
    return ymdOf(d);
  })();
  useEffect(() => {
    if (!auth.user) return setMine(null);
    fetch('/api/auth/me?full=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMine(d?.user?.birth || null))
      .catch(() => {});
  }, [auth.user]);

  // 비회원은 2번까지 (같은 사람·같은 궁합은 다시 볼 수 있음). 3번째부터 천둥도사가 로그인을 권함
  const guestOk = (key) => {
    if (auth.user) return true;
    if (!guestCanView(key)) {
      trackEvent('guest_limit');
      openLogin('천둥도사가 기운을 아끼는 중이에요. 로그인하면 계속 사주를 볼 수 있어요.');
      return false;
    }
    markGuestView(key);
    return true;
  };

  // 상대 정보를 모르면: 초대 링크를 만들어 보내고, 상대가 직접 입력 (회원만)
  const makeInvite = async () => {
    if (!auth.user) return openLogin('궁합 초대 링크는 천둥도사가 회원에게만 만들어 드려요. 로그인해 주세요.');
    setInviting(true);
    const r = await fetch('/api/invite', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input: me }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setInviting(false);
    if (!r?.ok) return notify(d?.error || '링크를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', 'negative');
    setInvite(d.token);
    trackEvent('invite_create');
  };

  const askSet = isMatch ? 'match' : topic?.id === 'newyear' ? 'newyear' : null; // 풀이 전 추가 질문 (src/lib/asks.js)
  const onSubmit = (input, ask) => {
    if (isMatch && !me) {
      setMe(input); // 다음은 상대 정보
      window.scrollTo(0, 0);
      return;
    }
    if (askSet && ask === undefined) {
      setPending(input);
      window.scrollTo(0, 0);
      return;
    }
    if (isMatch) {
      if (!guestOk(pairKey(me, input))) return;
      trackEvent('saju_submit', { time_known: me.timeKnown && input.timeKnown ? 'yes' : 'no', topic: 'match' });
      saveInput(ask ? { ...me, ask } : me);
      savePartner(input);
      markFresh();
      navigate('/result?v=match');
      return;
    }
    if (isPick && !dayInRange(day)) {
      setDayErr(true);
      document.getElementById('start-day')?.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!guestOk(input)) return;
    trackEvent('saju_submit', { time_known: input.timeKnown ? 'yes' : 'no' }); // 생년월일·성별은 보내지 않음
    saveInput(ask ? { ...input, ask } : input);
    markFresh(); // 결과 화면에서 천둥도사 로딩을 한 번 보여 줌
    const t = peekTopic();
    // 이야기 맛보기에서 들어왔으면 그 이야기로 (2026-12-02 — Story.jsx)
    let story = null;
    try {
      story = sessionStorage.getItem('saju:story');
      sessionStorage.removeItem('saju:story');
    } catch {}
    if (story) return navigate(`/story/${story}?s=1`);
    // 평생 사주는 리포트 화면, 오늘·내일·지정일 운세는 하루 운세 화면
    navigate(t === 'overall' ? '/result?v=life' : t === 'newyear' ? '/result?v=newyear' : t === 'free' ? '/result?v=free' : isDayTopic(t) ? `/result?v=day&t=${t}${isPick ? `&d=${day}` : ''}` : '/result');
  };

  if (showIntro) {
    return (
      <section className="start start-intro">
        <StartIntro
          intro={intro}
          dosa={dosaOfItem(CONTENTS.find((c) => c.topic === topic.id)?.id)}
          onStart={() => {
            trackEvent('intro_start', { topic: topic.id });
            navigate('/start?go=1');
            window.scrollTo(0, 0);
          }}
        />
      </section>
    );
  }

  if (pending) {
    return (
      <section className="start">
        <h1 className="start-title">{topic ? (topic.id === 'overall' ? '평생 사주' : topic.label) : '내 사주 보기'}</h1>
        <AskStep set={askSet} onDone={(ask) => { const p = pending; setPending(null); onSubmit(p, ask); }} />
      </section>
    );
  }

  return (
    <section className="start">
      <h1 className="start-title">{topic ? (topic.id === 'overall' ? '평생 사주' : topic.label) : '내 사주 보기'}</h1>
      {isMatch ? (
        <>
          <ol className="pair-steps" aria-label="궁합 입력 순서">
            <li className={me ? 'is-done' : 'is-on'}>
              <b>1</b> 내 정보{me && <span>{presetMain(me)}</span>}
            </li>
            <li className={me ? 'is-on' : ''}>
              <b>2</b> 상대 정보
            </li>
          </ol>
          <p className="start-lead">{me ? '이제 궁합을 볼 상대의 생년월일시를 알려 주세요.' : '먼저 내 생년월일시를 알려 주세요.'}</p>
          {me ? (
            <>
              <StepForm key="partner" preview onSubmit={onSubmit} submitLabel="궁합 보기" />
              <div className="invite-box card">
                {invite ? (
                  <>
                    <b>초대 링크를 만들었어요</b>
                    <p>상대가 링크를 열어 자기 생년월일시를 넣으면 바로 궁합을 볼 수 있어요. 결과는 마이페이지 '내 사주 정보'에서도 볼 수 있어요. 링크는 7일 동안 열려요.</p>
                    <ShareButtons
                      kakao={{ title: `${auth.user?.nick || '친구'}님이 궁합을 보자고 해요`, description: '생년월일시만 넣으면 천둥도사가 두 사람의 궁합을 풀어 드려요.', button: '궁합 보기' }}
                      path={`/match/${invite}`}
                      loggedIn={!!auth.user}
                      onNeedLogin={openLogin}
                      onNotice={notify}
                      event="invite_share"
                    />
                  </>
                ) : (
                  <>
                    <b>상대의 생년월일시를 모르나요?</b>
                    <p>링크를 보내면 상대가 직접 입력해요. 두 사람 모두 궁합 결과를 볼 수 있어요.</p>
                    <button type="button" className="my-set" onClick={makeInvite} disabled={inviting}>
                      {inviting ? '만드는 중…' : '상대에게 링크 보내기'}
                    </button>
                  </>
                )}
              </div>
              <button type="button" className="my-link pair-back" onClick={() => { setMe(null); setInvite(null); }}>
                내 정보 다시 입력하기
              </button>
            </>
          ) : (
            <StepForm key="me" preview askName mine={mine} onSubmit={onSubmit} submitLabel="다음: 상대 정보" />
          )}
        </>
      ) : (
        <>
          <p className="start-lead">{isPick ? '운세를 볼 날과 생년월일시를 알려 주면 천둥도사가 그날의 기운을 풀어 드려요.' : '생년월일시를 알려 주면 천둥도사가 여덟 글자를 펼쳐 풀어 드려요.'}</p>
          {isPick && (
            <div className={`day-pick card start-day${dayErr && !dayInRange(day) ? ' is-error' : ''}`}>
              <label htmlFor="start-day" className="day-pick-label">
                운세를 볼 날 <small>오늘부터 1년 안의 날을 고를 수 있어요</small>
              </label>
              <span className="input">
                <input
                  id="start-day"
                  type="date"
                  min={ymdOf()}
                  max={maxDay}
                  value={day}
                  onChange={(e) => {
                    setDay(e.target.value);
                    setDayErr(false);
                  }}
                  aria-invalid={dayErr && !dayInRange(day)}
                  aria-describedby={dayErr ? 'start-day-err' : undefined}
                />
              </span>
              {dayErr && !dayInRange(day) && (
                <p id="start-day-err" className="start-day-err" role="alert">
                  운세를 볼 날을 먼저 골라 주세요.
                </p>
              )}
            </div>
          )}
          <StepForm preview askName mine={mine} onSubmit={onSubmit} />
        </>
      )}
    </section>
  );
}
