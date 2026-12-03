// 타로 고르기 — 별아기 서아 대화 창 안에서 (2026-12-03 사용자 지시: 다른 도사처럼 창 안에서 입력)
// 궁금한 분야 → 몇 장 → 질문(선택). 고른 값은 이 탭(sessionStorage saju:tarot-setup)에만 두고 /tarot?go=1 에서 바로 섞기.
import { useState } from 'react';
import { TAROT_TOPICS, TAROT_SPREADS, TAROT_Q_MAX } from '../lib/tarot.js';
import { wishProblem } from '../lib/wish.js';

export const TAROT_SETUP = 'saju:tarot-setup';

export default function TarotAskForm({ onSubmit, guest = false }) {
  const [topic, setTopic] = useState('today');
  const [count, setCount] = useState(1);
  const [question, setQuestion] = useState('');
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const q = question.trim();
    if (q && q.length >= 2 && wishProblem(q)) return setErr(wishProblem(q));
    onSubmit({ topic, count, question: q });
  };
  return (
    <form className="steps card ask-step tarot-ask" onSubmit={submit} noValidate>
      <div className="ask-q">
        <h2 className="step-q">무엇이 궁금한가요?</h2>
        <div className="step-choices ask-choices">
          {TAROT_TOPICS.map((t) => (
            <button key={t.id} type="button" className={`step-choice${topic === t.id ? ' on' : ''}`} aria-pressed={topic === t.id} onClick={() => setTopic(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="ask-q">
        <h2 className="step-q">몇 장을 볼까요?</h2>
        <div className="step-choices ask-choices tarot-ask-count">
          {[1, 3].map((n) => (
            <button key={n} type="button" className={`step-choice${count === n ? ' on' : ''}`} aria-pressed={count === n} onClick={() => setCount(n)}>
              <b>{TAROT_SPREADS[n].label}</b> <span>{TAROT_SPREADS[n].desc}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="ask-q">
        <h2 className="step-q">
          질문 <small>선택</small>
        </h2>
        <input
          className={`step-name-in${err ? ' is-error' : ''}`}
          value={question}
          maxLength={TAROT_Q_MAX}
          onChange={(e) => {
            setQuestion(e.target.value);
            setErr('');
          }}
          placeholder="예: 이번 달 이직을 준비해도 될까요?"
          aria-label="질문"
        />
        {err && <p className="field-msg">{err}</p>}
      </div>
      {/* 2026-12-03 흐름 점검: 비회원은 카드를 다 고른 뒤에야 로그인이 필요한 걸 알게 돼서 — 섞기 전에 미리 알림 */}
      {guest && <p className="tarot-ask-note">카드 고르기는 바로 할 수 있고, 풀이는 로그인하면 받을 수 있어요.</p>}
      <div className="steps-nav">
        <button type="submit" className="btn-primary">
          카드 섞기
        </button>
      </div>
    </form>
  );
}
