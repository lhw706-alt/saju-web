// 공유 공용 (오늘의 운세 · 사주 결과 하단): 카카오톡 공유(로그인 회원만) · 링크 복사 — 2026-11-13
// 카카오 JavaScript SDK 는 누를 때만 불러옴. 키 = Netlify 환경 변수 VITE_KAKAO_JS_KEY (JavaScript 키, 공개돼도 되는 키)
// 카카오 개발자 콘솔: 앱 → 제품 링크 관리 → 웹 도메인 에 사이트 주소가 등록돼 있어야 카드의 링크·버튼이 동작
import { SITE } from '../site.js';
import { dosaOfItem } from './dosas.js';
import { STORY_ITEMS } from './storyScripts.js';

// 지금 보고 있는 결과의 도사 (2026-12-02 사용자 지시: 공유 카드 그림 = 결과에서 본 도사, public/share/dosa-<id>.jpg 800×400)
const TOPIC_ITEM = { overall: 'life', free: 'free' };
export function currentDosa() {
  try {
    const { pathname, search } = window.location;
    const q = new URLSearchParams(search);
    const v = q.get('v');
    const t = q.get('t');
    let item = null;
    if (pathname.startsWith('/story/')) item = pathname.split('/')[2];
    else if (pathname.startsWith('/my/book/')) item = STORY_ITEMS.includes(pathname.split('/')[3]) ? pathname.split('/')[3] : 'love';
    else if (pathname.startsWith('/tarot')) item = 'tarot';
    else if (pathname.startsWith('/result')) {
      if (v === 'book') item = t;
      else if (v === 'day') item = t || 'today';
      else if (v === 'newyear') item = 'newyear';
      else if (v === 'match') item = 'match';
      else if (v === 'life') item = 'life';
      else if (v === 'free') item = 'free';
      else item = TOPIC_ITEM[t] || t || 'life';
    }
    return item ? dosaOfItem(item)?.id || null : null;
  } catch {
    return null;
  }
}

const KAKAO_SDK = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js';

export function loadKakao() {
  const key = import.meta.env.VITE_KAKAO_JS_KEY;
  if (!key) return Promise.reject(new Error('no key'));
  if (window.Kakao?.isInitialized?.()) return Promise.resolve(window.Kakao);
  return new Promise((resolve, reject) => {
    const done = () => {
      if (!window.Kakao.isInitialized()) window.Kakao.init(key);
      resolve(window.Kakao);
    };
    if (window.Kakao) return done();
    const sc = document.createElement('script');
    sc.src = KAKAO_SDK;
    sc.crossOrigin = 'anonymous';
    sc.onload = done;
    sc.onerror = () => reject(new Error('sdk'));
    document.head.appendChild(sc);
  });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

// 카카오 피드 카드 보내기. path: '/fortune' 처럼 사이트 안 경로, image: public 의 파일 이름(800×400)
export async function sendKakao({ title, description, path = '/', button = '사주천문 가기', image = 'share-saju.png', dosa = currentDosa() }) {
  const Kakao = await loadKakao();
  if (dosa) image = `share/dosa-${dosa}.jpg`;
  const url = `${SITE.url}${path}`;
  Kakao.Share.sendDefault({
    objectType: 'feed',
    content: {
      title,
      description,
      imageUrl: `${SITE.url}/${image}`,
      imageWidth: 800,
      imageHeight: 400,
      link: { mobileWebUrl: url, webUrl: url },
    },
    buttons: [{ title: button, link: { mobileWebUrl: url, webUrl: url } }],
  });
}

// 링크 복사용 읽기 쉬운 주소 (sajucheonmun.com/…)
export const displayLink = (path = '/') => `${SITE.displayUrl}${path === '/' ? '' : path}`;
