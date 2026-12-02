// 천동이 키우기 (2026-11-19 사용자 지시 — 리텐션 기능 ②) — 화면·서버(netlify/functions/garden.mjs)가 같이 쓰는 규칙.
// 하루에 한 번씩 할 일(ACTIONS)을 하면 천동이가 기운(xp)을 받고, 기운이 쌓이면 단계(LEVELS)가 올라요.
// 2026-12-02 hanji-renewal(사용자 결정): 금전 보상 대신 단계마다 별마루 꾸미기가 풀림(products.js COSMETICS unlock).
// 3일 넘게 안 오면 천동이가 다시 잠들어요(기운은 줄지 않음 — 겁주지 않기). 회원만.

import { COSMETICS } from './products.js';

export const ACTIONS = {
  visit: { label: '사주천문에 들르기', xp: 5, to: '/' },
  fortune: { label: '오늘의 운세 보기', xp: 10, to: '/#fortune' },
  diary: { label: '운세 일기 쓰기', xp: 15, to: '/my/diary' },
  // star(별마루에서 별 헤아리기): 별마루 임시 비활성화로 뺌 (2026-12-03 사용자 지시) — 다시 열면 되살리기
  cheer: { label: '다른 사람 소원 응원하기', xp: 5, to: '/wish' },
  iljoo: { label: '일주 카드 보기', xp: 5, to: '/iljoo' },
  wish: { label: '소원 띄우기', xp: 10, to: '/wish' }, // Design Ref: §3.5 미션 추가
  share: { label: '결과 나누기', xp: 5, to: '/' },
};
export const DAILY_MAX = Object.values(ACTIONS).reduce((t, a) => t + a.xp, 0);

export const LEVELS = [
  { min: 0, name: '잠에서 깬 천동이' },
  { min: 60, name: '기운을 모으는 천동이' },
  { min: 180, name: '은은히 빛나는 천동이' },
  { min: 360, name: '별빛을 품은 천동이' },
  { min: 600, name: '하늘에 닿은 천동이' },
  { min: 900, name: '달빛 두른 천동이' },
  { min: 1300, name: '천문을 읽는 천동이' },
];
export function levelOf(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i++;
  const next = LEVELS[i + 1] || null;
  return { level: i + 1, name: LEVELS[i].name, min: LEVELS[i].min, next: next ? next.min : null, unlocks: unlocksAt(i + 1), nextUnlocks: next ? unlocksAt(i + 2) : [] };
}
// 그 단계에서 새로 풀리는 꾸미기 이름
export const unlocksAt = (level) => COSMETICS.filter((c) => c.unlock === level).map((c) => c.label);
export const SLEEP_DAYS = 3;
export const kstDate = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);

// 화면에서 할 일을 했다고 알림 — 같은 날 같은 일은 이 브라우저에서 한 번만 보냄(서버도 하루 한 번만 셈)
// 결과는 window 'saju:grow' 이벤트로 (Layout 이 단계가 오르면 알림)
export function growAction(action) {
  if (typeof window === 'undefined' || !ACTIONS[action]) return;
  const key = `saju:grow:${kstDate()}:${action}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch {}
  fetch('/api/grow', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d && window.dispatchEvent(new CustomEvent('saju:grow', { detail: d })))
    .catch(() => {});
}
