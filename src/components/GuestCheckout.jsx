// 비회원 결제 창 (2026-12-06 사용자 지시 — 스위치(서버 GUEST_PAY=1)를 꺼 둔 채로 만들어 둠)
// 로그인하지 않은 손님이 결제 버튼을 누르면: 받을 풀이 압축판(도사·제목·장 목록·가격) + 입력한 사주 정보 + 휴대폰 번호 + 만 14세 확인 → 결제창.
// 휴대폰 번호는 결제창 구매자 연락처(스마트로 필수)와 결제 확인·환불 연락에만 — 인증 없음, 주문 기록에만 남음(처리방침).
// 어디서든 await askGuestCheckout({ order, won, onLogin }) → { phone, age14: true } | null. Layout 에 <GuestCheckoutHost /> 하나.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { productById } from '../lib/products.js';
import { paySummaryOf } from '../lib/pay.js';
import { dosaOfItem, portraitSrc } from '../lib/dosas.js';
import { CITIES } from '../lib/saju.js';
import { cleanName } from '../lib/callName.js';
import PriceOffer, { PriceInline } from './PriceOffer.jsx';
import RefundNote from './RefundNote.jsx';
import { trackEvent } from '../lib/analytics.js';

let push = null;
export function askGuestCheckout(opts) {
  if (!push) return Promise.resolve(null);
  return new Promise((resolve) => push({ ...opts, resolve }));
}

const TEL_RE = /^01[016789][0-9]{7,8}$/;
const telView = (d) => (d.length < 4 ? d : d.length < 8 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`);
const pad = (n) => String(n).padStart(2, '0');

// 입력한 사주 정보 한 사람
function Person({ p, label }) {
  if (!p?.year) return null;
  const city = CITIES.find((c) => c.id === p.city)?.name || '';
  const name = cleanName(p.name);
  const rows = [
    ['이름', name || '적지 않음'],
    ['생년월일', `${p.year}년 ${Number(p.month)}월 ${Number(p.day)}일 · ${p.calendar === 'lunar' ? `음력${p.leap ? '(윤달)' : ''}` : '양력'}`],
    ['태어난 시각', p.timeKnown ? `${pad(p.hour)}:${pad(p.minute || 0)}` : '모름'],
    ['성별', p.gender === 'male' ? '남성' : '여성'],
    ['태어난 곳', city],
  ].filter((r) => r[1]);
  return (
    <div className="gco-person">
      {label && <p className="gco-person-h">{label}</p>}
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Sheet({ cur, close }) {
  const { order, won } = cur;
  const item = order?.item;
  const p = productById(item);
  const sum = paySummaryOf(item);
  const dosa = sum?.dosa || dosaOfItem(item);
  const input = order?.input;
  const [tel, setTel] = useState('');
  const [age, setAge] = useState(false);
  const [err, setErr] = useState({});
  const telRef = useRef(null);
  const by = dosa ? `${dosa.name}${(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 쓰는` : '';
  const title = sum?.title || p?.label || '';
  const chapters = sum?.chapters || [];
  const submit = () => {
    const e = {};
    if (!TEL_RE.test(tel)) e.tel = tel ? '휴대폰 번호를 다시 확인해 주세요.' : '휴대폰 번호를 적어 주세요.';
    if (!age) e.age = '만 14세 이상만 결제할 수 있어요.';
    setErr(e);
    if (e.tel) return telRef.current?.focus();
    if (e.age) return undefined;
    trackEvent('guest_pay_submit', { item: item || '' });
    return close({ phone: tel, age14: true });
  };
  return (
    <div className="gco" role="dialog" aria-modal="true" aria-labelledby="gco-title">
      <header className="gco-h">
        <h2 id="gco-title">비회원으로 결제하기</h2>
        <button type="button" className="gco-x" aria-label="닫기" onClick={() => close(null)}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <section className="gco-pkg" aria-label="받는 풀이" style={dosa ? { '--t0': dosa.tone[0], '--t2': dosa.tone[2] } : undefined}>
        <div className="gco-cover">
          {dosa && <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />}
          <div>
            {by && <p className="gco-by">{by}</p>}
            <p className="gco-title">{title}</p>
            {chapters.length > 0 && (
              <p className="gco-stats">
                <span>{chapters.length}장</span>
                {sum?.total > 0 && <span>약 {sum.total.toLocaleString()}자</span>}
                <span>PDF 저장</span>
              </p>
            )}
          </div>
        </div>
        {chapters.length > 0 && (
          <ol className="gco-list">
            {chapters.map((x, i) => (
              <li key={x}>
                <span>{pad(i + 1)}</span>
                {x}
              </li>
            ))}
          </ol>
        )}
        <PriceOffer item={item} won={won} />
      </section>

      {input?.year && (
        <section className="gco-who" aria-label="풀이 받을 사주 정보">
          <h3>풀이 받을 사주 정보</h3>
          <Person p={input} label={input.partner ? '나' : ''} />
          {input.partner && <Person p={input.partner} label="상대" />}
          <p className="gco-help">이 정보로 풀이를 써요. 다르면 창을 닫고 다시 입력해 주세요.</p>
        </section>
      )}

      <section className="gco-form">
        <label className="gco-field">
          <span>휴대폰 번호</span>
          <input
            ref={telRef}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="010-0000-0000"
            value={telView(tel)}
            aria-invalid={!!err.tel}
            onChange={(e) => {
              setTel(e.target.value.replace(/\D/g, '').slice(0, 11));
              if (err.tel) setErr((x) => ({ ...x, tel: '' }));
            }}
          />
        </label>
        {err.tel ? <p className="gco-err" role="alert">{err.tel}</p> : <p className="gco-help">결제 확인과 환불 연락에만 써요.</p>}
        <label className={`gco-check${err.age ? ' is-err' : ''}`}>
          <input type="checkbox" checked={age} onChange={(e) => { setAge(e.target.checked); if (e.target.checked) setErr((x) => ({ ...x, age: '' })); }} />
          <span>(필수) 만 14세 이상이에요</span>
        </label>
        {err.age && <p className="gco-err" role="alert">{err.age}</p>}
        <p className="gco-help">비회원으로 결제한 풀이는 이 브라우저에서 결제일부터 30일 동안 다시 볼 수 있어요.</p>
      </section>

      <div className="paybtn gco-pay">
        <button type="button" className="pay-cta" onClick={submit}>
          <span>결제하기</span>
          <span className="pay-cta-price">
            <PriceInline item={item} won={won} compact />
          </span>
        </button>
        <RefundNote />
      </div>
      {cur.onLogin && (
        <button type="button" className="gco-login" onClick={() => { close(null); cur.onLogin(); }}>
          회원이면 로그인하고 결제하기
        </button>
      )}
    </div>
  );
}

export default function GuestCheckoutHost() {
  const [cur, setCur] = useState(null);
  useEffect(() => {
    push = (o) => setCur(o);
    return () => {
      push = null;
    };
  }, []);
  const close = (v) => {
    cur?.resolve(v);
    setCur(null);
  };
  useEffect(() => {
    if (!cur) return undefined;
    const onKey = (e) => e.key === 'Escape' && close(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);
  if (!cur) return null;
  return createPortal(
    <div className="contact-overlay gco-overlay" onMouseDown={(e) => e.target === e.currentTarget && close(null)}>
      <Sheet cur={cur} close={close} />
    </div>,
    document.body
  );
}
