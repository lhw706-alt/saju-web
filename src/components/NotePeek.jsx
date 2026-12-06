// 이야기 맛보기의 '적어 주신 고민' (2026-12-06 사용자 지시 — 맛보기에 고민의 포인트가 담겨야 결제로 이어짐)
// 추가 질문에서 고민을 적었을 때만: 도사의 첫마디(고민의 뿌리) + 풀이 책에서 답할 물음 3개(잠김) → 결제 칸으로.
// 주제 note-<item>(topics.js NOTE_TOPICS, 약 400자). 받은 글은 이 탭 sessionStorage 에만 (같은 고민이면 다시 부르지 않음).
import { useEffect, useState } from 'react';
import { streamReading } from '../lib/stream.js';
import { askNote, askSig } from '../lib/asks.js';
import { withName } from '../lib/callName.js';
import { portraitSrc, faceSrc } from '../lib/dosas.js';
import { trackEvent } from '../lib/analytics.js';

const keyOf = (item, input) => `saju:note-peek:${item}:${input.year}-${input.month}-${input.day}-${input.hour}:${askSig(input.ask)}`;

function parse(text) {
  const [, a = '', b = ''] = String(text || '').split(/^##\s+.*$/m);
  const ps = a.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  // 물음은 목록 줄(- · 1.)만 — 목록이 아닌 글이 섞여 와도 긴 문단이 물음 칸에 들어가지 않게
  const LI = /^\s*(?:[-*•]|\d+[.)])\s+/;
  const qs = b.split('\n').filter((x) => LI.test(x)).map((x) => x.replace(LI, '').trim()).filter(Boolean).slice(0, 3);
  return { ps, qs };
}

export default function NotePeek({ item, input, dosa, name, onPay }) {
  const note = askNote(input?.ask);
  const key = note ? keyOf(item, input) : '';
  const [text, setText] = useState(() => (key ? sessionStorage.getItem(key) || '' : ''));
  const [state, setState] = useState(text ? 'done' : 'loading');
  useEffect(() => {
    if (!note || text) return undefined;
    const ac = new AbortController();
    streamReading({ input, topic: `note-${item}`, signal: ac.signal, onText: () => {} })
      .then((r) => {
        if (r?.text && !r.error) {
          setText(r.text);
          setState('done');
          try { sessionStorage.setItem(key, r.text); } catch {}
          trackEvent('note_peek', { item });
        } else setState('fail');
      })
      .catch(() => !ac.signal.aborted && setState('fail'));
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!note) return null;
  const { ps, qs } = parse(text);
  return (
    <section className="srep-sec note-peek" style={{ '--np': dosa.tone[0], '--np-2': dosa.tone[2] }}>
      <p className="note-peek-tag">적어 주신 고민</p>
      <blockquote className="note-peek-q">{note}</blockquote>
      <div className="note-peek-a">
        <span className="note-peek-face" aria-hidden="true">
          <img src={faceSrc(dosa, item)} alt="" decoding="async" />
        </span>
        <div className="note-peek-body">
          <b>{dosa.name}</b>
          {state === 'loading' && <p className="note-peek-wait">고민을 여덟 글자에 비춰 읽고 있어요…</p>}
          {state === 'fail' && <p className="note-peek-wait">지금은 첫마디를 불러오지 못했어요. 풀이 책에서 이 고민을 중심에 두고 풀어 드려요.</p>}
          {ps.map((p) => (
            <p key={p}>{withName(p, name)}</p>
          ))}
        </div>
      </div>
      {qs.length > 0 && (
        <div className="note-peek-lock">
          <p className="note-peek-lock-h">이 고민에 대해 풀이 책에서 답해 드릴 것</p>
          <ol>
            {qs.map((q) => (
              <li key={q}>
                <span>{withName(q, name)}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <rect x="5" y="11" width="14" height="9" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              </li>
            ))}
          </ol>
        </div>
      )}
      {state !== 'loading' && (
        <button type="button" className="note-peek-go" onClick={() => { trackEvent('note_peek_pay', { item }); onPay?.(); }}>
          이 고민의 답 이어서 읽기
        </button>
      )}
    </section>
  );
}
