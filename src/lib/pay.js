// 결제창 (2026-12-04 사용자 지시 — 스마트로 단건결제, 신용카드 + 간편결제만). 매뉴얼 https://manual.smartropay.co.kr/module.do
// 결제가 켜졌는지는 서버(/api/pay/config — 스마트로 키가 있을 때만 on, 실제 사이트는 REAL + PAY_LIVE=1)에 한 번 물어 둠. 꺼져 있으면 버튼은 '결제 준비 중'.
// startPayment: (확인 창 없이) /api/pay/order(금액은 서버 상품표, 결제창 값 + EncryptData) → 스마트로 결제창(tranMgr 폼)
//   PC: 결제창이 Callback 으로 Tid·TrAuthKey 를 줌 → approvalForm 을 ReturnUrl 로 제출
//   모바일: 결제창이 페이지를 옮기고, 끝나면 스마트로가 ReturnUrl 로 바로 POST (중단하면 StopUrl)
//   → 서버 /api/pay/smartro/return 이 승인 → 주문의 returnTo?pay=success&o=주문번호 로 돌아옴(usePayReturn 이 받음)
import { forServer } from './callName.js';
import { offerFor } from './offer.js';
import { trackCheckout } from './analytics.js';
import { isApp, appStartPayment } from './app.js';

// 서버로 보내는 생년월일 입력에서 부를 이름은 뺌(이름은 이 브라우저에만 — callName.js). 궁합은 상대도
export const cleanInput = (input) => (input && typeof input === 'object' ? { ...forServer(input), ...(input.partner ? { partner: forServer(input.partner) } : {}) } : input);

let cfg = null;
export function payConfig() {
  if (!cfg) {
    cfg = fetch('/api/pay/config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => ({ on: Boolean(d?.on), mode: d?.mode || null, guest: Boolean(d?.on && d?.guest) }));
  }
  return cfg;
}
if (typeof window !== 'undefined') payConfig();
let known = false;
let guestKnown = false;
payConfig().then((c) => {
  known = c.on;
  guestKnown = c.guest;
});
// 지금 바로 알아야 할 때(미리 만들기 등) — 아직 모르면 false
export const payReadyNow = () => known;
export const payOn = async () => (await payConfig()).on;
// 비회원 결제 켜짐 (2026-12-06 — 서버 GUEST_PAY=1 일 때만, 지금은 꺼 둠). 켜지면 결제 버튼이 로그인 없이 비회원 결제 창을 엶
export const guestPayOn = async () => (await payConfig()).guest;
export const guestPayNow = () => guestKnown;

// 결제 칸 요약 (비회원 결제 창의 '받는 풀이' 압축판) — PayPackage 가 보일 때 상품마다 적어 둠
const summaries = {};
export const setPaySummary = (item, sum) => {
  if (item) summaries[item] = sum;
};
export const paySummaryOf = (item) => summaries[item] || null;
// 무료 이용 회원 (2026-12-05 — 관리자가 고른 회원, /api/auth/me user.free → Layout 이 알려 줌): 결제 버튼을 누르면 결제 없이 바로 열림
let freePass = false;
export const setFreePass = (v) => (freePass = Boolean(v));
export const isFreePass = () => freePass;

const DOMAINS = {
  STG: { pc: 'https://tpay.smartropay.co.kr', mobile: 'https://tmpay.smartropay.co.kr' },
  REAL: { pc: 'https://pay.smartropay.co.kr', mobile: 'https://mpay.smartropay.co.kr' },
};
const isMobile = () => /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const sdkSrc = (mode) => {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${DOMAINS[mode === 'REAL' ? 'REAL' : 'STG'][isMobile() ? 'mobile' : 'pc']}/asset/js/SmartroPAY-1.0.min.js?version=${today}`;
};
const sdk = {};
function loadSmartro(mode) {
  const src = sdkSrc(mode);
  if (!sdk[src]) {
    sdk[src] = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = src;
      sc.onload = () => (window.smartropay ? resolve(window.smartropay) : reject(new Error('결제창을 불러오지 못했어요.')));
      sc.onerror = () => {
        delete sdk[src];
        reject(new Error('결제창을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'));
      };
      document.head.appendChild(sc);
    });
  }
  return sdk[src];
}

// 숨은 폼 만들기 (id·name 은 매뉴얼대로 고정)
function makeForm(id, action, fields) {
  document.getElementById(id)?.remove();
  const f = document.createElement('form');
  f.id = id;
  f.name = id;
  f.method = 'post';
  if (action) f.action = action;
  f.acceptCharset = 'UTF-8';
  f.style.display = 'none';
  for (const [k, v] of Object.entries(fields)) {
    const i = document.createElement('input');
    i.type = 'hidden';
    i.name = k;
    i.value = v ?? '';
    f.appendChild(i);
  }
  document.body.appendChild(f);
  return f;
}

// order: { kind: 'product'|'tarot', item, input?, returnTo, guest?: { phone, age14 } } — guest 는 비회원 결제(서버가 비회원 쿠키를 줌)
// 돌려줌: { owned: true }(이미 산 상품) | { started: true } | { cancelled: true }. 로그인 필요면 err.login
export async function startPayment(order) {
  // 아이폰 앱이면 애플 인앱결제 (2026-12-08 — 앱 안에서 스마트로 결제창을 열지 않음, 심사 지침 3.1.1). 돌려줌에 { pending } 이 더 있음
  if (isApp()) return appStartPayment({ ...order, input: cleanInput(order.input), guest: undefined });
  // 2026-12-04 사용자 지시: 확인 창 없이 바로 스마트로 결제창 — 금액·환불 안내·약관 동의는 결제 버튼 바로 아래 한 줄(RefundNote)로
  payConfig().then((c) => loadSmartro(c.mode).catch(() => {})); // 주문을 만드는 동안 미리 불러 둠
  const offer = await offerFor(order.item); // 결제 칸 30분 할인 쿠폰(지났으면 없음 → 정가)
  const r = await fetch('/api/pay/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...order, input: cleanInput(order.input), ...(offer ? { offer } : {}) }) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 409 && d.owned) return { owned: true };
  if (r.status === 401) throw Object.assign(new Error(d.error || '로그인이 필요해요.'), { login: true });
  if (!r.ok || !d.orderId || !d.fields) throw new Error(d.error || '결제를 시작하지 못했어요.');
  trackCheckout({ id: d.orderId, item: order.item || order.kind, name: String(d.fields.GoodsName || '').replace(/^사주천문 /, ''), won: Number(d.fields.Amt) || 0 }); // GA 광고 성과용 (2026-12-04)
  // 로컬 미리보기 전용 가짜 결제창 (dev/fakeReading.mjs — 실제 결제 아님, 빌드에서는 이 줄이 빠짐)
  if (import.meta.env.DEV && d.mode === 'DEV' && d.devUrl) {
    location.href = d.devUrl;
    return { started: true };
  }
  const mode = d.mode === 'REAL' ? 'REAL' : 'STG';
  const sp = await loadSmartro(mode);
  const mobile = isMobile();
  makeForm('tranMgr', '', mobile ? { ...d.fields, ClientType: 'WEB' } : d.fields);
  sp.init({ mode });
  if (mobile) {
    sp.payment({ FormId: 'tranMgr' }); // 페이지가 결제창으로 넘어감
    return { started: true };
  }
  sp.payment({
    FormId: 'tranMgr',
    Callback: (res) => {
      if (!res?.Tid || !res?.TrAuthKey) return; // 손님이 결제창을 닫음 — 빠진 돈 없음
      makeForm('approvalForm', d.fields.ReturnUrl, { Tid: res.Tid, TrAuthKey: res.TrAuthKey, Moid: d.orderId }).submit();
    },
  });
  return { started: true };
}
