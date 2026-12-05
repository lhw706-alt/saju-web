// 활동 배지·레벨 (2026-11-14 리텐션 기획안 3번) — 서버가 회원의 활동 수를 세서(/api/badges) 여기 기준으로 얻은 배지를 정함.
// 배지는 금빛 원판 + 한자 문양(이모지 없음, 화면 src/pages/My.jsx '내 배지' 탭). 배지를 더하면 STAT 이름과 goal 만 정하면 됨.
// 2026-12-05 사용자 지시: 소원·부적·행운의 번호가 닫혀서 지금 있는 기능(풀이·하루 운세·도사·풀이 책·궁합·타로·운세 일기·후기·연속 방문)으로 다시 정함
export const BADGES = [
  { id: 'first', han: '始', name: '첫 풀이', desc: '사주나 운세 풀이를 처음 받았어요', stat: 'readings', goal: 1 },
  { id: 'read10', han: '十', name: '열 번의 풀이', desc: '풀이를 10번 받았어요', stat: 'readings', goal: 10 },
  { id: 'streak3', han: '三', name: '사흘 연속', desc: '3일 연속으로 들렀어요', stat: 'bestStreak', goal: 3 },
  { id: 'streak7', han: '七', name: '이레 연속', desc: '7일 연속으로 들렀어요', stat: 'bestStreak', goal: 7 },
  { id: 'streak15', han: '望', name: '보름 연속', desc: '15일 연속으로 들렀어요', stat: 'bestStreak', goal: 15 },
  { id: 'daily7', han: '日', name: '하루를 묻다', desc: '오늘·내일의 운세를 7번 봤어요', stat: 'daily', goal: 7 },
  { id: 'dosa5', han: '師', name: '다섯 도사', desc: '서로 다른 도사 다섯 명에게 풀이를 받았어요', stat: 'dosas', goal: 5 },
  { id: 'book', han: '書', name: '첫 풀이 책', desc: '도사의 풀이 책을 처음 펼쳤어요', stat: 'books', goal: 1 },
  { id: 'pair', han: '緣', name: '인연을 맞추다', desc: '사주 궁합을 처음 봤어요', stat: 'pair', goal: 1 },
  { id: 'tarot', han: '牌', name: '카드를 펼치다', desc: '타로 풀이를 처음 받았어요', stat: 'tarot', goal: 1 },
  { id: 'diary7', han: '記', name: '운세 일기', desc: '운세 일기를 7장 썼어요', stat: 'diary', goal: 7 },
  { id: 'review', han: '評', name: '첫 후기', desc: '풀이 후기를 처음 남겼어요', stat: 'reviews', goal: 1 },
];
// 레벨: 얻은 배지 수로
export const LEVELS = [
  { min: 0, name: '새내기 별' },
  { min: 2, name: '반짝이는 별' },
  { min: 4, name: '빛나는 별' },
  { min: 7, name: '은하수' },
  { min: 11, name: '천문의 주인' },
];
export function levelOf(earned) {
  let i = 0;
  LEVELS.forEach((l, k) => {
    if (earned >= l.min) i = k;
  });
  return { lv: i + 1, name: LEVELS[i].name, next: LEVELS[i + 1] || null };
}
export const badgeResult = (stats) => BADGES.map((b) => ({ ...b, now: Math.min(stats[b.stat] || 0, b.goal), earned: (stats[b.stat] || 0) >= b.goal }));
