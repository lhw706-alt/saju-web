// 도사 명부 — 고민마다 맞아 주는 도사 (2026-12-02 hanji-renewal)
// Design Ref: docs/02-design/features/hanji-renewal.design.md §3.1
// 이름·설정은 모두 사주천문 세계관(천문·오행)으로 새로 지은 것. 참고 사이트 캐릭터와 무관.
// 도사 대사(line)는 도사마다 말투가 다름 — 화면 안내 문구(해요체)와 구분해서 대사 자리에만 씀.
// items = 맡은 contents.js id. 그림: public/dosa/<id>@1080.jpg · @540.webp (scripts/render-dosa.mjs 가 src/brand/dosaPortraits.js 로 만듦)

export const DOSAS = [
  {
    id: 'cheondung',
    name: '천둥도사',
    hanja: '天動',
    role: '나와 내 그릇',
    line: '네 그릇이 어떤 모양인지, 내가 한번 보아 주마.',
    items: ['life', 'free', 'iljoo', 'health'],
    tone: ['#2f3e6b', '#121a33', '#8fa6e8'], // 카드 그림 자리 색 (위·아래·빛) — 그림이 생기기 전까지 (2026-12-02)
  },
  {
    id: 'yeonhwa',
    name: '연화 아씨',
    hanja: '蓮花',
    role: '연애와 인연',
    line: '마음이 오가는 길도 사주에 다 적혀 있어요.',
    items: ['love', 'match', 'namematch', 'family'],
    tone: ['#b8455b', '#4a1222', '#ffc2cc'],
  },
  {
    id: 'geumhwi',
    name: '금휘 도령',
    hanja: '金輝',
    role: '돈과 일',
    line: '버는 길과 모이는 길은 따로 있소.',
    items: ['money', 'career'],
    tone: ['#a07a2e', '#3a2a0e', '#ffe2a0'],
  },
  {
    id: 'cheongmyeong',
    name: '청명 선생',
    hanja: '淸明',
    role: '한 해의 흐름',
    line: '내년 바람이 어느 쪽에서 부는지 함께 봅시다.',
    items: ['newyear', 'year'],
    tone: ['#1f5a63', '#0b2227', '#a6e3e0'],
  },
  {
    id: 'seoa',
    name: '별아기 서아',
    hanja: '星兒',
    role: '카드 한 장의 길',
    line: '카드를 골라 봐요. 별이 대신 말해 줄 거예요.',
    items: ['tarot'],
    tone: ['#5b3fa0', '#1c1240', '#d4c2ff'],
  },
  {
    id: 'cheondong',
    name: '천동이',
    hanja: '天童',
    role: '매일의 운세',
    line: '오늘 하루도 살짝 열어 볼까요?',
    supporting: true, // 조연 — 초상 대신 기존 천동이 그림, 메인 히어로엔 안 나옴 (2026-12-02 사용자 결정)
    items: ['today', 'tomorrow', 'date', 'tti', 'diary', 'grow'],
    tone: ['#c98a4a', '#5a2f12', '#ffe3bf'],
  },
];

export const dosaById = (id) => DOSAS.find((d) => d.id === id) || null;
export const dosaOfItem = (itemId) => DOSAS.find((d) => d.items.includes(itemId)) || null;
// 초상 이미지 경로 (조연은 없음)
export const portraitSrc = (d, w = 540) => (d && !d.supporting ? `/dosa/${d.id}@${w}.${w >= 1080 ? 'jpg' : 'webp'}` : null);
