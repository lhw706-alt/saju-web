// 결제 칸 30분 할인 (2026-12-10 사용자 지시 — 시계가 끝나면 그 화면에서 실제로 정가)
// 결제 칸이 보이면 화면이 POST /api/pay/offer {items} → 상품마다 서명한 쿠폰 { token, until }(지금부터 30분)
// 주문(/api/pay/order)에 offer[item] 이 오고 아직 시간 안이면 출시 기념가, 아니면 정가. 저장하는 것 없음(서명만 확인).
// 페이지에 새로 들어오면 화면이 새 쿠폰을 받음(새 30분) — 사용자 결정.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const OFFER_MS = 30 * 60 * 1000;
const GRACE_MS = 3 * 60 * 1000; // 시계 0 직전에 누른 결제가 주문 만들기까지 걸리는 시간 여유

const secret = () => process.env.SESSION_SECRET || 'dev-offer-secret';
const sign = (item, until) => createHmac('sha256', secret()).update(`offer|${item}|${until}`).digest('base64url').slice(0, 32);

export function issueOffer(item, now = Date.now()) {
  const until = now + OFFER_MS;
  return { token: `${until}.${sign(item, until)}`, until };
}

export function offerValid(item, token, now = Date.now()) {
  const [u, sig] = String(token || '').split('.');
  const until = Number(u);
  if (!until || !sig || until > now + OFFER_MS + 60_000) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(item, until));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  return now <= until + GRACE_MS;
}
