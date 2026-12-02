// 이야기 맛보기 레포트 연기 검사 — 여러 생년월일로 모든 풀이 레포트를 만들어 빈 값(undefined)·연결(책 장·상품) 확인: node scripts/check-story-reports.mjs
import { computeSaju } from '../src/lib/saju.js';
import { STORIES_BY_ITEM, storyFacts } from '../src/lib/storyScripts.js';
import { BOOK_PART_IDS, topicById } from '../src/lib/topics.js';
import { PRODUCTS, PAID_ITEMS } from '../src/lib/products.js';
let bad = 0, n = 0;
for (let y = 1960; y < 2008; y += 3) for (const m of [1, 4, 7, 10]) for (const gender of ['male', 'female']) {
  const c = computeSaju({ year: y, month: m, day: (y % 27) + 1, hour: (y * m) % 24, minute: 0, timeKnown: true, gender, calendar: 'solar', city: 'seoul' });
  const f = storyFacts(c);
  for (const [item, st] of Object.entries(STORIES_BY_ITEM)) {
    if (!st.report) continue; // 이름 궁합: 맞이만
    n++;
    try {
      const r = st.report(f);
      const s = JSON.stringify(r);
      if (s.includes('undefined') || s.includes('[object')) { bad++; if (bad < 6) console.log(item, 'undefined in', s.match(/.{60}undefined.{20}/)?.[0]); }
    } catch (e) { bad++; if (bad < 6) console.log(item, e.message); }
  }
}
for (const item of Object.keys(STORIES_BY_ITEM).filter((k) => STORIES_BY_ITEM[k].report)) {
  const ids = BOOK_PART_IDS[item];
  if (!ids || !PRODUCTS[item] || !PAID_ITEMS[item] || ids.some((id) => !topicById(id))) { bad++; console.log('wiring', item, ids); }
}
console.log(`${n} reports, ${bad} problems`);
