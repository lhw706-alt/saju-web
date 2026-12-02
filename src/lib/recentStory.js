// 최근 본 이야기 (2026-12-02 UX: 자이가르닉 효과 — 보다 만 것을 메인에서 다시 이어 보게)
// 이 브라우저 localStorage 에 풀이 종류와 날짜만 (생년월일·이름 없음)
const KEY = 'saju:recent-story';
const DAY = 86400e3;
export function rememberStory(item) {
  try {
    const list = recentStories().filter((x) => x.item !== item);
    localStorage.setItem(KEY, JSON.stringify([{ item, at: Date.now() }, ...list].slice(0, 6)));
  } catch {}
}
export function recentStories() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => x && typeof x.item === 'string' && Date.now() - x.at < 30 * DAY) : [];
  } catch {
    return [];
  }
}
