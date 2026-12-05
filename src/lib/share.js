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
    else if (pathname.startsWith('/name-match')) item = 'namematch';
    else if (pathname.startsWith('/tti')) item = 'tti';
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
export async function sendKakao({ title, description, path = '/', button = '사주천문 가기', image = 'share-main.jpg', dosa = currentDosa() }) {
  const Kakao = await loadKakao();
  if (dosa) image = `share/dosa-${dosa}.jpg`;
  const url = `${SITE.url}${path}`;
  Kakao.Share.sendDefault({
    objectType: 'feed',
    content: {
      title,
      description,
      imageUrl: `${SITE.url}/${image}`,
      imageWidth: dosa ? 800 : 1200,
      imageHeight: dosa ? 400 : 600,
      link: { mobileWebUrl: url, webUrl: url },
    },
    buttons: [{ title: button, link: { mobileWebUrl: url, webUrl: url } }],
  });
}

// 링크 복사용 읽기 쉬운 주소 (sajucheonmun.com/…)
export const displayLink = (path = '/') => `${SITE.displayUrl}${path === '/' ? '' : path}`;

// ── 결과 공유 링크 (2026-12-03 사용자 지시: 카톡으로 '결과'를 그대로 보여 주기) ──
// 화면에 보이는 풀이 글을 모아(흐린 글·버튼·결제 칸 제외) 서버에 저장 → /s/:id. 이름은 첫 글자만 남기고 가림.
const SKIP = '.srep-blur, .is-blur, [aria-hidden="true"], button, form, .result-share, .nm-rep-next, .srep-pay, .srep-sticky, .lbt, .lfv-lock, .srep-hide, .srep-chapters, .notice, .print-only, .no-print, .lfv-ch ol, .lfv-say, .srep-wait, .review-form, .askmore, nav';
const TAGS = new Set(['H1', 'H2', 'H3', 'H4', 'P', 'LI', 'BLOCKQUOTE', 'DT', 'DD']);
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export function maskNames(text, names = []) {
  let t = text;
  for (const n of names.filter((x) => x && x.length >= 2)) t = t.split(n).join(n[0] + '○'.repeat(n.length - 1));
  return t;
}
export function snapshotOf(root, { item, names = [] }) {
  const m = (s) => maskNames(clean(s), names);
  const snap = { item, title: '', sub: '', quote: '', blocks: [] };
  let cur = { h: '', md: '' };
  const push = () => {
    if (cur.h || cur.md.trim()) snap.blocks.push({ h: cur.h, md: cur.md.trim() });
  };
  const add = (line) => {
    cur.md += `${line}\n\n`;
  };
  const els = [...root.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,dt,dd')];
  for (const el of els) {
    if (!TAGS.has(el.tagName) || el.closest(SKIP)) continue;
    const parent = el.parentElement?.closest('p,li,blockquote,dd');
    if (parent && root.contains(parent)) continue; // 이미 모은 글 안쪽
    const txt = el.innerText || el.textContent;
    const raw = el.tagName[0] === 'H' ? txt.replace(/\s*\n\s*/g, ' ') : txt;
    const t = m(raw);
    if (!t) continue;
    if (el.tagName === 'H1' && !snap.title) snap.title = t;
    else if (el.tagName === 'H2') {
      push();
      cur = { h: t, md: '' };
    } else if (el.tagName === 'H3' || el.tagName === 'H4') add(`### ${t}`);
    else if (el.tagName === 'LI') add(`- ${t}`);
    else if (el.tagName === 'BLOCKQUOTE') {
      if (!snap.quote) snap.quote = t;
      else add(`> ${t}`);
    } else if (el.tagName === 'DT') add(`**${t}**`);
    else if (el.classList.contains('srep-who') && !snap.sub) snap.sub = t;
    else add(t);
  }
  push();
  return snap;
}
// 카톡 카드 설명에 넣을 실제 풀이 한 줄 (인용 → 첫 문단 첫 문장), 80자 안
export function shareLine(snap) {
  if (!snap) return '';
  const first = snap.quote || (snap.blocks || []).map((b) => b.md.split(/\n+/).find((l) => l && !/^[#>-]|^\*\*/.test(l))).find(Boolean) || '';
  const one = first.replace(/[“”"]/g, '').split(/(?<=[.!?])\s/)[0].trim();
  return one.length > 80 ? `${one.slice(0, 78)}…` : one;
}
export async function makeShareLink(snap) {
  const r = await fetch('/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(snap) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.id) throw new Error(d.error || 'share');
  return `/s/${d.id}`;
}
