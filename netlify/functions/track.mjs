// 화면 행동 숫자 받기 (2026-12-04, 관리자 대시보드) — POST /api/track { ev: [[이벤트, 값], …] }
// 정해 둔 이벤트만, 한 번에 20개까지, 같은 IP 1분 60번까지. 검색 로봇은 세지 않음. 회원번호·IP 는 저장하지 않음(netlify/lib/stats.mjs).
import { json, allowedOrigin, createRateLimiter } from '../lib/guard.mjs';
import { hit } from '../lib/stats.mjs';

// 이벤트 → 받을 값 (화면 src/lib/analytics.js TRACK 과 같게)
const EVENTS = new Set([
  'pv', 'visit',
  'content_click', 'dosa_talk_open', 'dosa_talk_pick', 'concern_tab', 'recent_story',
  'story_open', 'story_cta', 'story_start', 'story_done', 'story_book', 'saju_submit', 'ask_done',
  'reading_start', 'reading_done', 'reading_fail',
  'pay_soon', 'pay_start', 'pay_done', 'unlock_click',
  'sign_up', 'login', 'withdraw',
  'result_share', 'fortune_share', 'shared_open', 'shared_cta', 'book_pdf', 'book_kakao',
  'src', 'land', 'flow', 'join_src', 'signup_from',
  'review_post', 'qa_ask', 'qa_done', 'contact_submit',
  'tarot_start', 'tarot_reveal', 'tti_pick', 'name_match_start', 'name_match_done', 'diary_save',
]);
const limited = createRateLimiter(60);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|kakaotalk-scrap|yeti|daum/i;

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
  if (!allowedOrigin(req)) return json({ ok: false }, 403);
  if (BOT.test(req.headers.get('user-agent') || '')) return json({ ok: true });
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (limited(ip)) return json({ ok: false }, 429);
  let body;
  try {
    body = JSON.parse((await req.text()).slice(0, 8000));
  } catch {
    return json({ ok: false }, 400);
  }
  const list = (Array.isArray(body?.ev) ? body.ev : []).slice(0, 20).filter((x) => Array.isArray(x) && EVENTS.has(x[0]));
  await Promise.all(list.map(([e, v]) => hit(e, v)));
  return json({ ok: true });
};

export const config = { path: '/api/track' };
