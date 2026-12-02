// 이야기 맛보기 대본(src/lib/stories/*.js) 형식 검사 — node scripts/check-stories.mjs [파일…]
// 형식 설명은 src/lib/stories/SCHEMA.md
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIR = path.resolve('src/lib/stories');
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DIR).filter((f) => f.endsWith('.js') && f !== 'index.js').map((f) => path.join(DIR, f));
const G = ['give', 'power', 'self', 'wealth', 'mind'];
const E = ['wood', 'fire', 'earth', 'metal', 'water'];
const GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
let bad = 0;
const err = (where, msg) => {
  bad++;
  console.log(`✗ ${where}: ${msg}`);
};
const str = (w, v, min = 2) => (typeof v === 'string' && v.trim().length >= min ? true : (err(w, `글이 없거나 너무 짧아요 (${JSON.stringify(v)?.slice(0, 40)})`), false));
const arr = (w, v, n, m = n) => (Array.isArray(v) && v.length >= n && v.length <= m ? true : (err(w, `${n}~${m}개여야 해요 (지금 ${Array.isArray(v) ? v.length : typeof v})`), false));
const banned = ['AI', '손님', '귀신', '죽음', '수명', '이혼할', '부적', '굿을', '진짜 해답', '반드시', '100%', '하십시오', '합니다.'];

for (const file of files) {
  const mod = await import(pathToFileURL(path.resolve(file)).href);
  const items = mod.ITEMS;
  if (!items || typeof items !== 'object') {
    err(file, 'export const ITEMS 가 없어요');
    continue;
  }
  for (const [id, c] of Object.entries(items)) {
    const w = `${path.basename(file)} › ${id}`;
    for (const k of ['dosa', 'title', 'head', 'startCta', 'cta']) str(`${w}.${k}`, c[k]);
    arr(`${w}.intro`, c.intro, 3, 3);
    arr(`${w}.lead`, c.lead, 4, 5);
    for (const g of G) {
      str(`${w}.hook.${g}`, c.hook?.[g], 10);
      const k = c.core?.[g];
      if (!k) err(`${w}.core.${g}`, '없어요');
      else {
        str(`${w}.core.${g}.h`, k.h, 8);
        arr(`${w}.core.${g}.ps`, k.ps, 3, 5);
        arr(`${w}.core.${g}.steps`, k.steps, 3, 3);
        (k.steps || []).forEach((s, i) => (str(`${w}.core.${g}.steps[${i}].h`, s.h), arr(`${w}.core.${g}.steps[${i}].ps`, s.ps, 1, 3)));
        arr(`${w}.core.${g}.good`, k.good, 3, 3);
        arr(`${w}.core.${g}.bad`, k.bad, 3, 3);
      }
      const p = c.palace?.[g];
      if (!p) err(`${w}.palace.${g}`, '없어요');
      else (str(`${w}.palace.${g}.h`, p.h), arr(`${w}.palace.${g}.ps`, p.ps, 2, 4), str(`${w}.palace.${g}.q`, p.q));
    }
    for (const e of E) {
      str(`${w}.element.${e}`, c.element?.[e], 20);
      str(`${w}.strong.${e}`, c.strong?.[e], 15);
      str(`${w}.missing.${e}`, c.missing?.[e], 10);
      str(`${w}.fix.${e}`, c.fix?.[e], 6);
      const x = c.warning?.[e];
      if (!x) err(`${w}.warning.${e}`, '없어요');
      else (str(`${w}.warning.${e}.h`, x.h), arr(`${w}.warning.${e}.ps`, x.ps, 2, 3), str(`${w}.warning.${e}.hidden`, x.hidden, 30));
    }
    const m = c.months;
    if (!m) err(`${w}.months`, '없어요');
    else {
      if (!Array.isArray(m.good) || !m.good.every((x) => GODS.includes(x))) err(`${w}.months.good`, `십성 이름 배열이어야 해요 (${GODS.join(',')})`);
      if (!(m.care === 'clash' || (Array.isArray(m.care) && m.care.every((x) => GODS.includes(x))))) err(`${w}.months.care`, "'clash' 또는 십성 이름 배열");
      str(`${w}.months.goodLabel`, m.goodLabel);
      str(`${w}.months.careLabel`, m.careLabel);
    }
    str(`${w}.year.good`, c.year?.good, 30);
    str(`${w}.year.calm`, c.year?.calm, 30);
    arr(`${w}.chapters`, c.chapters, 4, 5);
    (c.chapters || []).forEach((ch, i) => {
      const cw = `${w}.chapters[${i}]`;
      str(`${cw}.h`, ch.h);
      if (!String(ch.h).startsWith(`${i + 1}장. `)) err(`${cw}.h`, `'${i + 1}장. '으로 시작해야 해요`);
      str(`${cw}.teaser`, ch.teaser, 20);
      str(`${cw}.hidden`, ch.hidden, 30);
      str(`${cw}.focus`, ch.focus);
      arr(`${cw}.subs`, ch.subs, 4, 5);
    });
    arr(`${w}.summaryHeads`, c.summaryHeads, 2, 2);
    arr(`${w}.after`, c.after, 4, 4);
    const all = JSON.stringify(c);
    for (const b of banned) if (all.includes(b)) err(w, `쓰면 안 되는 말: '${b}'`);
    if (/[a-zA-Z]{3,}/.test(JSON.stringify([c.intro, c.lead, c.core, c.palace, c.warning]).replace(/"(h|ps|q|steps|good|bad|hidden|give|power|self|wealth|mind|wood|fire|earth|metal|water)"/g, ''))) err(w, '영어 단어가 섞여 있어요');
  }
}
console.log(bad ? `\n문제 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
