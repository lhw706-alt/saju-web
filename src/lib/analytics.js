// Google Analytics 4 연동 (다모아픽과 같은 방식).
// GA4 측정 ID(G-로 시작)를 넣으면 활성화된다. 비어 있으면 아무것도 전송하지 않는다.
// 주의: 생년월일·시각·성별·출생지 등 입력값은 이벤트에 절대 넣지 않는다 (주소에도 없음 — sessionStorage 에만 있음).
export const GA_MEASUREMENT_ID = 'G-6029Q0DB8F';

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
}

export function trackEvent(name, params = {}) {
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
  queue.push([name, String(value || '').slice(0, 48)]);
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

// 화면 이동마다 한 번 + 이 브라우저의 그날 첫 방문 한 번(처음 온 사람/다시 온 사람) — 브라우저에는 날짜만 남김
export function trackPage(pathname, search) {
  if (typeof window === 'undefined' || pathname.startsWith('/admin')) return;
  sendStat('pv', pageKey(pathname, search));
  try {
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    if (localStorage.getItem('saju:visit-day') !== day) {
      const first = !localStorage.getItem('saju:visit-day');
      localStorage.setItem('saju:visit-day', day);
      sendStat('visit', first ? 'new' : 'return');
    }
  } catch {}
}
