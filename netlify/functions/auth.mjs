// 카카오·이메일 로그인 (Netlify Function, 서버에서만 실행) — 2026-11-13
// - /api/auth/email/signup   → 이메일 가입 신청(이메일·비밀번호·닉네임) → 인증 메일(Resend)
// - /api/auth/email/verify   → 메일 링크: 인증 + 가입 완료 + 로그인 → /?login=new&via=email
// - /api/auth/email/login    → 이메일·비밀번호 로그인 (비밀번호는 scrypt 해시로만 저장, keep=false 면 자동 로그인 안 함)
// - /api/auth/email/reset-request → 비밀번호 찾기: 재설정 메일(1시간) / email/reset → 새 비밀번호 저장 + 로그인 (화면 /reset)
// - /api/auth/email/password → 마이페이지 비밀번호 변경 (지금 비밀번호 확인 후 저장, 이메일 회원만)
// - /api/auth/kakao/login    → 카카오 인가 화면으로 보냄 (state 쿠키로 위조 요청 방지)
// - /api/auth/kakao/callback → 인가 코드로 토큰을 받아 회원번호·닉네임만 확인 → 서명한 세션 쿠키 발급 → 원래 화면으로
// - /api/auth/me             → { enabled, user }  (user: { nick } 또는 null)
// - /api/auth/logout         → 세션 쿠키 삭제
// - /api/auth/nickname       → 사이트 닉네임 변경 (중복 금지) / nickname/suggest → 비어 있는 랜덤 닉네임
// - /api/auth/birth          → 내 사주 정보 저장(POST)·삭제(DELETE) — 마이페이지
// - /api/auth/delete         → 회원 탈퇴: 저장된 회원 정보 삭제 + 세션 쿠키 삭제
// - /api/inquiry             → 문의 남기기(POST)·내 문의내역(GET), 로그인 회원만
// - /api/history             → 풀이 내역 목록·하나(GET)·저장(POST)·삭제(DELETE), 로그인 회원만
// - /api/charms              → 부적 도감 계정 저장(GET·POST), 로그인 회원만
// - /api/invite(/done)       → 궁합 초대 링크 만들기·목록·지우기(회원), 초대 보기·상대 정보 넣기(누구나)
// - /api/admin/users         → 관리자용 회원 목록 + 문의 목록 (Authorization: Bearer ADMIN_PASSWORD)
// - /api/admin/inquiry       → 관리자 문의 답변 저장
// 카카오 액세스 토큰은 쓰고 바로 버린다(저장 안 함). 로그인 상태는 HttpOnly 쿠키, 회원 목록은 Netlify Blobs(users)에
// 회원번호·닉네임·가입일·마지막 로그인·로그인 횟수만 저장 (2026-11-13).
// 환경 변수: KAKAO_REST_API_KEY(필수), KAKAO_CLIENT_SECRET(카카오 앱에서 켰다면), SESSION_SECRET(필수, 긴 무작위 문자열),
//           ADMIN_PASSWORD(관리자 회원 목록 보기용, 없으면 관리자 목록 꺼짐),
//           RESEND_API_KEY·MAIL_FROM(이메일 가입 인증 메일, 없으면 이메일 가입·로그인 꺼짐)
import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { createRateLimiter } from '../lib/guard.mjs';
import { computeSaju, normalizeInput, SajuInputError, CITIES } from '../../src/lib/saju.js';
import { TOPICS, REPORT_PARTS, DAY_TOPICS, BOOK_PARTS, PAID_PARTS } from '../../src/lib/topics.js';
import { passwordOk } from '../../src/lib/password.js';
import { WISH_DAILY, WISH_HIDE_REPORTS, wishCat, wishProblem } from '../../src/lib/wish.js';
import { pollOf, kstDate } from '../../src/lib/poll.js';
import { BADGES } from '../../src/lib/badges.js';
import { dosaOfItem } from '../../src/lib/dosas.js';
import { productById, PAID_ITEMS, cosmeticById, cosmeticsAt, wishWon, ORDER_STATUS } from '../../src/lib/products.js';
import { levelOf } from '../../src/lib/grow.js';
import { reviewProblem, maskNick } from '../../src/lib/review.js';
import { STORIES_BY_ITEM } from '../../src/lib/storyScripts.js';
import { smsEnv, sendSms } from '../lib/sms.mjs';
import { hit, dayStats, kstDay } from '../lib/stats.mjs';
import { guestOf, newGuest, guestPayOn, guestCookie, GUEST_DAYS } from '../lib/session.mjs';
import { issueOffer } from '../lib/offer.mjs';
import { logView, listViews, deleteViewsOf, VIEW_DAYS } from '../lib/viewlog.mjs';
import { smartroEnv, payOn as smartroOn, goodsNameOf, ediDate, encryptData } from '../lib/smartro.mjs';
import { itemKey, owned, listRecords, deleteRecord, deleteAllRecords, unusedTickets, purchaseOf, ticketOf } from '../lib/purchases.mjs';
import { buildOrder, saveOrder, newOrderId, ordersOf, ordersStore, createWish, cleanDraft, wishesToday, newWishId, revoke } from '../lib/checkout.mjs';
import { appleOn, isAppReq } from '../lib/apple.mjs';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { APPLE_BUNDLE } from '../../src/lib/products.js';

const SESSION = 'sc_session';
const STATE = 'sc_oauth';
const SESSION_DAYS = 30;
// 행운의 번호 /api/lucky 호출 제한
const luckyLimited = createRateLimiter(30, 10 * 60_000);
const wishLimited = createRateLimiter(60, 10 * 60_000);
const pollLimited = createRateLimiter(30, 10 * 60_000);
const VOTER = 'sc_voter'; // 비회원 투표용 무작위 식별값 (개인 정보 아님) // 소원빌기 쓰기 요청 (회원·IP 당)
const users = () => getStore('users');
// 관리자 비밀번호 대입 막기: 같은 IP 는 10분에 5번까지만 시도
const adminLimited = createRateLimiter(5, 10 * 60_000);
const viewLimited = createRateLimiter(20, 60_000); // 이야기 맛보기 본 기록 — IP 1분 20번
const offerLimited = createRateLimiter(60, 60_000); // 결제 칸 쿠폰 — IP 1분 60번
const lookupLimited = createRateLimiter(8, 10 * 60_000); // 비회원 주문 조회 — 같은 IP 10분 8번
// 답변 달기처럼 연달아 부르는 관리자 요청용: 틀린 비밀번호만 세서 10분에 5번 넘으면 막음
const adminFails = new Map();
function adminAuth(req, ip) {
  const admin = process.env.ADMIN_PASSWORD;
  if (!admin) return { error: '관리자 비밀번호가 설정되지 않았어요.', status: 503 };
  const now = Date.now();
  const fails = (adminFails.get(ip) || []).filter((t) => now - t < 10 * 60_000);
  if (fails.length >= 5) return { error: '시도가 너무 많아요. 10분 뒤 다시 해 주세요.', status: 429 };
  const given = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!sameSecret(given, admin)) {
    adminFails.set(ip, [...fails, now]);
    return { error: '비밀번호가 맞지 않아요.', status: 401 };
  }
  return null;
}

// ── 문의 (2026-11-13, 로그인 회원만) ──
// Netlify Blobs 'inquiries': 키 = 회원번호/문의번호, 값 = { id, userId, nick, type, company, email, message, page, createdAt, answer, answeredAt }
// 알림 메일은 화면이 Netlify Forms(contact)에도 같이 보내서 받음. 탈퇴하면 그 회원의 문의도 지움.
// 강한 일관성: 문의를 저장하자마자 내 문의내역·관리자 목록에 바로 보이게 (기본값은 최대 60초 늦게 반영)
const inquiries = () => getStore({ name: 'inquiries', consistency: 'strong' });
const INQUIRY_TYPES = { site: '이용 문의', error: '풀이·계산 오류 신고', ad: '제휴·광고 제안', etc: '기타' };
const inquiryLimited = createRateLimiter(5, 10 * 60_000); // 같은 회원 10분 5건
// ── 풀이 내역 (2026-11-13, 로그인 회원) ──
// Netlify Blobs 'history': 키 = 회원번호/풀이키 해시, 값 = { key, input, topic, parts: { partId: text }, createdAt, updatedAt }
// 같은 생년월일시·주제·연도로 다시 보면 새로 만들지 않고 이걸 보여 줌 (화면 src/lib/history.js). 탈퇴하면 지움.
const historyStore = () => getStore({ name: 'history', consistency: 'strong' });

// 관리자 화면용 (2026-12-08): 사람 정보 한 줄 — '양력 1990.3.5 14:30 · 여 · 서울'
const CITY_NAME = Object.fromEntries(CITIES.map((c) => [c.id, c.name]));
function personText(i) {
  if (!i || !i.year) return '';
  const p2 = (n) => String(n ?? '').padStart(2, '0');
  const time = i.timeKnown === false || i.hour === '' ? '시각 모름' : `${p2(i.hour)}:${p2(i.minute || 0)}`;
  const cal = i.calendar === 'lunar' ? `음력${i.leap ? '(윤달)' : ''}` : '양력';
  const g = i.gender === 'female' ? '여' : i.gender === 'male' ? '남' : '';
  return [`${cal} ${i.year}.${i.month}.${i.day} ${time}`, g, CITY_NAME[i.city] || ''].filter(Boolean).join(' · ');
}
// 관리자 대시보드 결제 집계 시작 시각 (2026-12-19 00:10 KST — 이 전 결제는 운영자 시험이라 대시보드 숫자에서 뺌)
const STATS_PAY_FROM = Date.parse('2026-12-19T00:10:00+09:00');
// 회원별 결제 합계·본 풀이 수 — 주문(orders SC…)을 모두 읽고, 풀이 기억(history)은 키만 셈
async function memberTotals() {
  const out = {};
  const row = (uid) => (out[uid] ||= { paidWon: 0, paidN: 0, refundN: 0, views: 0 });
  const ost = ordersStore();
  const { blobs: ob } = await ost.list();
  const ords = await Promise.all(ob.map((b) => b.key).filter((k) => k.startsWith('SC')).map((id) => ost.get(id, { type: 'json' }).catch(() => null)));
  for (const o of ords) {
    if (!o?.uid) continue;
    if (o.refundedAt) row(o.uid).refundN += 1;
    else if (o.status === 'done') {
      row(o.uid).paidN += 1;
      row(o.uid).paidWon += o.won || 0;
    }
  }
  const { blobs: hb } = await historyStore().list();
  for (const b of hb) row(b.key.split('/')[0]).views += 1;
  return out;
}
const HISTORY_TOPICS = new Set(['life', 'newyearMonth', 'free', ...TOPICS.map((t) => t.id)]);
const HISTORY_PARTS = new Set([...REPORT_PARTS.map((p) => p.id), ...BOOK_PARTS.map((p) => p.id), ...TOPICS.map((t) => t.id), ...DAY_TOPICS.map((t) => t.id), 'tti', 'match', 'match1', 'match2', 'nym1', 'nym2', 'ny2', 'ny3', 'nyw', 'nyl', 'nyf', 'nyq1', 'nyq2', 'free']);
const historyTopicOk = (t) =>
  HISTORY_TOPICS.has(t) ||
  (typeof t === 'string' && t.startsWith('match@') && t.length < 120) || // 궁합: 'match@상대키'
  (typeof t === 'string' && /^(today|tomorrow|date|tti)@\d{4}-\d{2}-\d{2}$/.test(t)); // 하루 운세: '주제@날짜'
const historyId = (sub, key) => `${sub}/${createHash('sha256').update(String(key)).digest('base64url').slice(0, 32)}`;
const historyLimited = createRateLimiter(60, 10 * 60_000);

// 메일 HTML 에 넣을 사용자 글자 이스케이프
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
async function listInquiries(prefix) {
  const store = inquiries();
  const { blobs } = await store.list(prefix ? { prefix } : undefined);
  const list = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })))).filter(Boolean);
  return list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

// ── 이메일 회원 (2026-11-13) ──
// emails: 키 = 정규화한 이메일, 값 = 회원번호(e_…) / pending: 키 = 인증 토큰, 값 = 가입 대기 정보(24시간)
const emails = () => getStore('emails');
const pending = () => getStore('pending');
const emailKey = (e) => encodeURIComponent(String(e).trim().toLowerCase());
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const signupLimited = createRateLimiter(5, 10 * 60_000); // 같은 IP 10분 5번
const loginLimited = createRateLimiter(10, 10 * 60_000); // 같은 IP 10분 10번
function hashPassword(pw) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('base64')}$${scryptSync(pw, salt, 64).toString('base64')}`;
}
function checkPassword(pw, stored) {
  const [kind, salt, hash] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const a = scryptSync(String(pw), Buffer.from(salt, 'base64'), 64);
  const b = Buffer.from(hash, 'base64');
  return a.length === b.length && timingSafeEqual(a, b);
}
// 비밀번호 규칙은 화면과 같은 src/lib/password.js (영문/숫자/특수문자 중 2가지, 8~32자 공백 없음, 같은 글자 3번 연속 금지)
function passwordError(pw) {
  return passwordOk(pw) ? '' : '비밀번호 조건을 모두 맞춰 주세요.';
}
// 메일 보내기 (Resend). 환경 변수: RESEND_API_KEY, MAIL_FROM (예: 사주천문 <noreply@sajucheonmun.com>)
// 메일은 라이트 모드(흰 배경). 받은편지함이 다크로 바꾸지 않게 color-scheme 을 light 로 고정
async function sendMail(to, { subject, title, lines, button, link, ignore }) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head><body style="margin:0;background:#ffffff;font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
<div style="max-width:480px;margin:0 auto;padding:40px 24px;color:#171719;background:#ffffff">
<p style="margin:0 0 6px;color:#a8862f;font-size:14px">사주천문</p>
<h1 style="margin:0 0 16px;font-size:22px;font-weight:600;color:#171719">${title}</h1>
<p style="margin:0 0 24px;color:#46474c;font-size:15px;line-height:1.7">${lines.join('<br>')}</p>
<a href="${link}" style="display:inline-block;padding:14px 28px;border-radius:12px;background:#e2c27a;color:#1b1c1e;font-size:16px;font-weight:600;text-decoration:none">${button}</a>
<p style="margin:28px 0 0;color:#878a93;font-size:13px;line-height:1.6">${ignore}</p>
</div></body></html>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, html }),
  });
  // 실패하면 Resend 가 준 이유(예: 도메인 미인증·키 권한)를 함수 로그에 남김 — 받는 사람 주소는 남기지 않음
  if (!r.ok) throw new Error(`resend ${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`);
}
const sendVerifyMail = (to, link) =>
  sendMail(to, {
    subject: '[사주천문] 회원가입 이메일 인증',
    title: '이메일 인증을 마쳐 주세요',
    lines: ['아래 버튼을 누르면 인증이 끝나고 바로 가입돼요.', '이 링크는 24시간 동안만 쓸 수 있어요.'],
    button: '이메일 인증하기',
    link,
    ignore: '직접 가입하지 않았다면 이 메일은 무시해 주세요. 아무 일도 일어나지 않아요.',
  });
const sendResetMail = (to, link) =>
  sendMail(to, {
    subject: '[사주천문] 비밀번호 재설정',
    title: '비밀번호를 새로 정해 주세요',
    lines: ['아래 버튼을 눌러 새 비밀번호를 정하면 바로 로그인돼요.', '이 링크는 1시간 동안 한 번만 쓸 수 있어요.'],
    button: '비밀번호 새로 정하기',
    link,
    ignore: '직접 요청하지 않았다면 이 메일은 무시해 주세요. 비밀번호는 그대로예요.',
  });
const resetLimited = createRateLimiter(5, 10 * 60_000); // 같은 IP 10분 5번

// ── 사이트 닉네임 (중복 금지 — 나중에 커뮤니티·랭킹에 보일 이름, 2026-11-13) ──
// 닉네임 주인 목록: Netlify Blobs 'nicknames' (키 = 비교용으로 정규화한 닉네임, 값 = 회원번호)
const nicknames = () => getStore('nicknames');
const nickKey = (n) => encodeURIComponent(String(n).replace(/\s+/g, '').toLowerCase());
// 랜덤 닉네임: 천둥의 + 단어 + 1~99 (예: 천둥의 별빛 37)
const NICK_WORDS = [
  '별빛', '달빛', '구름', '바람', '이슬', '노을', '새벽', '은하', '샛별', '무지개', '소나기', '안개', '햇살', '물결', '초승달',
  '보름달', '반딧불', '꽃잎', '단풍', '눈꽃', '하늘', '기운', '부적', '도사', '여우', '호랑이', '두꺼비', '학', '거북', '복주머니',
];
const randomNick = () => `천둥의 ${NICK_WORDS[Math.floor(Math.random() * NICK_WORDS.length)]} ${1 + Math.floor(Math.random() * 99)}`;
// 아무도 안 쓰는 랜덤 닉네임 (여러 번 시도, 그래도 겹치면 숫자를 늘림)
async function freeRandomNick(store = nicknames()) {
  for (let i = 0; i < 12; i++) {
    const n = i < 10 ? randomNick() : `${randomNick()}${Math.floor(Math.random() * 900) + 100}`;
    if (!(await store.get(nickKey(n)))) return n;
  }
  return `천둥의 손님 ${Date.now() % 100000}`;
}
// 닉네임을 이 회원 것으로 등록 (다른 사람이 쓰고 있으면 false). 예전 닉네임은 풀어 줌
async function claimNick(id, nick, oldNick) {
  const store = nicknames();
  const owner = await store.get(nickKey(nick));
  if (owner && owner !== id) return false;
  await store.set(nickKey(nick), id);
  if (oldNick && nickKey(oldNick) !== nickKey(nick)) {
    const oldOwner = await store.get(nickKey(oldNick));
    if (oldOwner === id) await store.delete(nickKey(oldNick));
  }
  return true;
}

// 로그인할 때 회원 정보 저장·갱신. 기존 값(내 사주 정보 birth, 사이트 닉네임 displayNick)은 그대로 둠.
// 사이트 닉네임이 없으면(처음 가입 등) 카카오 이름(본명일 수 있음) 대신 겹치지 않는 랜덤 닉네임을 정해 줌
// → { isNew, displayNick }
// realName: 카카오 동의항목 '이름'(kakao_account.name — 비즈 앱 + 이름 항목 권한 승인 뒤에만 옴, 2026-12-03 사용자 지시).
// 처음 가입이고 이름이 오면 그 이름으로 바로 가입(이름 입력 창 생략), 안 오면 needNick → 화면이 이름 입력 창.
async function upsertUser(id, nick, realName = '', provider = 'kakao', extra = {}) {
  const store = users();
  const now = new Date().toISOString();
  const prev = await store.get(id, { type: 'json' });
  const rec = {
    ...(prev || {}),
    id,
    provider,
    ...extra,
    nick, // 카카오 닉네임(최신) — 관리자 목록 참고용, 화면에는 안 씀
    joinedAt: prev?.joinedAt || now,
    lastLoginAt: now,
    loginCount: (prev?.loginCount || 0) + 1,
    ...(!prev ? (realName ? { displayNick: realName, nameSet: true } : { needNick: true }) : {}),
  };
  if (!rec.displayNick) {
    for (let i = 0; i < 3 && !rec.displayNick; i++) {
      const n = await freeRandomNick();
      if (await claimNick(id, n)) rec.displayNick = n;
    }
  }
  await store.setJSON(id, rec);
  return { isNew: !prev, displayNick: rec.displayNick || nick };
}

// 사이트 닉네임 검사: 2~8자(2026-12-03 사용자 지시, 예전 12자), 한글·영문·숫자·공백·일부 기호만
function cleanNick(v) {
  const n = String(v || '').replace(/\s+/g, ' ').trim();
  if (!n) return { error: '닉네임을 정해 주세요.' };
  if ([...n].length < 2 || [...n].length > 8) return { error: '닉네임은 2~8자로 정해 주세요.' };
  if (!/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 ._\-~♡★☆]+$/u.test(n)) return { error: '한글·영문·숫자와 . _ - ~ ♡ ★ 만 쓸 수 있어요.' };
  return { nick: n };
}

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

const b64 = (s) => Buffer.from(s).toString('base64url');
// 가입 방법: 회원번호 앞글자 — e_ 이메일 · a_ Apple(2026-12-08) · 나머지 카카오
const providerOf = (id) => (String(id).startsWith('e_') ? 'email' : String(id).startsWith('a_') ? 'apple' : 'kakao');
// Apple로 로그인 (2026-12-08, 아이폰 앱 — 심사 지침 4.8). identityToken 을 애플 공개키(JWKS)로 확인
const APPLE_NONCE = 'sc_apple_nonce';
const appleJwks = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));
const unb64 = (s) => Buffer.from(s, 'base64url').toString();

function sign(payload, secret) {
  const body = b64(JSON.stringify(payload));
  const mac = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${mac}`;
}
function verify(token, secret) {
  if (!token || !secret) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const want = createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(mac);
  const b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(unb64(body));
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

function cookies(req) {
  return Object.fromEntries(
    (req.headers.get('cookie') || '')
      .split(';')
      .map((c) => c.trim().split('='))
      .filter(([k]) => k)
      .map(([k, ...v]) => [k, decodeURIComponent(v.join('='))])
  );
}
const setCookie = (name, value, maxAge) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// 로그인 뒤 돌아갈 주소: 같은 사이트 안의 경로만 허용 (외부로 튀는 것 막기)
const safeNext = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n.slice(0, 300) : '/');

function redirect(location, setCookies = []) {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  setCookies.forEach((c) => headers.append('set-cookie', c));
  return new Response(null, { status: 302, headers });
}
const json = (data, status = 200, setCookies = []) => {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  setCookies.forEach((c) => headers.append('set-cookie', c));
  return new Response(JSON.stringify(data), { status, headers });
};


// 회원과 그 회원이 남긴 데이터 지우기 — 본인 탈퇴(/api/auth/delete)·관리자 강제 탈퇴(/api/admin/user-delete) 같이 씀 (2026-12-04)
// 결제 원본 'orders' 는 전자상거래법상 5년 보관으로 남김
async function purgeUser(uid) {
  await deleteViewsOf(uid).catch(() => {}); // 사주 본 기록 (2026-12-10)
  // 탈퇴하면 쓰던 닉네임도 다른 사람이 쓸 수 있게 풀어 줌
  const rec = await users().get(uid, { type: 'json' });
  if (rec?.displayNick) {
    const owner = await nicknames().get(nickKey(rec.displayNick));
    if (owner === uid) await nicknames().delete(nickKey(rec.displayNick));
  }
  if (rec?.email) await emails().delete(emailKey(rec.email));
  // 이 회원이 남긴 문의·풀이 내역도 지움
  await getStore({ name: 'charms', consistency: 'strong' }).delete(uid);
  // 보낸 궁합 초대도 지움
  const inv = getStore({ name: 'invites', consistency: 'strong' });
  const { blobs: mine } = await inv.list({ prefix: `u/${uid}/` });
  await Promise.all(mine.flatMap((b) => [inv.delete(b.key), inv.delete(`t/${b.key.split('/').pop()}`)]));
  // 소원빌기: 내 소원 지움
  const wishes = getStore({ name: 'wishes', consistency: 'strong' });
  const { blobs: wk } = await wishes.list({ prefix: `u/${uid}/` });
  await Promise.all(wk.flatMap((b) => [wishes.delete(b.key), wishes.delete(`w/${b.key.split('/')[2]}`)]));
  const rvs = getStore({ name: 'reviews', consistency: 'strong' }); // 풀이 후기 (2026-12-02)
  const { blobs: rk } = await rvs.list({ prefix: `u/${uid}/` }).catch(() => ({ blobs: [] }));
  await Promise.all(rk.map(async (b) => { const id = await rvs.get(b.key); await Promise.all([rvs.delete(b.key), id ? rvs.delete(`v/${id}`) : null]); }));
  const { blobs: gk } = await wishes.list({ prefix: `g/${uid}/` }); // 내가 응원한 기록
  await Promise.all(gk.map((b) => wishes.delete(b.key)));
  await getStore({ name: 'visits', consistency: 'strong' }).delete(uid).catch(() => {}); // 방문 기록(배지)
  // 복채 지갑·산 상품 기록 (결제 원본 'orders' 는 전자상거래법상 5년 보관으로 남김)
  await getStore({ name: 'wallet', consistency: 'strong' }).delete(uid).catch(() => {});
  const pur = getStore({ name: 'purchases', consistency: 'strong' });
  const { blobs: pk } = await pur.list({ prefix: `u/${uid}/` });
  await Promise.all(pk.map((b) => pur.delete(b.key)));
  await deleteAllRecords(uid).catch(() => {}); // 유료 풀이 기록
  await getStore({ name: 'cosmetics', consistency: 'strong' }).delete(uid).catch(() => {}); // 별마루 꾸미기
  await getStore({ name: 'phone-otp', consistency: 'strong' }).delete(uid).catch(() => {}); // 결제 휴대폰 인증번호
  await getStore({ name: 'grow', consistency: 'strong' }).delete(uid).catch(() => {}); // 천동이 키우기 (2026-11-19)
  const diary = getStore({ name: 'diary', consistency: 'strong' }); // 운세 일기 (2026-11-19)
  const { blobs: dk } = await diary.list({ prefix: `u/${uid}/` }).catch(() => ({ blobs: [] }));
  await Promise.all(dk.map((b) => diary.delete(b.key)));
  // 행운의 번호 기록도 지움
  const lucky = getStore({ name: 'lucky', consistency: 'strong' });
  const { blobs: lk } = await lucky.list({ prefix: `u/${uid}/` });
  await Promise.all(lk.map((b) => lucky.delete(b.key)));
  for (const store of [inquiries(), historyStore()]) {
    const { blobs } = await store.list({ prefix: `${uid}/` });
    await Promise.all(blobs.map((b) => store.delete(b.key)));
  }
  await users().delete(uid);
}

export default async (req, context) => {
  const url = new URL(req.url);
  const key = process.env.KAKAO_REST_API_KEY;
  const secret = process.env.SESSION_SECRET;
  const enabled = Boolean(key && secret);
  const redirectUri = `${url.origin}/api/auth/kakao/callback`;
  const path = url.pathname;
  // 로그인 쿠키. keep(자동 로그인)이면 30일 유지, 아니면 브라우저를 닫으면 사라지는 쿠키(서버 쪽 유효기간 1일)
  const sessionCookie = (sub, nick, keep = true) => {
    const value = sign({ sub, nick, keep, exp: Date.now() + (keep ? SESSION_DAYS * 86400000 : 86400000) }, secret);
    return keep ? setCookie(SESSION, value, SESSION_DAYS * 86400) : `${SESSION}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
  };

  // ── Apple로 로그인 (2026-12-08, 아이폰 앱) ──
  //  GET  /api/auth/apple/nonce → { nonce } (sha256 값 — 앱이 애플 로그인 요청에 넣음). 원래 값은 HttpOnly 쿠키(10분)
  //  POST /api/auth/apple {identityToken, name?, keep?} → 토큰 확인(발급자·앱 번들·만료·nonce) → 회원 a_<애플 sub> + 로그인 쿠키 → { ok, isNew, nick }
  //  이름은 애플이 처음 로그인 때만 줌 — 닉네임 규칙에 맞으면 그 이름, 아니면 카카오 새 가입자처럼 이름 정하기 창(needNick). 만 14세 확인은 /api/auth/me ageOk 흐름 그대로
  if (path === '/api/auth/apple/nonce') {
    if (!secret) return json({ error: '로그인이 아직 준비되지 않았어요.' }, 503);
    const raw = randomBytes(24).toString('base64url');
    return json({ nonce: createHash('sha256').update(raw).digest('hex') }, 200, [setCookie(APPLE_NONCE, raw, 600)]);
  }
  if (path === '/api/auth/apple') {
    if (req.method !== 'POST' || !secret) return json({ error: '잘못된 요청이에요.' }, 400);
    const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    if (historyLimited(`apple:${ip}`)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const body = await req.json().catch(() => ({}));
    const raw = cookies(req)[APPLE_NONCE];
    if (!raw) return json({ error: '로그인 시간이 지났어요. 다시 시도해 주세요.' }, 400);
    let claims;
    try {
      ({ payload: claims } = await jwtVerify(String(body?.identityToken || ''), appleJwks, { issuer: 'https://appleid.apple.com', audience: APPLE_BUNDLE }));
    } catch (e) {
      console.error('apple login: token', e?.code || e?.message);
      return json({ error: 'Apple 로그인을 확인하지 못했어요. 다시 시도해 주세요.' }, 401);
    }
    if (claims.nonce !== createHash('sha256').update(raw).digest('hex')) return json({ error: 'Apple 로그인을 확인하지 못했어요. 다시 시도해 주세요.' }, 401);
    const sub = String(claims.sub || '');
    if (!/^[A-Za-z0-9._-]{6,120}$/.test(sub)) return json({ error: 'Apple 로그인을 확인하지 못했어요.' }, 401);
    const id = `a_${sub}`;
    const name = cleanNick(body?.name);
    const nameOk = !name.error; // 이름은 겹쳐도 됨(카카오 이름 가입과 같게)
    const email = typeof claims.email === 'string' && claims.email.length <= 120 ? claims.email : '';
    const { isNew, displayNick } = await upsertUser(id, '', nameOk ? name.nick : '', 'apple', email ? { email, emailPrivate: String(claims.is_private_email) === 'true' } : {});
    return json({ ok: true, isNew, nick: displayNick }, 200, [sessionCookie(id, displayNick, body?.keep !== false), setCookie(APPLE_NONCE, '', 0)]);
  }

  if (path === '/api/auth/me') {
    const s = verify(cookies(req)[SESSION], secret);
    const mailOn = Boolean(secret && process.env.RESEND_API_KEY && process.env.MAIL_FROM);
    if (!s) return json({ enabled, emailEnabled: mailOn, user: null });
    // 연속 방문 (활동 배지 — 2026-11-14): Blobs visits, 키 = 회원번호, 값 = { last, streak, best } (KST 날짜)
    try {
      const vs = getStore({ name: 'visits', consistency: 'strong' });
      const today = kstDate();
      const v = (await vs.get(s.sub, { type: 'json' })) || { last: '', streak: 0, best: 0 };
      if (v.last !== today) {
        const yest = kstDate(Date.now() - 86400e3);
        const streak = v.last === yest ? v.streak + 1 : 1;
        await vs.setJSON(s.sub, { last: today, streak, best: Math.max(v.best || 0, streak) });
        await hit('member_visit', streak > 1 ? 'streak' : 'back'); // 관리자 통계: 오늘 들른 회원 수 (회원번호 없이 숫자만)
      }
    } catch (e) {
      console.error('visit save failed:', e?.name);
    }
    // 마이페이지용: ?full=1 이면 저장된 회원 정보(가입일·마지막 로그인·횟수)도 함께
    // 회원 기록: 마이페이지(?full=1)용 정보 + 만 14세 이상 확인 여부(age14At — 2026-11-16, 없으면 화면이 한 번 물어봄)
    let profile = null;
    let ageOk = true;
    let nickOk = true;
    let free = false; // 무료 이용 회원 (2026-12-05) — ?full=1 아니어도 알려 줌
    let gone = false; // 관리자가 강제 탈퇴시킨 회원(기록 없음) → 이 브라우저도 로그아웃 (2026-12-04)
    try {
      const rec = await getStore({ name: 'users', consistency: 'strong' }).get(s.sub, { type: 'json' }); // 강하게 읽기 — 막 가입한 회원이 '없음'으로 보여 로그아웃되지 않게
      if (!rec) gone = true;
      if (rec) ageOk = !!rec.age14At;
      if (rec?.needNick) nickOk = false;
      free = !!rec?.freePass;
      if (url.searchParams.get('full') === '1') profile = rec;
    } catch (e) {
      console.error('profile read failed:', e?.name);
    }
    if (gone) return json({ enabled, emailEnabled: mailOn, user: null }, 200, [setCookie(SESSION, '', 0)]);
    return json({
      enabled,
      emailEnabled: mailOn,
      user: { nick: s.nick || '', provider: providerOf(s.sub), ageOk, nickOk, nameSet: !!profile?.nameSet, free, ...(profile ? { joinedAt: profile.joinedAt, lastLoginAt: profile.lastLoginAt, loginCount: profile.loginCount, birth: profile.birth || null, phone: profile.phone ? `${profile.phone.slice(0, 3)}-****-${profile.phone.slice(-4)}` : null, ...(profile.email ? { email: profile.email } : {}) } : {}) },
    });
  }

  // ── 이메일 회원가입: 정보 확인 → 가입 대기 저장 → 인증 메일 ──
  const emailEnabled = Boolean(secret && process.env.RESEND_API_KEY && process.env.MAIL_FROM);
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  const readJson = async () => {
    try {
      return await req.json();
    } catch {
      return null;
    }
  };

  if (path === '/api/auth/email/signup') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (!emailEnabled) return json({ error: '이메일 가입은 준비중이에요. 카카오로 가입해 주세요.' }, 503);
    if (signupLimited(ip)) return json({ error: '요청이 많아요. 10분 뒤 다시 시도해 주세요.' }, 429);
    const body = await readJson();
    const email = String(body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 100) return json({ error: '이메일 주소를 확인해 주세요.', field: 'email' }, 400);
    const pwErr = passwordError(body?.password);
    if (pwErr) return json({ error: pwErr, field: 'password' }, 400);
    if (body?.age14 !== true) return json({ error: '만 14세 이상만 가입할 수 있어요.', field: 'age' }, 400); // 개인정보보호법 제22조의2 (2026-11-16)
    // 2026-12-03 사용자 지시: 닉네임 대신 이름 (한글·영문 2~10자, 겹쳐도 됨 — 카카오 가입과 같음)
    const nick = String(body?.nick || '').replace(/\s+/g, ' ').trim();
    if ([...nick].length < 2 || [...nick].length > 10 || !/^[가-힣a-zA-Z ]+$/u.test(nick)) return json({ error: '이름은 한글이나 영문 2~10자로 적어 주세요.', field: 'nick' }, 400);
    if (await emails().get(emailKey(email))) return json({ error: '이미 가입한 이메일이에요. 로그인해 주세요.', field: 'email' }, 409);
    const token = randomBytes(32).toString('hex');
    await pending().setJSON(token, { email, passHash: hashPassword(body.password), nick, age14: true, exp: Date.now() + 24 * 3600_000 });
    try {
      await sendVerifyMail(email, `${url.origin}/api/auth/email/verify?token=${token}`);
    } catch (e) {
      console.error('verify mail failed:', e?.message);
      await pending().delete(token);
      return json({ error: '인증 메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 502);
    }
    return json({ ok: true });
  }

  // 메일의 '이메일 인증하기' → 가입 완료 + 로그인 → 메인으로
  if (path === '/api/auth/email/verify') {
    const token = url.searchParams.get('token') || '';
    const p = /^[a-f0-9]{64}$/.test(token) ? await pending().get(token, { type: 'json' }) : null;
    if (!p || p.exp < Date.now()) {
      if (p) await pending().delete(token);
      return redirect('/?login=expired');
    }
    await pending().delete(token);
    if (await emails().get(emailKey(p.email))) return redirect('/?login=exists');
    const id = `e_${randomBytes(9).toString('hex')}`;
    const nick = p.nick; // 이름 (겹쳐도 됨)
    const now = new Date().toISOString();
    await users().setJSON(id, { id, provider: 'email', email: p.email, passHash: p.passHash, displayNick: nick, nameSet: true, joinedAt: now, lastLoginAt: now, loginCount: 1, ...(p.age14 ? { age14At: now } : {}) });
    await emails().set(emailKey(p.email), id);
    return redirect('/?login=new&via=email', [sessionCookie(id, nick)]);
  }

  if (path === '/api/auth/email/login') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (!emailEnabled) return json({ error: '이메일 로그인은 준비중이에요. 카카오로 로그인해 주세요.' }, 503);
    if (loginLimited(ip)) return json({ error: '시도가 너무 많아요. 10분 뒤 다시 시도해 주세요.' }, 429);
    const body = await readJson();
    const email = String(body?.email || '').trim().toLowerCase();
    const fail = () => json({ error: '이메일 또는 비밀번호가 맞지 않아요.' }, 401);
    const id = EMAIL_RE.test(email) ? await emails().get(emailKey(email)) : null;
    if (!id) return fail();
    const rec = await users().get(id, { type: 'json' });
    if (!rec || !checkPassword(body?.password, rec.passHash)) return fail();
    rec.lastLoginAt = new Date().toISOString();
    rec.loginCount = (rec.loginCount || 0) + 1;
    await users().setJSON(id, rec);
    const nick = rec.displayNick || '사주천문 회원';
    return json({ ok: true, nick }, 200, [sessionCookie(id, nick, body?.keep !== false)]);
  }

  // 비밀번호 찾기: 가입한 이메일이면 재설정 링크(1시간)를 보냄. 가입 여부는 알려 주지 않음(항상 ok)
  if (path === '/api/auth/email/reset-request') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (!emailEnabled) return json({ error: '비밀번호 찾기는 준비중이에요.' }, 503);
    if (resetLimited(ip)) return json({ error: '요청이 많아요. 10분 뒤 다시 시도해 주세요.' }, 429);
    const body = await readJson();
    const email = String(body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 100) return json({ error: '이메일 주소를 확인해 주세요.', field: 'email' }, 400);
    const id = await emails().get(emailKey(email));
    if (id) {
      const token = randomBytes(32).toString('hex');
      await pending().setJSON(`reset-${token}`, { id, exp: Date.now() + 3600_000 });
      try {
        await sendResetMail(email, `${url.origin}/reset?token=${token}`);
      } catch (e) {
        console.error('reset mail failed:', e?.message);
        await pending().delete(`reset-${token}`);
        return json({ error: '메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 502);
      }
    }
    return json({ ok: true });
  }

  // 새 비밀번호 저장 (POST {token, password}) → 바로 로그인
  if (path === '/api/auth/email/reset') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (!secret) return json({ error: '준비중이에요.' }, 503);
    const body = await readJson();
    const token = String(body?.token || '');
    const p = /^[a-f0-9]{64}$/.test(token) ? await pending().get(`reset-${token}`, { type: 'json' }) : null;
    if (!p || p.exp < Date.now()) {
      if (p) await pending().delete(`reset-${token}`);
      return json({ error: '링크가 만료됐어요. 비밀번호 찾기를 다시 해 주세요.', expired: true }, 400);
    }
    const pwErr = passwordError(body?.password);
    if (pwErr) return json({ error: pwErr, field: 'password' }, 400);
    const rec = await users().get(p.id, { type: 'json' });
    await pending().delete(`reset-${token}`);
    if (!rec) return json({ error: '탈퇴한 계정이에요.', expired: true }, 400);
    rec.passHash = hashPassword(body.password);
    rec.lastLoginAt = new Date().toISOString();
    rec.loginCount = (rec.loginCount || 0) + 1;
    await users().setJSON(p.id, rec);
    const nick = rec.displayNick || '사주천문 회원';
    return json({ ok: true, nick }, 200, [sessionCookie(p.id, nick)]);
  }

  // 비밀번호 변경 (마이페이지, 이메일 회원만): POST {current, password} — 지금 비밀번호를 확인한 뒤 새 비밀번호 저장
  if (path === '/api/auth/email/password') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.' }, 401);
    if (!String(s.sub).startsWith('e_')) return json({ error: '카카오 회원은 비밀번호가 없어요.' }, 400);
    if (loginLimited(ip)) return json({ error: '시도가 너무 많아요. 10분 뒤 다시 시도해 주세요.' }, 429);
    const body = await readJson();
    const rec = await users().get(s.sub, { type: 'json' });
    if (!rec) return json({ error: '탈퇴한 계정이에요.' }, 400);
    if (!checkPassword(body?.current, rec.passHash)) return json({ error: '지금 비밀번호가 맞지 않아요.', field: 'current' }, 400);
    const pwErr = passwordError(body?.password);
    if (pwErr) return json({ error: pwErr, field: 'password' }, 400);
    if (body.password === body.current) return json({ error: '지금 비밀번호와 다른 비밀번호를 정해 주세요.', field: 'password' }, 400);
    rec.passHash = hashPassword(body.password);
    await users().setJSON(s.sub, rec);
    return json({ ok: true });
  }

  // 궁합 초대 (2026-11-13): 회원이 내 정보로 초대 링크(/match/토큰, 7일)를 만들고, 받은 사람이 자기 정보를 넣으면 둘 다 궁합을 봄
  // Blobs 'invites': 't/토큰' = { from, nick, input, createdAt, exp, partner, doneAt } · 'u/회원번호/토큰' = 목록용 표시
  // - POST /api/invite {input} (회원) → { token } / GET /api/invite (회원) → 내가 보낸 초대 목록
  // - GET /api/invite?token= (누구나) → 초대한 사람 닉네임·정보 / POST /api/invite/done {token, partner} (누구나) → 받은 사람 정보 저장
  // - DELETE /api/invite?token= (회원) → 초대 지우기
  if (path === '/api/invite' || path === '/api/invite/done') {
    const store = getStore({ name: 'invites', consistency: 'strong' });
    const token = url.searchParams.get('token') || '';
    const tokenOk = (t) => /^[A-Za-z0-9_-]{16}$/.test(t);
    if (path === '/api/invite/done') {
      if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
      if (signupLimited(ip)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
      const body = await readJson();
      const t = String(body?.token || '');
      const inv = tokenOk(t) ? await store.get(`t/${t}`, { type: 'json' }) : null;
      if (!inv || inv.exp < Date.now()) return json({ error: '만료된 초대 링크예요.', expired: true }, 410);
      let partner;
      try {
        partner = normalizeInput(body?.partner);
      } catch (e) {
        return json({ error: e instanceof SajuInputError ? e.message : '정보를 확인해 주세요.' }, 400);
      }
      if (!inv.partner) {
        inv.partner = partner;
        inv.doneAt = new Date().toISOString();
        await store.setJSON(`t/${t}`, inv);
      }
      return json({ ok: true });
    }
    if (req.method === 'GET' && token) {
      const inv = tokenOk(token) ? await store.get(`t/${token}`, { type: 'json' }) : null;
      if (!inv) return json({ error: '없는 초대 링크예요.' }, 404);
      if (inv.exp < Date.now()) return json({ error: '만료된 초대 링크예요.', expired: true }, 410);
      return json({ nick: inv.nick || '사주천문 회원', input: inv.input, done: !!inv.partner });
    }
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (req.method === 'GET') {
      const { blobs } = await store.list({ prefix: `u/${s.sub}/` });
      const items = (await Promise.all(blobs.map((b) => store.get(`t/${b.key.split('/').pop()}`, { type: 'json' })))).filter(Boolean);
      items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return json({ items: items.map(({ from, ...it }) => it) });
    }
    if (req.method === 'DELETE') {
      if (!tokenOk(token)) return json({ error: '잘못된 요청이에요.' }, 400);
      const inv = await store.get(`t/${token}`, { type: 'json' });
      if (inv && inv.from === s.sub) {
        await store.delete(`t/${token}`);
        await store.delete(`u/${s.sub}/${token}`);
      }
      return json({ ok: true });
    }
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (historyLimited(s.sub)) return json({ error: '요청이 많아요.' }, 429);
    const body = await readJson();
    let input;
    try {
      input = normalizeInput(body?.input);
    } catch {
      return json({ error: '내 정보를 다시 확인해 주세요.' }, 400);
    }
    const t = randomBytes(12).toString('base64url');
    const now = Date.now();
    await store.setJSON(`t/${t}`, { token: t, from: s.sub, nick: s.nick || '', input, createdAt: new Date(now).toISOString(), exp: now + 7 * 86400_000, partner: null, doneAt: null });
    await store.set(`u/${s.sub}/${t}`, '1');
    return json({ ok: true, token: t });
  }

  // 부적 도감 (회원): GET = 계정의 도감 / POST {book, days} = 합친 도감 저장. Blobs 'charms' (키 = 회원번호)
  if (path === '/api/charms') {
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    const store = getStore({ name: 'charms', consistency: 'strong' });
    if (req.method === 'GET') return json((await store.get(s.sub, { type: 'json' })) || { book: {}, days: [] });
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (historyLimited(s.sub)) return json({ error: '요청이 많아요.' }, 429);
    const body = await readJson();
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const book = {};
    for (const [k, v] of Object.entries(body?.book || {})) {
      if (!/^\d{1,2}$/.test(k) || !v || !DAY.test(v.first)) continue;
      book[k] = { first: v.first, last: DAY.test(v.last) ? v.last : v.first, count: Math.min(9999, Math.max(1, Number(v.count) || 1)) };
    }
    const days = (Array.isArray(body?.days) ? body.days : []).filter((d) => DAY.test(d)).slice(-400);
    await store.setJSON(s.sub, { book, days, updatedAt: new Date().toISOString() });
    return json({ ok: true });
  }

  // 풀이 내역: GET(목록, 또는 ?key= 하나) · POST(풀이 조각 저장) · DELETE(?key= 지우기) — 로그인 회원만
  if (path === '/api/history') {
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    const store = historyStore();
    const key = url.searchParams.get('key');
    if (req.method === 'GET') {
      if (key) return json({ item: await store.get(historyId(s.sub, key), { type: 'json' }) });
      const { blobs } = await store.list({ prefix: `${s.sub}/` });
      const items = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })))).filter(Boolean);
      items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      // 목록에는 풀이 글은 빼고 (열 때 ?key= 로 받음)
      return json({ items: items.map(({ parts, ...it }) => ({ ...it, done: Object.keys(parts || {}).length })) });
    }
    if (req.method === 'DELETE') {
      if (!key) return json({ error: '잘못된 요청이에요.' }, 400);
      await store.delete(historyId(s.sub, key));
      return json({ ok: true });
    }
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (historyLimited(s.sub)) return json({ error: '요청이 많아요.' }, 429);
    const body = await readJson();
    const text = String(body?.text || '');
    if (!body?.key || String(body.key).length > 200 || !historyTopicOk(body?.topic) || !HISTORY_PARTS.has(body?.partId) || !text || text.length > 30000) {
      return json({ error: '잘못된 요청이에요.' }, 400);
    }
    let input;
    let partner = null;
    try {
      input = normalizeInput(body.input);
      if (String(body.topic).startsWith('match@')) partner = normalizeInput(body.partner);
    } catch {
      return json({ error: '잘못된 요청이에요.' }, 400);
    }
    const id = historyId(s.sub, body.key);
    const now = new Date().toISOString();
    const cur = (await store.get(id, { type: 'json' })) || { key: String(body.key), input, topic: body.topic, parts: {}, createdAt: now, ...(partner ? { partner } : {}) };
    cur.parts = { ...cur.parts, [body.partId]: text };
    cur.updatedAt = now;
    await store.setJSON(id, cur);
    return json({ ok: true });
  }

  // 문의: POST = 문의 남기기 / GET = 내 문의내역 (로그인 회원만)
  if (path === '/api/inquiry') {
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (req.method === 'GET') {
      const list = await listInquiries(`${s.sub}/`);
      return json({ inquiries: list.map(({ userId, ...q }) => q) });
    }
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (inquiryLimited(s.sub)) return json({ error: '문의가 많아요. 10분 뒤 다시 남겨 주세요.' }, 429);
    const body = await readJson();
    const type = INQUIRY_TYPES[body?.type] ? body.type : null;
    const message = String(body?.message || '').trim();
    const email = String(body?.email || '').trim();
    if (!type) return json({ error: '문의 유형을 골라 주세요.' }, 400);
    if (message.length < 10 || message.length > 2000) return json({ error: '문의 내용은 10자 이상 2000자 이하로 적어 주세요.' }, 400);
    if (email && (!EMAIL_RE.test(email) || email.length > 100)) return json({ error: '이메일 주소를 확인해 주세요.' }, 400);
    const id = `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
    const q = {
      id,
      userId: s.sub,
      nick: s.nick || '',
      type,
      company: type === 'ad' ? String(body?.company || '').trim().slice(0, 60) : '',
      email,
      message,
      page: String(body?.page || '').slice(0, 300),
      createdAt: new Date().toISOString(),
      answer: '',
      answeredAt: null,
    };
    await inquiries().setJSON(`${s.sub}/${id}`, q);
    // 운영자 알림 메일 (Resend). 받는 주소는 Netlify 환경 변수 CONTACT_TO — 없으면 Netlify Forms 알림만
    if (process.env.CONTACT_TO && emailEnabled) {
      try {
        await sendMail(process.env.CONTACT_TO, {
          subject: `[사주천문] 새 문의 · ${INQUIRY_TYPES[type]}`,
          title: '새 문의가 들어왔어요',
          lines: [`보낸 회원: ${esc(q.nick || '-')}`, `유형: ${INQUIRY_TYPES[type]}${q.company ? ` · ${esc(q.company)}` : ''}`, '', esc(message).replace(/\n/g, '<br>')],
          button: '관리자 화면에서 답변하기',
          link: `${url.origin}/admin`,
          ignore: '사주천문 문의 알림이에요.',
        });
      } catch (e) {
        console.error('inquiry notify failed:', e?.message);
      }
    }
    return json({ ok: true, id });
  }

  // 관리자: 문의 답변 저장 (POST {key, answer}) — (예전 문의에 이메일이 있으면 답변 알림 메일)
  if (path === '/api/admin/inquiry') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = await readJson();
    const key = String(body?.key || '');
    if (!/^[\w-]+\/[a-z0-9]+$/.test(key)) return json({ error: '잘못된 문의예요.' }, 400);
    const q = await inquiries().get(key, { type: 'json' });
    if (!q) return json({ error: '없는 문의예요. 회원이 탈퇴했을 수 있어요.' }, 404);
    const answer = String(body?.answer || '').trim().slice(0, 4000);
    const first = !q.answer && answer;
    q.answer = answer;
    q.answeredAt = answer ? new Date().toISOString() : null;
    await inquiries().setJSON(key, q);
    let mailed = false;
    if (first && q.email && emailEnabled) {
      try {
        await sendMail(q.email, {
          subject: '[사주천문] 문의에 답변했어요',
          title: '문의에 답변했어요',
          lines: [`남겨 주신 '${INQUIRY_TYPES[q.type] || '문의'}'에 답변을 달았어요.`, '마이페이지의 내 문의내역에서 확인해 주세요.'],
          button: '답변 확인하기',
          link: `${url.origin}/my/support`,
          ignore: '문의한 적이 없다면 이 메일은 무시해 주세요.',
        });
        mailed = true;
      } catch (e) {
        console.error('answer mail failed:', e?.message);
      }
    }
    return json({ ok: true, answeredAt: q.answeredAt, mailed });
  }

  // 행운의 번호 (2026-11-14): 회원만, 하루 1번 (비회원은 화면에서 로그인 유도 — 사용자 지시).
  // GET = 오늘 뽑은 번호(없거나 비회원이면 null) / POST = 뽑기(이미 뽑았으면 같은 번호)
  // Netlify Blobs 'lucky' — 키 'u/회원번호/날짜(KST)', 값 = { numbers, date, createdAt }. 탈퇴하면 삭제.
  if (path === '/api/lucky') {
    if (req.method !== 'GET' && req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (luckyLimited(ip)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const date = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    if (!s) return req.method === 'GET' ? json({ date, numbers: null, login: true }) : json({ error: '로그인이 필요해요.', login: true }, 401);
    const store = getStore({ name: 'lucky', consistency: 'strong' });
    const key = `u/${s.sub}/${date}`;
    let rec = await store.get(key, { type: 'json' });
    if (req.method === 'GET') return json({ date, numbers: rec?.numbers || null });
    if (rec) return json({ date, numbers: rec.numbers, already: true });
    const pool = new Set();
    while (pool.size < 6) pool.add(randomInt(1, 46));
    rec = { numbers: [...pool].sort((a, b) => a - b), date, createdAt: new Date().toISOString() };
    await store.setJSON(key, rec);
    return json({ date, numbers: rec.numbers, already: false });
  }

  // ── 복채 (충전식 유료, 2026-11-14) ── 2026-11-18 스마트로페이로 바꿈(예전 토스). 화면 /wallet (src/pages/Wallet.jsx)
  // GET  /api/wallet           → { enabled, mode, balance, ledger, packages } (회원)
  // POST /api/pay/order {pkg}  → 주문 만들기 { mode, orderId, fields(스마트로 결제창 tranMgr 값 + EncryptData) } — Blobs 'orders'(키 = 주문번호, 5년 보관)
  // 승인·적립은 netlify/functions/pay-smartro.mjs (/api/pay/smartro/return — 같은 주문은 한 번만)
  // POST /api/wallet/owned {item, input} · /api/wallet/buy {item, input} → 신년운세 월별 상세처럼 사람·해마다 한 번 사는 상품
  // ── 유료 풀이 기록 (2026-11-15) ── GET /api/records → { records } · DELETE /api/records {id} (회원, 마이페이지 '풀이 기록')
  if (path === '/api/records') {
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (historyLimited(s.sub)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    if (req.method === 'GET') return json({ records: await listRecords(s.sub) });
    if (req.method === 'DELETE') {
      const id = String((await readJson())?.id || '');
      if (!/^[a-z0-9_-]{4,60}$/i.test(id)) return json({ error: '잘못된 요청이에요.' }, 400);
      await deleteRecord(s.sub, id);
      return json({ ok: true });
    }
    return json({ error: '잘못된 요청이에요.' }, 405);
  }

  // ── 별마루 천동이 꾸미기 (2026-11-15, 2026-12-02 hanji-renewal: 금전으로 사지 않고 천동이 키우기 단계로 풀림 — Design Ref: §3.5)
  //   GET /api/cosmetics → { owned(키우기 단계로 계산, 저장 안 함), equipped, level } · POST /api/cosmetics/equip {slot, id|null}
  if (path === '/api/cosmetics' || path.startsWith('/api/cosmetics/')) {
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (historyLimited(s.sub)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    if (path === '/api/cosmetics/buy') return json({ error: '꾸미기는 천동이 키우기 단계가 오르면 풀려요.' }, 410);
    const cst = getStore({ name: 'cosmetics', consistency: 'strong' });
    const saved = (await cst.get(s.sub, { type: 'json' }).catch(() => null)) || {};
    const g = (await getStore({ name: 'grow', consistency: 'strong' }).get(s.sub, { type: 'json' }).catch(() => null)) || { xp: 0 };
    const level = levelOf(g.xp || 0).level;
    const ownedIds = cosmeticsAt(level);
    const equipped = Object.fromEntries(Object.entries(saved.equipped || {}).filter(([, id]) => id && ownedIds.includes(id)));
    if (req.method === 'GET') return json({ owned: ownedIds, equipped, level });
    if (req.method !== 'POST' || path !== '/api/cosmetics/equip') return json({ error: '잘못된 요청이에요.' }, 405);
    const body = await readJson();
    const slot = String(body?.slot || '');
    if (!['hat', 'color', 'cushion'].includes(slot)) return json({ error: '잘못된 요청이에요.' }, 400);
    const id = body?.id ? String(body.id) : null;
    if (id && (!ownedIds.includes(id) || cosmeticById(id)?.slot !== slot)) return json({ error: '아직 풀리지 않은 꾸미기예요.' }, 400);
    const next = { equipped: { ...equipped, [slot]: id } };
    await cst.setJSON(s.sub, next);
    return json({ owned: ownedIds, ...next, level });
  }

  // 결제 켜짐 여부 (2026-12-04 스마트로) — 로그인 없이 물을 수 있음. 키가 없거나, 실제 사이트에서 REAL + PAY_LIVE=1 이 아니면 off
  // guest = 비회원 결제 켜짐(GUEST_PAY=1, 2026-12-06 — 지금은 꺼 둠)
  // 아이폰 앱(2026-12-08): 앱에서 온 요청이면 애플 인앱결제 켜짐만 봄(스마트로·비회원 결제는 앱에서 안 씀 — 심사 지침 3.1.1)
  if (path === '/api/pay/config') {
    if (isAppReq(req)) return json({ on: appleOn(), mode: appleOn() ? 'apple' : null, guest: false, apple: true });
    return json({ on: smartroOn(req), mode: smartroOn(req) ? smartroEnv().mode : null, guest: smartroOn(req) && guestPayOn() });
  }
  // 결제 칸 30분 할인 쿠폰 (2026-12-10 사용자 지시) — POST {items: [상품 id]} → { offers: { id: {token, until} } }, 로그인 없이.
  // 결제 칸이 화면에 생길 때마다 새 쿠폰(새 30분). 주문 때 body.offer 로 돌려받아 시간 안이면 출시 기념가(checkout.mjs wonOf)
  if (path === '/api/pay/offer') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    if (offerLimited(ip)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const body = await req.json().catch(() => ({}));
    const items = [...new Set((Array.isArray(body?.items) ? body.items : []).map(String))].filter((id) => productById(id)).slice(0, 5);
    return json({ offers: Object.fromEntries(items.map((id) => [id, issueOffer(id)])), now: Date.now() });
  }
  // 사주 본 기록 — 서버를 거치지 않는 이야기 맛보기(고정 대본)는 화면이 보이면 알려 줌 (2026-12-10). POST {item}
  if (path === '/api/view') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    if (viewLimited(ip)) return json({ ok: false }, 429);
    const body = await req.json().catch(() => ({}));
    const item = String(body?.item || '');
    if (!STORIES_BY_ITEM[item]) return json({ error: '잘못된 요청이에요.' }, 400);
    await logView(req, context, { topic: 'story', item, via: 'story' });
    return json({ ok: true });
  }
  // 비회원 주문 조회 (2026-12-10 사용자 지시) — POST {phone, orderId}
  // 결제할 때 적은 휴대폰 번호 + 주문번호가 맞으면 이 브라우저에 그 비회원 번호 쿠키를 다시 걸어 줌(다른 기기·브라우저에서 산 풀이 되찾기)
  // → { ok, orders[{id, item, kind, goods, won, at, status, until, got, total}] } — 같은 비회원 번호의 30일 안 주문만. 생년월일·풀이 글은 주지 않음
  if (path === '/api/pay/guest-lookup') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (lookupLimited(`ip:${ip}`)) return json({ error: '조회를 너무 많이 했어요. 10분 뒤 다시 시도해 주세요.' }, 429);
    if (!secret) return json({ error: '지금은 조회할 수 없어요.' }, 503);
    const body = await readJson();
    const phone = String(body?.phone || '').replace(/[^0-9]/g, '');
    const orderId = String(body?.orderId || '').trim().replace(/\s+/g, '');
    const oid = /^sc[a-z0-9]{6,40}$/i.test(orderId) ? `SC${orderId.slice(2).toLowerCase()}` : '';
    const nope = () => json({ error: '휴대폰 번호와 주문번호가 맞는 주문을 찾지 못했어요. 다시 확인해 주세요.' }, 404);
    if (!/^01[016789][0-9]{7,8}$/.test(phone) || !oid) return nope();
    const st = ordersStore();
    const o = await st.get(oid, { type: 'json' }).catch(() => null);
    if (!o || !o.guest || !String(o.uid).startsWith('g_') || o.buyerTel !== phone) return nope();
    const keepMs = GUEST_DAYS * 86400e3;
    const paidAt = (x) => Date.parse(x.approvedAt || x.createdAt || 0);
    if (o.status !== 'done' && o.status !== 'mismatch') return json({ error: '결제가 끝나지 않은 주문이에요. 결제가 됐다면 문의해 주세요.' }, 400);
    if (o.refundedAt) return json({ error: '환불된 주문이에요.' }, 400);
    if (Date.now() - paidAt(o) > keepMs) return json({ error: '비회원 주문은 결제일부터 30일 동안만 다시 볼 수 있어요.' }, 400);
    // 같은 비회원 번호의 다른 주문도 함께 (30일 안, 결제 끝난 것)
    const { blobs } = await st.list({ prefix: `u/${o.uid}/` });
    const all = (await Promise.all(blobs.map(async (b) => { const id = b.key.split('/').pop(); return { id, ...((await st.get(id, { type: 'json' }).catch(() => null)) || {}) }; })))
      .filter((x) => x.uid === o.uid && (x.status === 'done' || x.status === 'mismatch') && !x.refundedAt && Date.now() - paidAt(x) <= keepMs)
      .sort((a, b) => paidAt(b) - paidAt(a));
    const list = await Promise.all(all.map(async (x) => {
      let got = 0, total = 0;
      if (x.kind === 'product' && x.pkey) {
        const parts = PAID_PARTS[x.item] || [];
        const v = await purchaseOf(x.pkey);
        total = parts.length;
        got = parts.filter((p) => v?.got?.[p]).length;
      } else if (x.kind === 'tarot') {
        const t = await ticketOf(x.uid, x.id);
        total = 1;
        got = t?.doneAt ? 1 : 0;
      }
      return { id: x.id, item: x.item, kind: x.kind, goods: x.goods, won: x.won, at: x.approvedAt || x.createdAt, until: new Date(paidAt(x) + keepMs).toISOString(), got, total };
    }));
    await hit('guest_lookup', 'ok').catch(() => {});
    return json({ ok: true, orders: list }, 200, [guestCookie(o.uid)]);
  }
  if (path === '/api/wallet' || path.startsWith('/api/pay/') || path.startsWith('/api/wallet/')) {
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    const sm = { ...smartroEnv(), ready: smartroOn(req) }; // 2026-12-04 스마트로 단건결제(신용카드 + 간편결제)
    const payOn = sm.ready;
    // 비회원 (2026-12-06): 산 상품 확인은 비회원 쿠키로, 주문은 비회원 결제가 켜졌을 때(GUEST_PAY=1)만 — 나머지는 로그인
    const gid = s ? null : guestOf(req);
    const guestOk = !s && req.method === 'POST' && (path === '/api/wallet/owned' || (path === '/api/pay/order' && guestPayOn()));
    if (!s && !guestOk) return json({ error: '로그인이 필요해요.', login: true, enabled: payOn }, 401);
    const buyer = s?.sub || gid || '';
    if (historyLimited(buyer || `ip:${ip}`)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const orders = getStore({ name: 'orders', consistency: 'strong' });
    // 결제 연락처 휴대폰 (2026-11-19 사용자 지시: 처음 결제할 때 한 번 문자 인증). 문자 업체 키가 없으면 인증 없이 입력만 받음
    const smsOn = smsEnv().ready;
    const maskTel = (t) => (t ? `${t.slice(0, 3)}-****-${t.slice(-4)}` : null);
    const TEL_RE = /^01[016789][0-9]{7,8}$/;
    // 2026-12-02 hanji-renewal: 충전식 금전을 없앰 → 예전 지갑 주소는 410
    if (path === '/api/wallet' || path === '/api/wallet/buy') return json({ error: '금전 충전은 끝났어요. 이제 풀이마다 바로 결제해요.', gone: true }, 410);
    // GET /api/pay/orders → { enabled, mode, smsOn, phone(가린 번호), orders(내 결제 내역 최근 50), tickets(안 쓴 타로 이용권) }
    if (req.method === 'GET' && path === '/api/pay/orders') {
      const me = (await users().get(s.sub, { type: 'json' }).catch(() => null)) || {};
      if (url.searchParams.get('brief')) return json({ enabled: payOn, mode: sm.mode, smsOn, phone: maskTel(me.phone) }); // 결제 버튼용
      const [list, tickets] = await Promise.all([ordersOf(s.sub), unusedTickets(s.sub)]);
      return json({ enabled: payOn, mode: sm.mode, smsOn, phone: maskTel(me.phone), orders: list, tickets: tickets.map((t) => ({ orderId: t.orderId, item: t.item })) });
    }
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const body = await readJson();
    // POST /api/pay/phone/send {tel} → 인증번호 문자 (3분, 같은 회원 1시간 5번·60초 간격)
    // POST /api/pay/phone/verify {code} → 맞으면 회원 기록 phone 에 저장(탈퇴하면 함께 지워짐)
    if (path === '/api/pay/phone/send' || path === '/api/pay/phone/verify') {
      if (!smsOn) return json({ error: '휴대폰 인증이 아직 준비되지 않았어요.' }, 503);
      const otp = getStore({ name: 'phone-otp', consistency: 'strong' });
      const cur = (await otp.get(s.sub, { type: 'json' }).catch(() => null)) || {};
      const now = Date.now();
      const codeHash = (c) => createHash('sha256').update(`otp:${s.sub}:${c}:${secret}`).digest('base64url');
      if (path === '/api/pay/phone/send') {
        const tel = String(body?.tel || '').replace(/[^0-9]/g, '');
        if (!TEL_RE.test(tel)) return json({ error: '휴대폰 번호를 확인해 주세요.', field: 'tel' }, 400);
        const sends = (cur.sends || []).filter((t) => now - t < 3600e3);
        if (sends.length && now - sends[sends.length - 1] < 60e3) return json({ error: '1분 뒤에 다시 받을 수 있어요.' }, 429);
        if (sends.length >= 5) return json({ error: '인증번호를 너무 많이 받았어요. 1시간 뒤 다시 시도해 주세요.' }, 429);
        const code = String(randomInt(0, 1000000)).padStart(6, '0');
        try {
          await sendSms(tel, `[사주천문] 인증번호 ${code} (3분 안에 입력해 주세요)`);
        } catch (e) {
          console.error('sms send failed:', e?.message, e?.detail);
          // 원인 확인용으로 솔라피 오류 코드를 같이 보여 줌(키·번호 같은 비밀 값은 들어가지 않음)
          return json({ error: `문자를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요. (오류: ${e?.code || 'unknown'}${e?.detail ? ` · ${e.detail}` : ''})` }, 502);
        }
        await otp.setJSON(s.sub, { tel, code: codeHash(code), exp: now + 180e3, tries: 0, sends: [...sends, now] });
        return json({ ok: true });
      }
      const code = String(body?.code || '').replace(/[^0-9]/g, '');
      if (!cur.tel || !cur.code || cur.exp < now) return json({ error: '인증번호가 만료됐어요. 다시 받아 주세요.' }, 400);
      if ((cur.tries || 0) >= 5) return json({ error: '5번 틀려서 인증번호가 막혔어요. 다시 받아 주세요.' }, 429);
      if (codeHash(code) !== cur.code) {
        await otp.setJSON(s.sub, { ...cur, tries: (cur.tries || 0) + 1 });
        return json({ error: '인증번호가 맞지 않아요.', field: 'code' }, 400);
      }
      const rec = (await users().get(s.sub, { type: 'json' }).catch(() => null)) || {};
      await users().setJSON(s.sub, { ...rec, phone: cur.tel, phoneAt: new Date().toISOString() });
      await otp.delete(s.sub).catch(() => {});
      return json({ ok: true, phone: maskTel(cur.tel) });
    }
    // 단건결제 주문 (2026-12-04 스마트로) — {kind: product|tarot, item, input?, returnTo}. 금액·상품명은 서버 상품표(products.js)로만.
    // 결제 수단은 신용카드 + 간편결제만(PayMethod CARD + ShowEasyPay Y). 응답 fields = 스마트로 결제창(tranMgr) 폼 값 + EncryptData
    if (path === '/api/pay/order') {
      if (isAppReq(req)) return json({ error: '앱에서는 앱 결제로만 살 수 있어요.', apple: true }, 400); // 심사 지침 3.1.1 — 앱 안에서 스마트로 결제 없음
      if (!payOn) return json({ error: '결제가 아직 준비되지 않았어요.' }, 503);
      if (!['product', 'tarot'].includes(String(body?.kind || ''))) return json({ error: '지금은 받지 않는 주문이에요.' }, 400);
      // 비회원 결제: 휴대폰 번호(결제창 구매자 연락처·환불 연락용, 인증 없음) + 만 14세 이상 확인. 처음이면 비회원 쿠키를 새로 줌
      let guestTel = '';
      const setCk = [];
      let uid = s?.sub;
      if (!s) {
        guestTel = String(body?.guest?.phone || '').replace(/[^0-9]/g, '');
        if (!TEL_RE.test(guestTel)) return json({ error: '휴대폰 번호를 확인해 주세요.', field: 'phone' }, 400);
        if (body?.guest?.age14 !== true) return json({ error: '만 14세 이상만 결제할 수 있어요.', field: 'age14' }, 400);
        uid = gid;
        if (!uid) {
          const g = newGuest();
          uid = g.id;
          setCk.push(g.cookie);
        }
      }
      const built = await buildOrder(uid, body);
      if (built.error) return json({ error: built.error, ...(built.owned ? { owned: true } : {}) }, built.status || 400);
      const orderId = newOrderId();
      const order = built.order;
      const p = productById(order.item);
      await saveOrder(orderId, { ...order, pg: 'smartro', mode: sm.mode, ...(guestTel ? { guest: true, buyerTel: guestTel } : {}) });
      // 구매자 휴대폰(BuyerTel)은 스마트로 필수 값 — 비회원은 적은 번호, 회원은 인증한 번호, 없으면 매뉴얼이 허용하는 임의 값(01000000000)
      const me = s ? (await users().get(s.sub, { type: 'json' }).catch(() => null)) || {} : {};
      const tel = guestTel || (TEL_RE.test(me.phone || '') ? me.phone : '01000000000');
      const edi = ediDate();
      const amt = String(order.won);
      // 부가세: MID 설정에 따라 다름(매뉴얼 module.do #vat_index·faq.do W055)
      //  - 직접계산 MID: Amt = TaxAmt + VatAmt + TaxFreeAmt, VatAmt = floor(Amt − Amt/1.1)(절사) — 안 보내면 [1614]
      //  - 자동계산 MID: Amt 만 — 세 값을 보내면 [W055](2026-12-17 운영 MID 에서 남)
      //  환경 변수 SMARTRO_VAT = auto | direct, 없으면 REAL = auto(운영 MID), STG = direct(테스트 MID)
      const vatMode = ['auto', 'direct'].includes(String(process.env.SMARTRO_VAT || '').toLowerCase())
        ? String(process.env.SMARTRO_VAT).toLowerCase()
        : sm.mode === 'REAL' ? 'auto' : 'direct';
      const vat = Math.floor(order.won - order.won / 1.1);
      const vatFields = vatMode === 'direct' ? { VatAmt: String(vat), TaxAmt: String(order.won - vat), TaxFreeAmt: '0' } : {};
      return json({
        mode: sm.mode,
        orderId,
        fields: {
          PayMethod: 'CARD',
          GoodsCnt: '1',
          GoodsName: goodsNameOf(`사주천문 ${p?.short || built.goods || ''}`),
          Amt: amt,
          Moid: orderId,
          Mid: sm.mid,
          ReturnUrl: `${url.origin}/api/pay/smartro/return`,
          StopUrl: `${url.origin}/api/pay/smartro/stop`,
          BuyerName: s ? '사주천문 회원' : '사주천문 비회원',
          BuyerTel: tel,
          BuyerEmail: '',
          MallUserId: uid.replace(/[^A-Za-z0-9]/g, '').slice(0, 20),
          ShowEasyPay: 'Y',
          EdiDate: edi,
          EncryptData: encryptData(edi, sm.mid, amt, sm.key),
          ...vatFields,
        },
      }, 200, setCk);
    }
    // POST /api/wallet/owned {item, input} → { owned, won } — 이름은 화면 호환으로 유지 (Design Ref: §4.1)
    if (path === '/api/wallet/owned') {
      const item = String(body?.item || '');
      const p = productById(item);
      if (!p || !PAID_ITEMS[item]) return json({ error: '잘못된 상품이에요.' }, 400);
      if (!buyer) return json({ owned: false, won: p.won });
      let key;
      try {
        key = itemKey(buyer, item, body?.input);
      } catch {
        return json({ error: '생년월일 정보를 다시 확인해 주세요.' }, 400);
      }
      return json({ owned: await owned(key), won: p.won });
    }
    return json({ error: '잘못된 요청이에요.' }, 404);
  }

  // ── 활동 배지 (2026-11-14) ── GET /api/badges (회원): 활동 수를 세서 돌려줌. 기준은 src/lib/badges.js
  if (path === '/api/badges') {
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (historyLimited(s.sub)) return json({ error: '요청이 많아요.' }, 429);
    const count = async (name, prefix) => {
      try {
        return (await getStore({ name, consistency: 'strong' }).list({ prefix })).blobs.length;
      } catch {
        return 0;
      }
    };
    // 2026-12-05: 지금 있는 기능 기준 (src/lib/badges.js). 풀이 기억(history)·유료 풀이 기록(records)의 종류만 봄 — 생년월일·글은 보지 않음
    const visit = (await getStore({ name: 'visits', consistency: 'strong' }).get(s.sub, { type: 'json' }).catch(() => null)) || {};
    const hs = historyStore();
    const { blobs: hb } = await hs.list({ prefix: `${s.sub}/` }).catch(() => ({ blobs: [] }));
    const hTopics = (await Promise.all(hb.map((x) => hs.get(x.key, { type: 'json' }).then((v) => String(v?.topic || '')).catch(() => '')))).filter(Boolean);
    const recs = await listRecords(s.sub, 500).catch(() => []);
    const kinds = recs.map((r) => String(r.kind || ''));
    const base = (t) => t.split('@')[0];
    const BOOK_KINDS = new Set(BOOK_PARTS.map((p) => p.paid));
    const dosaSet = new Set([...hTopics.map(base), ...kinds].map((id) => dosaOfItem(id === 'newyearMonth' ? 'newyear' : id)?.id).filter(Boolean));
    const stats = {
      readings: hTopics.length + recs.length,
      bestStreak: visit.best || 0,
      streak: visit.last === kstDate() || visit.last === kstDate(Date.now() - 86400e3) ? visit.streak || 0 : 0,
      daily: hTopics.filter((t) => /^(today|tomorrow|date)@/.test(t)).length,
      dosas: dosaSet.size,
      books: kinds.filter((k) => BOOK_KINDS.has(k)).length,
      pair: hTopics.filter((t) => t.startsWith('match')).length + kinds.filter((k) => k === 'match').length,
      tarot: Math.max(kinds.filter((k) => k === 'tarot').length, await count('tarot-count', `u/${s.sub}/`)),
      diary: await count('diary', `u/${s.sub}/`),
      reviews: await count('reviews', `u/${s.sub}/`),
    };
    return json({ stats, total: BADGES.length });
  }

  // ── 오늘의 운세 투표 (2026-11-14) ──
  // Blobs 'polls': 키 'v/날짜/선택번호/투표자' (값 없음) → 목록만 세면 결과가 나옴. 투표자 = 회원 'u-회원번호' 또는 비회원 쿠키 'g-무작위'.
  // GET /api/poll → { date, q, options, counts, total, mine } · POST /api/poll {choice} → 같은 모양 (하루 한 번, 바꾸기 없음)
  if (path === '/api/poll') {
    const date = kstDate();
    const poll = pollOf(date);
    const store = getStore({ name: 'polls', consistency: 'strong' });
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    let anon = cookies(req)[VOTER];
    const setAnon = [];
    if (!s && !/^[A-Za-z0-9_-]{22}$/.test(anon || '')) {
      anon = randomBytes(16).toString('base64url');
      setAnon.push(setCookie(VOTER, anon, 400 * 86400));
    }
    const voter = s ? `u-${s.sub}` : `g-${anon}`;
    const tally = async () => {
      const { blobs } = await store.list({ prefix: `v/${date}/` });
      const counts = poll.options.map(() => 0);
      let mine = null;
      for (const b of blobs) {
        const [, , opt, who] = b.key.split('/');
        const i = Number(opt);
        if (counts[i] === undefined) continue;
        counts[i]++;
        if (who === voter) mine = i;
      }
      return { date, q: poll.q, options: poll.options, counts, total: counts.reduce((a, b) => a + b, 0), mine };
    };
    if (req.method === 'GET') return json(await tally(), 200, setAnon);
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    if (pollLimited(ip)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const body = await readJson();
    const choice = Number(body?.choice);
    if (!Number.isInteger(choice) || choice < 0 || choice >= poll.options.length) return json({ error: '잘못된 선택이에요.' }, 400);
    const now = await tally();
    if (now.mine === null) await store.set(`v/${date}/${choice}/${voter}`, '1');
    return json(await tally(), 200, setAnon);
  }

  // ── 소원빌기 (2026-11-14) ──
  // Netlify Blobs 'wishes': 'w/<id>' = { id, uid, text, cat, pub, createdAt, cheers, reports, hidden, done, doneAt }
  //   id = (9999999999999 - 시각) 36진수 + 무작위 → 키 순서 = 최신순. 'u/<회원번호>/<id>' = 내 소원 색인, 'c/<id>/<회원번호>' = 응원, 'r/<id>/<회원번호>' = 신고.
  // 목록: GET /api/wish?sort=new|hot&cat= (공개·숨김 아닌 것, 최대 120개) · 내 소원: GET /api/wish?mine=1
  // 쓰기: POST /api/wish {text, cat, pub} (회원, 하루 3개) · POST /api/wish/cheer {id} (회원, 소원마다 1번, 내 소원도 가능)
  //       POST /api/wish/done {id, done} · POST /api/wish/report {id} · DELETE /api/wish?id= (본인)
  // ── 풀이 후기 (2026-12-02) — 풀이 책을 실제로 받은 회원만, 풀이마다 한 개(다시 쓰면 바뀜) ──
  // Blobs 'reviews': 'v/<id>' = { id, uid, item, stars, text, nick, createdAt, hidden }, 'u/<회원번호>/<item>' = id
  // GET /api/review?item=&limit= (공개) · GET /api/review?mine=1 · POST /api/review {item, stars, text} · DELETE /api/review?item=
  // 관리자: POST /api/admin/reviews {} 목록 · {id, hidden} 숨기기/보이기
  if (path === '/api/review' || path === '/api/admin/reviews') {
    const rv = getStore({ name: 'reviews', consistency: 'strong' });
    const loadAll = async () => {
      const { blobs } = await rv.list({ prefix: 'v/' });
      const keys = blobs.map((b) => b.key).sort().slice(0, 300); // id 가 시간 역순이라 키 순 = 최신순
      return (await Promise.all(keys.map((k) => rv.get(k, { type: 'json' }).catch(() => null)))).filter(Boolean);
    };
    const out = (r) => ({ id: r.id, item: r.item, stars: r.stars, text: r.text, nick: maskNick(r.nick), createdAt: r.createdAt });
    if (path === '/api/admin/reviews') {
      if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
      const bad = adminAuth(req, ip);
      if (bad) return json({ error: bad.error }, bad.status);
      const body = await readJson();
      if (body?.id) {
        const r = await rv.get(`v/${String(body.id).replace(/[^a-z0-9-]/g, '')}`, { type: 'json' }).catch(() => null);
        if (!r) return json({ error: '후기를 찾지 못했어요.' }, 404);
        r.hidden = body.hidden !== false;
        await rv.setJSON(`v/${r.id}`, r);
      }
      return json({ reviews: (await loadAll()).map((r) => ({ ...out(r), fullNick: r.nick, uid: r.uid, hidden: !!r.hidden })) });
    }
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    if (req.method === 'GET') {
      if (url.searchParams.get('mine')) {
        if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
        const { blobs } = await rv.list({ prefix: `u/${s.sub}/` });
        const mine = await Promise.all(blobs.map(async (b) => rv.get(`v/${await rv.get(b.key)}`, { type: 'json' }).catch(() => null)));
        return json({ reviews: mine.filter(Boolean).map(out) });
      }
      const item = url.searchParams.get('item');
      const limit = Math.min(40, Math.max(1, Number(url.searchParams.get('limit')) || 20));
      const shown = (await loadAll()).filter((r) => !r.hidden && (!item || r.item === item));
      const avg = shown.length ? Math.round((shown.reduce((a, r) => a + r.stars, 0) / shown.length) * 10) / 10 : null;
      return new Response(JSON.stringify({ count: shown.length, avg, reviews: shown.slice(0, limit).map(out) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'netlify-cdn-cache-control': 'public, s-maxage=60' } });
    }
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (wishLimited(s.sub) || wishLimited(ip)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const body = req.method === 'POST' ? await readJson() : null;
    const item = req.method === 'DELETE' ? url.searchParams.get('item') : body?.item;
    if (!STORIES_BY_ITEM[item]) return json({ error: '어느 풀이의 후기인지 알 수 없어요.' }, 400);
    const idx = `u/${s.sub}/${item}`;
    const prevId = await rv.get(idx);
    if (req.method === 'DELETE') {
      if (prevId) await Promise.all([rv.delete(`v/${prevId}`), rv.delete(idx)]);
      return json({ ok: true });
    }
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const stars = Number(body?.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return json({ error: '별점을 골라 주세요.' }, 400);
    const text = String(body?.text || '').trim();
    const problem = reviewProblem(text);
    if (problem) return json({ error: problem }, 400);
    // 풀이 책을 실제로 받은 사람만 (풀이 기록에 그 종류가 있어야 함)
    const recs = await listRecords(s.sub, 200).catch(() => []);
    if (!recs.some((r) => r.kind === item)) return json({ error: '풀이 책을 받은 뒤에 후기를 남길 수 있어요.' }, 403);
    const user = await users().get(s.sub, { type: 'json' }).catch(() => null);
    const id = prevId || `${(9e15 - Date.now()).toString(36)}-${randomBytes(3).toString('hex')}`;
    const prev = prevId ? await rv.get(`v/${prevId}`, { type: 'json' }).catch(() => null) : null;
    const r = { id, uid: s.sub, item, stars, text, nick: user?.displayNick || '회원', createdAt: prev?.createdAt || new Date().toISOString(), ...(prev ? { editedAt: new Date().toISOString() } : {}), hidden: !!prev?.hidden };
    await rv.setJSON(`v/${id}`, r);
    await rv.set(idx, id);
    return json({ ok: true, review: out(r) });
  }

  if (path === '/api/wish' || path.startsWith('/api/wish/')) {
    const ws = getStore({ name: 'wishes', consistency: 'strong' });
    const s = secret ? verify(cookies(req)[SESSION], secret) : null;
    const kstDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
    const pub = (w) => ({ id: w.id, text: w.text, cat: w.cat, createdAt: w.createdAt, cheers: w.cheers || 0, offer: Math.round(wishWon(w) / 100), won: wishWon(w), big: !!w.big || wishWon(w) >= 1000, done: !!w.done, mine: !!s && w.uid === s.sub });
    const loadAll = async () => {
      const { blobs } = await ws.list({ prefix: 'w/' });
      const keys = blobs.map((b) => b.key).sort().slice(0, 400); // id 가 시간 역순이라 키 순 = 최신순
      return (await Promise.all(keys.map((k) => ws.get(k, { type: 'json' }))))
        .filter(Boolean)
        .sort((x, y) => y.createdAt.localeCompare(x.createdAt));
    };
    if (req.method === 'GET' && path === '/api/wish') {
      const all = await loadAll();
      const today = kstDay();
      const stats = { total: all.length, today: all.filter((w) => kstDay(Date.parse(w.createdAt)) === today).length };
      // 이번 주 응원 많이 받은 소원 TOP 5 (2026-11-14 리텐션 기획안 2번)
      const k = new Date(Date.now() + 9 * 3600e3);
      const monday = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - ((k.getUTCDay() + 6) % 7)) - 9 * 3600e3);
      const weekStart = monday.toISOString();
      const weekEnd = new Date(monday.getTime() + 7 * 86400e3 - 1000).toISOString();
      const hot = all.filter((w) => w.pub && !w.hidden && w.createdAt >= weekStart && (w.cheers || 0) > 0).sort((a, b) => b.cheers - a.cheers || a.createdAt.localeCompare(b.createdAt));
      const top = hot.length >= 3 ? hot.slice(0, 5) : [];
      const week = { start: kstDay(Date.parse(weekStart)), end: kstDay(Date.parse(weekEnd)) };
      if (url.searchParams.get('mine')) {
        if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
        const rankOf = Object.fromEntries(top.map((w, i) => [w.id, i + 1]));
        const own = all.filter((w) => w.uid === s.sub);
        const myCheer = new Set((await Promise.all(own.map(async (w) => ((await ws.get(`c/${w.id}/${s.sub}`)) ? w.id : null)))).filter(Boolean));
        const mine = own.map((w) => ({ ...pub(w), pub: w.pub, doneAt: w.doneAt || null, hidden: !!w.hidden, weekRank: rankOf[w.id] || null, cheered: myCheer.has(w.id) }));
        const left = Math.max(0, WISH_DAILY - mine.filter((w) => kstDay(Date.parse(w.createdAt)) === today).length);
        return json({ stats, wishes: mine, left });
      }
      const cat = url.searchParams.get('cat');
      let list = all.filter((w) => w.pub && !w.hidden && (!cat || w.cat === cat));
      if (url.searchParams.get('sort') === 'hot') list = list.sort((a, b) => (b.cheers || 0) - (a.cheers || 0) || b.createdAt.localeCompare(a.createdAt));
      if (url.searchParams.get('sort') === 'offer') list = list.sort((a, b) => wishWon(b) - wishWon(a) || b.createdAt.localeCompare(a.createdAt)); // 복채순
      // 내가 응원한 소원 표시
      const ids = list.slice(0, 120).map((w) => w.id);
      const cheered = s ? new Set((await Promise.all(ids.map(async (id) => ((await ws.get(`c/${id}/${s.sub}`)) ? id : null)))).filter(Boolean)) : new Set();
      // 맨 위 강조 3개 (2026-11-15 사용자 지시): 금전 많이 넣은 순, 금전이 없으면 최신순 — 종류 거르기와 상관없이 전체에서
      const pinned = all.filter((w) => w.pub && !w.hidden).sort((a, b) => wishWon(b) - wishWon(a) || b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
      const pinCheer = s ? new Set((await Promise.all(pinned.map(async (w) => ((await ws.get(`c/${w.id}/${s.sub}`)) ? w.id : null)))).filter(Boolean)) : new Set();
      return json({ stats, week, pinned: pinned.map((w) => ({ ...pub(w), cheered: pinCheer.has(w.id) })), top: top.map((w) => ({ ...pub(w), cheered: cheered.has(w.id) })), wishes: list.slice(0, 120).map((w) => ({ ...pub(w), cheered: cheered.has(w.id) })) });
    }
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    if (wishLimited(s.sub) || wishLimited(ip)) return json({ error: '요청이 많아요. 잠시 뒤 다시 시도해 주세요.' }, 429);
    const body = req.method === 'DELETE' ? null : await readJson();
    const getWish = async (id) => (/^[a-z0-9]{6,20}$/.test(String(id || '')) ? ws.get(`w/${id}`, { type: 'json' }) : null);

    if (req.method === 'POST' && path === '/api/wish') {
      // 무료 소원 (정성을 넣는 소원·큰 등불은 /api/pay/order kind wish|lantern 로 결제 뒤 만들어짐 — 2026-12-02 hanji-renewal)
      if (Number(body?.offer || 0) > 0 || Number(body?.won || 0) > 0) return json({ error: '정성을 넣는 소원은 결제로 띄워요.', pay: true }, 400);
      const c = cleanDraft({ text: body?.text, cat: body?.cat, pub: body?.pub });
      if (c.error) return json({ error: c.error }, 400);
      if (!wishCat(body?.cat)) return json({ error: '소원의 종류를 골라 주세요.' }, 400);
      if ((await wishesToday(s.sub)) >= WISH_DAILY) return json({ error: `소원은 하루에 ${WISH_DAILY}개까지 빌 수 있어요. 내일 다시 띄워 주세요.` }, 429);
      const w = await createWish(s.sub, newWishId(), c.draft);
      return json({ ok: true, wish: { ...pub(w), pub: w.pub } });
    }
    // 결제로 띄운 소원 찾기 (돌아왔을 때 도착 연출) — GET 은 위에서 처리하므로 POST {orderId}
    if (req.method === 'POST' && path === '/api/wish/paid') {
      const orderId = String(body?.orderId || '');
      if (!/^SC[a-z0-9]{6,40}$/.test(orderId)) return json({ error: '잘못된 요청이에요.' }, 400);
      const o = await ordersStore().get(orderId, { type: 'json' }).catch(() => null);
      if (!o || o.uid !== s.sub || !o.wishId) return json({ error: '주문을 찾지 못했어요.' }, 404);
      const w = await ws.get(`w/${o.wishId}`, { type: 'json' }).catch(() => null);
      return json({ status: o.status, wish: w ? { ...pub(w), pub: w.pub } : null, kind: o.kind });
    }
    if (req.method === 'POST' && path === '/api/wish/cheer') {
      const w = await getWish(body?.id);
      // 내 소원도 응원할 수 있음 (2026-11-15 사용자 지시) — 나만 보기 소원은 주인만
      if (!w || w.hidden || (!w.pub && w.uid !== s.sub)) return json({ error: '소원을 찾지 못했어요.' }, 404);
      if (await ws.get(`c/${w.id}/${s.sub}`)) return json({ ok: true, cheers: w.cheers || 0, already: true });
      await ws.set(`c/${w.id}/${s.sub}`, '1');
      await ws.set(`g/${s.sub}/${w.id}`, '1'); // 내가 응원한 소원 (활동 배지 셈)
      w.cheers = (w.cheers || 0) + 1;
      await ws.setJSON(`w/${w.id}`, w);
      return json({ ok: true, cheers: w.cheers });
    }
    if (req.method === 'POST' && path === '/api/wish/report') {
      const w = await getWish(body?.id);
      if (!w) return json({ error: '소원을 찾지 못했어요.' }, 404);
      if (w.uid === s.sub) return json({ error: '내 소원은 신고할 수 없어요.' }, 400);
      if (!(await ws.get(`r/${w.id}/${s.sub}`))) {
        await ws.set(`r/${w.id}/${s.sub}`, '1');
        w.reports = (w.reports || 0) + 1;
        if (w.reports >= WISH_HIDE_REPORTS) w.hidden = true;
        await ws.setJSON(`w/${w.id}`, w);
      }
      return json({ ok: true });
    }
    if (req.method === 'POST' && path === '/api/wish/done') {
      const w = await getWish(body?.id);
      if (!w || w.uid !== s.sub) return json({ error: '내 소원만 바꿀 수 있어요.' }, 403);
      w.done = body?.done !== false;
      w.doneAt = w.done ? new Date().toISOString() : null;
      await ws.setJSON(`w/${w.id}`, w);
      return json({ ok: true, done: w.done, doneAt: w.doneAt });
    }
    if (req.method === 'DELETE' && path === '/api/wish') {
      const w = await getWish(url.searchParams.get('id'));
      if (!w || w.uid !== s.sub) return json({ error: '내 소원만 지울 수 있어요.' }, 403);
      await ws.delete(`w/${w.id}`);
      await ws.delete(`u/${s.sub}/${w.id}`);
      return json({ ok: true });
    }
    return json({ error: '잘못된 요청이에요.' }, 405);
  }

  if (path === '/api/auth/logout') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    return json({ ok: true }, 200, [setCookie(SESSION, '', 0)]);
  }

  // 사이트 닉네임 변경 (POST {nick}) → 계정에 저장 + 로그인 쿠키도 새 닉네임으로 다시 발급
  // 입력칸에 회색으로 보여 줄, 아무도 안 쓰는 랜덤 닉네임
  if (path === '/api/auth/nickname/suggest') {
    return json({ nick: await freeRandomNick() });
  }

  // 만 14세 이상 확인 (2026-11-16): 카카오로 처음 가입했거나 예전 회원은 화면에서 한 번 확인 → 회원 기록에 시각만 남김
  if (path === '/api/auth/age') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.', login: true }, 401);
    const store = users();
    const rec = (await store.get(s.sub, { type: 'json' })) || { id: s.sub, nick: s.nick || '', joinedAt: new Date().toISOString(), loginCount: 1 };
    if (!rec.age14At) await store.setJSON(s.sub, { ...rec, age14At: new Date().toISOString() });
    return json({ ok: true });
  }

  // 가입 경로 (2026-12-04 회원 경로 추적) — 막 가입한 회원의 브라우저가 처음 들어온 경로 종류(naver·share-kakao 등)·가입한 화면 종류만. 가입 1시간 안 한 번
  if (path === '/api/auth/src') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ ok: false }, 401);
    const body = await req.json().catch(() => null);
    const clean = (v) => String(v || '').replace(/[^0-9A-Za-z_:-]/g, '').slice(0, 64);
    const store = users();
    const rec = await store.get(s.sub, { type: 'json' }).catch(() => null);
    if (rec && !rec.joinSrc && Date.now() - Date.parse(rec.joinedAt || 0) < 3600e3) await store.setJSON(s.sub, { ...rec, joinSrc: clean(body?.src) || 'unknown', joinFrom: clean(body?.from) });
    return json({ ok: true });
  }

  // 이름 (2026-12-03 사용자 지시 — 카카오 가입 때 닉네임 대신 이름을 받음. 겹쳐도 됨 → 닉네임 주인 목록에서 빼 둠)
  if (path === '/api/auth/name') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.' }, 401);
    const body = await req.json().catch(() => null);
    const n = String(body?.name || '').replace(/\s+/g, ' ').trim();
    if ([...n].length < 2 || [...n].length > 10 || !/^[가-힣a-zA-Z ]+$/u.test(n)) return json({ error: '이름은 한글이나 영문 2~10자로 적어 주세요.', field: 'name' }, 400);
    const rec = (await users().get(s.sub, { type: 'json' }).catch(() => null)) || null;
    if (!rec) return json({ error: '회원 정보를 찾지 못했어요.' }, 404);
    if (rec.displayNick && !rec.nameSet) {
      const owner = await nicknames().get(nickKey(rec.displayNick)).catch(() => null);
      if (owner === s.sub) await nicknames().delete(nickKey(rec.displayNick)).catch(() => {});
    }
    rec.displayNick = n;
    rec.nameSet = true;
    delete rec.needNick;
    await users().setJSON(s.sub, rec);
    return json({ ok: true, nick: n }, 200, [sessionCookie(s.sub, n, s.keep !== false)]);
  }
  if (path === '/api/auth/nickname') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.' }, 401);
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: '잘못된 요청이에요.' }, 400);
    }
    const c = cleanNick(body?.nick);
    if (c.error) return json({ error: c.error }, 400);
    const store = users();
    const rec = (await store.get(s.sub, { type: 'json' })) || { id: s.sub, nick: s.nick || '', joinedAt: new Date().toISOString(), loginCount: 1 };
    // 중복 금지: 다른 사람이 쓰는 닉네임이면 거절 (띄어쓰기·대소문자만 다른 것도 같은 이름으로 봄)
    if (!(await claimNick(s.sub, c.nick, rec.displayNick))) return json({ error: '이미 사용 중인 닉네임이에요.', field: 'nick' }, 409);
    rec.displayNick = c.nick;
    delete rec.needNick; // 카카오 첫 가입 닉네임 정하기 끝
    await store.setJSON(s.sub, rec);
    return json({ ok: true, nick: c.nick }, 200, [sessionCookie(s.sub, c.nick, s.keep !== false)]);
  }

  // 내 사주 정보(생년월일시·성별·태어난 곳)를 계정에 저장(POST {input}) / 삭제(DELETE) — 마이페이지
  if (path === '/api/auth/birth') {
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인이 필요해요.' }, 401);
    const store = users();
    const rec = (await store.get(s.sub, { type: 'json' })) || { id: s.sub, nick: s.nick || '', joinedAt: new Date().toISOString(), loginCount: 1 };
    if (req.method === 'DELETE') {
      delete rec.birth;
      await store.setJSON(s.sub, rec);
      return json({ ok: true });
    }
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: '잘못된 요청이에요.' }, 400);
    }
    const i = body?.input || {};
    // 화면 입력값 그대로(문자열) 필요한 칸만 저장. 계산이 되는지로 검사
    const birth = {
      calendar: i.calendar === 'lunar' ? 'lunar' : 'solar',
      leap: i.leap === true,
      year: String(i.year ?? ''),
      month: String(i.month ?? ''),
      day: String(i.day ?? ''),
      timeKnown: i.timeKnown !== false,
      hour: i.timeKnown === false ? '' : String(i.hour ?? ''),
      minute: i.timeKnown === false ? '' : String(i.minute ?? '0'),
      gender: i.gender === 'female' ? 'female' : i.gender === 'male' ? 'male' : '',
      city: String(i.city || 'seoul').slice(0, 20),
    };
    try {
      computeSaju(birth);
    } catch (e) {
      return json({ error: e instanceof SajuInputError ? e.message : '입력값을 다시 확인해 주세요.' }, 400);
    }
    rec.birth = { ...birth, savedAt: new Date().toISOString() };
    await store.setJSON(s.sub, rec);
    return json({ ok: true, birth: rec.birth });
  }

  if (path === '/api/auth/delete') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const s = verify(cookies(req)[SESSION], secret);
    if (!s) return json({ error: '로그인 정보가 없어요.' }, 401);
    try {
      await purgeUser(s.sub);
    } catch (e) {
      console.error('user delete failed:', e?.name);
      return json({ error: '탈퇴하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 500);
    }
    return json({ ok: true }, 200, [setCookie(SESSION, '', 0)]);
  }

  if (path === '/api/admin/users') {
    const admin = process.env.ADMIN_PASSWORD;
    const given = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!admin) return json({ error: '관리자 비밀번호가 설정되지 않았어요.' }, 503);
    const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    if (adminLimited(ip)) return json({ error: '시도가 너무 많아요. 10분 뒤 다시 해 주세요.' }, 429);
    if (!sameSecret(given, admin)) return json({ error: '비밀번호가 맞지 않아요.' }, 401);
    const store = users();
    const { blobs } = await store.list();
    const list = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' }))))
      .filter(Boolean)
      .map(({ passHash, phone, birth, ...u }) => ({ ...u, birthSet: Boolean(birth), phone: phone ? `${phone.slice(0, 3)}-****-${phone.slice(-4)}` : undefined })); // 비밀번호 해시·생년월일은 내보내지 않음, 휴대폰은 가려서
    // 몇 번째 회원인지: 가입일 순 1, 2, 3… (탈퇴한 회원은 목록에 없어서 빠진 채로 다시 매김)
    list.sort((a, b) => String(a.joinedAt).localeCompare(String(b.joinedAt)));
    list.forEach((u, i) => (u.no = i + 1));
    list.sort((a, b) => String(b.lastLoginAt).localeCompare(String(a.lastLoginAt)));
    // 회원별 결제 합계·본 풀이 수 (2026-12-08 사용자 지시 — 관리자 회원 통계)
    const per = await memberTotals().catch(() => ({}));
    for (const u of list) Object.assign(u, per[u.id] || { paidWon: 0, paidN: 0, refundN: 0, views: 0 });
    // 문의 목록도 함께 (관리자 화면의 '문의' 탭). key 로 답변을 저장함
    const inqs = (await listInquiries()).map((q) => ({ ...q, key: `${q.userId}/${q.id}` }));
    // 오늘(KST) 뽑은 행운의 번호 (관리자 '행운의 번호' 탭 — 초기화할 수 있음)
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const lk = getStore({ name: 'lucky', consistency: 'strong' });
    const { blobs: lkb } = await lk.list({ prefix: 'u/' });
    const nickOf = Object.fromEntries(list.map((u) => [u.id, u.displayNick || u.nick]));
    const lucky = (await Promise.all(lkb.filter((b) => b.key.endsWith(`/${today}`)).map(async (b) => ({ userId: b.key.split('/')[1], ...(await lk.get(b.key, { type: 'json' })) }))))
      .map((x) => ({ ...x, nick: nickOf[x.userId] || '-' }))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return json({ total: list.length, users: list, inquiries: inqs, lucky, luckyDate: today });
  }

  // 관리자: 주문 (2026-12-02 hanji-renewal — 예전 금전 탭·지급·회수 대신). Design Ref: §5.4 관리자
  //   POST /api/admin/orders {status?, days?} → { orders[{id, at, uid, nick, kind, goods, won, status, tid, method}] } (최근 순, 최대 300)
  //   POST /api/admin/orders/refund {orderId, won?} → 주문에 '환불됨' 표시 + 산 상품 거둠(실제 결제 취소는 스마트로 가맹점 관리자에서)
  // ── 관리자 대시보드·회원 관리 (2026-12-04 사용자 지시) ──
  //   POST /api/admin/stats {days} → 날짜별 행동 숫자(netlify/lib/stats.mjs)·풀이·토큰 + 회원·주문·문의·후기 요약
  //   POST /api/admin/user {userId} → 회원 상세(생년월일·휴대폰 원문 없이 등록 여부만) + 그 회원의 풀이 기록·주문·문의·후기 수
  //   POST /api/admin/user-delete {userId} → 강제 탈퇴(본인 탈퇴와 같은 purgeUser)
  if (path === '/api/admin/stats' || path === '/api/admin/user' || path === '/api/admin/user-delete') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = (await readJson()) || {};
    const ust = getStore({ name: 'users', consistency: 'strong' });
    if (path === '/api/admin/user' || path === '/api/admin/user-delete') {
      const uid = String(body.userId || '');
      const rec = /^[\w-]{1,80}$/.test(uid) ? await ust.get(uid, { type: 'json' }).catch(() => null) : null;
      if (!rec) return json({ error: '회원을 찾지 못했어요.' }, 404);
      if (path === '/api/admin/user-delete') {
        try {
          await purgeUser(uid);
        } catch (e) {
          console.error('admin purge failed:', e?.name);
          return json({ error: '지우지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 500);
        }
        return json({ ok: true });
      }
      const countOf = async (store, prefix) => ((await store.list({ prefix }).catch(() => ({ blobs: [] }))).blobs || []).length;
      const [recs, ords, inqN, revN, hisN] = await Promise.all([
        listRecords(uid, 200).catch(() => []),
        ordersOf(uid, 200).catch(() => []),
        countOf(inquiries(), `${uid}/`),
        countOf(getStore({ name: 'reviews', consistency: 'strong' }), `u/${uid}/`),
        countOf(historyStore(), `${uid}/`),
      ]);
      const { passHash, phone, birth, ...safe } = rec;
      // 본 풀이(풀이 기억 history — 회원이 받은 풀이마다 한 건, 주제·풀이에 넣은 사람 정보) (2026-12-08 사용자 지시: 생년월일까지 보이기, 휴대폰은 가림)
      const hs = historyStore();
      const { blobs: hb } = await hs.list({ prefix: `${uid}/` }).catch(() => ({ blobs: [] }));
      const views = (await Promise.all(hb.map((b) => hs.get(b.key, { type: 'json' }).catch(() => null))))
        .filter(Boolean)
        .map((h) => ({
          kind: String(h.topic || '').split('@')[0],
          at: h.updatedAt || h.createdAt,
          who: personText(h.input),
          partner: h.partner ? personText(h.partner) : null,
          parts: Object.keys(h.parts || {}).length,
        }))
        .sort((a, b) => String(b.at).localeCompare(String(a.at)));
      const byKind = {};
      for (const v of views) byKind[v.kind] = (byKind[v.kind] || 0) + 1;
      const paidKinds = {};
      for (const r of recs) paidKinds[r.kind] = (paidKinds[r.kind] || 0) + 1;
      for (const [k, n] of Object.entries(paidKinds)) byKind[k] = Math.max(byKind[k] || 0, n); // 유료 기록만 있는 종류도 (기억과 기록이 겹치면 큰 쪽)
      const done = ords.filter((o) => o.status === 'done');
      return json({
        user: { ...safe, id: uid, phone: phone ? `${phone.slice(0, 3)}-****-${phone.slice(-4)}` : null, birthSet: Boolean(birth), birthText: birth ? personText(birth) : null },
        records: recs.map((r) => ({ id: r.id, kind: r.kind, who: r.who, at: r.at, parts: Object.keys(r.parts || {}).length })),
        orders: ords,
        views: views.slice(0, 100),
        byKind,
        money: {
          paidWon: done.reduce((n, o) => n + (o.won || 0), 0),
          refundWon: ords.filter((o) => o.status === 'refunded').reduce((n, o) => n + (o.won || 0), 0),
          firstPaidAt: done.length ? done[done.length - 1].at : null,
          lastPaidAt: done.length ? done[0].at : null,
        },
        counts: { records: recs.length, orders: ords.length, paid: done.length, inquiries: inqN, reviews: revN, history: hisN },
      });
    }
    // 대시보드
    const days = Math.min(Math.max(Number(body.days) || 14, 1), 60);
    const dayList = Array.from({ length: days }, (_, i) => kstDay(Date.now() - i * 86400e3));
    const daily = await Promise.all(dayList.map(async (d) => ({ day: d, ...(await dayStats(d)) })));
    const { blobs: ub } = await ust.list();
    const all = (await Promise.all(ub.map((b) => ust.get(b.key, { type: 'json' }).catch(() => null)))).filter(Boolean);
    const kOf = (iso) => (iso ? kstDay(Date.parse(iso)) : '');
    const members = {
      total: all.length,
      kakao: all.filter((u) => u.provider !== 'email' && u.provider !== 'apple').length,
      apple: all.filter((u) => u.provider === 'apple').length,
      email: all.filter((u) => u.provider === 'email').length,
      test: all.filter((u) => u.test).length,
      phone: all.filter((u) => u.phone).length,
      birth: all.filter((u) => u.birth).length,
      joined: Object.fromEntries(dayList.map((d) => [d, all.filter((u) => kOf(u.joinedAt) === d).length])),
      active7: all.filter((u) => u.lastLoginAt && Date.now() - Date.parse(u.lastLoginAt) < 7 * 86400e3).length,
    };
    const ost = ordersStore();
    const { blobs: ob } = await ost.list();
    // 대시보드 결제 숫자는 STATS_PAY_FROM 뒤 주문만 (2026-12-19 사용자 지시 — 그 전은 운영자 시험 결제). 주문 원본은 5년 보관이라 지우지 않음
    const ords = (await Promise.all(ob.map((b) => b.key).filter((k) => k.startsWith('SC')).map((id) => ost.get(id, { type: 'json' }).catch(() => null)))).filter((o) => o && Date.parse(o.approvedAt || o.createdAt || 0) >= STATS_PAY_FROM);
    const paid = ords.filter((o) => o.status === 'done' && !o.refundedAt);
    const orders = {
      paid: paid.length,
      won: paid.reduce((n, o) => n + (o.won || 0), 0),
      refunded: ords.filter((o) => o.refundedAt).length,
      byDay: Object.fromEntries(dayList.map((d) => { const x = paid.filter((o) => kOf(o.approvedAt || o.createdAt) === d); return [d, { n: x.length, won: x.reduce((n, o) => n + (o.won || 0), 0) }]; })),
      byItem: paid.reduce((m, o) => { const k = o.item || o.kind || '기타'; m[k] = { n: (m[k]?.n || 0) + 1, won: (m[k]?.won || 0) + (o.won || 0) }; return m; }, {}),
    };
    const inqs = await listInquiries().catch(() => []);
    const rv = await getStore({ name: 'reviews', consistency: 'strong' }).list({ prefix: 'v/' }).catch(() => ({ blobs: [] }));
    return json({ today: dayList[0], days: daily, members, orders: { ...orders, from: new Date(STATS_PAY_FROM).toISOString() }, inquiries: { total: inqs.length, waiting: inqs.filter((q) => !q.answer).length }, reviews: (rv.blobs || []).length });
  }

  if (path === '/api/admin/credit' || path.startsWith('/api/admin/wallet')) return json({ error: '금전 기능은 없어졌어요. 주문 탭을 써 주세요.' }, 410);
  // 관리자: 사주 본 기록 (2026-12-10) — POST {days ≤ 90} → { views[{at, who, uid?, name?, vid, topic, item, paid, via}] }
  if (path === '/api/admin/views') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = await readJson();
    const days = Math.min(VIEW_DAYS, Math.max(1, Number(body?.days) || 7));
    const views = await listViews(days, 3000);
    const ids = [...new Set(views.filter((v) => v.who === 'member').map((v) => v.uid))];
    const recs = await Promise.all(ids.map((id) => users().get(id, { type: 'json' }).catch(() => null)));
    const names = Object.fromEntries(ids.map((id, i) => [id, recs[i]?.displayNick || recs[i]?.nickname || '(탈퇴한 회원)']));
    return json({ views: views.map((v) => (v.who === 'member' ? { ...v, name: names[v.uid] } : v)), days });
  }
  if (path === '/api/admin/orders' || path === '/api/admin/orders/refund') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = await readJson();
    const st = ordersStore();
    if (path === '/api/admin/orders/refund') {
      const orderId = String(body?.orderId || '');
      const o = /^SC[a-z0-9]{6,40}$/.test(orderId) ? await st.get(orderId, { type: 'json' }).catch(() => null) : null;
      if (!o) return json({ error: '주문을 찾지 못했어요.' }, 404);
      if (o.refundedAt) return json({ error: '이미 환불로 표시한 주문이에요.' }, 409);
      if (o.status !== 'done' && o.status !== 'mismatch') return json({ error: '결제가 끝난 주문만 환불로 표시할 수 있어요.' }, 400);
      const won = body?.won === undefined || body?.won === '' ? o.won : Number(body.won);
      if (!Number.isInteger(won) || won < 0 || won > o.won) return json({ error: `0~${o.won.toLocaleString('ko-KR')}원 사이로 적어 주세요.` }, 400);
      // 스마트로는 공개된 취소 API 가 없어, 실제 결제 취소는 스마트로 가맹점 관리자에서 먼저 하고 여기서는 상품 거두기 + 환불 표시만 (2026-12-04)
      // 산 상품 거두기 — 상품: purchases 키 삭제, 타로: 이용권 사용 처리, 소원: 숨김 (checkout.revoke, 애플 환불 알림과 같은 처리)
      // 애플 인앱결제 주문은 운영자가 환불할 수 없음(사용자가 애플에 요청 → 알림이 오면 자동으로 거둠). 여기서는 표시만 가능
      await revoke(orderId, o, won);
      return json({ ok: true });
    }
    const days = Math.min(Math.max(Number(body?.days) || 30, 1), 3650);
    const since = new Date(Date.now() - days * 86400e3).toISOString();
    const { blobs } = await st.list();
    const ids = blobs.map((b) => b.key).filter((k) => k.startsWith('SC'));
    const all = (await Promise.all(ids.map(async (id) => ({ id, ...((await st.get(id, { type: 'json' }).catch(() => null)) || {}) })))).filter((o) => o.createdAt >= since);
    const want = String(body?.status || '');
    const shown = all
      .map((o) => ({ ...o, status: o.refundedAt ? 'refunded' : o.status }))
      .filter((o) => (want ? o.status === want : o.status !== 'ready'))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 300);
    const nicks = Object.fromEntries(await Promise.all([...new Set(shown.map((o) => o.uid))].map(async (uid) => [uid, String(uid).startsWith('g_') ? '비회원' : ((await users().get(uid, { type: 'json' }).catch(() => null)) || {}).displayNick || '(탈퇴)'])));
    // 풀이를 끝까지 받았는지 (2026-12-10 사용자 지시) — 상품: 산 상품 기록 got(받은 장) / 타로: 이용권 doneAt. 결제가 끝난 주문만
    const deliveryOf = async (o) => {
      if (o.status !== 'done' && o.status !== 'mismatch') return null;
      if (o.kind === 'product' && o.pkey) {
        const parts = PAID_PARTS[o.item] || [];
        const v = await purchaseOf(o.pkey);
        if (!v) return { total: parts.length, got: 0, revoked: true };
        const times = parts.map((p) => v.got?.[p]).filter(Boolean).sort();
        return { total: parts.length, got: times.length, last: times[times.length - 1] || null };
      }
      if (o.kind === 'tarot') {
        const t = await ticketOf(o.uid, o.id);
        return { total: 1, got: t?.doneAt ? 1 : 0, last: t?.doneAt || null, used: Boolean(t?.used) };
      }
      return null;
    };
    const delivery = Object.fromEntries(await Promise.all(shown.map(async (o) => [o.id, await deliveryOf(o).catch(() => null)])));
    return json({
      statusLabels: ORDER_STATUS,
      orders: shown.map((o) => ({ id: o.id, at: o.approvedAt || o.createdAt, uid: o.uid, nick: nicks[o.uid], kind: o.kind || 'charge', goods: o.goods || (o.pkg ? `복채 충전 ${o.credits}금전` : ''), won: o.won, status: o.status, tid: o.tid || null, method: o.method || null, refundWon: o.refundWon ?? null, failMsg: o.failMsg || null, guest: String(o.uid).startsWith('g_'), buyerTel: o.buyerTel ? String(o.buyerTel).replace(/^(\d{3})\d+(\d{4})$/, '$1-****-$2') : null, delivery: delivery[o.id] || null })),
    });
  }

  // 관리자: 결제 휴대폰 직접 등록 (2026-11-19 사용자 지시 — 솔라피 070 발신번호 승인 기다리는 동안 테스트용, 문자 인증 없이)
  // POST {userId, tel} → 회원 기록 phone 에 저장(인증한 것과 같게 결제에 쓰임) / tel 비우면 지움
  // 관리자: 무료 이용 회원 켜기·끄기 (2026-12-05 사용자 지시) — POST {userId, on} → 회원 기록 freePass. 켜면 결제 없이 모든 유료 풀이(결제 준비 중이어도)
  if (path === '/api/admin/free') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = await readJson();
    const userId = String(body?.userId || '');
    const rec = /^[A-Za-z0-9_-]{1,80}$/.test(userId) ? await users().get(userId, { type: 'json' }) : null;
    if (!rec) return json({ error: '회원을 찾지 못했어요.' }, 404);
    const { freePass, freePassAt, ...rest } = rec;
    await users().setJSON(userId, body?.on ? { ...rest, freePass: true, freePassAt: new Date().toISOString() } : rest);
    return json({ ok: true, freePass: !!body?.on });
  }
  if (path === '/api/admin/phone') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = await readJson();
    const userId = String(body?.userId || '');
    const rec = /^[A-Za-z0-9_-]{1,80}$/.test(userId) ? await users().get(userId, { type: 'json' }) : null;
    if (!rec) return json({ error: '회원을 찾지 못했어요.' }, 404);
    const tel = String(body?.tel || '').replace(/[^0-9]/g, '');
    if (!tel) {
      const { phone, phoneAt, phoneBy, ...rest } = rec;
      await users().setJSON(userId, rest);
      return json({ ok: true, phone: null });
    }
    if (!/^01[016789][0-9]{7,8}$/.test(tel)) return json({ error: '휴대폰 번호를 확인해 주세요. 예: 01012345678' }, 400);
    await users().setJSON(userId, { ...rec, phone: tel, phoneAt: new Date().toISOString(), phoneBy: 'admin' });
    return json({ ok: true, phone: `${tel.slice(0, 3)}-****-${tel.slice(-4)}` });
  }

  // 관리자: 테스트 계정 만들기 (2026-11-17 사용자 지시 — PG·앱 심사 담당자용 시험 계정)
  // POST {email, password, nick?, tel?} → 메일 인증 없이 이메일 회원을 바로 만듦. 회원 기록에 test: true.
  // 지울 때는 그 계정으로 로그인해 마이페이지 > 회원 탈퇴 (일반 회원과 같은 정리).
  if (path === '/api/admin/test-account') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const bad = adminAuth(req, ip);
    if (bad) return json({ error: bad.error }, bad.status);
    const body = await readJson();
    const email = String(body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 100) return json({ error: '아이디는 이메일 모양으로 적어 주세요. 예: review1@sajucheonmun.com', field: 'email' }, 400);
    const pwErr = passwordError(body?.password);
    if (pwErr) return json({ error: pwErr, field: 'password' }, 400);
    let nick = body?.nick ? cleanNick(body.nick) : { nick: await freeRandomNick() }; // 관리자 테스트 계정은 비우면 랜덤
    if (nick.error) return json({ error: nick.error, field: 'nick' }, 400);
    nick = nick.nick;
    const tTel = String(body?.tel || '').replace(/[^0-9]/g, '');
    if (tTel && !/^01[016789][0-9]{7,8}$/.test(tTel)) return json({ error: '휴대폰 번호를 확인해 주세요. 예: 01012345678', field: 'tel' }, 400);
    if (await emails().get(emailKey(email))) return json({ error: '이미 가입한 아이디예요.', field: 'email' }, 409);
    const id = `e_${randomBytes(9).toString('hex')}`;
    if (!(await claimNick(id, nick))) return json({ error: '이미 사용 중인 닉네임이에요.', field: 'nick' }, 409);
    const now = new Date().toISOString();
    await users().setJSON(id, { id, provider: 'email', email, passHash: hashPassword(body.password), displayNick: nick, joinedAt: now, lastLoginAt: now, loginCount: 0, age14At: now, test: true, ...(tTel ? { phone: tTel, phoneAt: now, phoneBy: 'admin' } : {}) });
    await emails().set(emailKey(email), id);
    return json({ ok: true, user: { id, email, displayNick: nick, provider: 'email', joinedAt: now, lastLoginAt: now, loginCount: 0, test: true, phone: tTel ? `${tTel.slice(0, 3)}-****-${tTel.slice(-4)}` : undefined } });
  }

  // 관리자: 회원의 오늘 행운의 번호 지우기 (다시 뽑을 수 있게) — POST {userId}
  if (path === '/api/admin/lucky') {
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요.' }, 405);
    const admin = process.env.ADMIN_PASSWORD;
    const given = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!admin) return json({ error: '관리자 비밀번호가 설정되지 않았어요.' }, 503);
    if (adminLimited(ip)) return json({ error: '시도가 너무 많아요. 10분 뒤 다시 해 주세요.' }, 429);
    if (!sameSecret(given, admin)) return json({ error: '비밀번호가 맞지 않아요.' }, 401);
    const body = await readJson();
    const userId = String(body?.userId || '');
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(userId)) return json({ error: '잘못된 요청이에요.' }, 400);
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    await getStore({ name: 'lucky', consistency: 'strong' }).delete(`u/${userId}/${today}`);
    return json({ ok: true });
  }

  if (path === '/api/auth/kakao/login') {
    if (!enabled) return redirect('/?login=unavailable');
    const state = randomBytes(16).toString('hex');
    const next = safeNext(url.searchParams.get('next'));
    const keep = url.searchParams.get('keep') === '0' ? '0' : '1'; // 자동 로그인 체크 여부
    const auth = new URL('https://kauth.kakao.com/oauth/authorize');
    auth.searchParams.set('client_id', key);
    auth.searchParams.set('redirect_uri', redirectUri);
    auth.searchParams.set('response_type', 'code');
    auth.searchParams.set('state', state);
    return redirect(auth.toString(), [setCookie(STATE, `${state}|${keep}|${next}`, 600)]);
  }

  if (path === '/api/auth/kakao/callback') {
    const [savedState, keepFlag, ...rest] = (cookies(req)[STATE] || '').split('|');
    const next = rest.join('|') || '/';
    const clearState = setCookie(STATE, '', 0);
    const fail = (why) => {
      console.error('kakao login failed:', why);
      return redirect(`${safeNext(next)}${safeNext(next).includes('?') ? '&' : '?'}login=fail`, [clearState]);
    };
    if (!enabled) return redirect('/?login=unavailable', [clearState]);
    if (url.searchParams.get('error')) return redirect(safeNext(next), [clearState]); // 사용자가 동의 화면에서 취소
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state || !savedState || state !== savedState) return fail('state');

    try {
      const body = new URLSearchParams({ grant_type: 'authorization_code', client_id: key, redirect_uri: redirectUri, code });
      if (process.env.KAKAO_CLIENT_SECRET) body.set('client_secret', process.env.KAKAO_CLIENT_SECRET);
      const tokenRes = await fetch('https://kauth.kakao.com/oauth/token', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded;charset=utf-8' },
        body,
      });
      if (!tokenRes.ok) return fail(`token ${tokenRes.status}`);
      const { access_token: accessToken } = await tokenRes.json();
      const meRes = await fetch('https://kapi.kakao.com/v2/user/me', {
        headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/x-www-form-urlencoded;charset=utf-8' },
      });
      if (!meRes.ok) return fail(`me ${meRes.status}`);
      const me = await meRes.json();
      const nick = me?.kakao_account?.profile?.nickname || '';
      const rawName = String(me?.kakao_account?.name || '').replace(/\s+/g, ' ').trim();
      const okName = (v) => ([...v].length >= 2 && [...v].length <= 10 && /^[가-힣a-zA-Z ]+$/u.test(v) ? v : '');
      // 2026-12-03 카카오 닉네임 필수 동의를 받음 → 이름 항목이 없으면 카카오 닉네임을 처음 이름으로(이름 규칙에 맞을 때만 — 아니면 이름 입력 창)
      const realName = okName(rawName) || okName(nick.replace(/\s+/g, ' ').trim());
      const id = String(me.id);
      let isNew = false;
      let showNick = nick.slice(0, 40);
      try {
        const r = await upsertUser(id, nick.slice(0, 40), realName);
        isNew = r.isNew;
        showNick = r.displayNick || showNick;
      } catch (e) {
        console.error('user save failed:', e?.name); // 저장이 안 돼도 로그인은 진행
      }
      const dest = safeNext(next);
      // 화면에서 GA 이벤트(sign_up / login)를 보내도록 표시만 붙임 (개인 정보 없음)
      return redirect(`${dest}${dest.includes('?') ? '&' : '?'}login=${isNew ? 'new' : 'ok'}`, [clearState, sessionCookie(id, showNick, keepFlag !== '0')]);
    } catch (e) {
      return fail(e?.name || 'error');
    }
  }

  return json({ error: '없는 주소예요.' }, 404);
};

export const config = { path: ['/api/auth/apple/nonce', '/api/auth/apple', '/api/auth/kakao/login', '/api/auth/kakao/callback', '/api/auth/me', '/api/auth/logout', '/api/auth/delete', '/api/auth/birth', '/api/auth/nickname', '/api/auth/name', '/api/auth/nickname/suggest', '/api/auth/age', '/api/auth/src', '/api/auth/email/signup', '/api/auth/email/verify', '/api/auth/email/login', '/api/auth/email/reset-request', '/api/auth/email/reset', '/api/auth/email/password', '/api/inquiry', '/api/history', '/api/charms', '/api/invite', '/api/invite/done', '/api/admin/users', '/api/admin/inquiry', '/api/admin/stats', '/api/admin/user', '/api/admin/user-delete', '/api/admin/lucky', '/api/admin/credit', '/api/admin/test-account', '/api/admin/phone', '/api/admin/free', '/api/admin/wallet', '/api/admin/wallet/refund', '/api/admin/wallet/debit', '/api/admin/orders', '/api/admin/orders/refund', '/api/lucky', '/api/review', '/api/admin/reviews', '/api/wish', '/api/wish/cheer', '/api/wish/done', '/api/wish/report', '/api/wish/paid', '/api/poll', '/api/badges', '/api/wallet', '/api/wallet/owned', '/api/wallet/buy', '/api/pay/order', '/api/pay/orders', '/api/pay/guest-lookup', '/api/pay/offer', '/api/view', '/api/admin/views', '/api/pay/config', '/api/pay/phone/send', '/api/pay/phone/verify', '/api/records', '/api/cosmetics', '/api/cosmetics/buy', '/api/cosmetics/equip'] };
