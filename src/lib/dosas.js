// 도사 명부 — 고민마다 맞아 주는 도사 (2026-12-02 hanji-renewal → 같은 날 사용자 지시로 10명 → 겹치는 것 묶어 7명 + 기존 2명:
//   연애+재회 = 홍선 도령, 결혼·궁합+재혼 = 월하 아씨(붉은 실의 월하노인), 이달+오늘 = 서린 천기 — 가연 마님·춘희 선생·효성 도령은 뺌)
// 이름·설정은 모두 사주천문 세계관(천문·오행·옛 풍속)으로 새로 지은 것. 참고 사이트 캐릭터와 무관.
// 도사 대사(line)는 도사마다 말투가 다름 — 화면 안내 문구(해요체)와 구분해서 대사 자리에만 씀.
// look = 그림 의뢰용 외형 메모(사용자가 준 레퍼런스 이미지의 분위기 — 레퍼런스 그림 자체는 사이트에 쓰지 않음, 워터마크·저작권 있음).
// items = 맡은 contents.js id. tone = 그림이 생기기 전 카드 자리 색 [위, 아래, 빛].
// 그림: public/dosa/<id>@1080.jpg · @540.webp 를 넣고 art: true 로 바꾸면 카드·배너에 깔림.

export const DOSAS = [
  {
    id: 'cheondung',
    name: '천둥도사',
    hanja: '天動',
    role: '정통 사주',
    concept: '사주천문의 큰 어른. 여덟 글자와 대운으로 타고난 그릇과 평생 흐름을 정통으로 풀어 줌.',
    line: '네 그릇이 어떤 모양인지, 내가 한번 보아 주마.',
    look: '흰 수염 노도사, 초록 도포·금 문양, 두루마리와 옥 지팡이, 구름·학 (레퍼런스: 구름 위 노도사)',
    items: ['life', 'free', 'iljoo', 'health'],
    tone: ['#2f5a4a', '#0f241c', '#bfe8cf'],
  },
  {
    id: 'hongseon',
    name: '홍선 도령',
    hanja: '紅扇',
    role: '연애·재회',
    concept: '붉은 부채를 든 능청스러운 연애 고수. 끌림·썸·밀당, 지금 연애의 흐름, 끝난 인연이 다시 이어질지까지.',
    line: '그 사람 마음, 부채 한 번 펼치면 다 보이지.',
    look: '붉은 머리 미소년, 진홍 도포·학 자수, 매화 그림 쥘부채, 등롱·벚꽃 (레퍼런스: 부채 든 붉은 머리)',
    items: ['love', 'reunion', 'namematch'],
    tone: ['#c0394b', '#4a0f1c', '#ffc2cc'],
  },
  {
    id: 'wolha',
    name: '월하 아씨',
    hanja: '月下',
    role: '결혼·궁합·재혼',
    concept: '달 아래 붉은 실로 짝을 잇는 아씨(월하노인 설화). 결혼 시기·배우자 자리, 두 사람 궁합, 두 번째 인연과 새 출발까지.',
    line: '평생 함께할 실이라면, 달빛 아래서 함께 살펴봐요.',
    look: '긴 흑발 아가씨, 붉은 한복·매화 비녀, 붉은 실 감은 두루마리, 보름달 창 (레퍼런스: 두루마리 든 아씨)',
    items: ['marriage', 'match', 'remarry'],
    tone: ['#7a2e4a', '#24101e', '#ffd6e4'],
  },


  {
    id: 'jaun',
    name: '자운 할매',
    hanja: '子雲',
    role: '자녀·아이',
    concept: '아이 복을 살피는 푸근한 할매. 자녀 인연과 시기, 우리 아이 기질과 잘 키우는 법.',
    line: '아가 복은 하늘이 주는 거여. 어디 한번 볼까나.',
    look: '하얀 쪽머리 할머니, 쪽빛 저고리, 색동 복주머니, 구름 무늬',
    items: ['child', 'family'],
    tone: ['#3f6aa0', '#121f38', '#cfe2ff'],
  },
  {
    id: 'heukjeop',
    name: '흑접 무녀',
    hanja: '黑蝶',
    role: '귀신 사주',
    concept: '검은 나비를 부리는 무녀. 내 사주에 서린 밤의 기운·예민함·직감을 괴담처럼 재미있게(겁주지 않게) 풀어 줌.',
    line: '쉿… 당신 사주에도 밤에만 깨어나는 기운이 있어요.',
    look: '흑백 한복·나전 문양, 푸른 나비, 둥근 자개 달, 검은 바탕 (레퍼런스: 나비와 무녀)',
    items: ['spirit'],
    tone: ['#2b2b3a', '#08080e', '#b9c8ff'],
  },
  {
    id: 'cheongmyeong',
    name: '청명 선생',
    hanja: '淸明',
    role: '신년운세',
    concept: '천문도를 읽는 수염 난 학자. 다가올 해의 세운이 내 원국과 만나는 한 해 흐름.',
    line: '내년 바람이 어느 쪽에서 부는지 함께 봅시다.',
    look: '수염 기른 중년 학자, 흰·자주 도포, 태극 패, 혼천의·천문도 (레퍼런스: 태극 패 든 학자)',
    items: ['newyear', 'year'],
    tone: ['#6a3a2a', '#1f100b', '#ffd2a8'],
  },
  {
    id: 'seorin',
    name: '서린 천기',
    hanja: '天機',
    role: '이달·오늘의 운세',
    concept: '별 지도로 날마다·달마다 흐름을 계산하는 천기성의 여인. 이번 달 계획표와 오늘·내일 일진, 띠별 운세.',
    line: '이번 달 별자리 배치, 벌써 다 계산해 뒀어요.',
    look: '긴 흑발 여인, 남색 재킷, 빛나는 별 지도·톱니 천문의, 투명 화면 (레퍼런스: 天機星)',
    items: ['month', 'today', 'tomorrow', 'date', 'tti'],
    tone: ['#2d3f8a', '#0c1230', '#c9d4ff'],
  },

  // 기존 도사 (재물·타로) — 그대로 둠
  {
    id: 'geumhwi',
    name: '금휘 도령',
    hanja: '金輝',
    role: '재물·직업',
    concept: '금빛 주판을 든 도령. 돈이 들어오는 길과 모이는 길, 어울리는 일.',
    line: '버는 길과 모이는 길은 따로 있소.',
    look: '금빛 도포 청년, 주판·엽전 꿰미',
    items: ['money', 'career'],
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
export const portraitSrc = (d, w = 540) => (d && !d.supporting ? `/dosa/${d.id}@${w}.${w >= 1080 ? 'jpg' : 'webp'}` : null);
