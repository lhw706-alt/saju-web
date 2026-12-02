// 풀이 전 추가 질문 (2026-12-03 사용자 지시: "재물운은 재산·목표, 적성·직업도 관련 질문을 포함해 사주 정확도를 높여")
// 생년월일 입력 뒤 고르기만 하는 질문 — 직접 쓰는 칸이 없어 이름·연락처 같은 개인 정보가 들어오지 않음. 건너뛸 수 있음.
// 화면(AskStep)·서버(saju-reading.mjs askText)가 같이 씀. 고른 답은 입력값(input.ask = { set, a: { 질문id: 답id } })에 붙어
// 이 탭의 sessionStorage 에만 있고, 서버는 풀이 요청에 글로 옮겨 넣기만 함(따로 저장하지 않음).
const Q = (id, q, opts) => ({ id, q, opts: opts.map(([oid, label]) => ({ id: oid, label })) });

const NOW_WORRY = Q('worry', '요즘 가장 마음이 쓰이는 건 무엇인가요?', [['work', '일·진로'], ['money', '돈'], ['love', '연애·결혼'], ['family', '가족'], ['health', '건강·컨디션'], ['self', '나 자신(성격·마음)']]);

export const ASKS = {
  free: [NOW_WORRY],
  life: [
    NOW_WORRY,
    Q('job', '지금 무엇을 하고 있나요?', [['student', '학생'], ['seeking', '취업 준비'], ['employee', '직장인'], ['owner', '사업·자영업'], ['freelance', '프리랜서'], ['rest', '쉬는 중·집안일']]),
  ],
  health: [
    Q('state', '요즘 몸 상태는 어떤가요?', [['tired', '자주 피곤해요'], ['sleep', '잠이 잘 안 와요'], ['stress', '스트레스가 많아요'], ['digest', '속이 자주 불편해요'], ['fine', '특별히 없어요']]),
    Q('life', '하루 생활은 어떤 편인가요?', [['desk', '오래 앉아 있어요'], ['move', '많이 움직여요'], ['night', '밤낮이 자주 바뀌어요'], ['regular', '꽤 규칙적이에요']]),
  ],
  love: [
    Q('status', '지금 연애 상태는요?', [['single', '오래 혼자예요'], ['some', '썸 타는 사람이 있어요'], ['crush', '짝사랑 중이에요'], ['dating', '연애 중이에요'], ['ended', '얼마 전 헤어졌어요']]),
    Q('worry', '가장 궁금한 건요?', [['when', '인연이 언제 오는지'], ['who', '나와 맞는 사람'], ['future', '지금 사람과의 앞날'], ['pattern', '연애가 늘 같은 식으로 끝나는 이유']]),
  ],
  reunion: [
    Q('since', '헤어진 지 얼마나 됐나요?', [['m1', '한 달 안'], ['m6', '반년 안'], ['y1', '1년 안'], ['y1+', '1년이 넘었어요']]),
    Q('who', '이별은 누가 먼저 말했나요?', [['me', '내가'], ['them', '상대가'], ['both', '서로 정리했어요']]),
    Q('contact', '지금 연락은요?', [['some', '가끔 해요'], ['none', '끊겼어요'], ['block', '차단됐어요']]),
  ],
  marriage: [
    Q('status', '지금 상황은요?', [['single', '혼자예요'], ['dating', '연애 중이에요'], ['plan', '결혼을 준비하고 있어요']]),
    Q('worry', '가장 궁금한 건요?', [['when', '결혼 시기'], ['who', '어떤 배우자를 만날지'], ['sure', '지금 사람과 결혼해도 될지'], ['life', '결혼 뒤 생활·돈']]),
  ],
  match: [
    Q('rel', '두 사람은 어떤 사이인가요?', [['lover', '연인'], ['some', '썸'], ['spouse', '부부'], ['friend', '친구·동료']]),
    Q('worry', '가장 걱정되는 건요?', [['char', '성격 차이'], ['talk', '연락·표현 방식'], ['money', '돈·생활 습관'], ['future', '앞으로의 미래']]),
  ],
  remarry: [
    Q('status', '지금 상황은요?', [['alone', '혼자 지내요'], ['seeing', '만나는 사람이 있어요'], ['plan', '재혼을 준비하고 있어요']]),
    Q('worry', '가장 마음 쓰이는 건요?', [['when', '새 인연이 오는 때'], ['kids', '아이·가족과의 관계'], ['hurt', '다시 상처받을까 봐'], ['who', '어떤 사람이 맞을지']]),
  ],
  money: [
    Q('now', '지금 돈 상황은 어떤가요?', [['saving', '조금씩 모으고 있어요'], ['debt', '빚을 갚고 있어요'], ['uneven', '수입이 들쭉날쭉해요'], ['spend', '큰 지출을 앞두고 있어요'], ['spare', '여유가 좀 있어요']]),
    Q('income', '주된 수입은요?', [['salary', '월급'], ['business', '사업·장사'], ['freelance', '프리랜서·부업'], ['none', '아직 수입이 없어요']]),
    Q('goal', '가장 이루고 싶은 목표는요?', [['lump', '목돈 모으기'], ['house', '내 집 마련'], ['side', '부수입 만들기'], ['start', '창업·사업 자금'], ['clear', '빚 정리']]),
  ],
  career: [
    Q('now', '지금 무엇을 하고 있나요?', [['student', '학생'], ['seeking', '취업 준비'], ['employee', '직장인'], ['owner', '사업·자영업'], ['freelance', '프리랜서'], ['rest', '쉬는 중']]),
    Q('like', '끌리는 일은 어느 쪽인가요?', [['people', '사람을 돕고 만나는 일'], ['make', '만들고 기획하는 일'], ['number', '숫자·분석하는 일'], ['words', '말·글·가르치는 일'], ['hands', '몸·손으로 하는 일'], ['unknown', '아직 모르겠어요']]),
    Q('worry', '가장 고민되는 건요?', [['move', '이직할지 말지'], ['fit', '지금 일이 맞는지'], ['rise', '승진·인정받기'], ['start', '창업할 때'], ['path', '진로 방향 자체']]),
  ],
  child: [
    Q('age', '아이는 몇 살 즈음인가요?', [['baby', '아직 어려요(유아)'], ['elem', '초등학생'], ['teen', '중·고등학생'], ['adult', '다 컸어요'], ['plan', '아직 없어요(계획 중)']]),
    Q('worry', '가장 궁금한 건요?', [['nature', '타고난 성격'], ['study', '공부·진로'], ['bond', '나와의 관계'], ['when', '아이가 오는 때']]),
  ],
  family: [
    Q('who', '누구와의 관계가 가장 마음 쓰이나요?', [['parent', '부모님'], ['sibling', '형제자매'], ['spouse', '배우자'], ['child', '자녀'], ['inlaw', '시댁·처가']]),
    Q('worry', '어떤 일이 반복되나요?', [['fight', '자주 부딪혀요'], ['distance', '멀어진 느낌이에요'], ['burden', '책임이 버거워요'], ['money', '돈 문제가 얽혀요']]),
  ],
  newyear: [
    Q('topic', '새해에 가장 궁금한 건요?', [['money', '돈·재물'], ['work', '일·학업'], ['love', '연애·결혼'], ['family', '가족'], ['health', '건강'], ['move', '이사·큰 변화']]),
    Q('wish', '새해에 꼭 이루고 싶은 건요?', [['pass', '합격·이직'], ['save', '돈 모으기'], ['meet', '좋은 인연'], ['keep', '건강 지키기'], ['calm', '마음 편해지기'], ['start', '새로운 시작']]),
  ],
};
ASKS.year = ASKS.newyear;

// 고른 답 확인 → 풀이 요청에 넣을 글 (모르는 값은 버림)
export function askLines(ask) {
  const set = ASKS[ask?.set];
  if (!set || !ask.a || typeof ask.a !== 'object') return [];
  return set
    .map((q) => {
      const o = q.opts.find((x) => x.id === ask.a[q.id]);
      return o ? `- ${q.q.replace(/[?？]$/, '')}: ${o.label}` : null;
    })
    .filter(Boolean);
}
// 풀이 기억하기 키에 붙일 짧은 표시 (답이 다르면 새로 풀이)
export const askSig = (ask) => (ASKS[ask?.set] && ask.a ? `${ask.set}:${ASKS[ask.set].map((q) => ask.a[q.id] || '-').join(',')}` : '');
