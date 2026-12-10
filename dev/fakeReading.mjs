import { readFileSync } from 'node:fs';
// 이 컴퓨터의 미리보기(npm run dev) 전용 — 가짜 풀이 서버 (2026-12-03 사용자 지시: 레이아웃을 볼 때 토큰을 쓰지 않게).
// /api/reading·/api/tarot·/api/name-match·/api/tti-daily 를 흉내 내 '미리보기용 예시 글'을 실제처럼 조금씩 흘려 보냄.
// 제목(##·###)과 맨 앞/끝 json 은 topics.js 의 형식(format)을 그대로 읽어 만들어서, 화면이 실제 풀이와 같은 모양으로 그려짐.
// Claude API 를 부르지 않음(비용 0원). 빌드(실제 사이트)에는 들어가지 않음 — vite.config.js 에서 apply: 'serve'.
// 끄고 싶으면 FAKE_READING=0 npm run dev (그러면 /api/* 는 예전처럼 404).

const SENT = [
  '이 부분은 미리보기용 예시 글이에요. 실제 풀이에서는 그 사람의 여덟 글자에 맞춘 문장이 들어가요.',
  '겉으로는 차분해 보여도 속으로는 생각이 많은 편이에요. 한번 마음먹은 일은 끝까지 해내려는 힘이 있어요.',
  '다만 혼자 다 떠안으려는 버릇이 있어서, 지칠 때까지 티를 내지 않는 게 약한 곳이에요.',
  '예를 들어 약속이 겹친 날에도 거절하지 못하고 둘 다 가려다 정작 나는 쉬지 못하는 식이에요.',
  '올해는 새로 시작하는 일보다 이미 해 둔 일을 다듬을 때 결과가 잘 보이는 흐름이에요.',
  '사람을 대할 때는 처음엔 거리를 두지만, 한번 가까워지면 오래 가는 관계를 만들어요.',
  '돈은 크게 벌기보다 새는 곳을 막을 때 모이는 편이라, 작은 지출부터 적어 보면 좋아요.',
  '마음이 복잡할 땐 몸을 먼저 움직여 보세요. 걷기나 정리처럼 손에 잡히는 일이 머리를 맑게 해 줘요.',
  '좋은 점과 조심할 점이 같이 보여요. 장점은 꾸준함, 약점은 바뀐 상황을 늦게 받아들이는 거예요.',
  '가까운 사람에게 먼저 고맙다는 말을 건네면, 생각보다 큰 도움으로 돌아오는 해예요.',
];
const sent = (i, n) => Array.from({ length: n }, (_, k) => SENT[(i * 3 + k) % SENT.length]).join(' ');
const json = (o) => '```json\n' + JSON.stringify(o) + '\n```\n\n';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function bodyFromFormat(format, extra = {}) {
  const lines = String(format || '').split('\n').map((l) => l.trim()).filter((l) => /^#{2,3} /.test(l));
  if (!lines.length) return `## 미리보기\n\n${sent(0, 4)}\n\n## 한 줄 조언\n\n${SENT[9]}`;
  let out = '';
  lines.forEach((h, i) => {
    out += `${h}\n\n`;
    if (/나이별/.test(h) && extra.ages) out += extra.ages.map((y, k) => `- ${String(y).slice(2)}년생: ${SENT[(k + 1) % SENT.length].split('.')[0]}.`).join('\n') + '\n\n';
    else if (/답해 드릴 것/.test(h)) out += '- 다시 연락한다면 언제, 어떤 말로 시작하는 게 좋을까요?\n- 이 고민이 되풀이되는 뿌리는 어디에 있을까요?\n- 앞으로 1년 안에 마음이 정리되는 달은 언제일까요?\n\n';
    else if (/이렇게 해 보세요|해 볼 것/.test(h)) out += `- ${SENT[7].split('.')[0]}.\n- 하루 한 번 내 마음을 한 줄로 적어 보세요.\n- ${SENT[9].split(',')[0]}.\n\n`;
    else out += `${sent(i, h.startsWith('###') ? 2 : 3)}\n\n`;
  });
  return out;
}

function jsonFor(format, id) {
  const f = String(format || '');
  if (!/json/.test(f)) return { head: '', tail: '' };
  if (/"times"/.test(f)) return { head: json({ score: 78, summary: '천천히 가도 다 닿는 하루예요', scores: { 총운: 78, 재물운: 64, 연애운: 82, 사업운: 70, 건강운: 58, 학업운: 74 }, times: { 오전: 62, 오후: 85, 밤: 70 } }) };
  if (/"lucky"/.test(f)) return { head: json({ summary: '작은 친절이 크게 돌아오는 하루예요', lucky: { 색: '초록색', 숫자: '7', 방향: '동남' } }) };
  if (/"daeun"/.test(f)) return { tail: '\n' + json({ daeun: [3, 13, 23, 33, 43, 53, 63, 73].map((age, i) => ({ age, score: [45, 58, 52, 70, 82, 66, 74, 60][i], keyword: ['배움', '도전', '흔들림', '자리잡기', '전성기', '정리', '여유', '나눔'][i] })), turning: [33, 53] }) };
  if (/"line"/.test(f) && /"keywords"/.test(f)) return { head: json({ score: 81, keywords: ['든든함', '대화', '속도 차이'], line: '서로의 빈칸을 채워 주는 두 사람이에요' }) };
  if (/"line"/.test(f)) return { head: json({ keyword: '다져 가는 한 해', line: '서두르지 않을수록 단단해지는 한 해예요' }) };
  if (/"keywords"/.test(f)) {
    const j = json({ score: 81, keywords: ['든든함', '대화', '속도 차이'] });
    return /맨 처음|맨 앞/.test(f) ? { head: j } : { tail: '\n' + j };
  }
  if (/"keyword"/.test(f)) return { head: json({ keyword: '단단한 바위 같은 사람', color: '초록색', number: '7' }) };
  if (/"title"/.test(f) && /"areas"/.test(f)) return { head: json({ score: 86, title: '서로에게 스며드는 두 사람', subtitle: '말하지 않아도 통하는 사이예요', areas: { 성격: 80, 대화: 88, 감정: 76, 지속력: 84 }, type: { name: '천천히 깊어지는 관계', desc: '처음엔 조심스럽지만 시간이 갈수록 편해지는 사이예요. 서로의 속도를 존중할 때 가장 좋아요.' } }) };
  return { head: '' };
}

async function stream(res, text) {
  res.statusCode = 200;
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  const step = 40;
  for (let i = 0; i < text.length; i += step) {
    if (res.destroyed) return;
    res.write(text.slice(i, i + step));
    await sleep(25);
  }
  res.end();
}

const readBody = (req) =>
  new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch {
        resolve({});
      }
    });
  });
const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
};

// 관리자 예시 데이터 (미리보기 전용)
const kst = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
const DEV_USERS = Array.from({ length: 12 }, (_, i) => ({
  id: i % 3 ? `k10${i}` : `e_20${i}`,
  provider: i % 3 ? 'kakao' : 'email',
  email: i % 3 ? undefined : `user${i}@example.com`,
  nick: i % 3 ? `예시${i}` : undefined,
  displayNick: ['김서연', '이도윤', '박하린', '최지우', '정민준', '한유나', '오세린', '강태오', '윤아라', '임하준', '서지안', '조은별'][i],
  joinedAt: new Date(Date.now() - i * 2.3 * 86400e3).toISOString(),
  lastLoginAt: new Date(Date.now() - i * 0.9 * 86400e3).toISOString(),
  loginCount: 12 - i,
  test: i === 5,
  phone: i % 4 === 0 ? '010-****-1234' : undefined,
  birthSet: i % 2 === 0,
  age14At: new Date().toISOString(),
  joinSrc: ['naver', 'share-kakao', 'direct', 'instagram', undefined][i % 5],
  joinFrom: i % 5 === 4 ? undefined : ['story-report:love', 'result:life', 'home', 'shared'][i % 4],
  paidN: [2, 0, 1, 0, 3, 0, 0, 1, 0, 0, 0, 0][i],
  paidWon: [24900, 0, 13900, 0, 41700, 0, 0, 3900, 0, 0, 0, 0][i],
  refundN: i === 4 ? 1 : 0,
  views: [9, 3, 5, 1, 12, 0, 2, 4, 1, 0, 2, 1][i],
}));
let devUsers = [...DEV_USERS];
// 사주 본 기록 예시 (2026-12-10, 실제 기록 아님) + 미리보기에서 이야기 맛보기를 펼치면 /api/view 가 여기에 더함
const DEV_VIEWS = (() => {
  const ago = (m) => new Date(Date.now() - m * 60e3).toISOString();
  return [
    { at: ago(3), who: 'member', uid: 'k_1', name: '천둥의별7', vid: 'a1b2c3d4', topic: 'story', item: 'love', paid: false, via: 'story' },
    { at: ago(5), who: 'visitor', vid: '9f8e7d6c', topic: 'free', item: '', paid: false, via: 'ai' },
    { at: ago(12), who: 'member', uid: 'k_1', name: '천둥의별7', vid: 'a1b2c3d4', topic: 'lv1', item: 'love', paid: true, via: 'ai' },
    { at: ago(40), who: 'visitor', vid: '9f8e7d6c', topic: 'life1', item: 'life', paid: false, via: 'ai' },
    { at: ago(70), who: 'buyer', uid: 'g_x', vid: '55aa66bb', topic: 'life2', item: 'life', paid: true, via: 'ai' },
    { at: ago(200), who: 'visitor', vid: '0c0d0e0f', topic: 'today', item: '', paid: false, via: 'ai' },
    { at: ago(900), who: 'member', uid: 'e_2', name: '김테스트', vid: '12345678', topic: 'tarot', item: 'tarot3', paid: true, via: 'ai' },
  ];
})();
function devAdmin(path, body) {
  if (path === '/api/admin/views') return [200, { views: DEV_VIEWS, days: body.days || 7 }];
  if (path === '/api/admin/users')
    return [200, { total: devUsers.length, users: devUsers.map((u, i) => ({ ...u, no: devUsers.length - i })), inquiries: [], lucky: [], luckyDate: kst(Date.now()) }];
  if (path === '/api/admin/user') {
    const u = devUsers.find((x) => x.id === body.userId);
    if (!u) return [404, { error: '회원을 찾지 못했어요.' }];
    const ago = (d) => new Date(Date.now() - d * 86400e3).toISOString();
    const views = [
      { kind: 'love', at: ago(0), who: '양력 1994.5.12 14:30 · 여 · 서울', parts: 5 },
      { kind: 'match', at: ago(1), who: '양력 1994.5.12 14:30 · 여 · 서울', partner: '양력 1992.11.3 시각 모름 · 남 · 부산', parts: 2 },
      { kind: 'today', at: ago(1), who: '양력 1994.5.12 14:30 · 여 · 서울', parts: 1 },
      { kind: 'today', at: ago(3), who: '양력 1994.5.12 14:30 · 여 · 서울', parts: 1 },
      { kind: 'free', at: ago(6), who: '음력 1967.2.20 06:00 · 여 · 대구', parts: 1 },
    ];
    return [200, { user: { ...u, birthText: u.birthSet ? '양력 1994.5.12 14:30 · 여 · 서울' : null }, views, byKind: { today: 2, love: 1, match: 1, free: 1, life: 1 }, money: { paidWon: u.paidWon || 0, refundWon: u.refundN ? 13900 : 0, firstPaidAt: u.paidN ? ago(5) : null, lastPaidAt: u.paidN ? ago(0) : null }, records: [{ id: 'r1', kind: 'love', who: '나', at: new Date().toISOString(), parts: 5 }, { id: 'r2', kind: 'life', who: '1990년생 · 여성', at: new Date(Date.now() - 86400e3).toISOString(), parts: 4 }], orders: u.paidN ? [{ id: 'SCdev1', goods: '연애 사주 풀이 책', won: 13900, status: 'done', at: ago(0) }] : [], counts: { records: 2, orders: u.paidN || 0, paid: u.paidN || 0, inquiries: 1, reviews: 0, history: 3 } }];
  }
  if (path === '/api/admin/orders') {
    // 관리자 주문 탭 예시 (실제 주문 아님) — 풀이 받음 표시 확인용 (2026-12-10)
    const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    const orders = [
      { id: 'SCdev01a', at: ago(1), uid: 'k_1', nick: '김테스트', kind: 'product', goods: '평생 사주 리포트', won: 10900, status: 'done', delivery: { total: 3, got: 3, last: ago(0.9) } },
      { id: 'SCdev02b', at: ago(3), uid: 'g_x1', nick: '비회원', guest: true, buyerTel: '010-****-5678', kind: 'product', goods: '연애 사주 풀이 책', won: 9900, status: 'done', delivery: { total: 5, got: 2, last: ago(2.9) } },
      { id: 'SCdev03c', at: ago(6), uid: 'k_2', nick: '이하늘', kind: 'tarot', goods: '타로 세 장 펼침', won: 3900, status: 'done', delivery: { total: 1, got: 0, last: null } },
      { id: 'SCdev04d', at: ago(20), uid: 'k_3', nick: '박도윤', kind: 'product', goods: '신년운세 (한 해 흐름 + 분야·분기별 상세)', won: 10900, status: 'mismatch', delivery: { total: 5, got: 0, last: null } },
      { id: 'SCdev05e', at: ago(30), uid: 'k_4', nick: '최서윤', kind: 'product', goods: '사주 궁합 리포트', won: 5900, status: 'refunded', refundWon: 5900, delivery: null },
    ];
    return [200, { orders: body.status ? orders.filter((o) => o.status === body.status) : orders }];
  }
  if (path === '/api/admin/user-delete') {
    devUsers = devUsers.filter((x) => x.id !== body.userId);
    return [200, { ok: true }];
  }
  if (path === '/api/admin/stats') {
    const n = Math.min(Math.max(Number(body.days) || 14, 1), 60);
    const wave = (i, base, amp) => Math.max(0, Math.round(base + amp * Math.sin(i / 2.2) + ((i * 7) % 5)));
    const days = Array.from({ length: n }, (_, i) => ({
      day: kst(Date.now() - i * 86400e3),
      ev: {
        pv: { home: wave(i, 120, 40), 'story:love': wave(i, 40, 12), 'result:life:': wave(i, 25, 8), 'story-report:reunion': wave(i, 18, 6), 'result:day:today': wave(i, 30, 9), tarot: wave(i, 14, 5) },
        visit: { new: wave(i, 38, 12), return: wave(i, 22, 8) },
        member_visit: { back: wave(i, 6, 3), streak: wave(i, 4, 2) },
        content_click: { love: wave(i, 30, 9), free: wave(i, 26, 8), life: wave(i, 18, 6), today: wave(i, 22, 6), reunion: wave(i, 12, 4), tarot: wave(i, 9, 3) },
        story_open: { love: wave(i, 30, 9), reunion: wave(i, 12, 4), marriage: wave(i, 8, 3) },
        story_start: { love: wave(i, 20, 6), reunion: wave(i, 8, 3), marriage: wave(i, 5, 2) },
        story_done: { love: wave(i, 12, 4), reunion: wave(i, 5, 2), marriage: wave(i, 3, 1) },
        pay_soon: { love: wave(i, 4, 2), life: wave(i, 3, 2), reunion: wave(i, 2, 1) },
        sign_up: { kakao: wave(i, 3, 2), email: wave(i, 1, 1) },
        gen: { free: wave(i, 20, 6), life1: wave(i, 12, 4), today: wave(i, 25, 7), tarot1: wave(i, 3, 2) },
        gen_fail: i % 4 ? {} : { 'life1:timeout': 1 },
        result_share: { today: wave(i, 3, 2), free: wave(i, 2, 1) },
        book_pdf: { love: wave(i, 1, 1) },
        src: { naver: wave(i, 18, 6), direct: wave(i, 14, 4), 'share-kakao': wave(i, 9, 3), google: wave(i, 6, 2), instagram: wave(i, 4, 2), 'site-blog_naver_com': 1 },
        land: { home: wave(i, 25, 8), shared: wave(i, 9, 3), 'story:love': wave(i, 6, 2), tti: wave(i, 4, 2) },
        flow: { 'home__story:love': wave(i, 20, 6), 'story:love__story-report:love': wave(i, 14, 4), 'home__result:day:today': wave(i, 12, 4), 'shared__story:free': wave(i, 5, 2), 'story-report:love__my:home': wave(i, 2, 1) },
        join_src: { naver: wave(i, 2, 1), 'share-kakao': wave(i, 1, 1), direct: 1 },
        signup_from: { 'story-report:love': wave(i, 2, 1), 'result:life': 1 },
        dosa_talk_open: { hongseon: wave(i, 8, 3), cheondung: wave(i, 6, 2) },
      },
      tok: { free: { n: 20, i: 30000, o: 24000 }, life1: { n: 12, i: 30000, o: 30000 }, today: { n: 25, i: 40000, o: 25000 } },
    }));
    const joined = Object.fromEntries(days.map((d, i) => [d.day, (i * 3) % 4]));
    return [200, { today: days[0].day, days, members: { total: devUsers.length, kakao: 8, email: 4, test: 1, phone: 3, birth: 6, joined, active7: 9 }, orders: { paid: 0, won: 0, refunded: 0, byDay: {}, byItem: {} }, inquiries: { total: 3, waiting: 1 }, reviews: 0 }];
  }
  return null;
}

const SHARES = new Map();
// 가짜 결제 (2026-12-06 — 로컬에서 결제 흐름 끝까지 보기, 실제 결제 아님). 끄려면 FAKE_PAY=0 (예전처럼 '결제 준비 중' + 모두 산 것으로)
const FAKE_PAY = process.env.FAKE_PAY !== '0';
const PAID = new Set(); // 산 상품 키 (서버를 다시 켜면 비워짐) — 앞에 산 사람(m = 가짜 회원 · 비회원 쿠키 번호)
// 비회원 결제 흉내 (2026-12-06): 실제 서버는 GUEST_PAY=1 일 때만 켜지지만 로컬에선 기본으로 켬. 끄려면 FAKE_GUEST=0
const FAKE_GUEST = process.env.FAKE_GUEST !== '0';
const devMember = () => { try { return JSON.parse(readFileSync('node_modules/.cache/dev-login.json', 'utf8')).loggedIn === true; } catch { return false; } };
const guestCk = (req) => ((req.headers.cookie || '').match(/(?:^|;\s*)sc_guest=([^;]+)/) || [])[1] || '';
const buyerOf = (req) => (devMember() ? 'm' : guestCk(req));
const ORDERS = new Map();
const ownKey = (item, input) => { const f = (x) => (x ? [x.calendar, x.year, x.month, x.day, x.timeKnown === false ? '' : x.hour, x.timeKnown === false ? '' : x.minute, x.gender, x.city].join('.') : ''); return `${item}|${f(input)}|${f(input?.partner)}`; };
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const JOBS = new Map();
export function devFakeReading() {
  return {
    name: 'dev-fake-reading',
    apply: 'serve',
    configureServer(server) {
      if (process.env.FAKE_READING === '0') return;
      const load = (p) => server.ssrLoadModule(p);
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url, 'http://localhost').pathname;
        try {
          // 관리자 화면 흉내 (2026-12-04) — 예시 숫자, 실제 회원 아님. 비밀번호는 아무거나
          if (path === '/api/track') return send(res, 200, { ok: true });
          // ── 가짜 결제 ──
          if (path === '/api/pay/config') return send(res, 200, { on: FAKE_PAY, mode: FAKE_PAY ? 'DEV' : null, guest: FAKE_PAY && FAKE_GUEST });
          // 결제 칸 30분 쿠폰 흉내 (2026-12-10) — 미리보기에선 FAKE_OFFER_MS 로 짧게 시험 가능
          if (path === '/api/view' && req.method === 'POST') {
            const body = await readBody(req);
            DEV_VIEWS.unshift({ at: new Date().toISOString(), who: devMember() ? 'member' : 'visitor', ...(devMember() ? { uid: 'dev', name: '김테스트' } : {}), vid: 'devdev00', topic: 'story', item: String(body.item || ''), paid: false, via: 'story' });
            return send(res, 200, { ok: true });
          }
          if (path === '/api/pay/offer' && req.method === 'POST') {
            const body = await readBody(req);
            const ms = Number(process.env.FAKE_OFFER_MS) || 30 * 60 * 1000;
            const until = Date.now() + ms;
            return send(res, 200, { now: Date.now(), offers: Object.fromEntries((body.items || []).map((id) => [id, { token: 'dev.' + until, until }])) });
          }
          if (FAKE_PAY && path === '/api/pay/order' && req.method === 'POST') {
            const body = await readBody(req);
            const { productById } = await load('/src/lib/products.js');
            const p = productById(body.item);
            if (!p) return send(res, 400, { error: '없는 상품이에요.' });
            let buyer = buyerOf(req);
            if (!devMember()) {
              if (!FAKE_GUEST) return send(res, 401, { error: '로그인이 필요해요.', login: true });
              if (!/^01[016789][0-9]{7,8}$/.test(String(body.guest?.phone || ''))) return send(res, 400, { error: '휴대폰 번호를 확인해 주세요.', field: 'phone' });
              if (body.guest?.age14 !== true) return send(res, 400, { error: '만 14세 이상만 결제할 수 있어요.', field: 'age14' });
              if (!buyer) {
                buyer = 'gdev' + Math.random().toString(36).slice(2, 12);
                res.setHeader('set-cookie', 'sc_guest=' + buyer + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000');
              }
            }
            const key = buyer + '|' + ownKey(body.item, body.input);
            if (p.once && PAID.has(key)) return send(res, 409, { owned: true });
            const id = 'DEV' + Date.now().toString(36).toUpperCase();
            const { saleOn } = await load('/src/lib/products.js');
            const tok = String(body.offer?.[body.item] || '');
            const won = saleOn() && p.list > p.won && tok.startsWith('dev.') && Date.now() <= Number(tok.slice(4)) + 180000 ? p.won : p.list;
            ORDERS.set(id, { key, item: body.item, won, goods: p.label, returnTo: body.returnTo || '/', cancelTo: body.cancelTo || body.returnTo || '/' });
            return send(res, 200, { orderId: id, mode: 'DEV', devUrl: '/__dev/pay?o=' + id, fields: { Amt: String(won), GoodsName: '사주천문 ' + p.label } });
          }
          if (FAKE_PAY && path === '/__dev/pay') {
            const u = new URL(req.url, 'http://localhost');
            const o = ORDERS.get(u.searchParams.get('o'));
            if (!o) return send(res, 404, { error: '주문이 없어요.' });
            const id = u.searchParams.get('o');
            res.setHeader('content-type', 'text/html; charset=utf-8');
            return res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>미리보기 결제창</title>
<body style="margin:0;font-family:Pretendard,system-ui,sans-serif;background:#eef0f3;display:grid;place-items:center;min-height:100vh">
<div style="width:min(92vw,400px);background:#fff;border-radius:18px;padding:26px 22px;box-shadow:0 10px 40px rgba(0,0,0,.12)">
<p style="margin:0 0 4px;font-size:13px;color:#c0392b">로컬 미리보기 전용 · 실제 결제가 아니에요</p>
<h1 style="margin:0 0 18px;font-size:20px">스마트로 결제창 (흉내)</h1>
<p style="margin:0;color:#666;font-size:14px">상품</p><p style="margin:2px 0 12px;font-size:16px">${esc(o.goods)}</p>
<p style="margin:0;color:#666;font-size:14px">결제 금액</p><p style="margin:2px 0 22px;font-size:24px;font-weight:600">${o.won.toLocaleString('ko-KR')}원</p>
<a href="/__dev/pay/done?o=${id}" style="display:block;text-align:center;padding:15px;border-radius:12px;background:#191919;color:#fff;text-decoration:none;font-size:16px">결제하기</a>
<a href="/__dev/pay/stop?o=${id}" style="display:block;text-align:center;padding:12px;margin-top:8px;color:#555;font-size:15px">취소</a></div></body>`);
          }
          if (FAKE_PAY && (path === '/__dev/pay/done' || path === '/__dev/pay/stop')) {
            const id = new URL(req.url, 'http://localhost').searchParams.get('o');
            const o = ORDERS.get(id);
            if (!o) return send(res, 404, { error: '주문이 없어요.' });
            const ok = path.endsWith('/done');
            if (ok) PAID.add(o.key);
            const q = ok ? 'pay=success&o=' + id : 'pay=fail&message=' + encodeURIComponent('결제를 취소했어요.');
            const to = ok ? o.returnTo : o.cancelTo;
            res.statusCode = 302;
            res.setHeader('location', to + (to.includes('?') ? '&' : '?') + q);
            return res.end();
          }
          if (path.startsWith('/api/admin/')) {
            const body = req.method === 'POST' ? await readBody(req) : {};
            const r = devAdmin(path, body);
            if (r) return send(res, r[0], r[1]);
          }
          // 공유 링크 흉내 (메모리, 2026-12-03)
          if (path === '/api/share' && req.method === 'POST') {
            const body = await readBody(req);
            const id = Math.random().toString(36).slice(2, 12);
            SHARES.set(id, { ...body, at: Date.now() });
            return send(res, 200, { ok: true, id });
          }
          if (path.startsWith('/api/share/')) {
            const sh = SHARES.get(path.slice(11));
            return sh ? send(res, 200, { ok: true, share: sh }) : send(res, 404, { error: '공유된 풀이를 찾지 못했어요.' });
          }
          // 백그라운드 작업 흉내 (2026-12-04): 시작하면 202, 6초 뒤 다 쓴 글 — FAKE_JOB=error 면 오류, FAKE_JOB=lost 면 기록이 안 생김
          if (path === '/.netlify/functions/reading-job-background' && req.method === 'POST') {
            const body = await readBody(req);
            res.statusCode = 202;
            res.end();
            if (body.prefetch || process.env.FAKE_JOB === 'lost') return;
            const { topicById } = await load('/src/lib/topics.js');
            const t = topicById(body.topic);
            JOBS.set(body.job, { state: 'running' });
            setTimeout(() => {
              if (process.env.FAKE_JOB === 'error' || !t) return JOBS.set(body.job, { state: 'error', status: 500, error: '풀이 중에 문제가 생겼어요. 다시 시도해 주세요.' });
              const fmt = typeof t.format === 'function' ? t.format() : t.format;
              const j = jsonFor(fmt, t.id);
              JOBS.set(body.job, { state: 'done', text: (j.head || '') + bodyFromFormat(fmt) + (j.tail || '') });
            }, 6000);
            return;
          }
          if (path === '/api/reading-job') {
            const id = new URL(req.url, 'http://localhost').searchParams.get('id');
            const v = JOBS.get(id);
            if (!v) return send(res, 200, { state: 'missing' });
            if (v.state !== 'running') JOBS.delete(id);
            return send(res, 200, v);
          }
          if (path === '/api/reading' && req.method === 'POST') {
            const body = await readBody(req);
            if (body.prefetch) return send(res, 200, { ok: true });
            const { topicById, ttiYears } = await load('/src/lib/topics.js');
            const t = topicById(body.topic);
            if (!t) return send(res, 400, { error: '알 수 없는 주제예요.' });
            const fmt = typeof t.format === 'function' ? t.format() : t.format;
            const j = jsonFor(fmt, t.id);
            const ages = t.id === 'tti' ? ttiYears('말', body.date || new Date().toISOString().slice(0, 10)) : null;
            return stream(res, (j.head || '') + bodyFromFormat(fmt, { ages }) + (j.tail || ''));
          }
          if (path === '/api/name-match' && req.method === 'POST') {
            const body = await readBody(req);
            const { namePartById } = await load('/src/lib/nameTopics.js');
            const p = namePartById(body.part);
            if (!p) return send(res, 400, { error: '잘못된 요청이에요.' });
            const fmt = p.format(body.relation || '연인', true);
            const j = jsonFor(fmt, p.id);
            return stream(res, (j.head || '') + bodyFromFormat(fmt));
          }
          if (path === '/api/tarot') {
            if (req.method === 'GET') return send(res, 200, { prices: { one: 0, three: 0 }, left: 5 });
            const body = await readBody(req);
            const { tarotById, TAROT_SPREADS } = await load('/src/lib/tarot.js');
            const sp = TAROT_SPREADS[body.spread] || TAROT_SPREADS[1];
            const cards = (body.cards || []).map((c) => tarotById(c?.id)).filter(Boolean);
            const one = sp.pos.length === 1;
            const heads = one ? [`## ${cards[0]?.ko || '카드'} 카드가 보여 주는 것`, '## 지금 상황에 비춰 보면'] : sp.pos.map((pos, i) => `## ${pos} · ${cards[i]?.ko || '카드'}`).concat('## 세 장을 이어 보면');
            return stream(res, bodyFromFormat([...heads, '## 이렇게 해 보세요', '## 서아의 한마디'].join('\n')));
          }
          if (path === '/api/tti-daily') {
            const { ttiYears } = await load('/src/lib/topics.js');
            const date = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
            const A = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
            const data = Object.fromEntries(A.map((a, i) => [a, { summary: `${a}띠는 ${SENT[(i % 8) + 1].split('.')[0].slice(0, 30)}…`, lucky: { 색: '초록색', 숫자: String(i + 3), 방향: '동남' }, ages: Object.fromEntries(ttiYears(a, date).map((y, k) => [String(y).slice(2), SENT[(k + i) % SENT.length].split('.')[0] + '.'])) }]));
            return send(res, 200, { date, day: { ganzhi: '甲子', ko: '갑자' }, status: 'ready', data });
          }
          if (path === '/api/wallet/owned') {
            if (!FAKE_PAY) return send(res, 200, { owned: true });
            const body = await readBody(req);
            const buyer = buyerOf(req);
            return send(res, 200, { owned: !!buyer && PAID.has(buyer + '|' + ownKey(body.item, body.input)) });
          }
          if (path === '/api/records') return send(res, 200, { records: [] });
          if (path === '/api/review') return send(res, 200, req.method === 'GET' ? { reviews: [], count: 0 } : { ok: true });
        } catch (e) {
          console.error('[dev-fake-reading]', e);
          return send(res, 500, { error: '미리보기 가짜 풀이에서 오류가 났어요.' });
        }
        next();
      });
    },
  };
}
