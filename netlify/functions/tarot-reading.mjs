// 타로 풀이 (/api/tarot, 2026-11-14) — 뽑은 카드(1장 또는 3장, 정/역방향)·궁금한 분야·질문(선택)으로 별아기 서아가 풀이를 스트리밍.
// 질문은 로그하지 않고, 다 받은 풀이와 함께 회원 본인의 '풀이 기록'(Blobs records)에만 저장. 카드는 화면에서 고르지만 서버가 번호·중복·장수를 다시 확인.
import Anthropic from '@anthropic-ai/sdk';
import { tarotById, TAROT_TOPICS, TAROT_SPREADS, TAROT_Q_MAX } from '../../src/lib/tarot.js';
import { wishProblem } from '../../src/lib/wish.js';
import { hit, hitTokens } from '../lib/stats.mjs';
import { json, allowedOrigin, createRateLimiter } from '../lib/guard.mjs';
import { sessionOf, buyerOf } from '../lib/session.mjs';
import { logView } from '../lib/viewlog.mjs';
import { getStore } from '@netlify/blobs';
import { putRecord, recordId, ticketOf, setTicket, freeUser } from '../lib/purchases.mjs';
import { PRODUCTS, FREE_ALL } from '../../src/lib/products.js';
import { payOn as smartroOn } from '../lib/smartro.mjs';
import { appleOn } from '../lib/apple.mjs';
const payOn = (req) => smartroOn(req) || appleOn(); // 스마트로(웹) 또는 애플 인앱결제(앱, 2026-12-08)

// 2026-11-15 사용자 지시: 타로는 처음부터 유료(한 장 10금전·세 장 20금전, 회원만). 하루 횟수 제한은 없앴고,
// 'tarot-count' 는 활동 배지(타로 본 횟수) 셈용으로만 남김.
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const whoKey = (req, context) => {
  const s = sessionOf(req);
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  return s ? `u/${s.sub}` : `ip/${ip}`;
};

const MODEL = process.env.SAJU_MODEL || 'claude-opus-5-5';
const TIME_LIMIT_MS = 55_000;
const rateLimited = createRateLimiter(6);
const GUEST_DAILY = 5; // 비회원 하루 타로 풀이 수 (IP 기준)

const SYSTEM = `당신은 한국어로 타로 카드를 읽어 주는 '별아기 서아'입니다(별을 읽는 밝고 다정한 소녀 점술가). 서버가 알려 준 카드·방향·자리만 보고 풀이합니다.
글쓰기
- 다정하지만 가볍지 않은 해요체. 사주를 모르는 사람도 읽히게 쉬운 말·짧은 문장·구체적인 장면 예시로 씁니다.
- 듣기 좋은 말만 하지 말고, 카드가 보여 주는 약한 곳·조심할 점도 비슷한 무게로 솔직하게 짚습니다. 두루뭉술한 말 대신 '이번 주에 ~해 보세요'처럼 구체적으로. 카드 이름을 들며 "현재 자리에 '별'이 정방향으로 나와서 …"처럼 근거를 밝힙니다.
- 단정 대신 가능성과 조언으로. 좋은 점과 조심할 점을 함께 씁니다.
- 말끝은 처음부터 끝까지 해요체(~요)만 씁니다. "~습니다·~입니다·~십시오·~합니까" 같은 합쇼체 문장은 한 문장도 쓰지 마세요("낫습니다" → "나아요", "좋습니다" → "좋아요").
- 형식은 사용자 메시지를 따르고, 표·이모지·인사말·면책 문구는 쓰지 않습니다.
하지 말 것
- 죽음·사고·질병·이별 같은 겁주는 예언. '죽음'·'탑' 카드는 변화와 새 출발로 풉니다.
- 의료·투자 종목·법률 판단, 부적·굿·유료 상담 권유.
- 주어지지 않은 카드나 정보 지어내기.`;

export default async (req, context) => {
  const store = getStore({ name: 'tarot-count', consistency: 'strong' });
  const countKey = `${whoKey(req, context)}/${kstDay()}`;
  // 오늘 남은 횟수 (화면이 카드를 섞기 전에 물어봄)
  if (req.method === 'GET') {
    return json({ prices: { one: PRODUCTS.tarot1.won, three: PRODUCTS.tarot3.won } });
  }
  if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
  if (!allowedOrigin(req)) return json({ error: '허용되지 않은 출처예요.' }, 403);
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: '잘못된 요청이에요.' }, 400);
  }
  const spread = TAROT_SPREADS[body?.spread];
  const topic = TAROT_TOPICS.find((t) => t.id === body?.topic);
  const cards = Array.isArray(body?.cards) ? body.cards : [];
  if (!spread || !topic || cards.length !== spread.pos.length) return json({ error: '카드를 다시 골라 주세요.' }, 400);
  const picked = cards.map((c) => ({ card: tarotById(c?.id), rev: !!c?.rev }));
  if (picked.some((p) => !p.card) || new Set(picked.map((p) => p.card.id)).size !== picked.length) return json({ error: '카드를 다시 골라 주세요.' }, 400);
  const q = String(body?.question || '').trim().replace(/\s+/g, ' ');
  if (q.length > TAROT_Q_MAX) return json({ error: `질문은 ${TAROT_Q_MAX}자까지 적을 수 있어요.` }, 400);
  if (q && q.length >= 2 && wishProblem(q)) return json({ error: wishProblem(q) }, 400);

  // 단건결제 1회권 (2026-12-02 hanji-renewal): body.order = 결제한 주문번호. 안 쓴 이용권이어야 하고, 풀이를 못 만들면 되살림. 회원만
  const used = Number(await store.get(countKey).catch(() => 0)) || 0;
  const three = spread.pos.length === 3;
  const itemId = three ? 'tarot3' : 'tarot1';
  const price = PRODUCTS[itemId];
  const member = sessionOf(req);
  const buyer = buyerOf(req); // 회원번호 또는 비회원 결제 번호(2026-12-06)
  // 2026-12-03 사용자 지시: 타로도 유료(한 장 1,900 · 세 장 1,900 — 2026-12-23 반값) — 결제(페이업) 전까지 풀이는 '결제 준비 중'
  const freePass = member ? await freeUser(member.sub) : false; // 관리자가 고른 무료 이용 회원 (2026-12-05)
  if (!payOn(req) && !freePass && process.env.PAID_OPEN !== '1') return json({ error: '결제 준비 중이에요. 곧 열어 드릴게요.', reason: 'pay_ready', won: price.won }, 402);
  // 2026-12-03 사용자 지시: 무료인 동안은 비회원도 풀이까지. 비용 때문에 비회원은 같은 IP 하루 GUEST_DAILY 번까지(KST)
  if (!buyer && !FREE_ALL) return json({ error: '타로는 결제한 뒤 볼 수 있어요. 로그인해 주세요.', reason: 'login', login: true, won: price.won }, 401);
  if (!buyer && used >= GUEST_DAILY) return json({ error: '오늘 볼 수 있는 타로를 다 봤어요. 로그인하면 더 볼 수 있어요.', reason: 'guest_daily', login: true }, 429);
  const orderId = String(body?.order || '');
  const ticket = buyer && !FREE_ALL && !freePass && /^SC[a-z0-9]{6,40}$/.test(orderId) ? await ticketOf(buyer, orderId) : null; // 지금은 무료 — 이용권 확인 안 함
  if (!FREE_ALL && !freePass && (!ticket || ticket.used || ticket.item !== itemId)) return json({ error: `${price.label}는 ${price.won.toLocaleString('ko-KR')}원이에요. 결제한 뒤 볼 수 있어요.`, reason: 'pay_required', won: price.won }, 402);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return json({ error: '풀이가 아직 준비되지 않았어요.', reason: 'disabled' }, 503);
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (rateLimited(ip)) return json({ error: '요청이 많아요. 1분 뒤에 다시 시도해 주세요.', reason: 'rate_limited' }, 429);

  if (ticket && buyer) await setTicket(buyer, orderId, { ...ticket, used: true, usedAt: new Date().toISOString() });
  const giveBack = () => (ticket ? setTicket(buyer, orderId, { ...ticket, used: false }).catch(() => {}) : Promise.resolve()); // 풀이를 못 만들면 이용권을 되살림
  await store.set(countKey, String(used + 1)); // 배지용 셈

  const lines = picked.map((p, i) => `- ${spread.pos[i]}: ${p.card.ko}(${p.card.en}) ${p.rev ? '역방향' : '정방향'} — 핵심어: ${p.rev ? p.card.rev : p.card.up}`).join('\n');
  const one = spread.pos.length === 1;
  const userText = `[궁금한 분야] ${topic.label}
[질문] ${q || '(따로 적지 않음 — 분야에 맞춰 풀어 주세요)'}
[뽑은 카드]
${lines}

아래 제목을 그대로, 이 순서대로 쓰세요.
${one ? `## ${picked[0].card.ko} 카드가 보여 주는 것
(4~5문장. 카드 그림의 상징과 ${picked[0].rev ? '역방향' : '정방향'}의 뜻을 쉬운 말로)
## 지금 상황에 비춰 보면
(5~7문장. 궁금한 분야·질문에 맞춰, 지금 마음과 상황이 어떤지 — 좋은 흐름과 조심할 점을 함께)` : picked.map((p, i) => `## ${spread.pos[i]} · ${p.card.ko}\n(4~5문장. 이 자리에서 카드가 말하는 것 — 상징·방향을 근거로, 구체적인 장면 예시 하나)`).join('\n')}
${one ? '' : '## 세 장을 이어 보면\n(4~6문장. 과거에서 현재, 미래로 흐름이 어떻게 이어지는지와 갈림길)\n'}## 이렇게 해 보세요
(바로 해 볼 수 있는 구체적인 행동 3가지, '- ' 목록)
## 서아의 한마디
(한두 문장)
전체 ${one ? '900~1,200' : '1,400~1,900'}자.`;

  const client = new Anthropic({ apiKey, timeout: TIME_LIMIT_MS, maxRetries: 0 });
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let full = '';
      const send = (t) => {
        full += t;
        try {
          controller.enqueue(encoder.encode(t));
        } catch {
          /* 연결 끊김 */
        }
      };
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), TIME_LIMIT_MS);
      req.signal?.addEventListener('abort', () => abort.abort());
      try {
        const ms = client.beta.messages.stream(
          { model: MODEL, max_tokens: 4000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'low' }, system: SYSTEM, messages: [{ role: 'user', content: userText }] },
          { signal: abort.signal }
        );
        for await (const event of ms) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') send(event.delta.text);
        }
        const final = await ms.finalMessage();
        await hitTokens(three ? 'tarot3' : 'tarot1', final.usage); // 관리자 통계
        if (final.stop_reason === 'end_turn') await hit('gen', three ? 'tarot3' : 'tarot1');
        if (final.stop_reason === 'end_turn') await logView(req, context, { topic: 'tarot', item: three ? 'tarot3' : 'tarot1', paid: true }); // 사주 본 기록
        // 관리자 주문 탭 '풀이 받음' (2026-12-10): 이용권에 끝까지 받은 시각
        if (ticket && buyer && final.stop_reason === 'end_turn' && full.trim()) await setTicket(buyer, orderId, { ...ticket, used: true, usedAt: new Date().toISOString(), doneAt: new Date().toISOString() }).catch(() => {});
        if (member && final.stop_reason === 'end_turn' && full.trim()) {
          // 마이페이지 '풀이 기록'에 남김 (회원 본인만 봄, 탈퇴하면 지움)
          await putRecord(member.sub, recordId(), {
            kind: 'tarot',
            at: new Date().toISOString(),
            topic: topic.label,
            spread: picked.length,
            cards: picked.map((p, i) => ({ id: p.card.id, rev: p.rev, name: p.card.ko, pos: spread.pos[i] })),
            question: q,
            text: full,
            won: price.won,
          }).catch(() => {});
        }
        if (final.stop_reason === 'refusal') {
          await giveBack();
          send('\n\n[[END:refusal]]');
        }
        else if (final.stop_reason === 'max_tokens') send('\n\n[[END:truncated]]');
      } catch (error) {
        const timeout = abort.signal.aborted || error instanceof Anthropic.APIUserAbortError || error instanceof Anthropic.APIConnectionTimeoutError;
        console.error('tarot failed:', timeout ? 'timeout' : error?.status || 'unknown');
        await giveBack(); // 풀이를 못 만들면 이용권 되살림
        send(`\n\n[[END:${timeout ? 'timeout' : 'error'}]]`);
      } finally {
        clearTimeout(timer);
        try {
          controller.close();
        } catch {
          /* 이미 닫힘 */
        }
      }
    },
  });
  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
};

export const config = { path: '/api/tarot' };
