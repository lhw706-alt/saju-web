// 타로 고르기 — 별아기 서아 대화 창 안에서 (2026-12-03 사용자 지시: 다른 도사처럼 창 안에서 입력)
// 궁금한 분야 → 몇 장 → 질문(선택). 고른 값은 이 탭(sessionStorage saju:tarot-setup)에만 두고 /tarot?go=1 에서 바로 섞기.
import { useState } from 'react';
import { TAROT_TOPICS, TAROT_SPREADS, TAROT_Q_MAX, TAROT_BACK } from '../lib/tarot.js';
import { wishProblem } from '../lib/wish.js';

export const TAROT_SETUP = 'saju:tarot-setup';

// 장수 고르기 그림 — 실제 타로 뒷면(TAROT_BACK)을 작게. 한 장은 가운데 한 장, 세 장은 부채꼴 (2026-12-03 사용자 지시 '고급스러운 카드 그래픽')
const MiniBack = ({ i = 0 }) => <span className={`tcount-card c${i}`} dangerouslySetInnerHTML={{ __html: TAROT_BACK }} aria-hidden="true" />;

export default function TarotAskForm({ onSubmit }) {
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
        <div className="tcount">
          {[1, 3].map((n) => (
            <button key={n} type="button" className={`tcount-opt n${n}${count === n ? ' on' : ''}`} aria-pressed={count === n} onClick={() => setCount(n)}>
              <span className="tcount-stage">
                {n === 1 ? <MiniBack /> : [0, 1, 2].map((i) => <MiniBack key={i} i={i + 1} />)}
              </span>
              <b className="tcount-name">{TAROT_SPREADS[n].label}</b>
              <span className="tcount-desc">{TAROT_SPREADS[n].desc}</span>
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
      <div className="steps-nav">
        <button type="submit" className="btn-primary">
          카드 섞기
        </button>
      </div>
    </form>
  );
}
