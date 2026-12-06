// 메인 카드·상단 메뉴(GNB)에 함께 쓰는 콘텐츠 목록.
// status
//   live   — 지금 쓸 수 있음. topic 이 있으면 결과 화면에서 그 풀이 주제를 바로 시작한다.
//   soon   — 로그인 없이 만들 수 있지만 아직 안 만든 것 (클릭 시 '준비중')
//   login  — 기록 저장·회원 기능이 있어야 하는 것 (카카오 로그인 등 회원 기능이 생기면 연다)
//   hold   — 사이트 규칙(CLAUDE.md)과 부딪혀 보류: 이름을 받는 것, 얼굴 사진, 부적·살풀이
// glyph 는 카드 상징 한자, el 은 상징 색(오행).
import { NEXT_YEAR } from './topics.js';

// 2026-11-15 사용자 지시로 GNB 압축: 5묶음 → 3묶음 (궁합은 사주로, 풀이(타로 등)는 운세로). label = 메인 카드 묶음 제목, nav = 상단 메뉴 글자
export const GROUPS = [
  { id: 'saju', label: '사주·궁합', nav: '사주' },
  { id: 'fortune', label: '운세·타로', nav: '운세' },
  { id: 'luck', label: '행운', nav: '행운' },
];

export const CONTENTS = [
  { id: 'free', group: 'saju', title: '무료 사주', desc: '내 사주의 핵심만 가볍게, 무료로', glyph: '福', el: 'wood', status: 'live', topic: 'free', hook: '내 사주, 핵심만 먼저 볼까' },
  { id: 'life', group: 'saju', title: '평생 사주', desc: '타고난 성향부터 10년마다 바뀌는 대운까지', glyph: '命', el: 'earth', status: 'live', topic: 'overall', hook: '나라는 사람의 설계도' },
  { id: 'newyear', group: 'saju', title: `${NEXT_YEAR} 신년운세`, desc: '한 해의 흐름과 계절마다 운', glyph: '新', el: 'fire', status: 'live', topic: 'newyear', path: '/newyear', bubble: '새해를 준비할 때예요', hook: '다가올 해, 어떤 바람이 불까' },
  // 2026-12-02 한지 리뉴얼: 결과 화면 주제 칩이던 연애·재물·직업·올해 운세를 도사 묶음 카드로도 올림 (무료 풀이)
  { id: 'love', group: 'saju', title: '연애 사주', desc: '관계에서 드러나는 나와 인연의 흐름', glyph: '戀', el: 'fire', status: 'live', topic: 'love', path: '/story/love', hook: '자꾸 끌리는 그 사람의 정체' },
  { id: 'money', group: 'saju', title: '재물운', desc: '돈을 버는 길과 모이는 길', glyph: '財', el: 'metal', status: 'live', topic: 'money', hook: '돈이 새는 구멍, 쌓이는 길' },
  { id: 'career', group: 'saju', title: '직업·적성', desc: '일하는 방식과 어울리는 분야', glyph: '業', el: 'wood', status: 'live', topic: 'career', hook: '나한테 맞는 일은 뭘까' },
  { id: 'family', group: 'saju', title: '가족 사주', desc: '부모·형제·자녀와 나의 거리', glyph: '家', el: 'earth', status: 'live', topic: 'family', hook: '가족인데 왜 이렇게 어려울까' }, // 2026-12-02
  { id: 'health', group: 'saju', title: '건강 사주', desc: '타고난 체질 경향과 생활 리듬', glyph: '康', el: 'water', status: 'live', topic: 'health', hook: '요즘 왜 이렇게 지칠까' }, // 2026-12-02
  // 2026-12-02 사용자 지시: 도사 10명 — 재회·결혼·자녀·재혼·이달의 운세·그림자 사주
  { id: 'reunion', group: 'saju', title: '재회운', desc: '다시 이어질 인연인지, 연락이 닿을 때', glyph: '再', el: 'fire', status: 'live', topic: 'reunion', path: '/story/reunion', hook: '끊어진 인연, 다시 이어질까' },
  { id: 'marriage', group: 'saju', title: '결혼운', desc: '결혼 시기와 배우자 자리', glyph: '婚', el: 'fire', status: 'live', topic: 'marriage', hook: '나는 언제, 어떤 사람과' },
  { id: 'child', group: 'saju', title: '자녀운', desc: '자녀 인연과 우리 아이와의 관계', glyph: '子', el: 'water', status: 'live', topic: 'child', hook: '우리 아이와 나는 어떤 사이' },
  { id: 'remarry', group: 'saju', title: '재혼운', desc: '두 번째 인연과 새로 시작할 때', glyph: '春', el: 'wood', status: 'live', topic: 'remarry', hook: '다시 시작해도 괜찮을까' },
  { id: 'month', group: 'fortune', title: '이달의 운세', desc: '이번 달 월건으로 본 한 달 흐름', glyph: '月', el: 'water', status: 'live', topic: 'month', hook: '이번 달은 어떻게 흘러갈까' },
  { id: 'spirit', group: 'fortune', title: '숨은 성격 사주', desc: '남들은 잘 모르는 내 속마음·숨은 성격', glyph: '影', el: 'water', status: 'live', topic: 'spirit', hook: '밤이면 깨어나는 내 안의 기운' },
  { id: 'tojeong', group: 'saju', title: '토정비결', desc: '144괘로 보는 한 해와 달마다 운', glyph: '卦', el: 'earth', status: 'soon' },

  { id: 'today', group: 'fortune', title: '오늘의 운세', desc: '오늘 일진과 내 원국이 만나는 하루', glyph: '今', el: 'wood', status: 'live', topic: 'today', hook: '오늘 하루는 어떨까' },
  { id: 'tomorrow', group: 'fortune', title: '내일의 운세', desc: '내일을 미리 준비하는 조언', glyph: '明', el: 'fire', status: 'live', topic: 'tomorrow', hook: '내일을 미리 준비하려면' },
  { id: 'date', group: 'fortune', title: '지정일 운세', desc: '중요한 날, 그날의 기운 미리 보기', glyph: '日', el: 'metal', status: 'live', topic: 'date', hook: '그날, 잘 치를 수 있을까' },

  { id: 'year', group: 'fortune', title: '올해 운세', desc: '올해 세운과 지금 대운의 흐름', glyph: '歲', el: 'earth', status: 'live', topic: 'year', hook: '올해 남은 흐름은' },

  { id: 'diary', group: 'fortune', title: '운세 일기', desc: '하루를 한 줄로 남기고 나에게 맞는 일진 찾기', glyph: '記', el: 'wood', status: 'live', path: '/my/diary', hook: '오늘을 한 줄로 남기기' }, // 2026-11-19 리텐션 ③
  { id: 'tti', group: 'fortune', title: '오늘의 띠별 운세', desc: '입력 없이 바로 보는 12띠 오늘 운세', glyph: '支', el: 'earth', status: 'live', path: '/tti', hook: '우리 띠 오늘 운세는' },

  { id: 'match', group: 'saju', title: '사주 궁합', desc: '두 사람의 사주가 얼마나 잘 맞는지', glyph: '合', el: 'fire', status: 'live', topic: 'match', hook: '두 사람 사주가 만나면' },
  { id: 'iljoo', group: 'saju', title: '일주 캐릭터', desc: '태어난 날로 보는 60가지 나의 성격 캐릭터', glyph: '日', el: 'fire', status: 'off', path: '/iljoo', hook: '내가 태어난 날은 어떤 모습일까' }, // 2026-11-19 리텐션 ①
  { id: 'namematch', group: 'saju', title: '이름 궁합', desc: '이름 두 개로 알아보는 우리 사이의 케미', glyph: '緣', el: 'wood', status: 'live', path: '/name-match', hook: '이름으로 보는 우리 사이' },

  { id: 'byeolmaru', group: 'luck', title: '별마루', desc: '밤하늘 마당을 걸으며 별을 헤아리고 쉬어 가기', glyph: '星', el: 'water', status: 'off', path: '/byeolmaru', feature: true, hook: '밤하늘 마당에서 쉬어 가기' },
  { id: 'number', group: 'luck', title: '행운의 번호', desc: '천둥도사가 하루 한 번 뽑아 주는 6개의 숫자', glyph: '數', el: 'water', status: 'off', path: '/lucky', hook: '오늘의 숫자 여섯 개' },
  { id: 'blessing', group: 'luck', title: '천생복덕운', desc: '타고난 복을 활용하는 방법', glyph: '福', el: 'earth', status: 'soon' },
  { id: 'moving', group: 'luck', title: '이사택일', desc: '한눈에 보는 이사하기 좋은 날', glyph: '移', el: 'wood', status: 'soon' },
  { id: 'grow', group: 'luck', title: '천동이 키우기', desc: '매일 할 일로 기운을 모아 천동이를 깨워요', glyph: '育', el: 'earth', status: 'off', path: '/my/grow', hook: '천동이를 깨워 볼까' }, // 2026-11-19 리텐션 ② — 2026-12-03 천동이 캐릭터를 빼며 숨김
  { id: 'wish', group: 'luck', title: '소원 빌기', desc: '소원을 하늘에 띄우고 서로 응원하기', glyph: '願', el: 'water', status: 'off', path: '/wish', hook: '하늘에 띄우는 내 소원' },
  { id: 'charm', group: 'luck', title: '행운의 부적', desc: '지금 나에게 필요한 행운을 펼치기', glyph: '符', el: 'fire', status: 'off', path: '/talisman', hook: '지금 필요한 행운은' },
  { id: 'sal', group: 'luck', title: '살풀이', desc: '원국의 살(煞), 겁내지 않고 이해하기', glyph: '解', el: 'metal', status: 'hold' },

  { id: 'ask', group: 'fortune', title: '천둥도사에게 묻기', desc: '내 사주로 궁금한 걸 물어봐요', glyph: '問', el: 'water', status: 'soon' },
  { id: 'dream', group: 'fortune', title: '꿈해몽', desc: '해몽 풀이에 내 사주를 더해서', glyph: '夢', el: 'water', status: 'soon' },
  { id: 'tarot', group: 'fortune', title: '타로', desc: '카드를 골라 천둥도사에게 묻기', glyph: '牌', el: 'metal', status: 'live', path: '/tarot', hook: '지금 내 마음은 어디로' },
  { id: 'psych', group: 'fortune', title: '심리풀이', desc: '몇 가지 질문으로 보는 지금 내 마음', glyph: '心', el: 'fire', status: 'soon' },
  { id: 'name', group: 'fortune', title: '이름풀이', desc: '내 이름에 담긴 뜻과 기운', glyph: '名', el: 'wood', status: 'hold' },
  { id: 'face', group: 'fortune', title: '관상', desc: '얼굴에 적힌 운명 알아보기', glyph: '相', el: 'earth', status: 'hold' },
];

// ── 메인 큐레이션 + 상단 메뉴 (2026-12-02 사용자 지시: '사주·운세·궁합·풀이' 대신 연애·결혼·가족·건강·신년운세·나처럼 직관적인 메뉴,
//    레퍼런스 사이트 구성 — 상단 고정 탭 → 큰 배너 → 내 얘기 같은 고민 → 처음이라면 → 무료 띠 → 고민별 묶음 → 하루 운세 → 가볍게)
// MENU 는 Layout 의 상단 고정 탭(GNB). 메인(/?c=id)에서 그 묶음만 보여 줌.
export const MENU = [
  { id: 'all', label: '전체' },
  { id: 'love', label: '연애' },
  { id: 'reunion', label: '재회' },
  { id: 'marriage', label: '결혼' },
  { id: 'family', label: '가족' },
  { id: 'me', label: '나' },
  { id: 'money', label: '재물' },
  { id: 'health', label: '건강' },
  { id: 'newyear', label: '신년운세' },
  { id: 'month', label: '이달 운세' },
  { id: 'today', label: '오늘 운세' },
  { id: 'spirit', label: '숨은 성격' },
  { id: 'tarot', label: '타로' },
  { id: 'fun', label: '행운' },
];
export const CONCERNS = MENU; // 예전 이름
// 고민 묶음 — 문장은 사주천문이 새로 쓴 것. menu = 어느 탭에서 보이는지, wide = 가로로 긴 배너 카드
export const SECTIONS = [
  { id: 'sec-love', menu: ['love'], seal: '戀', dosa: 'hongseon', title: '읽씹 하나에 밤새 뒤척였다면', items: ['love', 'namematch', 'tarot'] },
  { id: 'sec-reunion', menu: ['reunion', 'love'], seal: '緣', dosa: 'hongseon', title: '끝난 줄 알았는데, 자꾸 생각난다면', items: ['reunion', 'love'] },
  { id: 'sec-marriage', menu: ['marriage', 'love'], seal: '婚', dosa: 'wolha', title: '평생 같이 걸을 사람을 찾는다면', items: ['marriage', 'match', 'namematch'] },
  { id: 'sec-remarry', menu: ['marriage'], seal: '春', dosa: 'wolha', title: '두 번째 봄을 기다린다면', items: ['remarry', 'marriage'] },
  { id: 'sec-family', menu: ['family'], seal: '家', dosa: 'jaun', title: '가족인데 왜 이렇게 어려울까', items: ['child', 'family'] },
  { id: 'sec-me', menu: ['me'], seal: '我', dosa: 'cheondung', title: '나도 나를 잘 모르겠다면', items: ['life', 'free'], anchor: 'saju' },
  { id: 'sec-money', menu: ['money', 'me'], seal: '財', dosa: 'mansuk', title: '통장이 늘 제자리라면', items: ['money', 'career'] },
  { id: 'sec-health', menu: ['health'], seal: '康', dosa: 'cheondung', title: '요즘 유난히 지치고 무겁다면', items: ['health', 'today'] },
  { id: 'sec-year', menu: ['newyear'], seal: '年', dosa: 'cheongmyeong', title: '다가올 해를 미리 그려 보고 싶다면', items: ['newyear', 'year'] },
  { id: 'sec-month', menu: ['month', 'today'], seal: '月', dosa: 'seorin', title: '이번 달, 계획부터 세우고 싶다면', items: ['month', 'year'] },
  { id: 'sec-spirit', menu: ['spirit'], seal: '影', dosa: 'heukjeop', title: '밤만 되면 유난히 예민해진다면', items: ['spirit'] },
  { id: 'sec-today', menu: ['today'], seal: '日', dosa: 'seorin', title: '아침마다 한 장씩 넘기는 운세', items: ['today', 'tomorrow', 'tti', 'date'], wide: true, anchor: 'fortune' },
  { id: 'sec-tarot', menu: ['tarot'], seal: '星', dosa: 'seoa', title: '마음이 복잡한 밤엔 카드 한 장', items: ['tarot'] },
];
// 메인 '전체'에서 고민 묶음 13개를 길게 늘어놓는 대신 한 칸에서 탭으로 고름 (2026-12-02 사용자 지시: 세로 스크롤이 너무 김)
// 도사 한 명 = 탭 하나, 풀이는 그 도사가 맡은 것(dosas.js items). 고민별 메뉴(?c=love 등)에서는 예전처럼 묶음을 다 보여 줌.
export const CONCERN_TABS = [
  { dosa: 'hongseon', label: '연애·재회', title: '읽씹 하나에 밤새 뒤척였다면' },
  { dosa: 'wolha', label: '결혼·궁합', title: '평생 같이 걸을 사람을 찾는다면' },
  { dosa: 'jaun', label: '가족', title: '가족인데 왜 이렇게 어려울까' },
  { dosa: 'cheondung', label: '나·건강', title: '나도 나를 잘 모르겠다면', anchor: 'saju' },
  { dosa: 'mansuk', label: '재물·직업', title: '통장이 늘 제자리라면' },
  { dosa: 'cheongmyeong', label: '신년운세', title: '다가올 해를 미리 그려 보고 싶다면' },
  { dosa: 'seorin', label: '오늘·이달', title: '아침마다 한 장씩 넘기는 운세', wide: true, anchor: 'fortune' },
  { dosa: 'heukjeop', label: '그림자', title: '밤만 되면 유난히 예민해진다면' },
  { dosa: 'seoa', label: '타로', title: '마음이 복잡한 밤엔 카드 한 장' },
];
// 메인 '전체' 고민별 섹션 (2026-12-02 사용자 지시: 맨 위 큰 도사 배너 다음부터 사람들이 가장 많이 고민하는 순서로 섹션을 나눔 —
//   나를 알아봐요 → 연애 → 결혼·궁합 → 돈과 일 → 가족 → 한 해 흐름 → 오늘 → 마음). sub = 이런 사람에게(고민 문장), dosa 가 없으면 도사 줄 없음.
// 2026-12-03 사용자 지시 '흥미를 느낄 만한 섹션을 앞으로, 도사가 달라도 한 묶음으로': 도사별 묶음 대신 고민 주제별로 섞어서.
// 처음 온 사람이 가장 손이 가는 '나' 묶음 → 연말이라 신년 → 마음 가는 사람 → 매일 보는 하루 → 일·가족·몸 → 밤.
// menu = 전체 메뉴(AllMenu)의 묶음 이름 — 메뉴도 이 묶음을 그대로 따름.
export const HOME_SECTIONS = [
  { id: 'hs-me', anchor: 'saju', seal: '我', menu: '나를 읽는 사주', title: '처음이라면, 나부터 읽어 봐요', sub: '타고난 성향·사랑·돈 — 나를 아는 네 갈래', items: ['free', 'life', 'love', 'money'] },
  { id: 'hs-year', anchor: 'newyear', seal: '年', menu: '한 해 흐름', title: '다가올 해, 미리 펼쳐 봐요', sub: '달력 마지막 장 앞에서 한숨이 나온다면', items: ['newyear', 'year', 'month'] },
  { id: 'hs-heart', anchor: 'love', seal: '緣', menu: '인연·궁합', title: '마음이 가는 사람이 있다면', sub: '다시 만날지, 함께 걸을지 궁금할 때', items: ['reunion', 'marriage', 'match', 'remarry', 'namematch'] },
  { id: 'hs-today', anchor: 'fortune', seal: '日', menu: '하루 운세', title: '오늘 하루, 한 장씩 넘겨 봐요', sub: '출근길 1분이면 충분해요', dosa: 'seorin', items: ['today', 'tomorrow', 'tti', 'date'] },
  { id: 'hs-life', anchor: 'family', seal: '家', menu: '일·가족·몸', title: '일·가족·몸, 매일 부딪히는 자리', sub: '가까워서 더 어려운 것들을 차분히', items: ['career', 'family', 'child', 'health'] },
  { id: 'hs-mind', anchor: 'mind', seal: '影', menu: '마음·타로', title: '생각 많은 밤이라면 잠깐 들러요', sub: '생각이 많아지고 꿈이 생생해질 때', items: ['spirit', 'tarot'] },
];
// '내 얘기 같다면' — 고민 문장 카드 (누르면 그 풀이로)
export const STORIES = [
  { item: 'love', text: '좋아요 하나에도 의미를 찾게 되는 사람' },
  { item: 'reunion', text: '헤어졌는데 아직 프로필을 몰래 보는 사람' },
  { item: 'marriage', text: '결혼 얘기만 나오면 말을 돌리게 되는 사람' },
  { item: 'family', text: '가족에게만은 말이 곱게 안 나가는 사람' },
  { item: 'money', text: '월급날이 지나면 통장이 금세 조용해지는 사람' },
  { item: 'spirit', text: '밤만 되면 생각이 많아지고 꿈이 생생한 사람' },
  { item: 'health', text: '쉬어도 쉰 것 같지 않은 요즘인 사람' },
  { item: 'newyear', text: '달력 마지막 장을 보면 한숨부터 나오는 사람' },
  { item: 'life', text: '남들 말 말고 내 기준이 궁금한 사람' },
];
export const FIRST_ITEMS = ['free', 'today', 'month', 'life', 'newyear', 'match']; // 뭘 볼지 모르겠다면
export const FUN_ITEMS = ['charm', 'number', 'wish', 'diary']; // 행운 — 잠깐 쉬어 가는 놀이 (anchor luck)
// 맨 위 큰 배너 (넘기기)
export const BANNERS = [ // 도사마다 한 장 (2026-12-03: 아래 캡션에 도사 한마디 say)
  { item: 'life', kicker: '천둥도사의', title: '평생 사주', say: '하늘이 새긴 여덟 글자, 내가 읽어 주마' },
  { item: 'love', kicker: '홍선 도령의', title: '연애 사주', say: '당신의 인연이 언제 오는지, 부채 끝으로 짚어 볼게요' }, // 2026-12-06 사용자 지시: 재회운 → 연애 사주('내 인연은 언제 올까?' 그림)
  { item: 'marriage', kicker: '월하 아씨의', title: '결혼운', say: '달빛 아래, 당신의 붉은 실을 따라가 볼게요' },
  { item: 'child', kicker: '자운 할매의', title: '자녀운', say: '우리 아이 속마음, 할매가 들여다봐 줄게' },
  { item: 'spirit', kicker: '흑접 무녀의', title: '숨은 성격 사주', say: '밤의 나비가 남들은 모르는 당신 속마음을 비춰요' },
  { item: 'newyear', kicker: '청명 선생의', title: '신년운세', say: '다가올 해의 흐름, 한 장씩 정리해 드릴게요' },
  { item: 'month', kicker: '서린 천기의', title: '이달의 운세', say: '이번 달의 리듬, 별의 시계로 읽어요' },
  { item: 'money', kicker: '만석 도령의', title: '재물운', say: '돈이 새는 구멍부터 막고 시작하죠' },
  { item: 'tarot', kicker: '별아기 서아의', title: '타로 한 장', say: '카드 한 장에 지금 마음이 담겨 있어요' },
];

// 배너 카드 뒷면 — 가운데 카드를 누르면 뒤집혀 무엇을 알려 주는지 3줄 (2026-12-06 사용자 지시, 풀이 책 장 내용에서)
export const BANNER_POINTS = {
  life: ["타고난 사주와 기본 성향", "재물운", "직업운", "연애운과 결혼운", "건강운", "가족운과 대인관계", "인생의 전반적인 흐름"], // LifeReport SECTIONS 와 같게
  love: ["되풀이되는 내 연애 패턴", "끌리는 사람, 곁에 두면 지치는 사람", "잘 맞는 인연과 만나기 쉬운 때"],
  marriage: ["내가 그리는 결혼의 모양", "함께 살면 편한 사람, 지치는 사람", "결혼 이야기가 움직이는 때"],
  child: ["내가 타고난 부모의 모습", "아이와 부딪히는 자리와 푸는 법", "앞으로 12달, 아이와 잘 통하는 달"],
  spirit: ["낮의 얼굴과 밤의 마음", "눌러 둔 감정과 예민함", "그림자와 화해하는 열두 달"],
  newyear: ["지난 한 해 돌아보기", "새해 총운", "재물운", "직업운", "합격운과 당첨운", "연애운", "가족과 귀인", "건강과 컨디션", "분기별 운세", "길흉육조"], // NewYearStory CH 와 같게
  month: ["이번 달의 바탕 리듬", "네 주로 나눠 보는 한 달", "시작할 것과 마무리할 것"],
  money: ["돈이 들어오는 나만의 길", "돈이 새는 자리와 막는 법", "앞으로 1년, 돈의 달력"],
  tarot: ["지금 마음을 비추는 카드", "지나온 일·지금·다가올 일의 흐름", "서아가 건네는 한마디"],
};

// 메인 맨 위 "지금 마음이 어때요?" — 고르면 맞는 풀이로 바로 (2026-12-06 사용자 지시)
export const MOOD_CHIPS = [
  { text: "연락을 기다리는 중", item: "love" },
  { text: "헤어진 사람이 생각나요", item: "reunion" },
  { text: "그냥 내가 궁금해요", item: "free" },
  { text: "돈이 안 모여요", item: "money" },
  { text: "이 일이 맞나 싶어요", item: "career" },
  { text: "결혼, 해도 될까", item: "marriage" },
  { text: "가족 때문에 지쳐요", item: "family" },
  { text: "요즘 쉬어도 피곤해요", item: "health" },
  { text: "나도 내 마음을 모르겠어요", item: "spirit" },
  { text: "새해가 걱정돼요", item: "newyear" },
  { text: "생각 많은 밤", item: "tarot" },
];
// 카드 아래 한 줄: 도사가 직접 말 거는 문장 (2026-12-03 사용자 지시 '워딩 참고' — 문장은 새로 씀)
// 카드 한 줄 (2026-12-03 사용자 지시로 다시 기획): 도사 말투 대신 '무엇을 알 수 있는지 / 언제 필요한지'를 바로 알게
// 카드 위 배지 (2026-12-03 사용자 지시): 무료 풀이는 '무료', 많이 찾을 만한 풀이는 궁금증을 건드리는 한마디.
// 지어낸 숫자·'○○명이 봤어요' 같은 말은 쓰지 않음(표시광고법) — 질문·약속 말투로만.
export const CARD_BADGE = {
  free: { kind: 'free', text: '무료' },
  today: { kind: 'free', text: '무료' },
  tomorrow: { kind: 'free', text: '무료' },
  tti: { kind: 'free', text: '무료' },
  date: { kind: 'free', text: '무료' },
  namematch: { kind: 'free', text: '무료' },
  life: { kind: 'hot', label: '추천', text: '나는 언제쯤 풀릴까' }, // 2026-12-06 사용자 지시: 실제 고민 말투
  love: { kind: 'hot', label: '추천', text: '좋은데, 왜 자꾸 서운할까' }, // 2026-12-06 사용자 지시: 연인 사이 실제 고민으로
  reunion: { kind: 'hot', label: '추천', text: '그 사람, 다시 돌아올까?' },
  newyear: { kind: 'hot', label: '추천', text: '2027년, 나에게 무슨 일이?' },
};

export const CARD_SAY = {
  free: '타고난 성격·강점·올해 한마디를 무료로',
  life: '성격·재물·일·인연·10년 흐름까지 한 번에',
  iljoo: '태어난 날로 보는 나의 성격 캐릭터',
  health: '자주 지치는 이유와 나에게 맞는 생활 리듬',
  love: '내 연애 스타일과 잘 맞는 사람, 인연이 오는 때',
  reunion: '헤어진 그 사람과 다시 이어질 가능성',
  namematch: '두 사람 이름만으로 보는 궁합 점수',
  marriage: '결혼 시기와 나와 맞는 배우자 모습',
  match: '두 사람 생년월일로 보는 궁합과 조심할 점',
  remarry: '다시 시작할 인연이 오는 때와 마음가짐',
  money: '돈이 모이는 방식·새는 곳·재물이 오는 때',
  career: '나에게 맞는 일과 이직·창업하기 좋은 때',
  child: '아이의 타고난 기질과 나와의 관계',
  family: '부모·형제와 부딪히는 이유와 풀어 가는 법',
  newyear: '새해 열두 달 흐름과 조심할 달',
  year: '올해 남은 달 중 힘을 실을 때',
  month: '이번 달 좋은 날·조심할 날',
  today: '오늘 하루 운세와 시간대별 흐름',
  tomorrow: '내일 운세를 미리 확인',
  tti: '우리 띠의 오늘 운세',
  date: '면접·고백·계약 등 그날의 운세',
  spirit: '남들은 모르는 나의 속마음과 숨은 성격',
  tarot: '지금 고민에 카드 한 장으로 답 듣기',
};
// 이야기 맛보기가 있는 풀이는 카드에서 바로 /story 로 (2026-12-02)
for (const id of ['health', 'spirit', 'marriage', 'remarry', 'child', 'family', 'money', 'career', 'year', 'month', 'namematch', 'free', 'life', 'match', 'today', 'tomorrow', 'date', 'newyear', 'tarot', 'tti']) {
  const c = CONTENTS.find((x) => x.id === id);
  if (c) c.path = `/story/${id}`;
}
export const contentById = (id) => CONTENTS.find((c) => c.id === id) || null;

export const SOON_MESSAGE = {
  soon: '준비중이에요. 곧 열려요!',
  login: '준비중이에요. 로그인 기능과 함께 열려요.',
  hold: '준비중이에요.',
};
