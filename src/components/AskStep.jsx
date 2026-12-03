// 풀이 전 추가 질문 화면 (2026-12-03 사용자 지시 — 정확도를 위해). 질문은 src/lib/asks.js. 고르기만, 건너뛰기 가능.
import { useState } from 'react';
import { ASKS } from '../lib/asks.js';
import { trackEvent } from '../lib/analytics.js';

export default function AskStep({ set, onDone, submitLabel = '이대로 풀이 보기' }) {
  const qs = ASKS[set] || [];
  const [a, setA] = useState({});
  const done = (skip) => {
    const picked = Object.fromEntries(Object.entries(a).filter(([, v]) => v));
    trackEvent('ask_done', { set, answered: skip ? 0 : Object.keys(picked).length });
    onDone(skip || !Object.keys(picked).length ? null : { set, a: picked });
  };
  return (
    <div className="steps card ask-step">
      <div className="steps-head"><p className="steps-count">조금만 더 알려 주세요 · 고르면 풀이가 더 정확해져요</p></div>
      {qs.map((q) => (
        <div className="ask-q" key={q.id}>
          <h2 className="step-q">{q.q}</h2>
          <div className="step-choices ask-choices">
            {q.opts.map((o) => (
              <button key={o.id} type="button" className={`step-choice${a[q.id] === o.id ? ' on' : ''}`} aria-pressed={a[q.id] === o.id} onClick={() => setA((p) => ({ ...p, [q.id]: p[q.id] === o.id ? undefined : o.id }))}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="steps-nav">
        <button type="button" className="step-back ask-skip" onClick={() => done(true)}>
          건너뛰기
        </button>
        <button type="button" className="btn-primary" onClick={() => done(false)}>
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
