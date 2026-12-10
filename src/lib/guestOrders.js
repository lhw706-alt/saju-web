// 비회원 결제 주문번호를 이 기기에 기억 (2026-12-10 — 비회원 주문 조회 /order 에서 골라 넣기). 주문번호·시각만
export const GUEST_ORDERS_KEY = 'saju:guest-orders';
export const guestOrdersSaved = () => {
  try {
    const v = JSON.parse(localStorage.getItem(GUEST_ORDERS_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && /^SC[a-z0-9]{6,40}$/.test(x.id)) : [];
  } catch {
    return [];
  }
};
export const rememberGuestOrder = (id) => {
  if (!/^SC[a-z0-9]{6,40}$/.test(String(id || ''))) return;
  try {
    const list = [{ id, at: new Date().toISOString() }, ...guestOrdersSaved().filter((x) => x.id !== id)].slice(0, 10);
    localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(list));
  } catch {
    /* 저장 못 해도 괜찮음 */
  }
};

