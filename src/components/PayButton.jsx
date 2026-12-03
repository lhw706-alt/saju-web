// 유료 콘텐츠 여는 버튼 — 2026-12-02 사용자 결정: 스마트로 해지, 결제 없이 0원으로 진행(products.js FREE_ALL)
// 지금은 결제창이 없음: 비회원 → 로그인 창, 회원 → onOwned(또는 onFree)로 바로 열기. 풀이 기록·마이페이지에 남기려고 로그인만 받음.
// 예전 결제 연동(스마트로 결제창·휴대폰 인증·약관 동의·청약철회 안내)은 git 기록에 있음 — 새 결제대행사를 붙일 때 다시 만듦.
import { useEffect, useRef } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { fmtWon, PAY_READY } from '../lib/products.js';
import { showAlert } from './ConfirmHost.jsx';

// 결제(PG) 연동 전: 가격은 보여 주고 누르면 안내만 (2026-12-03 사용자 지시)
// 결제 준비 중 안내 + 관리자 통계 '구매 의사'(pay_soon — 풀이 종류, 모르면 지금 화면 종류) (2026-12-04)
export const paySoon = (item) => {
  const pk = pageKey(location.pathname, location.search); // 예: result:life · story-report:love · result:book:love · tarot
  trackEvent('pay_soon', { item: item || (pk.startsWith('result:book:') ? pk.slice(12) : pk.split(':')[1] || pk) });
  return showAlert({ title: '결제 준비 중이에요', message: '결제를 곧 열어 드릴게요. 조금만 기다려 주세요.' });
};
import { trackEvent, pageKey } from '../lib/analytics.js';

export const clearPayStatus = () => {};

// 결제창에서 돌아왔을 때 처리 — 예전 주소(?pay=…)로 들어와도 표시만 지움
export function usePayReturn(onReturn) {
  const [params, setParams] = useSearchParams();
  const ctx = useOutletContext() || {};
  const done = useRef(false);
  useEffect(() => {
    const pay = params.get('pay');
    if (done.current || !pay) return;
    done.current = true;
    const next = new URLSearchParams(params);
    ['pay', 'o', 'message'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
    onReturn?.({ ok: pay === 'success', orderId: params.get('o'), message: params.get('message') });
    void ctx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export default function PayButton({ order, won = 0, label, member, openLogin, loginReason, onOwned, onFree, disabled = false, className = '' }) {
  const click = () => {
    if (won > 0 && !PAY_READY) return paySoon(order?.item || order?.kind);
    if (!member) return openLogin?.(loginReason || '로그인하면 무료로 볼 수 있어요.');
    trackEvent('free_open', { kind: order?.kind || '', item: order?.item || '' });
    (onFree || onOwned)?.();
  };
  return (
    <div className={`paybtn ${className}`.trim()}>
      <button type="button" className="pay-cta" onClick={click} disabled={disabled || member === null}>
        <span>{member === false || !member ? `로그인하고 ${label}` : label}</span>
        <span className="pay-cta-price">
          <b>{won > 0 ? fmtWon(won) : '무료'}</b>
        </span>
      </button>
    </div>
  );
}
