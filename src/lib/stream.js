import { forServer } from './callName.js';
import { topicById } from './topics.js';
// 풀이 스트리밍 호출 (/api/reading: 주제 풀이·평생 사주 리포트 등, /api/name-match: 이름 궁합)
// onText(지금까지 받은 글) 를 계속 부르고, 끝나면 { text, end, error } 를 돌려준다.
export const END_MESSAGES = {
  refusal: '이 부분은 풀이를 만들지 못했어요.',
  truncated: '풀이가 길어져 여기서 끝났어요.',
  timeout: '풀이가 오래 걸려 여기서 멈췄어요. 다시 시도해 주세요.',
  error: '풀이 중에 문제가 생겼어요. 다시 시도해 주세요.',
};
const END_RE = /\n*\[\[END:(\w+)\]\]\s*$/;

// partner: 궁합일 때 상대 생년월일시
// date: 하루 운세의 보는 날 (YYYY-MM-DD)
// 2026-12-04: 나눠 쓰는 유료 장(topics split)은 백그라운드 작업으로 — 55초 제한 없이 끝까지 쓴 뒤 한 번에 받음
export function streamReading({ input, topic, signal, onText, partner = null, date = null, question = '' }) {
  const body = { input: forServer(input), topic, ...(partner ? { partner } : {}), ...(date ? { date } : {}), ...(question ? { question } : {}) };
  if (topicById(topic)?.split) return runJob(body, signal, onText);
  return streamPost('/api/reading', body, signal, onText);
}

// 미리 만들기(prefetch): 백그라운드에서 만들어 서버에 잠시 둠 — 글은 받지 않음
export function prefetchReading({ input, topic, partner = null }) {
  return fetch(JOB_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input: forServer(input), topic, ...(partner ? { partner } : {}), prefetch: true }) }).catch(() => {});
}

const JOB_URL = '/.netlify/functions/reading-job-background';
const jobId = () => {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const wait = (ms, signal) =>
  new Promise((ok, no) => {
    const t = setTimeout(ok, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('aborted', 'AbortError')); }, { once: true });
  });
const JOB_MAX_MS = 9 * 60_000; // 서버는 8분에서 멈춤
const MISSING_MAX_MS = 40_000; // 시작 기록이 이만큼 안 보이면 시작 실패로 봄

async function runJob(body, signal, onText) {
  const id = jobId();
  const res = await fetch(JOB_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, job: id }), signal });
  if (!res.ok) return { text: '', end: null, error: '풀이를 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.' };
  const t0 = Date.now();
  await wait(2500, signal);
  for (;;) {
    const r = await fetch(`/api/reading-job?id=${id}`, { signal, cache: 'no-store' }).catch((e) => {
      if (e.name === 'AbortError') throw e;
      return null;
    });
    const d = r?.ok ? await r.json().catch(() => null) : null;
    if (d?.state === 'done') {
      const m = d.text.match(END_RE);
      const clean = d.text.replace(END_RE, '');
      if (m && !clean.trim()) return { text: '', end: m[1], error: END_MESSAGES[m[1]] || END_MESSAGES.error };
      onText?.(clean);
      return { text: clean, end: m ? m[1] : null, error: null };
    }
    if (d?.state === 'error') return { text: '', end: null, error: d.error || END_MESSAGES.error, reason: d.reason, status: d.status, login: d.login };
    const passed = Date.now() - t0;
    if ((d?.state === 'missing' && passed > MISSING_MAX_MS) || passed > JOB_MAX_MS) {
      return { text: '', end: null, error: '풀이가 오래 걸리고 있어요. 다시 시도해 주세요.' };
    }
    await wait(passed < 20_000 ? 2500 : 3500, signal);
  }
}

// 이름 궁합 (/api/name-match): 두 이름·관계·부분(name1|name2)
export function streamNameMatch({ me, partner, relation, part, signal, onText }) {
  return streamPost('/api/name-match', { me, partner, relation, part }, signal, onText);
}

// 타로 (/api/tarot): 뽑은 카드·장수·분야·질문
export function streamTarot({ cards, spread, topic, question, order = '', signal, onText }) {
  return streamPost('/api/tarot', { cards, spread, topic, question, order }, signal, onText); // order = 결제한 1회권 주문번호 (2026-12-02)
}

async function streamPost(url, body, signal, onText) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    return { text: '', end: null, error: data.error || '풀이를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.' };
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText?.(text.replace(END_RE, ''));
  }
  const m = text.match(END_RE);
  const clean = text.replace(END_RE, '');
  if (m && !clean.trim()) return { text: '', end: m[1], error: END_MESSAGES[m[1]] || END_MESSAGES.error };
  return { text: clean, end: m ? m[1] : null, error: null };
}
