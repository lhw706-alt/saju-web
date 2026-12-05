// 유료 풀이 백그라운드 작업 (2026-12-04 사용자 지시 — 55초 제한 때문에 분량을 줄이거나 잘리지 않게)
// 넷리파이 백그라운드 함수(파일 이름 -background, 최대 15분): 화면이 POST 하면 넷리파이가 바로 202 를 돌려주고 여기서 끝까지 씀.
// 검사(로그인·결제·휴대폰 인증·호출 제한)와 글쓰기는 saju-reading.mjs handleReading 을 그대로 씀 — 결과는 Blobs reading-jobs
// (키 = 화면이 만든 무작위 작업 번호, 값 = 상태·글·오류, 회원번호) → 화면은 /api/reading-job?id= 으로 물어 받음(받으면 지움).
// 생년월일시는 저장하지 않음(풀이 글만, 받으면 바로 지우고 하루 지난 것도 지움). 미리 만들기(prefetch)는 작업 기록 없이 실행만.
import { getStore } from '@netlify/blobs';
import { handleReading } from './saju-reading.mjs';
import { buyerOf } from '../lib/session.mjs';

const JOB_ID_RE = /^[A-Za-z0-9_-]{16,64}$/;

export default async (req, context) => {
  let body;
  try {
    body = await req.json();
  } catch {
    return;
  }
  const id = String(body?.job || '');
  const prefetch = Boolean(body?.prefetch);
  const st = getStore({ name: 'reading-jobs', consistency: 'strong' });
  const uid = buyerOf(req) || ''; // 회원번호 또는 비회원 번호(2026-12-06)
  const save = (v) => (prefetch ? Promise.resolve() : st.setJSON(id, { ...v, uid, at: Date.now() }).catch(() => {}));
  if (!prefetch) {
    if (!JOB_ID_RE.test(id)) return;
    // 같은 작업이 두 번 오면(넷리파이 재시도 포함) 다시 만들지 않음
    if (await st.get(id, { type: 'json' }).catch(() => null)) return;
    await save({ state: 'running' });
  }
  try {
    const { job, ...rest } = body;
    const inner = new Request(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(rest) });
    const r = await handleReading(inner, context, { job: true });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      await save({ state: 'error', status: r.status, error: d.error || '풀이를 불러오지 못했어요.', ...(d.reason ? { reason: d.reason } : {}), ...(d.login ? { login: true } : {}) });
    } else {
      const text = await r.text();
      await save({ state: 'done', text });
    }
  } catch {
    await save({ state: 'error', status: 500, error: '풀이 중에 문제가 생겼어요. 다시 시도해 주세요.' });
  }
  // 가끔 하루 지난 작업 지우기
  if (Math.random() < 0.05) {
    try {
      const { blobs } = await st.list();
      for (const b of blobs.slice(0, 300)) {
        const v = await st.get(b.key, { type: 'json' }).catch(() => null);
        if (!v || Date.now() - (v.at || 0) > 86400e3) await st.delete(b.key).catch(() => {});
      }
    } catch {}
  }
};
