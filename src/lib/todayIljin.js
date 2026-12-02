// 메인 맨 위 '오늘의 일진' 띠 (2026-12-02 디자인 전면 수정) — KST 오늘 날짜만으로 계산, 서버·풀이 비용 없음.
// 무거운 lunar-javascript 를 메인 묶음에 넣지 않으려고 Home 이 import() 로 따로 불러옴.
import lunar from 'lunar-javascript';
import { iljooInfo, STEM_INFO, BRANCH_INFO } from './iljoo.js';

const { Solar } = lunar;
const BRANCH_EL = { 子: 'water', 亥: 'water', 寅: 'wood', 卯: 'wood', 巳: 'fire', 午: 'fire', 申: 'metal', 酉: 'metal', 辰: 'earth', 戌: 'earth', 丑: 'earth', 未: 'earth' };
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export function todayIljin(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const y = +p.year, m = +p.month, d = +p.day;
  const lu = Solar.fromYmd(y, m, d).getLunar();
  const day = lu.getDayInGanZhi();
  const month = lu.getMonthInGanZhiExact();
  const info = iljooInfo(day);
  const lm = lu.getMonth();
  return {
    ymd: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    solar: `${m}월 ${d}일 ${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}요일`,
    lunar: `음력 ${lm < 0 ? '윤' : ''}${Math.abs(lm)}월 ${lu.getDay()}일`,
    day,
    month,
    dayKo: info.ko,
    nickname: info.nickname,
    stemEl: STEM_INFO[day[0]].el,
    branchEl: BRANCH_EL[day[1]],
    animal: BRANCH_INFO[day[1]].animal,
  };
}
