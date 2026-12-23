// 단건결제 상품표 (2026-12-02 hanji-renewal, 사용자 결정: 충전식 '금전'을 없애고 상품마다 원화로 바로 결제)
// 화면·서버가 같이 씀 — 서버는 주문 금액을 이 표로만 정함(화면이 보낸 금액은 믿지 않음). 가격을 바꾸면 여기만.
// Design Ref: docs/02-design/features/hanji-renewal.design.md §3.3
// 상품 id 는 예전 금전 상품과 같게 둠(산 상품 키 u/회원/상품/해시 가 그대로 이어지게).

import { STORY_DOMAINS, BOOK_PREFIX } from './stories/index.js';

export const fmtWon = (n) => `${Number(n || 0).toLocaleString('ko-KR')}원`;

// 2026-12-02 사용자 결정: 스마트로가 승인을 안 해 줘서 결제를 없앰 → 모든 유료 상품을 결제 없이 0원으로 열어 둠.
// 화면·서버가 같이 봄: 서버 owned() 는 늘 true(로그인만 필요), 타로 이용권 확인 생략, 정성·큰 등불 칸 숨김.
// 2026-12-04 스마트로 단건결제 연동으로 false — 상품마다 실제 가격. 결제가 실제로 켜지는지는 서버 키로 정함(아래 PAY_READY 대신 src/lib/pay.js payOn).
export const FREE_ALL = false;

// once: 사람(·해·두 사람)마다 한 번 사면 다시 볼 때 결제 없음 / ticket: 한 번 쓰는 이용권(타로)
// 2026-12-03 사용자 지시: 풀이를 만드는 데 드는 토큰 양에 비례해 가격, 가장 큰 풀이(신년운세) 14,900원 이하.
// 한 번 결제 = 한 사람(궁합은 두 사람, 신년은 그 해). 다른 사람을 보면 같은 도사·같은 풀이라도 다시 결제(서버 itemKey 가 입력 해시로 나눔).
// 어림 비용(Opus 5.5 입력 $4·출력 $20 / 1M, 더 묻고 싶은 고민 3번 포함): 신년 약 1,050원 · 책 5장 약 960원 · 책 4장 약 780원 · 평생 약 760원 · 궁합 약 430원 · 타로 50~70원(한 장 1,900 · 세 장 3,900원)
// ── 정가 · 출시 기념가 (2026-12-06 사용자 결정 '출시 기념가 — 정가로 먼저 판매') ──
// 표시광고법(공정위 '부당한 표시·광고' 고시)상 할인 표시의 기준 가격(종전거래가격)은 할인 직전 실제로 그 값에 판 가격이어야 함.
// 그래서 처음엔 정가(list)로 팔고, SALE.start 를 정한 날(정가로 20일 넘게 실제로 판 뒤)부터 출시 기념가(sale)로 내리면서 할인을 보여 줌.
// SALE.start 전에는 할인 표시(취소선·%·혜택 금액)가 어디에도 나오지 않음. 할인율은 50% 이상(사용자 지시).
// 출시 기념가(2026-12-10 다시 정함): 신년 10,900 · 책 5장·4장 9,900 · 평생 10,900 · 궁합 5,900 · 타로 1,900/3,900.
// 어림 비용(Opus 5.5 입력 $4·출력 $20 / 1M, 더 묻고 싶은 고민 3번 포함): 신년 약 1,050원 · 책 5장 약 960원 · 책 4장 약 780원 · 평생 약 760원 · 궁합 약 430원 · 타로 50~70원
// 2026-12-10 사용자 결정: 정가 판매 기간 없이 바로 출시 기념가 + 취소선·할인율 표시(종전거래가격 위험은 안내함).
export const SALE = { start: '2026-12-10', end: null }; // 'YYYY-MM-DD'(한국 날짜). start 가 null 이면 정가로 판매
const kstDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
// 로컬 미리보기에서만 디자인 확인용으로 할인 화면 켜기: localStorage saju:sale-preview = 1 (빌드에 영향 없음)
const devSale = () => {
  try {
    return !!import.meta.env?.DEV && typeof localStorage !== 'undefined' && localStorage.getItem('saju:sale-preview') === '1';
  } catch {
    return false;
  }
};
export const saleOn = (t = Date.now()) => devSale() || (!!SALE.start && kstDay(t) >= SALE.start && (!SALE.end || kstDay(t) <= SALE.end));
const priced = (list, sale, rest) => ({
  ...rest,
  list,
  sale,
  get won() {
    return FREE_ALL ? 0 : saleOn() ? sale : list;
  },
  get listWon() {
    return list;
  },
});
// 2026-12-23 사용자 지시 '결제가 너무 없어 반값으로': 출시 기념가를 반으로 내리고 끝자리 900 으로 내림(최소 1,900원),
// 정가는 할인율이 예전과 같게 다시 맞춤 — 평생 10,900→4,900(54%) · 신년 10,900→4,900(65%) · 궁합 5,900→2,900(54%)
// · 책 5장 9,900→4,900(65%) · 책 4장 9,900→4,900(60%) · 타로 한 장 1,900 그대로(34%) · 세 장 3,900→2,900(33%, 정가 4,350)
export const BOOK_WON = (chapters) => (chapters >= 5 ? 4900 : 4900); // 출시 기념가
const BOOK_LIST = (chapters) => (chapters >= 5 ? 14000 : 12500); // 정가 (예전 29,000 · 25,000)
export const PRODUCTS = {
  life: priced(10800, 4900, { label: '평생 사주 리포트', short: '평생 사주', once: true }),
  newyearMonth: priced(14000, 4900, { label: '신년운세 (한 해 흐름 + 분야·분기별 상세)', short: '신년운세', once: true }),
  match: priced(6400, 2900, { label: '사주 궁합 리포트', short: '사주 궁합', once: true }),
  // 이야기 맛보기 뒤 전체 풀이 책 — 장 수(5장/4장)로 가격
  love: priced(BOOK_LIST(5), BOOK_WON(5), { label: '연애 사주 풀이 책', short: '연애 사주', once: true }),
  reunion: priced(BOOK_LIST(4), BOOK_WON(4), { label: '재회 사주 풀이 책', short: '재회 사주', once: true }),
  ...Object.fromEntries(Object.entries(STORY_DOMAINS).map(([id, c]) => { const n = c.chapters?.length || 5; return [id, priced(BOOK_LIST(n), BOOK_WON(n), { label: `${c.title} 풀이 책`, short: c.title, once: true })]; })),
  // 타로는 토큰이 아주 적어 비례값(700~1,000원)보다 결제 수수료·최소 금액을 생각해 바닥값
  tarot1: priced(2900, 1900, { label: '타로 한 장', short: '타로 한 장', ticket: true }),
  tarot3: priced(4350, 2900, { label: '타로 세 장 펼침', short: '타로 세 장', ticket: true }),
};
// 결제 칸에는 늘 실제 가격. 결제가 켜졌는지(스마트로 키)는 서버 /api/pay/config — 화면은 src/lib/pay.js payOn() 으로 물음.
// 꺼져 있으면 버튼을 눌렀을 때 '결제 준비 중' (2026-12-03 사용자 지시 그대로)
export const shownWon = (id) => PRODUCTS[id]?.won || 0;
export const productById = (id) => (Object.hasOwn(PRODUCTS, id) ? PRODUCTS[id] : null);
// 결제 칸·버튼이 쓰는 가격 정보 — 할인 중일 때만 정가·할인율·혜택 금액
export function priceInfo(id) {
  const p = productById(id);
  if (!p) return null;
  const won = p.won;
  const on = !FREE_ALL && saleOn() && p.list > won;
  return { won, list: p.list, on, pct: on ? Math.floor((1 - won / p.list) * 100) : 0, save: on ? p.list - won : 0, name: p.short || p.label };
}

// 사람마다 한 번 사는 상품. perYear 면 해마다 따로(신년운세), pair 면 두 사람 조합마다(궁합)
export const PAID_ITEMS = {
  newyearMonth: { perYear: true, kind: 'newyear', prefix: 'ny' },
  life: { perYear: false, kind: 'life', prefix: 'lf' },
  match: { perYear: false, pair: true, kind: 'match', prefix: 'mt' },
  love: { perYear: false, kind: 'love', prefix: 'lv' },
  reunion: { perYear: false, kind: 'reunion', prefix: 'rn' },
  ...Object.fromEntries(Object.keys(STORY_DOMAINS).map((id) => [id, { perYear: false, kind: id, prefix: BOOK_PREFIX[id] }])),
};

// ── 아이폰 앱 인앱결제 상품 (2026-12-08, docs/ios-app.md) ──
// 사이트 상품(item) → 애플 상품 id. 애플 상품은 7개뿐이라 풀이 책은 장 수(5장/4장)로 묶음. 화면·서버 같이 씀.
// 애플에 등록하는 id = APPLE_PREFIX + 아래 값 (ios/App/App/Products.storekit 과 같아야 함)
export const APPLE_BUNDLE = 'com.innozero.sajucheonmun';
export const APPLE_PREFIX = `${APPLE_BUNDLE}.`;
export const APPLE_SKU = {
  life: 'life',
  newyearMonth: 'newyear',
  match: 'match',
  love: 'book5',
  reunion: 'book4',
  ...Object.fromEntries(Object.entries(STORY_DOMAINS).map(([id, c]) => [id, (c.chapters?.length || 5) >= 5 ? 'book5' : 'book4'])),
  tarot1: 'tarot1',
  tarot3: 'tarot3',
};
export const appleProductId = (item) => (Object.hasOwn(APPLE_SKU, item) ? APPLE_PREFIX + APPLE_SKU[item] : null);
export const APPLE_PRODUCT_IDS = [...new Set(Object.values(APPLE_SKU))].map((s) => APPLE_PREFIX + s);

// 메인 카드·메뉴에 적는 가격 (contents.js id → 원). from = '부터'
export const PRICE_WON = {
  tarot: { get won() { return PRODUCTS.tarot1.won; }, from: true },
  newyear: { get won() { return PRODUCTS.newyearMonth.won; } },
  life: { get won() { return PRODUCTS.life.won; } },
  match: { get won() { return PRODUCTS.match.won; } },
};
export const priceText = (p) => (p ? `${fmtWon(p.won)}${p.from ? '부터' : ''}` : '');

// 소원·별마루 큰 등불에 넣는 정성 (사용자 결정: 그때그때 원하는 금액을 단건결제). 0 = 안 넣기(무료로 바로 띄움)
export const WISH_WON = [0, 1000, 3000, 5000, 10000];
export const WISH_WON_MIN = 1000;
export const WISH_WON_MAX = 100000;
export const wishWonOk = (n) => Number.isInteger(n) && n >= WISH_WON_MIN && n <= WISH_WON_MAX && n % 1000 === 0;
export const LANTERN_WON = 1000; // 큰 등불 최소 정성
// 예전 소원 기록의 금전(offer) → 원. 새 소원은 offerWon
export const wishWon = (w) => Number(w?.offerWon) || Number(w?.offer || 0) * 100;

// 별마루 천동이 꾸미기 — 키우기 단계가 오르면 풀림(사용자 결정: 금전 없이 미션으로 자동 성장). Design Ref: §3.5
export const COSMETICS = [
  { id: 'sky', slot: 'color', label: '하늘빛 옷', unlock: 2, color: '#cfe0ff' },
  { id: 'flower', slot: 'hat', label: '꽃비녀', unlock: 3 },
  { id: 'blossom', slot: 'color', label: '분홍빛 옷', unlock: 4, color: '#ffd9e4' },
  { id: 'gat', slot: 'hat', label: '갓', unlock: 5 },
  { id: 'goldseat', slot: 'cushion', label: '금빛 방석', unlock: 6 },
  { id: 'gold', slot: 'color', label: '금빛 옷', unlock: 7, color: '#f6dea0' },
];
export const cosmeticById = (id) => COSMETICS.find((c) => c.id === id) || null;
export const cosmeticsAt = (level) => COSMETICS.filter((c) => level >= c.unlock).map((c) => c.id);

// 주문 종류 · 결제 내역 화면 글자
export const ORDER_KINDS = ['product', 'tarot', 'wish', 'lantern'];
export const ORDER_STATUS = { ready: '결제 전', done: '결제 완료', failed: '결제 실패', mismatch: '확인 필요', refunded: '환불됨' };

// returnTo — 같은 사이트 경로만 (열린 리다이렉트 막기). Design Ref: §7
export const safeReturn = (p) => {
  const s = String(p || '');
  return s.startsWith('/') && !s.startsWith('//') && !s.includes('\\') && s.length <= 200 && !/[\s<>"']/.test(s) ? s : null;
};
