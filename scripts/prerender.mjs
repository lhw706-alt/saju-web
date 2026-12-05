// 빌드 뒤 주소마다 검색·공유용 HTML 을 미리 만든다 (2026-11-14).
// 이 사이트는 화면을 브라우저에서 그려서, 그냥 두면 검색 로봇(특히 네이버)은 모든 주소에서 같은 제목·빈 본문만 본다.
// → dist/<주소>/index.html 에 그 주소의 제목·설명·공유 이미지·대표 주소(canonical)와 짧은 소개 글을 넣어 둔다.
//   Netlify 는 실제 파일이 있으면 그 파일을 먼저 주므로 /lucky 는 dist/lucky/index.html 이 나간다.
//   화면이 뜨면 React 가 #root 안을 새로 그려서 이용자에게는 평소 화면이 보인다.
// 주소·문구를 바꾸면 여기만 고치면 된다 (사이트맵 dist/sitemap.xml 도 여기서 만듦).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { CONTENTS, GROUPS, CARD_SAY } from '../src/lib/contents.js';
import { SITE } from '../src/site.js';
import { DOSAS, dosaOfItem } from '../src/lib/dosas.js';
import { NEXT_YEAR, BOOK_PARTS } from '../src/lib/topics.js';
import { GLOSSARY, DICT_SLUG, dictShort } from '../src/lib/glossary.js';
import { PRODUCTS, fmtWon } from '../src/lib/products.js';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// 결제대행사 심사 자동 검사기(포트원 등)는 자바스크립트를 실행하지 않고 HTML 만 읽는다 (2026-11-23).
// → 모든 미리 만든 HTML 에 사업자 정보 푸터, 메인·충전 화면에 가격표, 약관·처리방침은 화면 컴포넌트를 그대로 그린 전문을 넣는다.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const B = SITE.business;
const FOOTER = `<footer><p><a href="/terms">이용약관</a> · <a href="/privacy">개인정보 처리방침</a> · <a href="/terms#refund">환불 정책</a></p>
<p>운영 ${esc(B.name)} · 대표 ${esc(B.ceo)} · 사업자등록번호 ${esc(B.regNo)} · 통신판매업 신고 ${esc(B.mailOrderNo)} · 주소 ${esc(B.address)} · 전화 ${esc(B.phone)} · 이메일 ${esc(B.email)} · 호스팅 제공자 ${esc(B.hosting)}</p></footer>`;
const PRICE_HTML = `<h2>유료 콘텐츠 가격</h2><p>유료 풀이는 볼 때마다 그 풀이만 바로 결제해요(충전 없음). 그 밖의 풀이는 무료예요.</p>
<ul>${Object.values(PRODUCTS).map((x) => `<li>${esc(x.label)}: ${fmtWon(x.won)}</li>`).join('')}</ul>
<p>결제는 신용카드·간편결제로 해요. 청약철회와 환불은 <a href="/terms#refund">이용약관 제7조의3(환불 정책)</a>을 따라요: 풀이를 받기 전에는 결제일부터 7일 안에 청약철회할 수 있고, 풀이를 받은 뒤에는 디지털 콘텐츠 특성상 청약철회가 제한돼요.</p>`;

// 약관·처리방침 전문: 화면 컴포넌트를 빌드 때 HTML 로 그림 (문구를 두 곳에 따로 두지 않게)
// esbuild 로 컴포넌트만 묶고(react·라우터는 밖에 둠) node_modules/.cache 에 써서 같은 React 한 벌로 그린다.
const CACHE = new URL('../node_modules/.cache/prerender/', import.meta.url);
await build({
  entryPoints: ['src/pages/Terms.jsx', 'src/pages/Privacy.jsx'],
  bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'error',
  external: ['react', 'react-dom', 'react-router-dom', 'react/jsx-runtime'],
  outdir: fileURLToPath(CACHE),
});
const page = async (name) => {
  const C = (await import(new URL(`${name}.js`, CACHE).href)).default;
  const warn = console.error;
  console.error = (m, ...x) => (String(m).includes('useLayoutEffect') ? null : warn(m, ...x)); // 라우터의 서버 렌더 경고는 무시해도 됨
  try {
    return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C)));
  } finally {
    console.error = warn;
  }
};
const TERMS_HTML = await page('Terms');
const PRIVACY_HTML = await page('Privacy');

const DIST = new URL('../dist/', import.meta.url);
const base = readFileSync(new URL('index.html', DIST), 'utf8');
// 받침이 있으면 '이란', 없으면 '란' (일간이란 / 지지란)
const ran = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이란' : '란');

// 모든 소개 글 아래에 붙는 사이트 안 링크 (검색 로봇이 다른 주소도 찾아가게)
const NAV = `<nav aria-label="사이트 메뉴"><ul>
<li><a href="/">사주천문 처음으로</a></li>
<li><a href="/story/free">무료 사주</a></li>
<li><a href="/story/today">오늘의 운세</a></li>
<li><a href="/tti">오늘의 띠별 운세</a></li>
<li><a href="/story/namematch">이름 궁합</a></li>
<li><a href="/story/tarot">타로</a></li>
<li><a href="/newyear">신년운세</a></li>
<li><a href="/dict">사주 용어 사전</a></li>
<li><a href="/terms">이용약관</a></li>
<li><a href="/privacy">개인정보 처리방침</a></li>
</ul></nav>`;

const live = CONTENTS.filter((c) => c.status === 'live');
const homeList = GROUPS.map((g) => {
  const items = live.filter((c) => c.group === g.id);
  if (!items.length) return '';
  return `<h2>${esc(g.label)}</h2><ul>${items.map((c) => `<li><a href="${c.path || '/start'}"><strong>${esc(c.title)}</strong></a> — ${esc(c.desc)}</li>`).join('')}</ul>`;
}).join('');

// 풀이 주소 /story/:item (2026-12-04 검색 노출 점검): 메인 카드가 모두 여기로 가는데 미리 만든 HTML 이 없어서
// 첫 화면과 같은 제목·본문·대표 주소(/)가 나갔음 → 네이버·구글이 모두 첫 화면의 복사본으로 봄. 풀이마다 따로 만든다.
const ga = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가'); // 홍선 도령이 / 천둥도사가
const FREE_ITEMS = new Set(['free', 'today', 'tomorrow', 'tti', 'date', 'namematch']);
const EXTRA_LIST = {
  life: ['타고난 성향과 강점', '재물운과 돈이 모이는 방식', '일과 적성', '인연과 관계', '건강과 생활 리듬', '10년마다 바뀌는 대운의 흐름'],
  match: ['두 사람의 기질과 오행', '태어난 날 글자끼리의 어울림', '잘 맞는 점과 조심할 점', '함께하기 좋은 시기'],
  newyear: ['지난해 돌아보기와 한 해의 총운', '재물운·직업운', '합격운·연애운', '가족과 귀인·건강과 컨디션', '분기별 운세'],
  today: ['하루 전체·오전·오후·밤의 흐름', '띠로 보는 하루', '행운 포인트와 한 줄 조언'],
  tomorrow: ['내일 하루 전체·오전·오후·밤의 흐름', '띠로 보는 내일', '행운 포인트와 한 줄 조언'],
  date: ['고른 날의 하루 흐름', '그날 조심할 것과 힘을 실을 때', '행운 포인트와 한 줄 조언'],
  tti: ['12띠의 오늘 운세', '나이별 운세', '행운의 색·숫자·방향'],
  free: ['타고난 성격과 강점', '일과 돈·사람과 관계', '올해 한마디와 행운 습관'],
  namematch: ['이름 글자의 소리 오행', '두 사람의 어울림과 대화', '오래 가는 법'],
  tarot: ['연애·일·재물·마음 고민 가운데 하나', '한 장(오늘의 메시지) 또는 세 장(과거·현재·미래)', '카드마다 풀이와 해 볼 것'],
};
const STORY_ROUTES = CONTENTS.filter((c) => c.status === 'live' && c.path === `/story/${c.id}`).map((c) => {
  const d = dosaOfItem(c.id);
  const who = d ? `${d.name}${ga(d.name)}` : '도사가';
  const say = CARD_SAY[c.id] || c.desc;
  const free = FREE_ITEMS.has(c.id);
  const list = EXTRA_LIST[c.id] || BOOK_PARTS.filter((p) => p.paid === c.id).map((p) => p.focus);
  const tarot = c.id === 'tarot';
  const how = tarot ? '궁금한 분야와 장수를 고르고 카드를 직접 뽑으면' : c.id === 'namematch' ? '두 사람의 이름만 넣으면' : c.id === 'tti' ? '내 띠를 고르면' : '생년월일과 태어난 시각을 넣으면';
  const basis = tarot ? '카드의 상징과 정방향·역방향을 근거로' : c.id === 'namematch' ? '이름 글자의 소리 오행을 근거로' : c.id === 'tti' ? '띠와 오늘 일진을 근거로' : '만세력으로 계산한 여덟 글자와 오행, 대운을 근거로';
  return {
    path: c.path,
    title: `${c.title} — ${say} | ${SITE.name}`,
    desc: `${say}. ${how} ${who} ${basis} 풀어 드려요.${free ? ' 무료로 볼 수 있어요.' : ' 맛보기를 먼저 무료로 볼 수 있어요.'}`,
    image: d?.art ? `/share/dosa-${d.id}.jpg` : undefined,
    body: `<h1>${esc(c.title)}</h1>
<p>${esc(say)}. ${esc(c.desc)}.</p>
<p>${esc(how)} ${esc(who)} ${esc(basis)} 풀어 드려요.${free ? ' 무료로 볼 수 있어요.' : ' 맛보기를 먼저 무료로 보고, 더 깊은 풀이는 원할 때만 결제해요.'}</p>
${d ? `<p>${esc(d.name)} — “${esc(d.line)}” (<a href="/dosa/${d.id}">${esc(d.name)} 소개</a>)</p>` : ''}
${list.length ? `<h2>이런 걸 알려 드려요</h2><ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`,
  };
});
const DOSA_HTML = `<h2>고민마다 맡은 도사</h2><ul>${DOSAS.filter((d) => d.items?.length).map((d) => `<li><a href="/dosa/${d.id}">${esc(d.name)}</a> — ${esc(d.role)}</li>`).join('')}</ul>`;

const ROUTES = [
  {
    path: '/',
    title: `${SITE.name} — 하늘이 새긴 여덟 글자를 읽다`,
    desc: '태어난 순간 하늘에 새겨진 여덟 글자. 천문을 읽는 도사들이 당신의 사주에 숨은 인연과 재물, 운의 흐름을 짚어 드려요. 오늘·이달·신년운세, 궁합, 타로까지.',
    body: `<h1>${SITE.name} — 하늘이 새긴 여덟 글자를 읽다</h1>
<p>생년월일시만 알려 주면 만세력으로 사주 원국(여덟 글자)과 오행, 대운을 계산하고, 고민마다 맡은 도사가 근거와 함께 풀어 드려요. 무료 사주·오늘의 운세·띠별 운세·이름 궁합은 무료로 볼 수 있어요.</p>${homeList}${DOSA_HTML}${PRICE_HTML}`,
  },
  {
    path: '/start',
    canon: '/story/free', // 화면이 /story/free 로 넘김 — 대표 주소는 도착 주소, 사이트맵에서 뺌
    nomap: true,
    title: `내 사주 보기 — 생년월일시로 보는 무료 사주 | ${SITE.name}`,
    desc: '성별, 생년월일, 태어난 시각, 태어난 곳만 알려 주면 천둥도사가 사주 원국과 대운을 계산해 풀어 드려요. 양력·음력 모두 돼요.',
    body: `<h1>내 사주 보기</h1>
<p>성별 → 생년월일 → 태어난 시각 → 태어난 곳 순서로 입력하면 사주 원국(여덟 글자), 오행 분포, 10년마다 바뀌는 대운을 바로 계산해요. 태어난 시각을 몰라도 볼 수 있어요.</p>
<p>이름과 연락처는 받지 않아요.</p>`,
  },
  {
    path: '/tarot',
    canon: '/story/tarot', // 화면이 /story/tarot 로 넘김 — 대표 주소는 도착 주소, 사이트맵에서 뺌
    nomap: true,
    title: `타로 — 천둥도사가 읽어 주는 타로 카드 | ${SITE.name}`,
    desc: '궁금한 것을 떠올리고 카드를 골라 보세요. 한 장(오늘의 메시지) 또는 세 장(과거·현재·미래)으로 천둥도사가 메이저 아르카나 22장 타로를 풀어 드려요.',
    body: `<h1>타로</h1><p>연애·관계, 일·진로, 재물, 마음·고민, 오늘의 흐름 가운데 궁금한 것을 고르고, 한 장 또는 세 장을 직접 골라 보세요. 천둥도사가 카드의 상징과 정방향·역방향을 근거로 풀어 드려요.</p>`,
  },
  {
    path: '/name-match',
    canon: '/story/namematch', // 화면이 /story/namematch 로 넘김 — 대표 주소는 도착 주소, 사이트맵에서 뺌
    nomap: true,
    title: `이름 궁합 — 이름 두 개로 알아보는 우리 사이의 케미 | ${SITE.name}`,
    desc: '이름만 넣으면 바로 보는 무료 이름 궁합. 이름 글자의 소리 오행으로 두 사람의 종합 점수, 성격·대화·감정 궁합, 관계 유형, 누가 먼저 다가갈지까지 천둥도사가 풀어 드려요.',
    body: `<h1>이름 궁합</h1><p>이름 두 개와 두 사람의 관계(연인·썸·친구·부부·동료)만 넣으면 바로 시작해요. 이름 글자마다 첫소리로 소리 오행(목·화·토·금·수)을 찾아 두 이름이 어떻게 어울리는지 풀어 드려요.</p><ul><li>종합 궁합 점수와 관계 유형</li><li>성격·대화·감정 궁합과 관계 지속력</li><li>누가 먼저 다가갈까, 오래 가는 법</li></ul><p>생년월일시로 보는 사주 궁합도 함께 볼 수 있어요.</p>`,
  },
  {
    path: '/tti',
    title: `오늘의 띠별 운세 — 12띠 나이별 운세 무료 | ${SITE.name}`,
    desc: '쥐띠부터 돼지띠까지 12띠의 오늘 운세와 나이별 운세, 행운의 색·숫자·방향을 매일 서린 천기가 풀어 드려요. 입력 없이 바로 볼 수 있어요.',
    body: `<h1>오늘의 띠별 운세</h1><p>쥐띠부터 돼지띠까지 12띠의 오늘 운세와 나이별 운세, 행운의 색·숫자·방향을 매일 서린 천기가 풀어 드려요. 생년월일을 넣지 않아도 바로 볼 수 있어요.</p>`,
  },
  {
    path: '/newyear',
    title: `${NEXT_YEAR} 신년운세 — 내 사주로 보는 한 해의 흐름 | ${SITE.name}`,
    desc: `${NEXT_YEAR}년 신년운세를 봐요. 내 사주 원국과 ${NEXT_YEAR}년의 기운을 맞춰 한 해의 흐름, 계절별 운, 일·돈·관계를 청명 선생이 근거와 함께 풀어 드려요.`,
    body: `<h1>${NEXT_YEAR} 신년운세</h1>
<p>청명 선생이 내 사주와 ${NEXT_YEAR}년의 기운을 맞춰 보고, 지난해 돌아보기와 한 해의 총운, 재물·직업·연애·가족·건강, 분기마다의 흐름을 풀어 드려요. 지난해 돌아보기와 총운은 무료로 먼저 볼 수 있어요.</p><p><a href="/story/newyear">청명 선생에게 ${NEXT_YEAR} 신년운세 보기</a></p>
<h2>이런 걸 알려 드려요</h2><ul><li>지난해 돌아보기와 한 해의 총운</li><li>재물운·직업운</li><li>합격운·연애운</li><li>가족과 귀인·건강과 컨디션</li><li>분기별 운세</li></ul>
<h2>자주 묻는 질문</h2><p>태어난 시간을 몰라도 볼 수 있고, 양력·음력(윤달 포함) 모두 넣을 수 있어요. 이름과 연락처는 받지 않아요.</p>`,
  },
  {
    path: '/terms',
    title: `이용약관 | ${SITE.name}`,
    desc: `${SITE.name} 서비스 이용약관이에요. 서비스 내용, 풀이의 성격, 회원 가입과 탈퇴, 이용자의 의무를 안내해요.`,
    body: TERMS_HTML,
  },
  {
    path: '/privacy',
    title: `개인정보 처리방침 | ${SITE.name}`,
    desc: `${SITE.name}이(가) 처리하는 개인정보와 보관 기간, 위탁 업체, 이용자의 권리를 안내해요.`,
    body: PRIVACY_HTML,
  },
  // 사주 용어 사전: 목록 + 용어마다 한 페이지 ("일간이란?" 같은 검색용)
  {
    path: '/dict',
    title: `사주 용어 사전 — 일간·오행·십성·대운 쉽게 알기 | ${SITE.name}`,
    desc: '사주 원국, 일간, 오행, 십성, 대운, 세운처럼 사주 풀이에 나오는 말을 처음 보는 사람도 알기 쉽게 풀었어요.',
    body: `<h1>사주 용어 사전</h1><p>사주 풀이에 나오는 말을 처음 보는 사람도 알기 쉽게 풀었어요.</p><ul>${Object.keys(DICT_SLUG).map((t) => `<li><a href="/dict/${DICT_SLUG[t]}">${esc(GLOSSARY[t].title)}</a></li>`).join('')}</ul>`,
  },
  ...Object.keys(DICT_SLUG).map((t) => {
    const g = GLOSSARY[t];
    return {
      path: `/dict/${DICT_SLUG[t]}`,
      title: `${t}${ran(t)}? ${dictShort(t)} — 사주 용어 풀이 | ${SITE.name}`,
      desc: g.body.join(' ').slice(0, 150),
      body: `<h1>${esc(g.title)}</h1>${g.body.map((p) => `<p>${esc(p)}</p>`).join('')}${(g.related || []).filter((r) => DICT_SLUG[r]).length ? `<h2>함께 보면 좋은 말</h2><ul>${g.related.filter((r) => DICT_SLUG[r]).map((r) => `<li><a href="/dict/${DICT_SLUG[r]}">${esc(r)}</a></li>`).join('')}</ul>` : ''}<p><a href="/dict">사주 용어 사전 전체 보기</a></p>`,
    };
  }),
  ...STORY_ROUTES,
  // 개인 결과·계정 화면: 검색에 올리지 않음 (robots.txt 와 함께)
  { path: '/result', title: `사주 풀이 결과 | ${SITE.name}`, noindex: true },
  { path: '/my', title: `마이페이지 | ${SITE.name}`, noindex: true },
  { path: '/admin', title: `관리자 | ${SITE.name}`, noindex: true },
  { path: '/reset', title: `비밀번호 재설정 | ${SITE.name}`, noindex: true },
  // 도사 소개 (2026-12-02 한지 리뉴얼) — 맡은 고민·풀이 목록
  ...DOSAS.map((d) => {
    const items = d.items.map((id) => CONTENTS.find((c) => c.id === id)).filter(Boolean);
    return {
      path: `/dosa/${d.id}`,
      title: `${d.name} — ${d.role} 풀이 | ${SITE.name}`,
      desc: `${d.role}이 궁금할 때 ${d.name}에게 물어봐요. ${items.map((c) => c.title).join('·')}을 볼 수 있어요.`,
      body: `<h1>${d.name} (${d.hanja}) — ${d.role}</h1>
<p>${d.line}</p>
<ul>${items.map((c) => `<li>${c.title} — ${c.desc}</li>`).join('')}</ul>`,
    };
  }),
];

const DEFAULT_DESC = '생년월일시로 사주 원국·오행·대운을 계산하고, 고민마다 맡은 도사가 근거와 함께 풀어 드려요.';

function render(r) {
  const url = SITE.url + (r.path === '/' ? '/' : r.canon || r.path);
  const desc = r.desc || DEFAULT_DESC;
  const img = SITE.url + (r.image || '/share-main.jpg'); // 2026-12-05: 예전 천동이 그림(share-saju.png) 대신 도사들 그림 1200×600
  const big = !r.image;
  let html = base
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(r.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(r.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${esc(url)}" />`);
  const extra = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:width" content="${big ? 1200 : 800}" />`,
    `<meta property="og:image:height" content="${big ? 600 : 400}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    r.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '',
    r.path === '/'
      ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, alternateName: SITE.hanja, url: SITE.url + '/', inLanguage: 'ko-KR', description: desc })}</script>`
      : '',
  ].filter(Boolean);
  html = html.replace('</head>', `    ${extra.join('\n    ')}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root"><main class="prerender">${r.body || `<h1>${esc(r.title)}</h1>`}${NAV}${FOOTER}</main></div>`);
  return html;
}

for (const r of ROUTES) {
  const html = render(r);
  if (r.path === '/') writeFileSync(new URL('index.html', DIST), html);
  else {
    const dir = new URL(`.${r.path}/`, DIST);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL('index.html', dir), html);
    writeFileSync(new URL(`.${r.path}.html`, DIST), html); // /lucky 와 /lucky/ 어느 쪽으로 와도 같은 파일
  }
}
// 사이트맵: 검색에 올릴 주소 전부 (noindex 제외). public/sitemap.xml 대신 빌드 때 새로 씀
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const urls = ROUTES.filter((r) => !r.noindex && !r.nomap).map((r) => `  <url><loc>${SITE.url}${r.path === '/' ? '/' : r.path}</loc>${r.path === '/tti' || r.path === '/' ? `<lastmod>${today}</lastmod><changefreq>daily</changefreq>` : ''}</url>`);
writeFileSync(new URL('sitemap.xml', DIST), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`);
console.log(`prerender: ${ROUTES.length}개 주소의 검색·공유용 HTML 을 만들었어요.`);
