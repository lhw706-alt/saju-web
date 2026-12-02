// 도사 대화 화면 (2026-12-02 사용자 지시: 도사를 누르면 그 도사 말투로 맞이하는 몰입 화면, 모달)
// 화면 전체: 위쪽 도사 그림 → 아래 대사 상자(한 글자씩, 누르면 다음 줄) → 마지막 줄 뒤 손님이 고르는 답(맡은 풀이).
// 포털로 body 에 붙임(머리 메뉴가 덮지 않게). Esc·닫기 버튼으로 닫힘, 뒤 화면 스크롤 잠금은 styles.css body:has(.dtalk).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { portraitSrc } from '../lib/dosas.js';
import { DOSA_TALK } from '../lib/dosaTalk.js';
import { contentById } from '../lib/contents.js';
import { trackEvent } from '../lib/analytics.js';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function DosaTalk({ dosa, onClose, onPick }) {
  const navigate = useNavigate();
  const talk = DOSA_TALK[dosa.id];
  const lines = talk?.greet || [dosa.line];
  const [n, setN] = useState(0); // 지금 말하는 줄
  const [shown, setShown] = useState(reduced() ? lines[0].length : 0); // 보인 글자 수
  const closeRef = useRef(null);
  const line = lines[n];
  const typing = shown < line.length;
  const done = n === lines.length - 1 && !typing;

  useEffect(() => {
    trackEvent('dosa_talk_open', { dosa: dosa.id });
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dosa.id, onClose]);

  // 한 글자씩 (마침표 뒤엔 잠깐 쉼)
  useEffect(() => {
    if (!typing) return;
    const ch = line[shown - 1];
    const id = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 380 : '.?!…,'.includes(ch) ? 260 : 42);
    return () => clearTimeout(id);
  }, [shown, typing, line]);

  const next = () => {
    if (typing) return setShown(line.length);
    if (n < lines.length - 1) {
      setN(n + 1);
      setShown(reduced() ? lines[n + 1].length : 0);
    }
  };

  const items = dosa.items.map(contentById).filter(Boolean);
  const pick = (c) => {
    trackEvent('dosa_talk_pick', { dosa: dosa.id, content: c.id });
    onClose();
    onPick(c);
  };

  return createPortal(
    <div className="dtalk" role="dialog" aria-modal="true" aria-label={`${dosa.name} 대화`} style={{ '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] }}>
      <div className="dtalk-art" aria-hidden="true">
        {dosa.art && <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />}
      </div>
      <button type="button" ref={closeRef} className="dtalk-close" onClick={onClose} aria-label="닫기">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>

      <div className="dtalk-box">
        <p className="dtalk-name">
          {dosa.name} <span>{dosa.hanja}</span>
        </p>
        <button type="button" className="dtalk-line" onClick={next} aria-live="polite" disabled={done}>
          <span className="visually-hidden">{line}</span>
          <span aria-hidden="true">
            {line.slice(0, shown)}
            <span className="dtalk-rest">{line.slice(shown)}</span>
          </span>
          {!done && !typing && <span className="dtalk-next" aria-hidden="true">▾</span>}
        </button>

        {done && (
          <div className="dtalk-asks">
            <ul>
              {items.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => pick(c)}>
                    <span>{talk?.asks?.[c.id] || c.title}</span>
                    <small>{c.title}</small>
                  </button>
                </li>
              ))}
            </ul>
            <div className="dtalk-foot">
              <button type="button" onClick={() => { onClose(); navigate(`/dosa/${dosa.id}`); }}>
                {dosa.name} 더 알아보기
              </button>
              <button type="button" onClick={onClose}>
                다음에 올게요
              </button>
            </div>
          </div>
        )}
        {!done && (
          <button type="button" className="dtalk-skip" onClick={() => { setN(lines.length - 1); setShown(lines[lines.length - 1].length); }}>
            건너뛰기
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
