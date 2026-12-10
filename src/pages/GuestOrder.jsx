// 비회원 주문 조회 (2026-12-10 사용자 지시) — /order
// 결제할 때 적은 휴대폰 번호 + 주문번호 → 서버 /api/pay/guest-lookup 이 맞으면 이 브라우저에 비회원 표시(쿠키)를 다시 걸어 줌
// → 다른 기기·브라우저에서도 산 풀이를 결제 없이 다시 열 수 있음(결제일부터 30일, 약관 제7조의3).
// 풀이는 생년월일 정보로 열리므로, '이어서 보기'를 누른 뒤 결제할 때 넣은 정보를 똑같이 넣으면 열림.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtWon } from '../lib/products.js';
import { trackEvent } from '../lib/analytics.js';

import { guestOrdersSaved, rememberGuestOrder } from '../lib/guestOrders.js';

// 산 풀이를 다시 여는 곳 — 도사 대화 창에서 정보를 넣으면 산 상품으로 바로 열림
const pathOf = (o) => (o.kind === 'tarot' ? '/story/tarot' : `/story/${{ newyearMonth: 'newyear' }[o.item] || o.item}`);
const day = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};
const TEL_RE = /^01[016789][0-9]{7,8}$/;

export default function GuestOrder() {
  const nav = useNavigate();
  const saved = guestOrdersSaved();
  const [phone, setPhone] = useState('');
  const [orderId, setOrderId] = useState(saved[0]?.id || '');
  const [err, setErr] = useState({ field: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const tel = phone.replace(/[^0-9]/g, '');
    const oid = orderId.trim().replace(/\s+/g, '');
    if (!TEL_RE.test(tel)) return setErr({ field: 'phone', text: '결제할 때 적은 휴대폰 번호를 넣어 주세요.' });
    if (!/^sc[a-z0-9]{6,40}$/i.test(oid)) return setErr({ field: 'order', text: "주문번호는 'SC'로 시작해요. 결제가 끝났을 때 안내한 번호를 넣어 주세요." });
    setErr({ field: '', text: '' });
    setBusy(true);
    const r = await fetch('/api/pay/guest-lookup', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ phone: tel, orderId: oid }) })
      .then(async (x) => ({ ok: x.ok, d: await x.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, d: {} }));
    setBusy(false);
    if (!r.ok) return setErr({ field: '', text: r.d.error || '네트워크 연결을 확인하고 다시 시도해 주세요.' });
    trackEvent('guest_lookup', { n: r.d.orders?.length || 0 });
    (r.d.orders || []).forEach((o) => rememberGuestOrder(o.id));
    setList(r.d.orders || []);
  };

  return (
    <section className="admin guest-order">
      <h1 className="start-title">비회원 주문 조회</h1>
      {!list ? (
        <form className="admin-login card" onSubmit={submit} noValidate>
          <p className="login-hint">비회원으로 결제한 풀이를 다른 기기나 브라우저에서도 다시 열 수 있어요. 결제일부터 30일 동안 볼 수 있어요.</p>
          <label className="field-label" htmlFor="go-phone">
            결제할 때 적은 휴대폰 번호
          </label>
          <input
            id="go-phone"
            className={`contact-input${err.field === 'phone' ? ' is-error' : ''}`}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="01012345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))}
          />
          <label className="field-label" htmlFor="go-order">
            주문번호
          </label>
          <input
            id="go-order"
            className={`contact-input${err.field === 'order' ? ' is-error' : ''}`}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            placeholder="SC로 시작하는 번호"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 42))}
          />
          {saved.length > 1 && (
            <div className="guest-order-saved">
              <span>이 기기에서 결제한 주문</span>
              {saved.slice(0, 5).map((s) => (
                <button key={s.id} type="button" className={`chip${s.id === orderId ? ' is-on' : ''}`} onClick={() => setOrderId(s.id)}>
                  {day(s.at)} · {s.id.slice(0, 8)}…
                </button>
              ))}
            </div>
          )}
          {err.text && <p className="field-msg">{err.text}</p>}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? '찾는 중…' : '주문 찾기'}
          </button>
          <p className="login-hint">주문번호를 잃어버렸다면 푸터의 전화나 이메일로 결제한 날짜와 휴대폰 번호를 알려 주세요. 확인해서 도와드릴게요.</p>
        </form>
      ) : (
        <div className="admin-login card">
          <p className="login-hint">
            이 브라우저에서 아래 풀이를 다시 열 수 있어요. <b>‘이어서 보기’</b>를 누른 뒤, 결제할 때 넣은 생년월일·시각·성별·태어난 곳을 똑같이 넣으면 결제 없이 열려요.
          </p>
          <ul className="guest-order-list">
            {list.map((o) => (
              <li key={o.id}>
                <div>
                  <b>{o.goods}</b>
                  <small>
                    {day(o.at)} · {fmtWon(o.won)} · {day(o.until)}까지
                  </small>
                  {o.total > 0 && <small className={o.got >= o.total ? 'is-ok' : 'is-miss'}>{o.got >= o.total ? '풀이를 모두 받았어요' : o.got > 0 ? `${o.total}장 중 ${o.got}장 받았어요` : '아직 풀이를 받지 않았어요'}</small>}
                </div>
                <button type="button" className="btn-primary inline" onClick={() => nav(pathOf(o))}>
                  이어서 보기
                </button>
              </li>
            ))}
          </ul>
          <Link to="/" className="btn-ghost">
            처음으로
          </Link>
        </div>
      )}
    </section>
  );
}
