// 풀이 후기 (2026-12-02 사용자 요청 '리뷰' — 지어낸 후기 대신 실제로 풀이 책을 받은 회원의 후기만, 화면·서버 같이 씀)
// 사회적 증거는 진짜일 때만 쓰기: 표시광고법상 거짓 후기는 금지라 예시·가짜 후기를 넣지 않음.
import { wishProblem } from './wish.js';

export const REVIEW_MAX = 150; // 글자 수
export const REVIEW_MIN_SHOW = 3; // 공개 후기가 이만큼 모여야 메인에 보임

export function reviewProblem(text) {
  const t = String(text || '').trim();
  if (t.length < 5) return '후기를 다섯 글자 이상 적어 주세요.';
  if (t.length > REVIEW_MAX) return `후기는 ${REVIEW_MAX}자까지 적을 수 있어요.`;
  const p = wishProblem(t.slice(0, 100)) || wishProblem(t.slice(100) || '..');
  return p ? p.replace('소원을', '후기를').replace('모두가 함께 보는 하늘이라 ', '모두가 함께 보는 곳이라 ') : null;
}

// 닉네임 가리기: 첫 글자만 + * (예: 천둥의바람7 → 천*)
export const maskNick = (nick) => `${String(nick || '회원').trim().slice(0, 1) || '회'}*`;

export function agoText(iso, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (m < 1) return '방금 전';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}일 전`;
  const dt = new Date(iso);
  return `${dt.getFullYear()}. ${dt.getMonth() + 1}. ${dt.getDate()}.`;
}
