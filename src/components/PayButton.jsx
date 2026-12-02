// 단건결제 버튼 (2026-12-02 hanji-renewal, 사용자 결정: 충전식 금전 대신 상품마다 바로 결제) — PaidGate·신년운세·타로·소원·별마루 등불이 같이 씀
// Design Ref: docs/02-design/features/hanji-renewal.design.md §5.4 결과 + 결제 · §6 Error Handling
// 순서: 비회원 → 로그인 창 · 결제 준비 안 됨 → 안내 · 문자 인증 켜짐 + 번호 없음 → PhoneVerifyModal · 꺼짐 → 이 자리 번호 칸(이 브라우저에만 기억)
//       → (필수) 동의 → /api/pay/order → 스마트로 결제창 → 서버 승인 → returnTo?pay=success&o=주문번호 (usePayReturn 이 받음)
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useOutletContext, useSearchParams } from 'react-router-dom';
import { startPayment } from '../lib/pay.js';
import { fmtWon } from '../lib/products.js';
import { trackEvent } from '../lib/analytics.js';
import { showAlert } from './ConfirmHost.jsx';
import PhoneVerifyModal from './PhoneVerifyModal.jsx';
import RefundNote from './RefundNote.jsx';

const TEL_RE = /^01[016789][0-9]{7,8}$/;
const TEL_KEY = 'saju:buyer-tel';
let statusCache = null; // { enabled, smsOn, phone } — 탭 안에서 한 번만 물음
export const clearPayStatus = () => (statusCache = null);
async function payStatus() {
  if (statusCache) return statusCache;
  const d = await fetch('/api/pay/orders?brief=1', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  if (d) statusCache = d;
  return d || { enabled: false };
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
      ctx.notify?.('결제가 끝났어요.');
    } else {
      ctx.notify?.(message || '결제를 마치지 못했어요. 결제된 금액은 없어요.', 'negative');
    }
    onReturn?.({ ok: pay === 'success', orderId, message });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export default function PayButton({ order, won, label, member, openLogin, loginReason, onOwned, onBefore, refund, refundText, disabled = false, className = '' }) {
  const loc = useLocation();
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [agree, setAgree] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [tel, setTel] = useState(() => {
    try {
      return localStorage.getItem(TEL_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (member) payStatus().then(setSt);
  }, [member]);

  // 돌아올 곳: 지금 화면(결제 결과 표시는 빼고)
  const here = () => {
    const q = new URLSearchParams(loc.search);
    ['pay', 'o', 'message'].forEach((k) => q.delete(k));
    const qs = q.toString();
    return `${loc.pathname}${qs ? `?${qs}` : ''}`;
  };

  const go = async () => {
    setBusy(true);
    trackEvent('pay_start', { kind: order.kind, item: order.item || '', won });
    try {
      if (st && !st.smsOn) {
        try {
          localStorage.setItem(TEL_KEY, tel);
        } catch {}
      }
      onBefore?.(); // 결제창으로 떠나기 전에 화면 상태 저장(타로 등)
      const r = await startPayment({ ...order, returnTo: order.returnTo || here(), tel: st?.smsOn ? '' : tel });
      if (r?.owned) onOwned?.();
    } catch (e) {
      if (e.needPhone) {
        setVerifyOpen(true);
      } else if (e.login) {
        openLogin?.(loginReason || '결제하려면 로그인해 주세요.');
      } else if (!/취소|cancel/i.test(e?.message || '')) {
        showAlert(e?.message || '결제창을 열지 못했어요.');
      }
    }
    setBusy(false);
  };

  const click = () => {
    if (!member) return openLogin?.(loginReason || '결제하려면 로그인해 주세요.');
    if (st && !st.enabled) return showAlert({ title: '결제 준비 중이에요', message: '결제가 아직 준비되지 않았어요. 조금만 기다려 주세요.' });
    if (st?.smsOn && !st.phone) return setVerifyOpen(true); // 처음 결제 → 휴대폰 인증부터
    go();
  };

  const needTel = member && st && st.enabled && !st.smsOn;
  const telOk = TEL_RE.test(tel);
  const ready = !member || (st && (!st.enabled || ((!needTel || telOk) && agree)));

  return (
    <div className={`paybtn ${className}`.trim()}>
      {member && needTel && (
        <div className="paybtn-tel">
          <label className="contact-label" htmlFor="paybtn-tel">
            결제 휴대폰 번호
          </label>
          <input id="paybtn-tel" className="contact-input" type="tel" inputMode="numeric" autoComplete="tel" placeholder="01012345678" value={tel} onChange={(e) => setTel(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))} />
          <p className="paybtn-small">결제대행사(스마트로) 결제 확인에만 쓰여요.</p>
        </div>
      )}
      {member && st?.enabled && (
        <label className="login-keep paybtn-agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span className="login-keep-box" aria-hidden="true" />
          <span>
            (필수) 주문 내용을 확인했고, <Link to="/terms">이용약관</Link>과 <Link to="/privacy">개인정보 처리방침</Link>에 동의해요.
          </span>
        </label>
      )}
      <button type="button" className="pay-cta" onClick={click} disabled={disabled || busy || (member && !st) || !ready}>
        <span>{busy ? '결제창을 여는 중…' : member ? label : `로그인하고 ${label}`}</span>
        <span className="pay-cta-price">
          <b>{fmtWon(won)}</b>
        </span>
      </button>
      {refund !== false && <RefundNote text={refundText} />}
      <PhoneVerifyModal
        open={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        onDone={(phone) => {
          statusCache = { ...(statusCache || st || {}), phone };
          setSt(statusCache);
          setVerifyOpen(false);
          if (agree) go();
        }}
      />
    </div>
  );
}
