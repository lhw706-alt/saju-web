// 카카오로 처음 가입한 회원에게 이름 받기 (2026-12-03 사용자 지시 — 닉네임 대신 이름, 겹쳐도 됨, 한글·영문 2~10자)
// 서버 /api/auth/me 의 nickOk false 일 때 Layout 이 띄움. 닫을 수 없음(정해야 끝남). 이미 가입한 회원에겐 안 뜸.
import { useState } from 'react';
import { createPortal } from 'react-dom';

// 닉네임 규칙 (서버 auth.mjs cleanNick 과 같음)
export const nickError = (v) => {
  const n = String(v || '').replace(/\s+/g, ' ').trim();
  if (!n) return '닉네임을 정해 주세요.';
  if ([...n].length < 2 || [...n].length > 8) return '닉네임은 2~8자로 정해 주세요.';
  if (!/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 ._\-~♡★☆]+$/u.test(n)) return '한글·영문·숫자와 . _ - ~ ♡ ★ 만 쓸 수 있어요.';
  return '';
};

// 이름 규칙 (서버 auth.mjs cleanName 과 같음)
export const nameError = (v) => {
  const n = String(v || '').replace(/\s+/g, ' ').trim();
  if (!n) return '이름을 알려 주세요.';
  if ([...n].length < 2 || [...n].length > 10) return '이름은 2~10자로 적어 주세요.';
  if (!/^[가-힣a-zA-Z ]+$/u.test(n)) return '한글이나 영문으로 적어 주세요.';
  return '';
};

export default function NickSetModal({ onDone }) {
  const [nick, setNick] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const bad = nameError(nick);
    if (bad) return setErr(bad);
    setBusy(true);
    const r = await fetch('/api/auth/name', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nick: nick.trim() }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setBusy(false);
    if (!r?.ok) return setErr(d?.error || '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    onDone(d.nick);
  };
  return createPortal(
    <div className="contact-overlay">
      <div className="login" role="dialog" aria-modal="true" aria-labelledby="nickset-title">
        <div className="contact-head">
          <h2 id="nickset-title" className="contact-title">
            이름을 알려 주세요
          </h2>
        </div>
        <form className="login-form" onSubmit={submit} noValidate>
          <div className="login-field">
            <label className="contact-label" htmlFor="nickset-in">
              이름
            </label>
            <input
              id="nickset-in"
              className={`contact-input${err ? ' is-error' : ''}`}
              value={nick}
              maxLength={10}
              autoFocus
              autoComplete="name"
              placeholder="예: 김서연"
              aria-invalid={!!err}
              onChange={(e) => {
                setNick(e.target.value);
                setErr('');
              }}
            />
            {err && <p className="field-msg">{err}</p>}
            <p className="login-hint">풀이에서 이 이름으로 불러 드려요. 마이페이지에서 바꿀 수 있어요.</p>
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? '저장 중…' : '시작하기'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
