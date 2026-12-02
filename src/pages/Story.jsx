// 이야기로 보는 맛보기 사주 /story/:item (2026-12-02 사용자 지시 — 시범: 홍선 도령 연애·재회)
// 흐름: 들어옴(도사가 움직이며 맞이하는 대사) → '홍선 도령에게 연애 사주 보기' → /start?go=1 정보 입력 → /story/:item?s=1 이야기 맛보기
//       (고정 대본 + 계산값, 풀이 비용 0원 — src/lib/storyScripts.js) → 끝에 전체 풀이 책(결제) /result?v=book&t=:item
// 움직임: 지금은 그림 연출(천천히 다가오기·숨쉬듯 흔들림·꽃잎). dosas.js 의 video: true 면 public/dosa/v/<id>.mp4 를 같은 자리에 깜(나중에 교체).
// 화면 모양은 도사 대화(DosaTalk)의 .dtalk 를 같이 씀.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { dosaById, portraitSrc, portraitVideo } from '../lib/dosas.js';
import { STORIES_BY_ITEM, storyFacts } from '../lib/storyScripts.js';
import { computeSaju } from '../lib/saju.js';
import { loadInput, saveTopic } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';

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
function Stage({ dosa }) {
  const video = portraitVideo(dosa);
  const petals = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 1.3) % 9, dur: 7 + (i % 5) * 1.6, size: 7 + (i % 4) * 3 })), []);
  return (
    <div className="dtalk-art dstage" aria-hidden="true">
      {video ? (
        <video src={video} poster={portraitSrc(dosa, 'face')} autoPlay muted loop playsInline />
      ) : (
        <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />
      )}
      <span className="dstage-light" />
      {!reduced() && (
        <span className="dstage-petals">
          {petals.map((p, i) => (
            <i key={i} style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
          ))}
        </span>
      )}
    </div>
  );
}

export default function Story() {
  const { item } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const st = STORIES_BY_ITEM[item];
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

  // 대사 목록: 입력 전 = 맞이 대사, 입력 뒤 = 이야기(손님 답 포함)
  const beats = useMemo(() => (chart ? st.beats(storyFacts(chart)) : (st?.intro || []).map((say) => ({ say }))), [chart, st]);
  const [n, setN] = useState(0);
  const [reply, setReply] = useState(null); // 손님이 고른 답에 도사가 이어 하는 말
  const beat = beats[n] || {};
  const line = reply ?? beat.say ?? '';
  const [shown, typing, finish] = useTyping(line);
  const last = n >= beats.length - 1 && !reply;
  const done = last && !typing && !beat.ask;
  const boxRef = useRef(null);

  useEffect(() => {
    if (!st) return;
    trackEvent(chart ? 'story_start' : 'story_open', { item });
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
    saveTopic(st.topic);
    try {
      sessionStorage.setItem(STORY_KEY, item);
    } catch {}
    navigate('/start?go=1');
  };
  const skip = () => {
    // 손님 답 자리는 건너뛰지 않음 — 그 앞 마지막 말까지
    setReply(null);
    let k = n;
    while (k < beats.length - 1 && !beats[k].ask) k += 1;
    setN(k);
  };

  return createPortal(
    <div className="dtalk is-story" style={{ '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] }}>
      <Stage dosa={dosa} />
      <button type="button" className="dtalk-close" onClick={() => navigate(-1)} aria-label="나가기">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      {chart && (
        <ol className="dstory-dots" aria-hidden="true">
          {beats.map((_, i) => (
            <li key={i} className={i < n ? 'is-done' : i === n ? 'is-on' : ''} />
          ))}
        </ol>
      )}

      <div className="dtalk-box" ref={boxRef}>
        <p className="dtalk-name">
          {dosa.name} <span>{dosa.hanja}</span>
        </p>
        <button type="button" className="dtalk-line" onClick={next} aria-live="polite" disabled={done || (beat.ask && !reply && !typing)}>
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

        {done && !chart && (
          <div className="dtalk-asks">
            <button type="button" className="dstory-cta" onClick={begin}>
              {st.cta}
            </button>
            <p className="dstory-note">이야기 맛보기는 무료예요. 생년월일은 이 기기에만 잠깐 두고 저장하지 않아요.</p>
          </div>
        )}
        {done && chart && (
          <div className="dtalk-asks">
            <button type="button" className="dstory-cta" onClick={() => { trackEvent('story_book', { item }); navigate(`/result?v=book&t=${item}`); }}>
              {st.book.title} 펼쳐 보기
            </button>
            <ul className="dstory-points">
              {st.book.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="dtalk-foot">
              <button type="button" onClick={() => { setN(0); setReply(null); }}>
                처음부터 다시 듣기
              </button>
              <button type="button" onClick={() => navigate('/')}>
                다음에 볼게요
              </button>
            </div>
          </div>
        )}
        {!done && !(beat.ask && !reply) && (
          <button type="button" className="dtalk-skip" onClick={skip}>
            건너뛰기
          </button>
        )}
      </div>
    </div>,
    document.body, // 머리 메뉴·아래 탭 위로 (main 안이면 가려짐)
  );
}
