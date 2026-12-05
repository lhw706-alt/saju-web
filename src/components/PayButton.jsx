// 유료 콘텐츠 결제 버튼 (2026-12-04 사용자 지시 — 스마트로, 신용카드 + 간편결제만)
// 결제가 꺼져 있으면(스마트로 키 없음) 누르면 '결제 준비 중' 안내 — 2026-12-03 사용자 지시 그대로.
// 켜져 있으면: 비회원 → 로그인 창 · 회원 → 확인 창 → 스마트로 결제창(src/lib/pay.js) → 서버 승인 → returnTo?pay=success&o=주문번호
// 이미 산 상품이면(서버 409 owned) 결제 없이 onOwned.
import { useEffect, useRef, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { fmtWon } from '../lib/products.js';
import { payOn, startPayment, isFreePass, guestPayOn, guestPayNow, payConfig } from '../lib/pay.js';
import { askGuestCheckout } from './GuestCheckout.jsx';
import { showAlert } from './ConfirmHost.jsx';
import RefundNote from './RefundNote.jsx';
import { PriceInline } from './PriceOffer.jsx';
import { trackEvent, pageKey, trackPurchase } from '../lib/analytics.js';

export { payOn };

// 결제 준비 중 안내 + 관리자 통계 '구매 의사'(pay_soon — 풀이 종류, 모르면 지금 화면 종류) (2026-12-04)
export const paySoon = (item) => {
  const pk = pageKey(location.pathname, location.search); // 예: result:life · story-report:love · result:book:love · tarot
  trackEvent('pay_soon', { item: item || (pk.startsWith('result:book:') ? pk.slice(12) : pk.split(':')[1] || pk) });
  return showAlert({ title: '결제 준비 중이에요', message: '결제를 곧 열어 드릴게요. 조금만 기다려 주세요.' });
};

export const clearPayStatus = () => {};

// 결제 시작 공용 (PayButton·useUnlock) — 꺼져 있으면 준비 중, 회원은 바로 결제창,
// 비회원은 비회원 결제가 켜져 있으면(서버 GUEST_PAY=1) 비회원 결제 창 → 결제창, 꺼져 있으면 로그인 (2026-12-06)
export async function payFor({ order, won, member, openLogin, loginReason, onOwned, onLogin, onStart }) {
  if (member && isFreePass()) return onOwned?.(); // 무료 이용 회원 — 결제 없이 열기
  if (!(await payOn())) return paySoon(order?.item || order?.kind);
  const login = () => {
    onLogin?.();
    return openLogin?.(loginReason || '결제하려면 로그인해 주세요.');
  };
  let guest = null;
  if (!member) {
    if (!(await guestPayOn())) return login();
    trackEvent('guest_pay_open', { item: order?.item || '' });
    guest = await askGuestCheckout({ order, won, onLogin: openLogin ? login : null });
    if (!guest) return undefined;
  }
  trackEvent('pay_start', { kind: order?.kind || '', item: order?.item || '', won });
  try {
    const r = await startPayment({ ...order, returnTo: order?.returnTo || here(), ...(guest ? { guest } : {}) });
    if (r?.owned) onOwned?.();
    if (r?.started) {
      onStart?.(); // 결제창이 뜸
      window.dispatchEvent(new Event('saju:pay-start')); // 평생 사주·궁합·신년운세가 나머지 장을 미리 만들기 시작
    }
  } catch (e) {
    if (e?.login) return login();
    showAlert({ title: '결제를 시작하지 못했어요', message: e?.message || '잠시 뒤 다시 시도해 주세요.' });
  }
  return undefined;
}
// 돌아올 곳: 지금 화면(결제 결과 표시는 빼고)
function here() {
  const q = new URLSearchParams(location.search);
  ['pay', 'o', 'message'].forEach((k) => q.delete(k));
  const qs = q.toString();
  return `${location.pathname}${qs ? `?${qs}` : ''}`;
}

// 결제창에서 돌아왔을 때 (?pay=success&o= / ?pay=fail&message=) — 한 번만 처리하고 주소에서 지움
export function usePayReturn(onReturn) {
  const [params, setParams] = useSearchParams();
  const ctx = useOutletContext() || {};
  const done = useRef(false);
  useEffect(() => {
    const pay = params.get('pay');
    if (done.current || !pay) return;
    done.current = true;
    const orderId = params.get('o');
    const message = params.get('message');
    const next = new URLSearchParams(params);
    ['pay', 'o', 'message'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
    if (pay === 'success') {
      trackEvent('pay_done', {});
      trackPurchase(orderId); // GA4 purchase — 주문번호·금액·상품, 같은 주문은 한 번만 (2026-12-04)
      ctx.notify?.('결제가 끝났어요. 풀이를 펼쳐 드릴게요.');
    } else {
      ctx.notify?.(message || '결제를 마치지 못했어요. 결제된 금액은 없어요.', 'negative');
    }
    onReturn?.({ ok: pay === 'success', orderId, message });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// 비회원 결제가 켜졌는지 (버튼 글자 '로그인하고 …' 를 뺄지)
export function useGuestPay() {
  const [on, setOn] = useState(guestPayNow);
  useEffect(() => {
    let live = true;
    payConfig().then((c) => live && setOn(c.guest));
    return () => {
      live = false;
    };
  }, []);
  return on;
}

export default function PayButton({ order, won = 0, label, member, openLogin, loginReason, onOwned, onFree, onBefore, disabled = false, className = '', refundText }) {
  const [busy, setBusy] = useState(false);
  const guestOn = useGuestPay();
  const click = async () => {
    if (!(won > 0)) {
      // 0원 상품(예전 무료 흐름) — 로그인만
      if (!member) return openLogin?.(loginReason || '로그인하면 볼 수 있어요.');
      return (onFree || onOwned)?.();
    }
    setBusy(true);
    try {
      await payFor({ order, won, member, openLogin, loginReason, onOwned: onOwned || onFree });
    } finally {
      setBusy(false);
    }
    return undefined;
  };
  const go = async () => {
    if (won > 0 && (member ? !isFreePass() : await guestPayOn()) && (await payOn())) onBefore?.(); // 결제창으로 떠나기 전에 화면 상태 저장(타로 등)
    return click();
  };
  return (
    <div className={`paybtn ${className}`.trim()}>
      <button type="button" className="pay-cta" onClick={go} disabled={disabled || busy || member === null}>
        <span>{busy ? '결제창을 여는 중…' : !member && !(guestOn && won > 0) ? `로그인하고 ${label}` : label}</span>
        <span className="pay-cta-price">
          {won > 0 ? <PriceInline item={order?.item} won={won} compact /> : <b>무료</b>}
        </span>
      </button>
      {won > 0 && <RefundNote text={refundText} />}
    </div>
  );
}
