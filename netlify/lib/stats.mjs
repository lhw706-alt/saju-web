// 관리자 통계 (2026-12-04 사용자 지시 '관리자용 데이터·유저 행동 데이터') — 이름 없는 숫자만 모음
// Netlify Blobs 'stats':
//   e/<KST 날짜>/<이벤트>/<값>/<숫자들>/<무작위>  — 한 번 일어날 때마다 키 하나(값 없음). 동시에 와도 잃지 않게 '더하기' 대신 '키 쌓기'.
//     숫자들 = 'i123o456' 처럼 풀이 토큰(입력 i·출력 o), 없으면 '-'.
//   r/<KST 날짜>  — 지난 날짜를 한 번 모아 둔 합계 { ev: {이벤트: {값: 횟수}}, tok: {풀이: {n, i, o}} } → 모은 뒤 그날 e/ 키는 지움.
// 회원번호·IP·생년월일·이름 같은 개인 정보는 넣지 않음.
import { getStore } from '@netlify/blobs';

const store = () => getStore({ name: 'stats', consistency: 'strong' });
export const kstDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const part = (s) => String(s ?? '').normalize('NFC').replace(/[^0-9A-Za-z가-힣_:-]/g, '').slice(0, 64) || '-';
const rand = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// 이벤트 하나 기록 (실패해도 조용히)
export function hit(event, value = '', nums = null) {
  const n = nums ? `i${Math.max(0, nums.i | 0)}o${Math.max(0, nums.o | 0)}` : '-';
  return store().set(`e/${kstDay()}/${part(event)}/${part(value)}/${n}/${rand()}`, '1').catch(() => {});
}

// 풀이 모델 사용량 기록 — finalMessage().usage
export function hitTokens(topic, usage) {
  if (!usage) return Promise.resolve();
  const i = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0);
  return hit('ai', topic, { i, o: usage.output_tokens || 0 });
}

function sum(keys) {
  const ev = {};
  const tok = {};
  for (const k of keys) {
    const [, , e, v, n] = k.split('/');
    ((ev[e] ||= {})[v] = (ev[e][v] || 0) + 1);
    if (e === 'ai' && n && n !== '-') {
      const m = /^i(\d+)o(\d+)$/.exec(n);
      const t = (tok[v] ||= { n: 0, i: 0, o: 0 });
      t.n++;
      if (m) {
        t.i += +m[1];
        t.o += +m[2];
      }
    }
  }
  return { ev, tok };
}

// 하루 합계 — 오늘은 그때그때 세고, 지난 날짜는 한 번 모아 r/ 에 두고 e/ 키를 지움
export async function dayStats(day) {
  const st = store();
  const today = kstDay();
  if (day < today) {
    const done = await st.get(`r/${day}`, { type: 'json' }).catch(() => null);
    if (done) return done;
  }
  const { blobs } = await st.list({ prefix: `e/${day}/` }).catch(() => ({ blobs: [] }));
  const s = sum(blobs.map((b) => b.key));
  if (day < today) {
    await st.setJSON(`r/${day}`, s).catch(() => {});
    // 모은 키 지우기 (한 번에 너무 많으면 다음에 이어서 — 합계는 이미 r/ 에 있음)
    await Promise.all(blobs.slice(0, 2000).map((b) => st.delete(b.key).catch(() => {})));
  }
  return s;
}
