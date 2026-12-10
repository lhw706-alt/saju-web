// 산 상품·유료 풀이 기록·이용권 (2026-12-02 hanji-renewal — 예전 wallet.mjs 에서 금전 지갑을 빼고 나눔)
// Design Ref: docs/02-design/features/hanji-renewal.design.md §2.3·§3.4
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { normalizeInput } from '../../src/lib/saju.js';
import { PAID_ITEMS, FREE_ALL } from '../../src/lib/products.js';

// 산 상품 (2026-11-14): Blobs 'purchases', 키 = u/회원번호/상품/사람·연도 해시 → 같은 사람·같은 해 상품은 한 번만 결제. 생년월일은 해시만
const purchases = () => getStore({ name: 'purchases', consistency: 'strong' });
export function purchaseKey(uid, item, input, extra = '') {
  const n = normalizeInput(input);
  const who = [n.calendar, n.leap ? 1 : 0, n.year, n.month, n.day, n.timeKnown ? `${n.hour}:${n.minute}` : '-', n.gender, n.city].join('|');
  return `u/${uid}/${item}/${createHash('sha256').update(`${who}#${extra}`).digest('base64url').slice(0, 32)}`;
}
// 무료 이용 회원 (2026-12-05 사용자 지시 — 관리자가 고른 회원은 결제 없이 모든 유료 풀이): 회원 기록 freePass: true
export const freeUser = async (uid) => Boolean(uid) && Boolean((await getStore({ name: 'users', consistency: 'strong' }).get(String(uid), { type: 'json' }).catch(() => null))?.freePass);
// 산 상품 확인 — 키 u/회원번호/… 의 회원이 무료 이용 회원이면 산 것으로 봄
// 비회원(g_…)이 산 상품은 결제일부터 30일만 (2026-12-06 — 약관 제7조의3 다시 보기)
export const GUEST_KEEP_MS = 30 * 86400e3;
export const owned = async (key) => {
  if (FREE_ALL) return true;
  const uid = String(key).split('/')[1] || '';
  const v = await purchases().get(key, { type: 'json' }).catch(() => null);
  if (v) return uid.startsWith('g_') ? Date.now() - Date.parse(v.at || 0) < GUEST_KEEP_MS : true;
  return uid.startsWith('g_') ? false : freeUser(uid);
};
export const markOwned = (key, info) => purchases().setJSON(key, { ...info, at: new Date().toISOString() });
// 결제한 풀이를 끝까지 받은 장 (2026-12-10 — 관리자 주문 탭 '풀이 받음'). 산 상품 기록 got[장 id] = 받은 시각. 무료 이용 회원(기록 없음)은 남기지 않음
export async function markDelivered(key, partId) {
  const v = await purchases().get(key, { type: 'json' }).catch(() => null);
  if (!v || v.got?.[partId]) return;
  await purchases().setJSON(key, { ...v, got: { ...(v.got || {}), [partId]: new Date().toISOString() } }).catch(() => {});
}
export const purchaseOf = (key) => purchases().get(key, { type: 'json' }).catch(() => null);
// 사람마다 사는 상품의 키 — 신년운세는 내년 연도까지, 궁합(pair)은 input.partner 해시를 붙임
export const itemKey = (uid, item, input) => PAID_ITEMS[item]?.pair
  ? purchaseKey(uid, item, input, purchaseKey(uid, item, input?.partner).split('/').pop())
  : purchaseKey(uid, item, input, PAID_ITEMS[item]?.perYear ? String(new Date().getFullYear() + 1) : '');
// 상품 기록 id — 산 상품 키의 해시 부분 (같은 사람(·같은 해)이면 같은 기록)
export const itemRecordId = (item, pkey) => `${PAID_ITEMS[item]?.prefix || 'x'}-${pkey.split('/').pop()}`;

// 타로 1회권 (단건결제) — purchases 't/회원번호/주문번호' = { item, used }. 풀이를 못 만들면 되살림
const ticketKey = (uid, orderId) => `t/${uid}/${orderId}`;
export const addTicket = (uid, orderId, item) => purchases().setJSON(ticketKey(uid, orderId), { item, used: false, at: new Date().toISOString() });
export const ticketOf = (uid, orderId) => purchases().get(ticketKey(uid, orderId), { type: 'json' }).catch(() => null);
export const setTicket = (uid, orderId, t) => purchases().setJSON(ticketKey(uid, orderId), t);
export async function unusedTickets(uid) {
  const { blobs } = await purchases().list({ prefix: `t/${uid}/` });
  const all = await Promise.all(blobs.map(async (b) => ({ orderId: b.key.split('/').pop(), ...((await purchases().get(b.key, { type: 'json' }).catch(() => null)) || {}) })));
  return all.filter((t) => t.item && !t.used);
}

// 유료 풀이 기록 (2026-11-15 — 마이페이지 '풀이 기록'). Blobs 'records', 키 = u/회원번호/기록id. 회원 탈퇴하면 지움.
const records = () => getStore({ name: 'records', consistency: 'strong' });
export const recordId = () => `${(9e15 - Date.now()).toString(36)}-${Math.random().toString(36).slice(2, 6)}`; // 최신이 먼저 나열되게
export const putRecord = (uid, id, rec) => records().setJSON(`u/${uid}/${id}`, rec);
export const getRecord = (uid, id) => records().get(`u/${uid}/${id}`, { type: 'json' }).catch(() => null);
export async function listRecords(uid, limit = 50) {
  const { blobs } = await records().list({ prefix: `u/${uid}/` });
  const out = await Promise.all(blobs.map(async (b) => ({ id: b.key.split('/').pop(), ...((await records().get(b.key, { type: 'json' }).catch(() => null)) || {}) })));
  return out.filter((r) => r.kind).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, limit);
}
export const deleteRecord = (uid, id) => records().delete(`u/${uid}/${id}`);
export async function deleteAllRecords(uid) {
  const { blobs } = await records().list({ prefix: `u/${uid}/` });
  await Promise.all(blobs.map((b) => records().delete(b.key)));
}
