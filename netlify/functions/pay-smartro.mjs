// 스마트로 결제창이 돌려보내는 주소 (2026-11-18 처음, 2026-12-04 다시 — 신용카드 + 간편결제 단건결제)
//  POST /api/pay/smartro/return  ← Tid·TrAuthKey(+Moid) form. 승인 API → SignValue·주문번호·금액·Mid 확인 → checkout.fulfill → 주문의 returnTo?pay=success&o=주문번호
//  POST /api/pay/smartro/stop    ← 결제 중단(모바일 StopUrl) → returnTo?pay=fail
// 스마트로 쪽에서 오는 요청이라 로그인 쿠키가 안 붙을 수 있음 → 회원은 주문 기록(orders)의 uid 로 찾음.
// 결제 취소 API 가 공개돼 있지 않아, 금액이 다르거나 상품을 못 열면 주문을 'mismatch'(확인 필요)로 두고 운영자가 스마트로 관리자에서 취소.
import { fulfill, backTo, ordersStore } from '../lib/checkout.mjs';
import { smartroEnv, payOn, approve, signOk, PAID_CODES } from '../lib/smartro.mjs';

const ORDER_RE = /^SC[a-z0-9]{6,12}[0-9a-f]{12}$/;
const go = (path) => new Response(null, { status: 303, headers: { location: path, 'cache-control': 'no-store' } });
const fail = (msg, o = null) => go(backTo(o, false, `&message=${encodeURIComponent(msg)}`));
const now = () => new Date().toISOString();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function formOf(req) {
  const text = await req.text().catch(() => '');
  if ((req.headers.get('content-type') || '').includes('application/json')) {
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  }
  return Object.fromEntries(new URLSearchParams(text));
}

export default async (req) => {
  const path = new URL(req.url).pathname;
  if (req.method !== 'POST') return go('/my/payments');
  const f = await formOf(req);
  const orders = ordersStore();
  const findOrder = async (id) => (ORDER_RE.test(String(id || '')) ? await orders.get(String(id), { type: 'json' }).catch(() => null) : null);

  if (path === '/api/pay/smartro/stop') {
    const so = await findOrder(f.Moid);
    if (so && so.status === 'ready') await orders.setJSON(String(f.Moid), { ...so, status: 'failed', failCode: `stop:${String(f.ResultCode || '').slice(0, 10)}`, failMsg: String(f.ResultMsg || '').slice(0, 100), failedAt: now() });
    return fail(f.ResultMsg && !/취소|cancel/i.test(String(f.ResultMsg)) ? `결제를 마치지 못했어요. (${String(f.ResultMsg).slice(0, 60)}) 결제된 금액은 없어요.` : '결제를 취소했어요. 결제된 금액은 없어요.', so);
  }

  const env = smartroEnv();
  const pre = await findOrder(f.Moid);
  if (!payOn(req)) return fail('결제가 아직 준비되지 않았어요. 결제된 금액은 없어요.', pre);
  const Tid = String(f.Tid || '');
  const TrAuthKey = String(f.TrAuthKey || '');
  if (!Tid || !TrAuthKey || Tid.length > 60 || TrAuthKey.length > 400) return fail('결제를 취소했어요. 결제된 금액은 없어요.', pre);

  // 같은 결과가 두 번 옴(새로고침·뒤로 가기) — 먼저 온 요청이 끝날 때까지 잠깐 기다리고, 끝났으면 승인을 다시 하지 않음
  let o0 = pre;
  for (let i = 0; o0 && i < 8 && o0.status === 'approving' && Date.now() - Date.parse(o0.approvingAt || 0) < 40e3; i++) {
    await wait(1500);
    o0 = (await findOrder(f.Moid)) || o0;
  }
  if (o0?.status === 'done') {
    await fulfill(String(f.Moid), o0).catch((e) => console.error('fulfill again', f.Moid, e?.message)); // 멱등
    return go(backTo(o0, true, `&o=${f.Moid}`));
  }
  if (o0 && o0.status !== 'ready') return fail('이미 끝난 주문이에요. 결제가 됐다면 고객센터로 문의해 주세요.', o0);
  if (o0) await orders.setJSON(String(f.Moid), { ...o0, status: 'approving', approvingAt: now(), tid: Tid });

  const res = await approve(env.mode, Tid, TrAuthKey);
  if (!res) {
    console.error('smartro approve: no response', f.Moid);
    if (o0) await orders.setJSON(String(f.Moid), { ...o0, status: 'mismatch', failCode: 'no-response', tid: Tid, failedAt: now() });
    return fail('결제 승인 응답을 받지 못했어요. 결제가 됐다면 확인 뒤 열어 드릴게요. 고객센터로 문의해 주세요.', o0);
  }
  const orderId = String(res.Moid || f.Moid || '');
  const o = (await findOrder(orderId)) || null;
  const code = String(res.ResultCode || '');
  const amt = Number(String(res.Amt || '').replace(/[^0-9]/g, ''));
  const save = (extra) => orders.setJSON(orderId, { ...o, tid: res.Tid || Tid, ...extra });

  if (!signOk(res, env.key)) {
    console.error('smartro approve: bad sign', orderId, code);
    if (o) await save({ status: PAID_CODES.has(code) ? 'mismatch' : 'failed', failCode: `sign:${code}`, failedAt: now() });
    return fail('결제 결과를 확인하지 못했어요. 결제가 됐다면 고객센터로 문의해 주세요.', o);
  }
  if (!o) {
    console.error('smartro approve: order not found', orderId, code);
    return fail('주문을 찾지 못했어요. 결제가 됐다면 고객센터로 문의해 주세요.');
  }
  if (o.status === 'done') {
    await fulfill(orderId, o).catch((e) => console.error('fulfill again', orderId, e?.message));
    return go(backTo(o, true, `&o=${orderId}`));
  }
  if (!PAID_CODES.has(code)) {
    await save({ status: 'failed', failCode: code || 'no-code', failMsg: String(res.ResultMsg || '').slice(0, 100), failedAt: now() });
    return fail(`결제를 마치지 못했어요. ${String(res.ResultMsg || '').slice(0, 60)} 결제된 금액은 없어요.`.replace(/\s+/g, ' ').trim(), o);
  }
  if (amt !== o.won || String(res.Mid || env.mid) !== env.mid || (f.Moid && String(f.Moid) !== orderId)) {
    // 금액·상점·주문이 다르면 상품을 주지 않음 — 운영자가 스마트로 관리자에서 취소
    console.error('smartro approve: mismatch', orderId, amt, o.won);
    await save({ status: 'mismatch', failCode: 'mismatch', paidAmt: amt, failedAt: now() });
    return fail('결제 내용이 주문과 달라요. 고객센터로 문의해 주시면 결제를 취소해 드릴게요.', o);
  }
  // 상품부터 주고(멱등) 주문을 done 으로 — 중간에 끊겨도 다시 오면 채워짐
  try {
    await fulfill(orderId, o);
  } catch (e) {
    console.error('fulfill failed', orderId, e?.message);
    await save({ status: 'mismatch', failCode: 'fulfill', paidAmt: amt, failedAt: now() });
    return fail('결제는 됐는데 여는 중에 문제가 생겼어요. 고객센터로 문의해 주시면 바로 열어 드리거나 결제를 취소해 드릴게요.', o);
  }
  await save({
    status: 'done',
    pg: 'smartro',
    mode: env.mode,
    method: res.PayMethod || null,
    easyPay: res.EasyPayType || res.EasyPayCode || null,
    card: res.AppCardName || res.CardName || null,
    authCode: res.AuthCode || null,
    approvedAt: now(),
  });
  return go(backTo(o, true, `&o=${orderId}`));
};

export const config = { path: ['/api/pay/smartro/return', '/api/pay/smartro/stop'] };
