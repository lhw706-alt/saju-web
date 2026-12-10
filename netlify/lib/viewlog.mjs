// 사주 본 기록 (2026-12-10 사용자 지시 — 결제를 안 했어도 회원·비회원 모두 풀이를 봤는지 관리자에서 확인)
// Blobs viewlog: 키 v/<KST 날짜>/<시간 역순><무작위> (목록이 최신순), 값 = { at, who, uid?, vid, topic, item, paid, via }
//   who: member(회원) · buyer(비회원 결제) · visitor(로그인 안 한 방문자)
//   vid: 방문자 구분값 = IP·브라우저 정보의 해시 8자(원래 IP·생년월일·이름·풀이 글은 저장 안 함)
// 90일 지난 날은 가끔 지움.
import { createHash, randomBytes } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { sessionOf, buyerOf } from './session.mjs';
import { kstDay } from './stats.mjs';

export const viewStore = () => getStore({ name: 'viewlog', consistency: 'strong' });
export const VIEW_DAYS = 90;

export function visitorId(req, context) {
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || '';
  const ua = req.headers.get('user-agent') || '';
  return createHash('sha256').update(`${process.env.SESSION_SECRET || 'v'}|${ip}|${ua}`).digest('hex').slice(0, 8);
}

export async function logView(req, context, { topic = '', item = '', paid = false, via = 'ai' } = {}) {
  try {
    const s = sessionOf(req);
    const buyer = s ? null : buyerOf(req);
    const who = s ? 'member' : buyer ? 'buyer' : 'visitor';
    const now = Date.now();
    const key = `v/${kstDay(now)}/${(9999999999999 - now).toString(36)}${randomBytes(3).toString('hex')}`;
    await viewStore().setJSON(key, { at: new Date(now).toISOString(), who, ...(s ? { uid: s.sub } : buyer ? { uid: buyer } : {}), vid: visitorId(req, context), topic: String(topic).slice(0, 40), item: String(item).slice(0, 40), paid: !!paid, via });
    if (Math.random() < 0.02) cleanOld().catch(() => {});
  } catch {
    /* 기록 실패는 풀이에 영향 없음 */
  }
}

async function cleanOld() {
  const st = viewStore();
  const cut = kstDay(Date.now() - VIEW_DAYS * 86400e3);
  const { blobs } = await st.list({ prefix: 'v/' });
  const old = blobs.filter((b) => b.key.slice(2, 12) < cut).slice(0, 500);
  await Promise.all(old.map((b) => st.delete(b.key).catch(() => {})));
}

// 관리자: 최근 days 일 기록(최신순, 최대 limit)
export async function listViews(days = 7, limit = 2000) {
  const st = viewStore();
  const out = [];
  for (let i = 0; i < days && out.length < limit; i++) {
    const day = kstDay(Date.now() - i * 86400e3);
    const { blobs } = await st.list({ prefix: `v/${day}/` });
    const keys = blobs.map((b) => b.key).sort().slice(0, limit - out.length);
    const vals = await Promise.all(keys.map((k) => st.get(k, { type: 'json' }).catch(() => null)));
    out.push(...vals.filter(Boolean));
  }
  return out;
}

export async function deleteViewsOf(uid) {
  if (!uid) return;
  const st = viewStore();
  const { blobs } = await st.list({ prefix: 'v/' });
  for (const b of blobs) {
    const v = await st.get(b.key, { type: 'json' }).catch(() => null);
    if (v?.uid === uid) await st.delete(b.key).catch(() => {});
  }
}
