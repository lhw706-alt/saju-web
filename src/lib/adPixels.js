// 광고 픽셀 (2026-12-04 사용자 지시 — 메타 광고 준비, 카카오는 선택).
// ID 를 넣는 순간 픽셀이 켜지고 개인정보 처리방침의 '맞춤형 광고와 행태정보' 항목도 함께 보임 — 실제 수집과 처리방침이 늘 같게.
// 픽셀 ID 는 사이트에 공개되는 값이라 코드에 둬도 됨(비밀 키 아님). 빈 값이면 아무것도 보내지 않음.
// 보내는 것: 화면 조회(PageView), 맛보기·풀이 끝까지 봄(ViewContent), 회원 가입(CompleteRegistration),
//   결제 시작(InitiateCheckout)·결제 완료(Purchase — 주문번호를 eventID 로). 생년월일·이름·이메일·전화는 보내지 않음.
// 자동 고급 매칭·자동 이벤트(버튼 누름·화면 정보 읽기)는 끔(autoConfig false) — 입력칸 값이 넘어가지 않게.
import { isApp } from './app.js';

export const META_PIXEL_ID = '2773598006430378';
export const KAKAO_PIXEL_ID = '';
// 2026-12-17: GA4 를 Google Ads 와 연결(측정항목·잠재고객 가져오기 = 리마케팅) — 픽셀 코드는 따로 없고 GA4 태그가 그대로 씀. 연결을 끊으면 false.
export const GOOGLE_ADS_LINKED = true;
export const adPixelsOn = () => Boolean(META_PIXEL_ID || KAKAO_PIXEL_ID);

// 픽셀을 켜지 않는 화면: 관리자, 비밀번호 재설정(주소에 토큰), 궁합 초대 링크(주소에 토큰)
const BLOCK = (p) => p.startsWith('/admin') || p.startsWith('/reset') || p.startsWith('/match/');
// 로컬 미리보기에선 보내지 않음(시험할 땐 localStorage saju:ad-test = 1)
const isLocal = () => typeof location !== 'undefined' && /^(localhost|127\.|192\.168\.)/.test(location.hostname) && localStorage.getItem('saju:ad-test') !== '1';

let ready = false;
function initMeta() {
  // 아이폰 앱(2026-12-08)에선 픽셀을 아예 안 불러옴 — 앱 추적 투명성(ATT) 동의 창 없이 가려고
  if (ready || !META_PIXEL_ID || typeof window === 'undefined' || isLocal() || BLOCK(location.pathname) || isApp()) return ready;
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('set', 'autoConfig', false, META_PIXEL_ID);
  window.fbq('init', META_PIXEL_ID);
  ready = true;
  return ready;
}

// 화면 이동마다 (Layout → analytics.trackPage)
export function adPage(pathname) {
  if (!META_PIXEL_ID || BLOCK(pathname)) return;
  if (initMeta()) window.fbq('track', 'PageView');
}

// 표준 이벤트 하나 (eventID: 같은 일을 서버에서도 보낼 때 겹치지 않게 — 지금은 결제 주문번호만)
export function adEvent(name, params = {}, eventID) {
  if (!META_PIXEL_ID || typeof window === 'undefined' || BLOCK(location.pathname)) return;
  if (initMeta()) window.fbq('track', name, params, eventID ? { eventID } : undefined);
}
