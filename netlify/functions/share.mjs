// 결과 공유 링크 (2026-12-03 사용자 지시: 카톡 공유가 도사 대화창으로만 가서 — 보여 주고 싶은 '결과'를 그대로 공유)
// POST /api/share { item, title, sub, quote, blocks:[{h, md}] } → { id } — 화면에 보이던 풀이 글만 저장(생년월일·이름·회원 정보·IP 없음)
// GET /api/share/:id → 저장한 결과. 180일 지나면 안 보여 주고 지움. 받는 사람 화면은 /s/:id (src/pages/SharedResult.jsx, noindex)
import { getStore } from '@netlify/blobs';
import { json, allowedOrigin, createRateLimiter } from '../lib/guard.mjs';

const limited = createRateLimiter(10); // 같은 IP 1분 10번
const store = () => getStore({ name: 'shares', consistency: 'strong' });
const KEEP_MS = 180 * 24 * 3600 * 1000;
const ABC = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => ABC[n % ABC.length]).join('');
const str = (v, max) => (typeof v === 'string' ? v.replace(/\u0000/g, '').slice(0, max) : '');
// 연락처처럼 보이는 것은 지움 (풀이 글엔 원래 없지만 혹시 몰라)
const scrub = (s) => s.replace(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '');

export default async (req, context) => {
  const url = new URL(req.url);
  const m = url.pathname.match(/^\/api\/share\/([A-Za-z0-9]{6,20})$/);
  if (req.method === 'GET' && m) {
    const rec = await store().get(`s/${m[1]}`, { type: 'json' }).catch(() => null);
    if (!rec || Date.now() - rec.at > KEEP_MS) {
      if (rec) store().delete(`s/${m[1]}`).catch(() => {});
      return json({ error: '공유 기간이 지났거나 없는 결과예요.' }, 404);
    }
    return json({ ok: true, share: rec });
  }
  if (req.method !== 'POST' || url.pathname !== '/api/share') return json({ error: '잘못된 요청이에요.' }, 405);
  if (!allowedOrigin(req)) return json({ error: '허용되지 않은 출처예요.' }, 403);
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (limited(ip)) return json({ error: '잠시 뒤 다시 시도해 주세요.' }, 429);
  let b;
  try {
    b = await req.json();
  } catch {
    return json({ error: '잘못된 요청이에요.' }, 400);
  }
  const item = str(b?.item, 20);
  if (!/^[a-z0-9]{2,20}$/.test(item)) return json({ error: '잘못된 요청이에요.' }, 400);
  const blocks = (Array.isArray(b?.blocks) ? b.blocks : []).slice(0, 60).map((x) => ({ h: scrub(str(x?.h, 80)), md: scrub(str(x?.md, 8000)) })).filter((x) => x.h || x.md);
  if (!blocks.length) return json({ error: '공유할 내용이 없어요.' }, 400);
  const rec = { item, title: scrub(str(b?.title, 80)), sub: scrub(str(b?.sub, 120)), quote: scrub(str(b?.quote, 300)), blocks, at: Date.now() };
  if (JSON.stringify(rec).length > 150_000) return json({ error: '내용이 너무 길어요.' }, 413);
  const id = newId();
  await store().setJSON(`s/${id}`, rec);
  return json({ ok: true, id });
};

export const config = { path: ['/api/share', '/api/share/:id'] };
