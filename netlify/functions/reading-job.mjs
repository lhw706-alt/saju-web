// 유료 풀이 백그라운드 작업 진행 확인 (2026-12-04) — GET /api/reading-job?id=작업번호
// running: 쓰는 중 · done: 글(받으면 저장소에서 지움) · error: 오류 · missing: 아직 기록이 없음(막 시작했거나 없는 번호)
// 회원이 시작한 작업은 같은 회원만 받을 수 있음.
import { getStore } from '@netlify/blobs';
import { json } from '../lib/guard.mjs';
import { sessionOf } from '../lib/session.mjs';

const ID_RE = /^[A-Za-z0-9_-]{16,64}$/;

export default async (req) => {
  if (req.method !== 'GET') return json({ error: '잘못된 요청이에요.' }, 405);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!ID_RE.test(id)) return json({ error: '잘못된 요청이에요.' }, 400);
  const st = getStore({ name: 'reading-jobs', consistency: 'strong' });
  const v = await st.get(id, { type: 'json' }).catch(() => null);
  if (!v) return json({ state: 'missing' });
  if (v.uid && v.uid !== (sessionOf(req)?.sub || '')) return json({ state: 'missing' });
  if (v.state === 'running') return json({ state: 'running', since: v.at });
  await st.delete(id).catch(() => {});
  if (v.state === 'done') return json({ state: 'done', text: v.text || '' });
  return json({ state: 'error', status: v.status || 500, error: v.error, ...(v.reason ? { reason: v.reason } : {}), ...(v.login ? { login: true } : {}) });
};

export const config = { path: '/api/reading-job' };
