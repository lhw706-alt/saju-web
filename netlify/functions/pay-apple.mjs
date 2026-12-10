// 아이폰 앱 애플 인앱결제 (2026-12-08, docs/ios-app.md) — StoreKit 2 소모성 상품
//  POST /api/pay/apple/order  {kind: product|tarot, item, input?, returnTo, cancelTo?}
//       → 로그인 회원만. 주문(pg 'apple') + 애플 상품 id + token(= appAccountToken, UUID) → { orderId, productId, token }
//  POST /api/pay/apple/verify {jws, orderId?}
//       → 애플 서명·번들·상품·토큰·주문 주인·거래 한 번만 확인 → 상품 열기 → { ok, orderId, transactionId, returnTo }
//       화면은 ok 를 받은 뒤에만 SajuStore.finish 를 부름. final: true 면 상품을 줄 수 없는 거래라 끝내도 됨
//       orderId 가 없으면(앱이 꺼졌다 켜져 끝나지 않은 거래를 다시 보낼 때) 거래의 appAccountToken 으로 주문을 찾음
//  POST /api/pay/apple/notify {signedPayload} ← App Store Server Notifications V2. REFUND·REVOKE 면 상품을 거둠
// 주문 기록은 스마트로와 같은 'orders' 저장소 + 색인 t/<token> → 주문번호, tx/<transactionId> → 주문번호
import { randomUUID } from 'node:crypto';
import { json, allowedOrigin, createRateLimiter } from '../lib/guard.mjs';
import { sessionOf } from '../lib/session.mjs';
import { buildOrder, saveOrder, newOrderId, ordersStore, fulfill, revoke, backTo } from '../lib/checkout.mjs';
import { appleOn, verifyTransaction, verifyNotification } from '../lib/apple.mjs';
import { appleProductId, productById } from '../../src/lib/products.js';

const limited = createRateLimiter(20, 60_000);
const ORDER_RE = /^SC[a-z0-9]{6,40}$/;
const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const now = () => new Date().toISOString();
const readJson = async (req) => {
  try {
    return await req.json();
  } catch {
    return {};
  }
};

export default async (req, context) => {
  const path = new URL(req.url).pathname;
  if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
  const orders = ordersStore();
  const getOrder = async (id) => (ORDER_RE.test(String(id || '')) ? await orders.get(String(id), { type: 'json' }).catch(() => null) : null);
  const body = await readJson(req);

  // ── 애플 서버 알림 (애플이 보냄 — 쿠키·출처 없음, 서명으로만 믿음) ──
  if (path === '/api/pay/apple/notify') {
    let n;
    try {
      n = await verifyNotification(body?.signedPayload);
    } catch (e) {
      console.error('apple notify: verify failed', e?.message || e?.status);
      return json({ error: 'bad payload' }, 400);
    }
    const type = n?.notificationType;
    let tx = null;
    if (n?.data?.signedTransactionInfo) {
      try {
        tx = await verifyTransaction(n.data.signedTransactionInfo);
      } catch (e) {
        console.error('apple notify: tx verify failed', type, e?.message || e?.status);
        return json({ error: 'bad transaction' }, 400);
      }
    }
    const orderId = tx?.transactionId ? await orders.get(`tx/${tx.transactionId}`).catch(() => null) : null;
    const o = await getOrder(orderId);
    if (!o) {
      if (tx) console.error('apple notify: order not found', type, tx.transactionId);
      return json({ ok: true }); // 모르는 거래도 200 — 애플이 같은 알림을 계속 다시 보내지 않게
    }
    if (type === 'REFUND' || type === 'REVOKE') {
      await revoke(orderId, o, o.won, { refundBy: 'apple', refundType: type });
    } else if (type === 'REFUND_REVERSED' && o.refundedAt) {
      // 애플이 환불을 되돌림 → 다시 열어 줌
      const { refundedAt, refundWon, refundBy, refundType, ...rest } = o;
      await fulfill(orderId, rest);
      await orders.setJSON(orderId, { ...rest, refundReversedAt: now() });
    }
    return json({ ok: true });
  }

  // ── 아래는 앱 화면이 부름 (로그인 회원만) ──
  if (!allowedOrigin(req)) return json({ error: '허용되지 않은 출처예요.' }, 403);
  const s = sessionOf(req);
  if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (limited(`${s.sub}:${ip}`)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
  if (!appleOn()) return json({ error: '앱 결제가 아직 준비되지 않았어요.' }, 503);

  if (path === '/api/pay/apple/order') {
    if (!['product', 'tarot'].includes(String(body?.kind || ''))) return json({ error: '지금은 받지 않는 주문이에요.' }, 400);
    const built = await buildOrder(s.sub, body, { fixed: true });
    if (built.error) return json({ error: built.error, ...(built.owned ? { owned: true } : {}) }, built.status || 400);
    const productId = appleProductId(built.order.item);
    if (!productId) return json({ error: '앱에서 살 수 없는 상품이에요.' }, 400);
    const orderId = newOrderId();
    const token = randomUUID();
    await saveOrder(orderId, { ...built.order, pg: 'apple', productId, token });
    await orders.set(`t/${token}`, orderId);
    return json({ orderId, productId, token });
  }

  if (path === '/api/pay/apple/verify') {
    let tx;
    try {
      tx = await verifyTransaction(body?.jws);
    } catch (e) {
      console.error('apple verify: failed', e?.message || e?.status);
      return json({ error: '결제 정보를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 400);
    }
    const txId = String(tx.transactionId || '');
    const token = String(tx.appAccountToken || '').toLowerCase();
    if (!txId) return json({ error: '결제 정보를 확인하지 못했어요.' }, 400);
    if (tx.revocationDate) return json({ error: '환불된 결제예요.', final: true }, 409);

    const byToken = TOKEN_RE.test(token) ? await orders.get(`t/${token}`).catch(() => null) : null;
    const orderId = String(body?.orderId || byToken || '');
    const o = await getOrder(orderId);
    if (!o || o.pg !== 'apple' || o.token !== token) {
      console.error('apple verify: order not matched', orderId, txId);
      return json({ error: '주문을 찾지 못했어요. 결제가 됐다면 고객센터로 문의해 주세요.' }, 404);
    }
    if (o.uid !== s.sub) return json({ error: '다른 계정의 주문이에요. 결제한 계정으로 로그인해 주세요.' }, 403);
    if (tx.productId !== o.productId) {
      console.error('apple verify: product mismatch', orderId, tx.productId, o.productId);
      await orders.setJSON(orderId, { ...o, status: 'mismatch', failCode: 'product', transactionId: txId, failedAt: now() });
      return json({ error: '결제한 상품이 주문과 달라요. 고객센터로 문의해 주세요.' }, 409);
    }
    // 같은 거래로 두 주문을 열 수 없음
    const seen = await orders.get(`tx/${txId}`).catch(() => null);
    if (seen && seen !== orderId) return json({ error: '이미 다른 주문에 쓴 결제예요.', final: true }, 409);
    if (o.refundedAt) return json({ error: '환불된 주문이에요.', final: true }, 409);
    if (o.status === 'done' && o.transactionId && o.transactionId !== txId) return json({ error: '이미 결제가 끝난 주문이에요.', final: true }, 409);

    if (!seen) await orders.set(`tx/${txId}`, orderId);
    // 상품부터 주고(멱등) 주문을 done 으로 — 중간에 끊겨도 다시 오면 채워짐
    try {
      await fulfill(orderId, o);
    } catch (e) {
      console.error('apple fulfill failed', orderId, e?.message);
      return json({ error: '결제는 됐는데 여는 중에 문제가 생겼어요. 잠시 뒤 다시 열어 볼게요.' }, 500);
    }
    if (o.status !== 'done') {
      const p = productById(o.item);
      await orders.setJSON(orderId, {
        ...o,
        status: 'done',
        method: 'apple',
        transactionId: txId,
        originalTransactionId: tx.originalTransactionId || null,
        appleEnv: tx.environment || null,
        storefront: tx.storefront || null,
        paidPrice: typeof tx.price === 'number' ? tx.price / 1000 : null, // 애플 price 는 1/1000 단위
        currency: tx.currency || null,
        goods: o.goods || p?.label || '',
        approvedAt: now(),
      });
    }
    return json({ ok: true, orderId, transactionId: txId, returnTo: backTo(o, true, `&o=${orderId}`) });
  }

  return json({ error: '잘못된 요청이에요.' }, 404);
};

export const config = { path: ['/api/pay/apple/order', '/api/pay/apple/verify', '/api/pay/apple/notify'] };
