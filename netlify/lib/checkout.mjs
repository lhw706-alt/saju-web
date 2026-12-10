// 단건결제 주문·승인 뒤 처리 (2026-12-02 hanji-renewal, 사용자 결정: 충전식 금전 → 상품마다 바로 결제)
// Design Ref: docs/02-design/features/hanji-renewal.design.md §3.4·§4.2·§4.3·§7
//  buildOrder  — /api/pay/order 가 부름. 종류·상품·금액·소원 글·돌아갈 주소를 서버에서 다시 정함(화면 값은 믿지 않음)
//  fulfill     — 스마트로 승인·서명·금액 확인이 끝난 주문을 상품으로 바꿈. 주문마다 한 번(멱등 — 이미 했으면 그대로)
// 주문 기록: Blobs 'orders' 키 = 주문번호(5년 보관, 탈퇴해도 남김) + 색인 'u/회원번호/주문번호'(내 결제 내역). 생년월일은 넣지 않음(사람 해시 pkey 만)
import { getStore } from '@netlify/blobs';
import { randomBytes } from 'node:crypto';
import { PRODUCTS, PAID_ITEMS, productById, saleOn, wishWonOk, safeReturn, fmtWon } from '../../src/lib/products.js';
import { offerValid } from './offer.mjs';
import { wishProblem, wishCat, WISH_DAILY } from '../../src/lib/wish.js';
import { itemKey, owned, markOwned, addTicket, ticketOf } from './purchases.mjs';

export const ordersStore = () => getStore({ name: 'orders', consistency: 'strong' });
const wishes = () => getStore({ name: 'wishes', consistency: 'strong' });
export const newOrderId = () => `SC${Date.now().toString(36)}${randomBytes(6).toString('hex')}`;
export const newWishId = () => (9999999999999 - Date.now()).toString(36) + randomBytes(3).toString('hex'); // 시간 역순(키 순 = 최신순)
const kstDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const bad = (error, status = 400, extra = {}) => ({ error, status, ...extra });

// 오늘(KST) 이 회원이 띄운 소원 수 — 하루 3개 규칙(무료·결제 모두)
export async function wishesToday(uid) {
  const ws = wishes();
  const { blobs } = await ws.list({ prefix: `u/${uid}/` });
  const mine = (await Promise.all(blobs.map((b) => ws.get(`w/${b.key.split('/')[2]}`, { type: 'json' }).catch(() => null)))).filter(Boolean);
  return mine.filter((w) => kstDay(Date.parse(w.createdAt)) === kstDay()).length;
}
// 소원 한 개 만들기 (무료 /api/wish 와 결제 fulfill 이 같이 씀). 이미 있으면 그대로 돌려줌
export async function createWish(uid, id, draft, extra = {}) {
  const ws = wishes();
  const prev = await ws.get(`w/${id}`, { type: 'json' }).catch(() => null);
  if (prev) return prev;
  const w = { id, uid, text: draft.text, cat: draft.cat, pub: draft.pub !== false, offer: 0, createdAt: new Date().toISOString(), cheers: 0, reports: 0, hidden: false, done: false, ...extra };
  await ws.setJSON(`w/${id}`, w);
  await ws.set(`u/${uid}/${id}`, '1');
  return w;
}
// 소원 글 검사 (주문 때·승인 때 같은 규칙)
export function cleanDraft(d) {
  const text = String(d?.text || '').trim().replace(/\s+/g, ' ');
  const problem = wishProblem(text);
  if (problem) return { error: problem };
  const cat = wishCat(d?.cat) ? d.cat : 'etc';
  return { draft: { text, cat, pub: d?.pub !== false } };
}

// 주문 만들기 — 성공이면 { order, goods }, 아니면 { error, status, ...}
// 금액: 출시 기념가 중이면 결제 칸 30분 쿠폰(body.offer[item])이 유효할 때만 할인가, 지나면 정가 (2026-12-10).
// opts.fixed = 앱(애플 가격은 앱스토어가 정함)처럼 쿠폰을 보지 않는 곳
export function wonOf(item, p, body, opts = {}) {
  if (opts.fixed || !saleOn() || !(p.list > p.won)) return p.won;
  return offerValid(item, body?.offer?.[item]) ? p.won : p.list;
}

export async function buildOrder(uid, body, opts = {}) {
  const kind = String(body?.kind || '');
  const returnTo = safeReturn(body?.returnTo);
  if (!returnTo) return bad('돌아갈 화면 주소가 올바르지 않아요.');
  const cancelTo = safeReturn(body?.cancelTo); // 결제를 취소하면 돌아갈 곳(결제 버튼이 있던 화면, 2026-12-06) — 없으면 returnTo
  const base = { uid, kind, returnTo, ...(cancelTo && cancelTo !== returnTo ? { cancelTo } : {}), status: 'ready', pg: 'smartro', createdAt: new Date().toISOString() };

  if (kind === 'product') {
    const item = String(body?.item || '');
    const p = productById(item);
    if (!p || !PAID_ITEMS[item]) return bad('잘못된 상품이에요.');
    let pkey;
    try {
      pkey = itemKey(uid, item, body?.input); // 궁합은 input.partner 까지
    } catch {
      return bad('생년월일 정보를 다시 확인해 주세요.');
    }
    if (await owned(pkey)) return bad('이미 열어 둔 풀이예요.', 409, { owned: true });
    return { order: { ...base, item, pkey, won: wonOf(item, p, body, opts), goods: p.label }, goods: p.label };
  }
  if (kind === 'tarot') {
    const item = String(body?.item || '');
    const p = productById(item);
    if (!p?.ticket) return bad('잘못된 상품이에요.');
    return { order: { ...base, item, won: wonOf(item, p, body, opts), goods: p.label }, goods: p.label };
  }
  if (kind === 'wish' || kind === 'lantern') {
    const won = Number(body?.won);
    if (!wishWonOk(won)) return bad('정성은 1,000원 단위로 1,000원~100,000원 사이에서 골라 주세요.');
    const c = cleanDraft(body?.draft);
    if (c.error) return bad(c.error);
    if ((await wishesToday(uid)) >= WISH_DAILY) return bad(`소원은 하루에 ${WISH_DAILY}개까지 빌 수 있어요. 내일 다시 띄워 주세요.`, 429);
    const goods = kind === 'lantern' ? `별마루 큰 등불 정성 ${fmtWon(won)}` : `소원 정성 ${fmtWon(won)}`;
    return { order: { ...base, won, draft: c.draft, wishId: newWishId(), goods }, goods };
  }
  return bad('잘못된 주문이에요.');
}

// 주문 저장 (+ 내 결제 내역 색인)
export async function saveOrder(orderId, order) {
  await ordersStore().setJSON(orderId, order);
  if (order.uid) await ordersStore().set(`u/${order.uid}/${orderId}`, '1');
}

// 승인된 주문 → 상품. 멱등: 같은 주문이 두 번 와도 상품은 한 번
export async function fulfill(orderId, o) {
  if (o.kind === 'product') {
    if (!(await owned(o.pkey))) await markOwned(o.pkey, { item: o.item, won: o.won, orderId });
  } else if (o.kind === 'tarot') {
    if (!(await ticketOf(o.uid, orderId))) await addTicket(o.uid, orderId, o.item); // 이미 있으면(쓴 것 포함) 그대로
  } else if (o.kind === 'wish' || o.kind === 'lantern') {
    const c = cleanDraft(o.draft); // 승인 때 한 번 더 (Design Ref: §7)
    if (!c.error) await createWish(o.uid, o.wishId, c.draft, { offerWon: o.won, orderId, ...(o.kind === 'lantern' ? { place: 'byeolmaru', big: true } : {}) });
  } else if (o.pkg) {
    // 예전 충전 주문(금전) — 충전이 열린 적 없어 실제로는 없음. 기록만 두고 아무것도 하지 않음
  }
}

// 환불된 주문의 상품 거두기 + 환불 표시 (관리자 환불·애플 환불 알림이 같이 씀). 이미 환불이면 그대로
export async function revoke(orderId, o, won = o.won, extra = {}) {
  if (o.refundedAt) return o;
  const pst = getStore({ name: 'purchases', consistency: 'strong' });
  if (o.kind === 'product' && o.pkey) await pst.delete(o.pkey).catch(() => {});
  if (o.kind === 'tarot') await pst.setJSON(`t/${o.uid}/${orderId}`, { item: o.item, used: true, refunded: true }).catch(() => {});
  if ((o.kind === 'wish' || o.kind === 'lantern') && o.wishId) {
    const w = await wishes().get(`w/${o.wishId}`, { type: 'json' }).catch(() => null);
    if (w) await wishes().setJSON(`w/${o.wishId}`, { ...w, offerWon: 0, big: false });
  }
  const next = { ...o, refundedAt: new Date().toISOString(), refundWon: won, ...extra };
  await ordersStore().setJSON(orderId, next);
  return next;
}

// 돌아갈 주소 + 결과 표시
export function backTo(o, ok, extra = '') {
  const to = (!ok && safeReturn(o?.cancelTo)) || safeReturn(o?.returnTo) || '/my/payments';
  const sep = to.includes('?') ? '&' : '?';
  return `${to}${sep}pay=${ok ? 'success' : 'fail'}${extra}`;
}

// 내 결제 내역 (최근 50) — 본인 색인만 봄
export async function ordersOf(uid, limit = 50) {
  const st = ordersStore();
  const { blobs } = await st.list({ prefix: `u/${uid}/` });
  const ids = blobs.map((b) => b.key.split('/').pop());
  const list = (await Promise.all(ids.map(async (id) => ({ id, ...((await st.get(id, { type: 'json' }).catch(() => null)) || {}) })))).filter((o) => o.uid === uid && o.status && o.status !== 'ready');
  return list
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, limit)
    .map((o) => ({ id: o.id, kind: o.kind || 'charge', goods: o.goods || (o.pkg ? `복채 충전 ${o.credits}금전` : ''), won: o.won, status: o.refundedAt ? 'refunded' : o.status, at: o.approvedAt || o.createdAt, method: o.method || null }));
}

export { PRODUCTS };
