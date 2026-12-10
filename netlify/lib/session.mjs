// 로그인 쿠키(sc_session) 읽기 — auth.mjs 와 같은 HMAC 서명 확인. 다른 함수(타로 등)에서 회원을 알아볼 때 씀.
import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';

export function sessionOf(req) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const raw = (req.headers.get('cookie') || '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('sc_session='));
  if (!raw) return null;
  const token = decodeURIComponent(raw.slice('sc_session='.length));
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const want = createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(mac);
  const b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

// ── 비회원 결제 (2026-12-06 사용자 지시 — 스위치를 꺼 둔 채로 만들어 둠) ──
// 켜는 법: 넷리파이 환경 변수 GUEST_PAY=1 (없으면 꺼짐 — 실제 사이트엔 넣지 않음). 꺼져 있어도 이미 결제한 비회원의 30일 다시 보기는 그대로.
// 비회원 표시는 HttpOnly 쿠키 sc_guest = 'g_<무작위>.<HMAC>' (30일). 이 번호가 회원번호 자리를 대신해 산 상품 키 u/g_…/… 를 씀.
export const GUEST = 'sc_guest';
export const GUEST_DAYS = 30;
export const guestPayOn = () => process.env.GUEST_PAY === '1';
const guestMac = (id, secret) => createHmac('sha256', secret).update(`guest:${id}`).digest('base64url').slice(0, 32);
export function guestOf(req) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const raw = (req.headers.get('cookie') || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${GUEST}=`));
  if (!raw) return null;
  const [id, mac] = decodeURIComponent(raw.slice(GUEST.length + 1)).split('.');
  if (!/^g_[A-Za-z0-9_-]{16,40}$/.test(id || '') || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(guestMac(id, secret));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
// 새 비회원 번호 + 쿠키 (주문을 만들 때 한 번)
export function newGuest() {
  const secret = process.env.SESSION_SECRET;
  const id = `g_${randomBytes(18).toString('base64url')}`;
  return { id, cookie: `${GUEST}=${encodeURIComponent(`${id}.${guestMac(id, secret)}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GUEST_DAYS * 86400}` };
}
// 이미 있는 비회원 번호로 쿠키 다시 걸기 — 비회원 주문 조회(2026-12-10)에서 다른 기기·브라우저로 되찾을 때
export function guestCookie(id) {
  const secret = process.env.SESSION_SECRET;
  return `${GUEST}=${encodeURIComponent(`${id}.${guestMac(id, secret)}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GUEST_DAYS * 86400}`;
}
// 유료 풀이를 받는 사람 — 회원번호, 없으면 비회원 번호
export const buyerOf = (req) => sessionOf(req)?.sub || guestOf(req) || null;
export const isGuestId = (id) => String(id || '').startsWith('g_');
