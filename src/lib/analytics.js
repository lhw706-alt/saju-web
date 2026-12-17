// Google Analytics 4 연동 (다모아픽과 같은 방식).
// GA4 측정 ID(G-로 시작)를 넣으면 활성화된다. 비어 있으면 아무것도 전송하지 않는다.
// 주의: 생년월일·시각·성별·출생지 등 입력값은 이벤트에 절대 넣지 않는다 (주소에도 없음 — sessionStorage 에만 있음).
export const GA_MEASUREMENT_ID = 'G-6029Q0DB8F';
// Google Ads 구매 전환(2026-12-17) — 결제 완료 때 금액·주문번호를 보냄. 끊으려면 빈 값.
export const GOOGLE_ADS_ID = 'AW-18640446350';
const GOOGLE_ADS_PURCHASE = 'AW-18640446350/r5fbCKuUt84dEI7HurhF';
import { adPage, adEvent } from './adPixels.js';
// 메타 픽셀로도 보내는 일 (2026-12-04): 맛보기·풀이를 끝까지 봄 = ViewContent(화면마다 한 번), 가입 = CompleteRegistration
const adViewed = new Set();
function adFromEvent(name, params) {
  if (name === 'sign_up') return adEvent('CompleteRegistration', {});
  if (name !== 'story_done' && name !== 'reading_done') return;
  const key = typeof location !== 'undefined' ? location.pathname + location.search : '';
  if (adViewed.has(key)) return;
  adViewed.add(key);
  adEvent('ViewContent', { content_ids: [String(params.item || params.topic || '')], content_type: 'product' });
}

let initialized = false;

export function initAnalytics() {
  if (initialized || !GA_MEASUREMENT_ID || typeof window === 'undefined') return;
  initialized = true;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  // 첫 페이지 조회는 config 가 보내고, 페이지 이동(SPA)은 GA4 향상된 측정의
  // '브라우저 기록 이벤트 기반 페이지 변경'이 자동 집계한다 (직접 page_view 를 보내면 중복).
  // 비밀번호 재설정 링크(/reset?token=…)의 토큰은 통계로 보내지 않음
  const resetPage = window.location.pathname.startsWith('/reset');
  if (resetPage) window.gtag('config', GA_MEASUREMENT_ID, { page_location: `${window.location.origin}/reset` });
  else window.gtag('config', GA_MEASUREMENT_ID);
  if (GOOGLE_ADS_ID && !resetPage) window.gtag('config', GOOGLE_ADS_ID);
}

export function trackEvent(name, params = {}) {
  adFromEvent(name, params);
  sendStat(name, params.item || params.content || params.topic || params.method || params.dosa || params.kind || params.animal || params.relation || '');
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
}

// ── 관리자 통계 (2026-12-04) ── 이름 없는 숫자만 우리 서버(/api/track)로도 보냄: 이벤트 이름 + 무엇(풀이 종류 등) 하나.
// 생년월일·이름·회원번호는 보내지 않음. 정해 둔 이벤트만(서버 netlify/functions/track.mjs EVENTS 와 같게). 몇 초 모아 한 번에.
const TRACK = new Set([
  'pv', 'visit', 'content_click', 'dosa_talk_open', 'dosa_talk_pick', 'concern_tab', 'recent_story',
  'story_open', 'story_cta', 'story_start', 'story_done', 'story_book', 'saju_submit', 'ask_done',
  'reading_start', 'reading_done', 'reading_fail', 'pay_soon', 'pay_start', 'pay_done', 'unlock_click',
  'sign_up', 'login', 'withdraw', 'result_share', 'fortune_share', 'shared_open', 'shared_cta', 'book_pdf', 'book_kakao',
  'src', 'land', 'flow', 'join_src', 'signup_from',
  'review_post', 'qa_ask', 'qa_done', 'contact_submit', 'tarot_start', 'tarot_reveal', 'tti_pick', 'name_match_start', 'name_match_done', 'diary_save',
]);
let queue = [];
let timer = 0;
const isLocalAdmin = () => typeof location !== 'undefined' && location.pathname.startsWith('/admin');
function flush() {
  timer = 0;
  if (!queue.length) return;
  const body = JSON.stringify({ ev: queue.splice(0, 20) });
  try {
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' })))) {
      fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
    }
  } catch {}
  if (queue.length) flush();
}
function sendStat(name, value) {
  if (typeof window === 'undefined' || !TRACK.has(name) || isLocalAdmin()) return;
  queue.push([name, String(value || '').slice(0, 64)]);
  if (queue.length >= 20) flush();
  else if (!timer) timer = setTimeout(flush, 3000);
}
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  window.addEventListener('pagehide', flush);
}

// 어느 화면인지 (개인 값 없이 종류만): 메인·이야기·결과·마이 등
export function pageKey(pathname, search = '') {
  const q = new URLSearchParams(search);
  const seg = pathname.split('/').filter(Boolean);
  if (!seg.length) return q.get('c') ? `home:${q.get('c')}` : 'home';
  if (seg[0] === 'story') return `${q.get('s') ? 'story-report' : 'story'}:${seg[1] || ''}`;
  if (seg[0] === 'result') return ['result', q.get('v') || 'topic', q.get('t') || ''].filter(Boolean).join(':');
  if (seg[0] === 'dosa') return `dosa:${seg[1] || ''}`;
  if (seg[0] === 'my') return seg[1] === 'book' ? 'my:book' : `my:${seg[1] || 'home'}`;
  if (seg[0] === 's') return 'shared';
  if (seg[0] === 'match') return 'match-invite';
  return seg[0];
}

// 들어온 경로 (2026-12-04 회원 경로 추적) — 개인 값 없이 종류만: 검색(네이버·구글…)·SNS·카카오톡·공유 링크·직접
const SRC_HOSTS = [
  [/(^|\.)blog\.naver\.com$/, 'naver-blog'], [/(^|\.)cafe\.naver\.com$/, 'naver-cafe'], [/(^|\.)naver\.com$/, 'naver'], [/(^|\.)google\./, 'google'], [/(^|\.)(daum\.net|kakao\.com)$/, 'daum-kakao'], [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(facebook\.com|fb\.com)$/, 'facebook'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/(^|\.)threads\.(net|com)$/, 'threads'], [/(^|\.)(x\.com|twitter\.com|t\.co)$/, 'x'], [/(^|\.)band\.us$/, 'band'],
];
export function sourceOf(pathname = location.pathname, search = location.search, ref = document.referrer, ua = navigator.userAgent) {
  const q = new URLSearchParams(search);
  const utm = q.get('utm_source');
  if (utm) return `utm-${utm.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20)}`;
  if (pathname.startsWith('/s/')) return /KAKAOTALK/i.test(ua) ? 'share-kakao' : 'share-link';
  let host = '';
  try {
    host = ref ? new URL(ref).hostname.replace(/^www\./, '') : '';
  } catch {}
  if (host && host === location.hostname.replace(/^www\./, '')) return ''; // 사이트 안 이동
  if (host) return (SRC_HOSTS.find(([re]) => re.test(host)) || [, `site-${host.replace(/\./g, '_').slice(0, 30)}`])[1];
  if (/KAKAOTALK/i.test(ua)) return 'kakaotalk';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/NAVER/.test(ua)) return 'naver-app';
  return 'direct';
}
// 회원 가입 때 쓰려고 이 브라우저가 처음 들어온 경로만 기억 (종류 글자 하나)
export const firstSource = () => {
  try {
    return localStorage.getItem('saju:first-src') || '';
  } catch {
    return '';
  }
};

// 화면 이동마다 한 번 + 이 브라우저의 그날 첫 방문 한 번(처음 온 사람/다시 온 사람) — 브라우저에는 날짜만 남김
// + 탭을 처음 열 때 들어온 경로(src)·첫 화면(land), 화면 이동 흐름(flow = 전 화면__지금 화면)
let prevPage = '';
export function trackPage(pathname, search) {
  if (typeof window === 'undefined' || pathname.startsWith('/admin')) return;
  const pk = pageKey(pathname, search);
  if (pk === prevPage) return; // 같은 화면에서 주소 뒷부분만 바뀐 것(?login= 지우기 등)은 한 번으로
  adPage(pathname); // 메타 픽셀 화면 조회 (관리자·재설정·초대 링크는 빼고 — adPixels.js)
  sendStat('pv', pk);
  try {
    if (!sessionStorage.getItem('saju:src-done')) {
      sessionStorage.setItem('saju:src-done', '1');
      const src = sourceOf(pathname, search);
      if (src) {
        sendStat('src', src);
        sendStat('land', pk);
        if (!localStorage.getItem('saju:first-src')) localStorage.setItem('saju:first-src', src);
      }
    }
  } catch {}
  if (prevPage && prevPage !== pk) sendStat('flow', `${prevPage}__${pk}`);
  prevPage = pk;
  try {
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    if (localStorage.getItem('saju:visit-day') !== day) {
      const first = !localStorage.getItem('saju:visit-day');
      localStorage.setItem('saju:visit-day', day);
      sendStat('visit', first ? 'new' : 'return');
    }
  } catch {}
}

// 로그인 창을 연 화면 기억 → 가입하고 돌아오면 그 화면을 signup_from 으로 (어느 화면이 가입을 이끄는지)
export function rememberLoginFrom(pathname, search) {
  try {
    sessionStorage.setItem('saju:login-from', pageKey(pathname, search));
  } catch {}
}
export function trackSignup(method) {
  let from = '';
  try {
    from = sessionStorage.getItem('saju:login-from') || '';
  } catch {}
  const src = firstSource() || 'unknown';
  sendStat('join_src', src);
  sendStat('signup_from', from || 'unknown');
  // 회원 기록에도 가입 경로(종류 글자)만 남김 — 관리자 회원 목록용
  fetch('/api/auth/src', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ src, from }) }).catch(() => {});
  return method;
}

// ── 광고 성과용 결제 이벤트 (2026-12-04 사용자 지시 — 메타 광고 전에) ──
// GA4 표준 이벤트: 결제창을 열 때 begin_checkout, 결제 뒤 돌아오면 purchase(주문번호·금액·상품). 개인 값은 넣지 않음.
// 모바일 결제창은 같은 탭에서 페이지를 옮기므로 sessionStorage 로 주문을 기억해 둠. 같은 주문은 한 번만(새로고침·뒤로 가기).
// 광고 픽셀(메타 등)을 붙이면 여기 두 함수에서 같이 보냄.
const PENDING = 'saju:pay-pending';
const SENT = 'saju:ga-tx';
const gaItem = (o) => ({ item_id: o.item || '', item_name: o.name || o.item || '', price: o.won, quantity: 1 });
export function trackCheckout(o) {
  if (!o?.id || !(o.won > 0)) return;
  try {
    sessionStorage.setItem(PENDING, JSON.stringify({ ...o, at: Date.now() }));
  } catch {}
  adEvent('InitiateCheckout', { currency: 'KRW', value: o.won, content_ids: [o.item || ''], content_type: 'product', num_items: 1 });
  if (typeof window.gtag === 'function') window.gtag('event', 'begin_checkout', { currency: 'KRW', value: o.won, items: [gaItem(o)] });
}
export async function trackPurchase(orderId) {
  if (!orderId) return;
  let sent = [];
  try {
    sent = JSON.parse(localStorage.getItem(SENT) || '[]');
  } catch {}
  if (sent.includes(orderId)) return;
  let o = null;
  try {
    const p = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
    if (p?.id === orderId) o = p;
  } catch {}
  if (!o) {
    // 다른 탭에서 결제를 마치고 돌아온 경우 — 내 결제 내역에서 찾음
    const r = await fetch('/api/pay/orders', { cache: 'no-store' }).catch(() => null);
    const d = r?.ok ? await r.json().catch(() => null) : null;
    const x = (d?.orders || []).find((v) => v.id === orderId && v.status === 'done');
    if (x) o = { id: x.id, item: x.item || x.kind, name: x.goods, won: x.won };
  }
  if (!o || !(o.won > 0)) return;
  try {
    localStorage.setItem(SENT, JSON.stringify([orderId, ...sent].slice(0, 30)));
    sessionStorage.removeItem(PENDING);
  } catch {}
  adEvent('Purchase', { currency: 'KRW', value: o.won, content_ids: [o.item || ''], content_type: 'product', num_items: 1 }, o.id);
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', { transaction_id: o.id, currency: 'KRW', value: o.won, items: [gaItem(o)] });
    if (GOOGLE_ADS_ID) window.gtag('event', 'conversion', { send_to: GOOGLE_ADS_PURCHASE, value: o.won, currency: 'KRW', transaction_id: o.id });
  }
}
