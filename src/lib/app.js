// 아이폰 앱(Capacitor) 안에서 돌 때만 쓰는 것 (2026-12-08, docs/ios-app.md)
// 앱 = Capacitor 껍데기가 https://sajucheonmun.com 을 띄움 → 같은 화면 코드가 브라우저·앱 둘 다에서 돎. 앱인지는 여기서만 판단.
//  - 결제: 앱이면 스마트로 대신 애플 인앱결제(네이티브 플러그인 SajuStore — ios/App/App/SajuStorePlugin.swift)
//      /api/pay/apple/order → SajuStore.purchase({productId, token}) → /api/pay/apple/verify {jws} → SajuStore.finish → returnTo
//  - 가격: 애플이 주는 displayPrice (애플 가격 등급이 우리 정가와 다를 수 있음)
//  - 앱 시작 때: 끝나지 않은 거래(결제 중 앱이 꺼짐 등)를 서버로 다시 확인
import { useEffect, useState } from 'react';
import { APPLE_PRODUCT_IDS, appleProductId } from './products.js';

export const isApp = () => {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor?.isNativePlatform?.()) return true;
  } catch {}
  return /SajuCheonmunApp\//.test(navigator.userAgent || '');
};

// 네이티브 플러그인 (앱에서만 불러옴 — 브라우저 번들엔 @capacitor/core 를 나눠 둠)
let storeP = null;
const store = () => {
  if (!storeP) storeP = import('@capacitor/core').then(({ registerPlugin }) => registerPlugin('SajuStore'));
  return storeP;
};

// ── 애플 가격 (상품 id → '₩24,000' 같은 표시 글자). 앱이 켜질 때 한 번 받아 둠 ──
let prices = null;
let pricesP = null;
const listeners = new Set();
export function loadApplePrices() {
  if (!isApp()) return Promise.resolve(null);
  if (!pricesP) {
    pricesP = store()
      .then((s) => s.products({ ids: APPLE_PRODUCT_IDS }))
      .then((r) => {
        prices = Object.fromEntries((r?.products || []).map((p) => [p.id, p.displayPrice]));
        listeners.forEach((f) => f(prices));
        return prices;
      })
      .catch(() => {
        pricesP = null; // 다음에 다시
        return null;
      });
  }
  return pricesP;
}
export const applePriceOf = (item) => (prices && prices[appleProductId(item)]) || null;
// 글자 가격: 앱이면 애플 가격, 아니면 '24,000원'
export const priceTextOf = (item, won) => (isApp() && applePriceOf(item)) || `${Number(won || 0).toLocaleString('ko-KR')}원`;
// 앱이면 애플 가격 글자(받기 전이면 null), 브라우저면 늘 null
export function useApplePrice(item) {
  const [p, setP] = useState(() => (isApp() ? applePriceOf(item) : null));
  useEffect(() => {
    if (!isApp()) return undefined;
    const f = () => setP(applePriceOf(item));
    listeners.add(f);
    loadApplePrices().then(f);
    return () => listeners.delete(f);
  }, [item]);
  return p;
}

const post = async (url, body) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { r, d: await r.json().catch(() => ({})) };
};

// 거래 하나를 서버로 확인 → 통과(또는 상품을 줄 수 없는 거래)면 끝냄. 돌려줌: 서버 응답
async function settle(t, orderId) {
  const { r, d } = await post('/api/pay/apple/verify', { jws: t.jws, ...(orderId ? { orderId } : {}) });
  if ((r.ok && d.ok) || d.final) await (await store()).finish({ transactionId: t.transactionId }).catch(() => {});
  return { ok: r.ok && d.ok, status: r.status, ...d };
}

// 결제 시작 (pay.js startPayment 가 앱이면 부름). order: { kind, item, input?, returnTo, cancelTo }
// 돌려줌: { owned } | { started } | { cancelled } | { pending }. 로그인 필요면 err.login
export async function appStartPayment(order) {
  const { r, d } = await post('/api/pay/apple/order', order);
  if (r.status === 409 && d.owned) return { owned: true };
  if (r.status === 401) throw Object.assign(new Error(d.error || '로그인이 필요해요.'), { login: true });
  if (!r.ok || !d.orderId || !d.productId || !d.token) throw new Error(d.error || '결제를 시작하지 못했어요.');
  const s = await store();
  let res;
  try {
    res = await s.purchase({ productId: d.productId, token: d.token });
  } catch (e) {
    throw new Error(e?.message || '결제를 시작하지 못했어요.');
  }
  if (res?.status === 'cancelled') return { cancelled: true };
  if (res?.status === 'pending') return { pending: true }; // 보호자 승인 등 — 승인되면 앱 시작 때·transaction 알림으로 열림
  if (res?.status !== 'success' || !res.jws) throw new Error('결제를 마치지 못했어요. 결제된 금액은 없어요.');
  const v = await settle(res, d.orderId);
  if (!v.ok) throw new Error(v.error || '결제는 됐는데 확인하지 못했어요. 앱을 다시 켜면 자동으로 열려요.');
  location.href = v.returnTo; // usePayReturn·useUnlock 이 ?pay=success&o= 를 받아 열어 줌
  return { started: true };
}

// 앱 시작 때 (Layout, 로그인 회원) — 끝나지 않은 거래 다시 확인 + 앞으로 들어오는 거래 알림 받기. 한 번만
let watching = false;
export async function watchAppTransactions(onOpened) {
  if (!isApp() || watching) return;
  watching = true;
  loadApplePrices();
  const s = await store().catch(() => null);
  if (!s) return;
  const handle = async (t) => {
    if (!t?.jws) return;
    const v = await settle(t).catch(() => null);
    if (v?.ok) onOpened?.(v);
  };
  s.addListener?.('transaction', handle);
  const list = await s.pending().catch(() => null);
  for (const t of list?.transactions || []) await handle(t);
}

// ── Apple로 로그인 (앱에서만, 네이티브 플러그인 SajuAppleLogin — ios/App/App/SajuAppleLoginPlugin.swift) ──
// 서버 nonce → 애플 로그인 창 → /api/auth/apple. 돌려줌: { ok, isNew, nick } | { cancelled: true }. 실패면 throw
let appleLoginP = null;
export async function appleSignIn({ keep = true } = {}) {
  if (!appleLoginP) appleLoginP = import('@capacitor/core').then(({ registerPlugin }) => registerPlugin('SajuAppleLogin'));
  const nr = await fetch('/api/auth/apple/nonce', { cache: 'no-store' });
  const { nonce } = await nr.json().catch(() => ({}));
  if (!nr.ok || !nonce) throw new Error('Apple 로그인을 시작하지 못했어요.');
  let res;
  try {
    res = await (await appleLoginP).signIn({ nonce });
  } catch (e) {
    throw new Error(e?.message || 'Apple 로그인을 시작하지 못했어요.');
  }
  if (res?.cancelled || !res?.identityToken) return { cancelled: true };
  const { r, d } = await post('/api/auth/apple', { identityToken: res.identityToken, name: res.name || '', keep });
  if (!r.ok || !d.ok) throw new Error(d.error || 'Apple 로그인을 마치지 못했어요.');
  return d;
}

// 앱(WKWebView)은 <a download> 를 받지 않아요 — 이미지 저장은 iOS 공유 시트('이미지 저장')로.
// 반환: 'shared' | 'cancelled' | null(앱이 아니거나 공유 시트를 못 씀 → 원래 방식으로)
export async function saveImageInApp(blob, name) {
  if (!isApp() || !blob) return null;
  const file = new File([blob], name, { type: blob.type || 'image/png' });
  if (!navigator.canShare?.({ files: [file] })) return null;
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch {
    return 'cancelled';
  }
}
