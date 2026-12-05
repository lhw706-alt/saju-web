// 풀이 전 추가 질문 화면 (2026-12-03 사용자 지시 — 정확도를 위해). 질문은 src/lib/asks.js. 건너뛰기 가능.
// 2026-12-06 사용자 지시: 고르기 아래 '직접 쓰는 고민' 칸(NOTES) — 적은 고민은 input.ask.note 로 풀이의 중심이 됨(서버 saju-reading.mjs).
import { useState } from 'react';
import { ASKS, NOTES, NOTE_MAX, cleanNote } from '../lib/asks.js';
import { trackEvent } from '../lib/analytics.js';

export default function AskStep({ set, onDone, submitLabel = '이대로 풀이 보기' }) {
  const qs = ASKS[set] || [];
  const nq = NOTES[set];
  const [a, setA] = useState({});
  const [note, setNote] = useState('');
  const done = (skip) => {
    const picked = Object.fromEntries(Object.entries(a).filter(([, v]) => v));
    const n = skip ? '' : cleanNote(note);
    trackEvent('ask_done', { set, answered: skip ? 0 : Object.keys(picked).length, note: n ? 1 : 0 }); // 글 내용은 보내지 않음
    if (skip || (!Object.keys(picked).length && !n)) return onDone(null);
    onDone({ set, a: picked, ...(n ? { note: n } : {}) });
  };
  return (
    <div className="steps card ask-step">
      <div className="steps-head"><p className="steps-count">조금만 더 알려 주세요 · 자세할수록 풀이가 내 이야기가 돼요</p></div>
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
      {nq && (
        <div className="ask-q ask-note">
          <h2 className="step-q">{nq[0]}</h2>
          <p className="ask-note-sub">적어 주신 고민을 중심에 두고 풀어 드려요.</p>
          <label className="ask-note-box">
            <textarea value={note} maxLength={NOTE_MAX} rows={4} placeholder={nq[1]} aria-label={nq[0]} onChange={(e) => setNote(e.target.value)} />
            <span className="ask-note-count" aria-hidden="true">
              {note.length}/{NOTE_MAX}
            </span>
          </label>
          <p className="ask-note-help">이름·연락처는 적지 않아도 돼요.</p>
        </div>
      )}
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
