// 도사 명부 — 고민마다 맞아 주는 도사 (2026-12-02 hanji-renewal → 같은 날 사용자 지시로 10명 → 겹치는 것 묶어 7명 + 기존 2명:
//   연애+재회 = 홍선 도령, 결혼·궁합+재혼 = 월하 아씨(붉은 실의 월하노인), 이달+오늘 = 서린 천기 — 가연 마님·춘희 선생·효성 도령은 뺌)
// 이름·설정은 모두 사주천문 세계관(천문·오행·옛 풍속)으로 새로 지은 것. 참고 사이트 캐릭터와 무관.
// 도사 대사(line)는 도사마다 말투가 다름 — 화면 안내 문구(해요체)와 구분해서 대사 자리에만 씀.
// look = 그림 의뢰용 외형 메모(사용자가 준 레퍼런스 이미지의 분위기 — 레퍼런스 그림 자체는 사이트에 쓰지 않음, 워터마크·저작권 있음).
// items = 맡은 contents.js id. tone = 그림이 생기기 전 카드 자리 색 [위, 아래, 빛].
// 그림 (2026-12-02 사용자가 준 9인 세로 카드 시트·큰 배너 시트를 칸마다 자름 — scratchpad cut4.mjs)
//   <id>-hero.webp = 메인 맨 위 큰 배너(가로로 넓은 칸) — art: true 인 도사만. public/dosa/
//   <id>-card.webp = 이름 글씨·낙관·띠까지 있는 4:5 카드(카드·큰 배너 — 그림 위에 글자를 더 얹지 않음, 사용자 지시)
//   <id>.webp = 글자 없는 얼굴 부분(가로 배너 왼쪽·작은 썸네일) · <id>-plate.webp = 이름 글씨 띠(가로 배너 오른쪽)
//   흑접 무녀 띠 글자는 원본 '귀신 사주'를 '그림자 사주'로 바꿔 그림 (참고 사이트 상품명과 겹치지 않게).
// 참고 사이트(cheongimun.com: 이현·김귀순 할매·강윤·금휘·윤산·단아·삼신 루나·청월, 상품 귀신사주·연애보감 등)와 이름·상품명이 겹치지 않게 할 것.

export const DOSAS = [
  {
    id: 'cheondung',
    name: '천둥도사',
    hanja: '天動',
    role: '정통 사주',
    concept: '천둥 치는 산꼭대기에서 하늘을 읽어 온 큰 어른. 여덟 글자와 대운으로 타고난 기질과 평생 흐름을 정통으로 풀어 줌.',
    line: '하늘이 네게 써 준 여덟 글자, 내가 한 자씩 읽어 주마.',
    look: '흰 수염·흰 머리 노도사, 흰 도포, 번개 치는 하늘과 구름 위 정자 (사용자 그림)',
    items: ['life', 'free', 'health'],
    art: true,
    tone: ['#2f5a4a', '#0f241c', '#bfe8cf'],
  },
  {
    id: 'hongseon',
    name: '홍선 도령',
    hanja: '紅扇',
    role: '연애·재회',
    concept: '붉은 부채를 든 능청스러운 연애 고수. 끌림·썸·밀당, 지금 연애의 흐름, 끝난 인연이 다시 이어질지까지.',
    line: '그 사람 마음, 부채 한 번 펼치면 다 보이지.',
    look: '붉은 머리 미소년, 진홍 도포, 꽃 그림 붉은 쥘부채, 벚꽃 (사용자 그림)',
    items: ['love', 'reunion', 'namematch'],
    art: true,
    tone: ['#c0394b', '#4a0f1c', '#ffc2cc'],
  },
  {
    id: 'wolha',
    name: '월하 아씨',
    hanja: '月下',
    role: '결혼·궁합·재혼',
    concept: '달 아래 붉은 실로 짝을 잇는 아씨(월하노인 설화). 결혼 시기·배우자 자리, 두 사람 궁합, 두 번째 인연과 새 출발까지.',
    line: '평생 함께할 실이라면, 달빛 아래서 함께 살펴봐요.',
    look: '긴 흑발 아씨, 연보라 한복·꽃 비녀, 두루마리, 보름달과 매화 (사용자 그림)',
    items: ['marriage', 'match', 'remarry'],
    art: true,
    tone: ['#7a2e4a', '#24101e', '#ffd6e4'],
  },
  {
    id: 'jaun',
    name: '자운 할매',
    hanja: '子雲',
    role: '자녀·아이',
    concept: '아이 복을 살피는 푸근한 할매. 자녀 인연과 시기, 우리 아이 기질과 잘 키우는 법.',
    line: '아가 복은 하늘이 주는 거여. 어디 한번 볼까나.',
    look: '은발 쪽머리·꽃 비녀 할머니, 붉은 저고리, 손주를 안고 웃는 모습, 벚꽃 (사용자 그림)',
    items: ['child', 'family'],
    art: true,
    tone: ['#3f6aa0', '#121f38', '#cfe2ff'],
  },
  {
    id: 'heukjeop',
    name: '흑접 무녀',
    hanja: '黑蝶',
    role: '숨은 성격 사주',
    concept: '검은 나비를 부리는 무녀. 내 사주에 드리운 그림자 기운(밤의 예민함·직감·꿈)을 옛이야기처럼 재미있게, 겁주지 않게 풀어 줌.',
    line: '쉿… 당신 사주에도 밤에만 깨어나는 기운이 있어요.',
    look: '흑자주 한복·꽃 비녀 무녀, 보랏빛 나비, 보름달 밤 (사용자 그림)',
    items: ['spirit'],
    art: true,
    tone: ['#2b2b3a', '#08080e', '#b9c8ff'],
  },
  {
    id: 'cheongmyeong',
    name: '청명 선생',
    hanja: '淸明',
    role: '신년운세',
    concept: '갓 쓰고 태극 나침반을 든 젊은 학자. 다가올 해의 세운이 내 원국과 만나는 한 해 흐름.',
    line: '내년 바람이 어느 쪽에서 부는지 함께 봅시다.',
    look: '갓·둥근 안경의 젊은 학자, 남색 도포, 태극 나침반, 벚꽃과 기와 (사용자 그림)',
    items: ['newyear', 'year'],
    art: true,
    tone: ['#6a3a2a', '#1f100b', '#ffd2a8'],
  },
  {
    id: 'seorin',
    name: '서린 천기',
    hanja: '天機',
    role: '이달·오늘의 운세',
    concept: '혼천의로 별자리를 짚어 날마다·달마다 흐름을 계산하는 은발의 술사. 이번 달 계획표와 오늘·내일 일진, 띠별 운세.',
    line: '이번 달 별자리 배치, 벌써 다 계산해 뒀어요.',
    look: '긴 은발 청년, 남색 도포, 금빛 혼천의, 별자리 원판 (사용자 그림)',
    items: ['month', 'today', 'tomorrow', 'date', 'tti'],
    art: true,
    tone: ['#2d3f8a', '#0c1230', '#c9d4ff'],
  },

  // 재물·타로 (2026-12-02 두 번째 그림 묶음에서 그림 생김). 예전 '금휘 도령'은 참고 사이트 '금휘'와 이름이 같아 2026-12-02 '만석 도령'으로 바꿈
  {
    id: 'mansuk',
    name: '만석 도령',
    hanja: '萬石',
    role: '재물·직업',
    concept: '곳간 열쇠를 쥔 만석꾼 집 도령. 돈이 들어오는 길과 쌓이는 길, 어울리는 일.',
    line: '버는 길과 모이는 길은 따로 있소.',
    look: '황토빛 도포 청년, 곳간 열쇠·엽전 꿰미, 볏섬',
    items: ['money', 'career'],
    art: true,
    tone: ['#a07a2e', '#3a2a0e', '#ffe2a0'],
  },
  {
    id: 'seoa',
    name: '별아기 서아',
    hanja: '星兒',
    role: '타로',
    concept: '카드 한 장으로 지금 마음을 비춰 주는 별의 아이.',
    line: '카드를 골라 봐요. 별이 대신 말해 줄 거예요.',
    look: '보랏빛 옷 소녀, 금테 타로 카드, 별가루',
    items: ['tarot'],
    art: true,
    tone: ['#5b3fa0', '#1c1240', '#d4c2ff'],
  },
  {
    id: 'cheondong',
    name: '천동이',
    hanja: '天童',
    role: '함께 노는 친구',
    line: '오늘 하루도 살짝 열어 볼까요?',
    supporting: true, // 조연 — 기존 천동이 그림, 메인 히어로엔 안 나옴 (2026-12-02 사용자 결정)
    items: ['diary', 'grow'],
    tone: ['#c98a4a', '#5a2f12', '#ffe3bf'],
  },
];

export const dosaById = (id) => DOSAS.find((d) => d.id === id) || null;
export const dosaOfItem = (itemId) => DOSAS.find((d) => d.items.includes(itemId)) || null;
// 초상 이미지 경로 (조연은 없음)
// 상품별 그림 (2026-12-02): public/dosa/p/<상품id>-card.webp · -plate.webp — 지금은 도사 그림의 띠 글자만 상품 이름으로 바꾼 임시본
//   (scratchpad cut3.mjs 방식). 상품마다 새 그림이 오면 같은 이름으로 덮어쓰면 됨. 요청서: docs/assets/dosa-image-request.md
export const PRODUCT_ART = new Set(["career","child","date","family","free","health","iljoo","life","love","marriage","match","money","month","namematch","newyear","remarry","reunion","spirit","tarot","today","tomorrow","tti","year"]);
export const PRODUCT_WIDE = new Set(["date","today","tomorrow","tti"]); // 가로 배너 통그림 (인물 왼쪽·글자 오른쪽) — 서린 천기 4종
export const productArtSrc = (itemId, kind = 'card') => ((kind === 'wide' ? PRODUCT_WIDE : PRODUCT_ART).has(itemId) ? `/dosa/p/${itemId}-${kind}.webp` : null);
// 도사 움직이는 영상 (나중에): dosa.video: true 면 public/dosa/v/<id>.mp4 (3~5초 반복, 소리 없음) — 이야기 화면 Story.jsx
export const portraitVideo = (d) => (d?.video ? `/dosa/v/${d.id}.mp4` : null);
export const portraitSrc = (d, kind = 'card') => (d?.art ? `/dosa/${d.id}${kind === 'face' ? '' : `-${kind}`}.webp` : null);
// 2026-12-06 사용자 지시: 클릭 뒤 도사 창·결과 맨 위 그림은 그 풀이 카드의 글자 없는 윗부분(public/dosa/p/<item>-face.webp, 4:5)
export const PRODUCT_FACE = new Set(["namematch","love","reunion","marriage","match","remarry","family","child","health","spirit","money","career","tarot","free","life","newyear","year","month"]);
export const faceSrc = (d, item) => (PRODUCT_FACE.has(item) ? `/dosa/p/${item}-face.webp` : portraitSrc(d, "face"));
