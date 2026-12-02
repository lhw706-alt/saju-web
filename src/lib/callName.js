// 풀이 글에서 부를 이름 (2026-12-02 사용자 지시 — '손님' 대신 사용자가 적은 이름으로)
// 이름은 입력 화면의 '불러 드릴 이름(선택)' 칸에서만 받고, 이 브라우저(sessionStorage 입력·불러오기 목록)에만 둠.
// 서버·풀이 업체에는 보내지 않음(forServer) — 풀이는 '당신'으로 쓰게 하고, 화면에서 '당신' → '○○님'으로 바꿔 보여 줌.
// '당신'과 '○○님'은 둘 다 받침으로 끝나 조사(은·이·을·과)가 그대로 맞음.
import { loadInput } from './storage.js';

export const cleanName = (s) =>
  String(s || '')
    .replace(/[^가-힣a-zA-Z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*님$/, '')
    .slice(0, 10);

export const myName = () => cleanName(loadInput()?.name);

export function withName(text, name = myName()) {
  if (typeof text !== 'string') return text;
  const t = text.replaceAll('손님', '당신');
  return name ? t.replaceAll('당신', `${name}님`) : t;
}

// 레포트처럼 글이 여러 겹 들어 있는 값 전체에 적용
export function nameDeep(v, name = myName()) {
  if (typeof v === 'string') return withName(v, name);
  if (Array.isArray(v)) return v.map((x) => nameDeep(x, name));
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, nameDeep(x, name)]));
  }
  return v;
}

// 서버로 보낼 입력 — 이름은 빼고
export const forServer = (input) => {
  if (!input || typeof input !== 'object') return input;
  const { name, ...rest } = input; // eslint-disable-line no-unused-vars
  return rest;
};
