// 이야기 맛보기 계산 그림 (2026-12-03 사용자 지시: 결혼운·가족 사주도 궁합·신년운세처럼 장마다 계산 그림)
// 모두 여덟 글자와 그해·그달의 간지로 계산한 값 — 지어낸 수치 없음. DomainStory.jsx 가 이야기마다 골라 씀.
import { seunOf } from '../lib/saju.js';
import { BRANCH_INFO } from '../lib/iljoo.js';
import { GROUP_OF, topGroup } from '../lib/storyLong.js';
import { aheadMonths, isClash } from '../lib/storyScripts.js';

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const HAP = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' }; // 육합
const SAMHAP = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
const has = (x, gods) => gods.includes(x.stemGod) || gods.includes(x.branchGod);
const Blur = ({ on, children }) => (
  <span className={on ? 'is-blur' : undefined} aria-hidden={on || undefined}>
    {children}
  </span>
);

// ── 프로필 카드 (2026-12-06 사용자 지시 '알아보기 쉽지만 세련되게') ──
// 머리: 한자 인장 + 제목, 몸: 항목마다 '이름 / 핵심 한마디 / 풀어 쓴 말' 세 층, 잠긴 항목은 아래 '풀이 책에서 열려요' 묶음.
function splitVal(v) {
  if (typeof v !== 'string') return [v, ''];
  for (const sep of [' — ', ' · ']) {
    const i = v.indexOf(sep);
    if (i > 0) return [v.slice(0, i), v.slice(i + sep.length)];
  }
  return [v, ''];
}
const LockIc = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);
function SeatRow({ k, v, blur }) {
  const [head, rest] = splitVal(v);
  return (
    <li className={blur ? 'is-lock' : undefined}>
      <span className="seat-k">{k}</span>
      <Blur on={blur}>
        <b className="seat-v">{head}</b>
        {rest && <span className="seat-d">{rest}</span>}
      </Blur>
    </li>
  );
}
function Profile({ title, big, rows, note, open }) {
  const shown = rows.filter((r) => open || !r[2]);
  const locked = open ? [] : rows.filter((r) => r[2]);
  return (
    <section className="seat">
      <header className="seat-h">
        <span className="seat-seal" aria-hidden="true">{big}</span>
        <div>
          <small>여덟 글자로 계산했어요</small>
          <p>{title}</p>
        </div>
      </header>
      <ul className="seat-rows">
        {shown.map(([k, v]) => (
          <SeatRow key={k} k={k} v={v} />
        ))}
      </ul>
      {locked.length > 0 && (
        <div className="seat-locked">
          <p className="seat-locked-h">
            <LockIc /> 풀이 책에서 열려요
          </p>
          <ul className="seat-rows">
            {locked.map(([k, v]) => (
              <SeatRow key={k} k={k} v={v} blur />
            ))}
          </ul>
        </div>
      )}
      <p className="seat-note">{note}</p>
    </section>
  );
}

// 결혼운 1장 · 배우자 자리 프로필 — 태어난 날의 지지(일지) + 인연의 별·도화 + 합·충 띠
const SEAT = {
  self: { name: '나와 닮은 기운', line: '친구처럼 말이 통하는 사람과 편해요' },
  give: { name: '챙겨 주는 기운', line: '내가 돌볼 수 있는 사람과 정이 깊어져요' },
  wealth: { name: '꾸려 가는 기운', line: '생활력 있는 사람과 집이 안정돼요' },
  power: { name: '나를 다스리는 기운', line: '믿음직하고 어른스러운 사람에게 기대요' },
  mind: { name: '나를 채워 주는 기운', line: '말없이 알아주는 사람 곁에서 쉬어요' },
};
export function SpouseSeat({ chart, f, open, title = '배우자 자리 프로필' }) {
  const br = chart.pillars.day.branch;
  const info = BRANCH_INFO[br];
  const seat = SEAT[GROUP_OF[f.day.god]] || SEAT.self;
  const sam = (SAMHAP.find((g) => g.includes(br)) || []).filter((b) => b !== br);
  const clash = BRANCHES[(BRANCHES.indexOf(br) + 6) % 12];
  const lover = f.lover;
  return (
    <Profile
      title={title}
      big={br}
      open={open}
      rows={[
        ['배우자 자리', `${br}(${info.animal}) — ${info.scene}`, false],
        ['그 자리의 기운', `${seat.name} · ${seat.line}`, false],
        ['인연의 별', lover === 0 ? '여덟 글자엔 없어요 — 운에서 들어올 때 또렷해져요' : `${lover}개 — ${lover >= 2 ? '인연이 들고 나는 일이 많아요' : '한 사람에게 오래 마음을 둬요'}`, false],
        ['사람을 끄는 글자(도화)', f.peach ? `${f.peach}개` : '없어요 — 두 번째 만남에서 마음을 얻어요', false],
        ['편하게 맞물리는 띠', `${BRANCH_INFO[HAP[br]].animal}띠 · ${sam.map((b) => BRANCH_INFO[b].animal).join('·')}띠`, true],
        ['자리가 흔들리는 띠', `${BRANCH_INFO[clash].animal}띠 — 끌림은 크지만 부딪힘도 커요`, true],
      ]}
      note={`배우자 자리는 태어난 날의 아래 글자, 인연의 별은 ${chart.input.gender === 'male' ? '남성에게 재성(정재·편재)' : '여성에게 관성(정관·편관)'}으로 보는 흔한 기준이에요. 띠는 합·충으로 본 결이지, 그 띠만 맞는다는 뜻은 아니에요.`}
    />
  );
}

// 가족 사주 1장 · 가족 자리 프로필 — 태어난 달(부모·형제 자리) + 부모의 기운(인성)·형제의 기운(비겁) 개수
const HOME_LEARN = {
  self: '스스로 서는 법을 배운 집',
  give: '마음을 표현하고 챙기는 법을 배운 집',
  wealth: '살림과 현실을 챙기는 법을 배운 집',
  power: '규칙과 도리를 먼저 배운 집',
  mind: '보살핌과 생각을 많이 받은 집',
};
const ROLE = {
  self: '흔들려도 혼자 버티는 버팀목',
  give: '분위기를 살리고 먼저 챙기는 사람',
  wealth: '집안 살림과 현실을 맡는 살림꾼',
  power: '맏이처럼 책임을 떠안는 사람',
  mind: '가족 이야기를 들어 주는 사람',
};
export function FamilySeat({ chart, f, open }) {
  const m = chart.pillars.month;
  const g = chart.gods || {};
  const mind = (g.정인 || 0) + (g.편인 || 0);
  const self = (g.비견 || 0) + (g.겁재 || 0);
  const db = chart.pillars.day.branch;
  const bond = HAP[m.branch] === db ? '가깝게 맞물려요 — 서로 기대기 쉬워요' : isClash(m.branch, db) ? '가까울수록 부딪혀요 — 거리가 약이 돼요' : m.branch === db ? '닮아서 편하지만 고집도 닮아요' : '적당한 거리에서 편해요';
  return (
    <Profile
      title="가족 자리 프로필"
      big={`${m.stem}${m.branch}`}
      open={open}
      rows={[
        ['부모·형제 자리', `태어난 달 ${m.stem}${m.branch}(${m.stemKo}${m.branchKo}) — ${BRANCH_INFO[m.branch].scene}`, false],
        ['집에서 배운 것', HOME_LEARN[GROUP_OF[m.branchGod]] || HOME_LEARN.self, false],
        ['보살핌의 기운(인성)', mind === 0 ? '여덟 글자엔 없어요 — 일찍 스스로 길을 찾았어요' : `${mind}개 — ${mind >= 2 ? '받은 보살핌만큼 기대도 컸어요' : '필요할 때 기댈 곳이 있었어요'}`, false],
        ['형제·또래의 기운(비겁)', self === 0 ? '없어요 — 혼자 해내는 일이 익숙해요' : `${self}개 — ${self >= 3 ? '형제·또래와 견주는 마음이 커요' : '나란히 서는 사람이 곁에 있어요'}`, false],
        ['내 자리와 부모 자리', bond, true],
        ['집안에서 맡기 쉬운 역할', ROLE[topGroup(f.gods)] || ROLE.self, true],
      ]}
      note="태어난 달을 부모·형제 자리로, 인성을 보살핌의 기운, 비겁을 형제·또래의 기운으로 보는 흔한 기준이에요. 가족의 실제 성격을 정하는 건 아니에요."
    />
  );
}

// 자녀운 1장 · 자녀 자리 프로필 — 태어난 시(자녀 자리) + 자녀의 별(여성 식상·남성 관성, 흔한 기준) 개수
const PARENT = {
  self: '스스로 서도록 곁에서 지켜보는 부모',
  give: '마음을 아낌없이 표현하고 챙기는 부모',
  wealth: '생활을 꼼꼼히 꾸려 주는 부모',
  power: '규칙과 바른 습관을 먼저 가르치는 부모',
  mind: '아이 마음을 오래 들어 주는 부모',
};
const TALK = {
  wood: '함께 계획을 세우듯 말할 때 잘 통해요',
  fire: '먼저 웃고 칭찬으로 시작할 때 잘 통해요',
  earth: '한결같이 기다려 줄 때 잘 통해요',
  metal: '이유를 짧고 분명하게 말할 때 잘 통해요',
  water: '먼저 들어 주고 나중에 말할 때 잘 통해요',
};
export function ChildSeat({ chart, f, open }) {
  const h = chart.pillars.hour;
  const g = chart.gods || {};
  const male = chart.input.gender === 'male';
  const star = male ? (g.정관 || 0) + (g.편관 || 0) : (g.식신 || 0) + (g.상관 || 0);
  const db = chart.pillars.day.branch;
  const bond = !h ? '태어난 시각을 몰라 이 자리는 비워 둬요' : HAP[h.branch] === db ? '가깝게 맞물려요 — 말이 잘 통해요' : isClash(h.branch, db) ? '가까울수록 부딪혀요 — 한 걸음 물러서면 편해요' : h.branch === db ? '닮아서 편하지만 고집도 닮아요' : '적당한 거리에서 편해요';
  return (
    <Profile
      title="자녀 자리 프로필"
      big={h ? `${h.stem}${h.branch}` : '時'}
      open={open}
      rows={[
        ['자녀 자리', h ? `태어난 시 ${h.stem}${h.branch}(${h.stemKo}${h.branchKo}) — ${BRANCH_INFO[h.branch].scene}` : '태어난 시각을 몰라 비어 있어요', false],
        ['그 자리의 기운', h ? (SEAT[GROUP_OF[h.branchGod]] || SEAT.self).name : '시각을 알면 더 또렷해져요', false],
        [`자녀의 별(${male ? '관성' : '식상'})`, star === 0 ? '여덟 글자엔 없어요 — 운에서 들어올 때 인연이 또렷해져요' : `${star}개 — ${star >= 2 ? '아이에게 마음과 시간을 많이 쓰는 결이에요' : '한 아이에게 깊이 마음을 두는 결이에요'}`, false],
        ['아이를 품는 방식', PARENT[topGroup(f.gods)] || PARENT.self, false],
        ['내 자리와 자녀 자리', bond, true],
        ['아이와 잘 통하는 말투', TALK[chart.dayMaster.element], true],
      ]}
      note={`태어난 시를 자녀 자리로, 자녀의 별은 ${male ? '남성에게 관성(정관·편관)' : '여성에게 식상(식신·상관)'}으로 보는 흔한 기준이에요. 아이의 실제 성격이나 아이가 생기는 때를 정하는 건 아니에요.`}
    />
  );
}

// 올해 운세 1장 · 올해 기운 프로필 — 올해의 간지(세운)가 내 일간과 어떤 사이인지 + 지금 지나는 10년(대운)
const YEAR_GROUP = {
  self: { name: '나를 지키는 기운', line: '내 힘으로 버티고 세우는 해', area: '내 자리 지키기 · 함께할 사람 고르기' },
  give: { name: '표현하는 기운', line: '꺼내 보이고 만들어 내는 해', area: '새 일 시작하기 · 실력 보여 주기' },
  wealth: { name: '현실을 챙기는 기운', line: '거두고 꾸려 가는 해', area: '돈 관리 · 살림과 계획 세우기' },
  power: { name: '책임감의 기운', line: '자리와 역할이 커지는 해', area: '일과 평판 · 맡은 자리 다지기' },
  mind: { name: '생각이 깊은 기운', line: '배우고 채워 가는 해', area: '공부와 자격 · 마음 돌보기' },
};
export function YearSeat({ chart, open }) {
  const s = chart.seun;
  const top = YEAR_GROUP[GROUP_OF[s.stemGod]] || YEAR_GROUP.self;
  const bottom = YEAR_GROUP[GROUP_OF[s.branchGod]] || YEAR_GROUP.self;
  const d = chart.currentDaeun;
  const db = chart.pillars.day.branch;
  const yb = s.ganzhi[1];
  const bond = HAP[db] === yb ? '합 — 올해 기운이 내 자리와 잘 맞물려요' : isClash(db, yb) ? '충 — 자리가 흔들려 바뀌는 일이 생기기 쉬워요' : db === yb ? '같은 글자 — 익숙한 흐름이 이어져요' : '큰 부딪힘 없이 고르게 흘러요';
  return (
    <Profile
      title="올해 기운 프로필"
      big={s.ganzhi}
      open={open}
      rows={[
        ['올해', `${s.year}년 ${s.ganzhi}(${s.ko})년`, false],
        ['겉으로 오는 기운', `${top.name} — ${top.line}`, false],
        ['속으로 오는 기운', `${bottom.name} — ${bottom.line}`, false],
        ['지금 지나는 10년', d ? `${d.ganzhi}(${d.ko}) · ${d.startYear}~${d.endYear}년` : '10년 흐름이 시작되기 전이에요', false],
        ['올해와 내 자리', bond, true],
        ['올해 힘을 실을 곳', top.area, true],
      ]}
      note="올해의 간지가 태어난 날의 글자(일간·일지)와 어떤 사이인지로 본 흐름이에요. 좋은 일·나쁜 일을 장담하는 건 아니에요."
    />
  );
}

// ── 공통 도우미 ──
const EL_EASY = { wood: '나무 — 자라고 뻗는 힘', fire: '불 — 드러내고 달아오르는 힘', earth: '흙 — 버티고 감싸는 힘', metal: '쇠 — 자르고 정하는 힘', water: '물 — 스며들고 생각하는 힘' };
const EL_SHORT = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
const cnt = (chart, ...ks) => ks.reduce((n, k) => n + ((chart.gods || {})[k] || 0), 0);
const elsOf = (chart) => Object.entries(chart.elements).sort((a, b) => b[1] - a[1]);
const bondOf = (a, b, words) => (HAP[a] === b ? words.hap : isClash(a, b) ? words.clash : a === b ? words.same : words.none);

// 건강 사주 1장 · 몸의 리듬 프로필 — 병 이름·몸 부위 없이 생활 리듬만 (2026-12-03)
const HEALTH_HABIT = {
  self: '괜찮다며 버티다 한 번에 꺾이기 쉬워요',
  give: '쏟아내듯 쓰고 나서 한꺼번에 방전되기 쉬워요',
  wealth: '일정을 빈틈없이 채워 쉴 틈을 놓치기 쉬워요',
  power: '맡은 일 때문에 쉼을 자꾸 뒤로 미루기 쉬워요',
  mind: '생각이 많아 잠이 얕아지기 쉬워요',
};
const REST_WAY = {
  wood: '산책처럼 밖으로 뻗어 나가는 쉼',
  fire: '좋아하는 사람과 웃고 떠드는 쉼',
  earth: '같은 시간에 자고 먹는 규칙적인 쉼',
  metal: '자리를 비우고 정리하는 담백한 쉼',
  water: '혼자 조용히 머무는 깊은 쉼',
};
export function HealthSeat({ chart, f, open }) {
  const els = elsOf(chart);
  const miss = els.filter(([, n]) => n === 0).map(([e]) => EL_SHORT[e]);
  const rest = cnt(chart, '정인', '편인');
  const load = cnt(chart, '정관', '편관');
  return (
    <Profile
      title="몸의 리듬 프로필"
      big={chart.dayMaster.stem}
      open={open}
      rows={[
        ['가장 센 기운', `${EL_EASY[els[0][0]]} (${els[0][1]}개)`, false],
        ['비어 있는 기운', miss.length ? `${miss.join('·')} — 운에서 채워질 때 리듬이 달라져요` : '없어요 — 다섯 기운이 고루 있어요', false],
        ['채워 주는 기운(인성)', rest === 0 ? '없어요 — 쉼을 일부러 챙겨야 해요' : `${rest}개 — 쉬면 회복이 빠른 편이에요`, false],
        ['부담을 주는 기운(관성)', load === 0 ? '없어요 — 스스로 정한 속도로 가요' : `${load}개 — ${load >= 2 ? '책임이 몸의 짐이 되기 쉬워요' : '적당한 긴장이 힘이 돼요'}`, false],
        ['무리하기 쉬운 습관', HEALTH_HABIT[topGroup(f.gods)] || HEALTH_HABIT.self, true],
        ['나에게 맞는 쉬는 법', REST_WAY[chart.dayMaster.element], true],
      ]}
      note="다섯 기운과 십성으로 본 생활 리듬이에요. 병을 진단하거나 예측하지 않아요. 몸이 불편하면 꼭 병원에서 확인하세요."
    />
  );
}

// 숨은 성격 사주 1장 · 낮의 얼굴과 밤의 마음
const HIDDEN = {
  self: '도움이 필요해도 먼저 말하지 못하는 마음',
  give: '다 퍼 주고 나서 혼자 허전해지는 마음',
  wealth: '손해 보지 않으려 계산하다 지치는 마음',
  power: '잘해야 한다는 압박에 쉬지 못하는 마음',
  mind: '생각을 끝없이 되감는 마음',
};
const QUIET = {
  wood: '새로 배우고 키우는 일을 할 때',
  fire: '마음을 꺼내 말할 사람이 곁에 있을 때',
  earth: '익숙한 공간에서 익숙한 일을 할 때',
  metal: '주변을 정리하고 선을 분명히 할 때',
  water: '혼자 조용히 생각을 흘려보낼 때',
};
export function SpiritSeat({ chart, f, open }) {
  const night = SEAT[GROUP_OF[f.day.god]] || SEAT.self;
  const think = cnt(chart, '정인', '편인');
  const say = cnt(chart, '식신', '상관');
  return (
    <Profile
      title="낮의 얼굴과 밤의 마음"
      big={`${chart.dayMaster.stem}${chart.pillars.day.branch}`}
      open={open}
      rows={[
        ['낮의 얼굴(일간)', `${f.stem.image} — ${f.stem.desc}`, false],
        ['밤의 마음(일지)', `${night.name} — 가까운 사람 앞에서만 보여요`, false],
        ['생각의 기운(인성)', think === 0 ? '없어요 — 생각보다 몸이 먼저 움직여요' : `${think}개 — ${think >= 2 ? '생각이 깊고 오래 머물러요' : '필요할 때 깊이 들여다봐요'}`, false],
        ['꺼내는 기운(식상)', say === 0 ? '없어요 — 속마음을 밖으로 꺼내기 어려워요' : `${say}개 — ${say >= 2 ? '말과 행동으로 잘 풀어내요' : '믿는 사람 앞에서는 꺼내요'}`, false],
        ['남들이 모르는 마음', HIDDEN[topGroup(f.gods)] || HIDDEN.self, true],
        ['마음이 가라앉는 때', QUIET[chart.dayMaster.element], true],
      ]}
      note="태어난 날의 위 글자를 겉으로 보이는 모습, 아래 글자를 가까운 사이에서 나오는 마음으로 보는 흔한 기준이에요. 운명이나 귀신 이야기가 아니에요."
    />
  );
}

// 재물 사주 1장 · 돈의 그릇 프로필
const EARN = {
  self: '내 힘으로 직접 벌고 지키는 방식',
  give: '재주와 실력으로 돈을 만드는 방식',
  wealth: '흐름을 읽고 굴려서 불리는 방식',
  power: '자리와 신용으로 꾸준히 받는 방식',
  mind: '배운 것과 자격으로 값을 받는 방식',
};
const KEEP = {
  wood: '목표 금액을 정해 두고 키워 가기',
  fire: '눈에 보이게 기록하며 모으기',
  earth: '자동 이체로 묶어 두고 잊기',
  metal: '쓸 돈과 모을 돈 통장을 칼같이 나누기',
  water: '여러 갈래로 나눠 흐르게 두기',
};
export function MoneySeat({ chart, f, open }) {
  const w = cnt(chart, '정재', '편재');
  const g = cnt(chart, '식신', '상관');
  const s = cnt(chart, '비견', '겁재');
  return (
    <Profile
      title="돈의 그릇 프로필"
      big="財"
      open={open}
      rows={[
        ['돈의 별(재성)', w === 0 ? '여덟 글자엔 없어요 — 운에서 들어올 때 돈길이 또렷해져요' : `${w}개 — ${w >= 2 ? '돈이 들고 나는 일이 많아요' : '한 길로 꾸준히 모여요'}`, false],
        ['돈을 만드는 힘(식상)', g === 0 ? '없어요 — 정해진 길에서 받는 돈이 편해요' : `${g}개 — 재주가 돈이 되기 쉬워요`, false],
        ['나누고 겨루는 기운(비겁)', s === 0 ? '없어요 — 돈을 혼자 결정해요' : `${s}개 — ${s >= 3 ? '가까운 사람과 돈이 섞이기 쉬워요' : '함께 버는 사람이 곁에 있어요'}`, false],
        ['돈을 버는 방식', EARN[topGroup(f.gods)] || EARN.self, false],
        ['돈이 새기 쉬운 길목', s >= 2 ? '정 때문에 빌려주고 받지 못하는 돈' : w >= 2 ? '들어온 만큼 바로 나가는 씀씀이' : '기회를 놓칠까 서두르는 큰 결정', true],
        ['나에게 맞는 모으는 법', KEEP[chart.dayMaster.element], true],
      ]}
      note="재성을 돈의 별, 식상을 돈을 만드는 힘, 비겁을 나누고 겨루는 기운으로 보는 흔한 기준이에요. 투자 종목이나 금액을 정하는 건 아니에요."
    />
  );
}

// 직업 사주 1장 · 일의 모양 프로필
const WORK = {
  self: '내 방식대로 맡아 끝내는 독립형',
  give: '실력과 결과물로 보여 주는 전문가형',
  wealth: '사람과 돈의 흐름을 다루는 현장형',
  power: '조직 안에서 자리를 키우는 관리형',
  mind: '배우고 가르치고 연구하는 탐구형',
};
export function CareerSeat({ chart, f, open }) {
  const m = chart.pillars.month;
  const pw = cnt(chart, '정관', '편관');
  const g = cnt(chart, '식신', '상관');
  const bond = bondOf(m.branch, chart.pillars.day.branch, { hap: '잘 맞물려요 — 윗사람의 도움을 받기 쉬워요', clash: '부딪혀요 — 조직과 내 방식이 자주 엇갈려요', same: '닮았어요 — 익숙한 자리에서 편해요', none: '적당한 거리 — 일과 나를 나눌 줄 알아요' });
  return (
    <Profile
      title="일의 모양 프로필"
      big={`${m.stem}${m.branch}`}
      open={open}
      rows={[
        ['사회의 자리(태어난 달)', `${m.stem}${m.branch}(${m.stemKo}${m.branchKo}) — ${(SEAT[GROUP_OF[m.branchGod]] || SEAT.self).name}`, false],
        ['자리·조직의 기운(관성)', pw === 0 ? '없어요 — 정해진 틀보다 내 방식이 편해요' : `${pw}개 — ${pw >= 2 ? '책임과 자리가 빨리 커져요' : '규칙 안에서 힘을 내요'}`, false],
        ['실력을 보여 주는 힘(식상)', g === 0 ? '없어요 — 드러내기보다 쌓아 가요' : `${g}개 — 결과물로 인정받기 쉬워요`, false],
        ['나에게 맞는 일의 결', WORK[topGroup(f.gods)] || WORK.self, false],
        ['일터와 나의 거리', bond, true],
        ['내 힘이 사는 분야의 기운', EL_EASY[chart.dayMaster.element], true],
      ]}
      note="태어난 달을 사회의 자리로, 관성을 자리·조직의 기운, 식상을 실력을 보여 주는 힘으로 보는 흔한 기준이에요. 특정 직업을 정해 주는 건 아니에요."
    />
  );
}

// 이달의 운세 1장 · 이번 달 기운 프로필 — 절기 달(storyScripts aheadMonths)
export function MonthSeat({ f, open }) {
  const [now, next] = aheadMonths(f);
  if (!now) return null;
  const g = (x) => YEAR_GROUP[GROUP_OF[x.stemGod]] || YEAR_GROUP.self;
  const b = (x) => YEAR_GROUP[GROUP_OF[x.branchGod]] || YEAR_GROUP.self;
  const bond = bondOf(f.day.branch, now.branch, { hap: '합 — 이번 달 기운이 내 자리와 잘 맞물려요', clash: '충 — 자리가 흔들려 계획이 바뀌기 쉬워요', same: '같은 글자 — 익숙한 흐름이 이어져요', none: '큰 부딪힘 없이 고르게 흘러요' });
  return (
    <Profile
      title="이번 달 기운 프로필"
      big={`${now.branch}月`}
      open={open}
      rows={[
        ['이번 달', `${now.y}년 ${now.m}월 · ${BRANCH_INFO[now.branch].animal}의 달`, false],
        ['겉으로 오는 기운', `${g(now).name} — ${g(now).line.replace('해', '달')}`, false],
        ['속으로 오는 기운', `${b(now).name} — ${b(now).line.replace('해', '달')}`, false],
        ['다음 달', next ? `${next.m}월 — ${g(next).name}` : '—', false],
        ['이번 달과 내 자리', bond, true],
        ['이번 달 힘을 실을 곳', g(now).area, true],
      ]}
      note="절기 기준이라 그달 초순(4~8일 무렵)부터 한 달이에요. 그달의 기운이 태어난 날의 글자와 어떤 사이인지로 본 흐름이에요."
    />
  );
}

// ── 앞으로 10년 막대 — score(seun) → { pt, why } ──
export function FlowYears({ chart, score, eyebrow, title, kinds, open, onOpen, note }) {
  const y0 = new Date().getFullYear() + 1;
  const ys = Array.from({ length: 10 }, (_, i) => {
    const s = seunOf(chart.dayMaster.stem, y0 + i);
    const { pt, why } = score(s);
    const kind = pt >= 2 ? 'up' : pt < 0 ? 'down' : 'mid';
    return { ...s, pt, why, kind, h: Math.max(18, Math.min(100, 46 + pt * 12)) };
  });
  const SHOW = open ? ys.length : 3;
  const keys = [ys.find((y) => y.kind === 'up'), ys.find((y) => y.kind === 'down')].filter(Boolean).sort((a, b) => a.year - b.year);
  return (
    <section className="lfv-flow">
      <p className="lfv-eyebrow">{eyebrow}</p>
      <h3 className="lfv-sub">{title}</h3>
      <div className="lfv-bars" role="img" aria-label={`${title} 막대`}>
        {ys.map((y, i) => (
          <div key={y.year} className={`lfv-col is-${y.kind}${i >= SHOW ? ' is-hidden' : ''}`}>
            {y.kind === 'up' && i < SHOW && <span className="lfv-tag">{kinds.up.label}</span>}
            <i style={{ height: `${y.h}%` }} />
            <span className="lfv-yr">’{String(y.year).slice(2)}</span>
          </div>
        ))}
      </div>
      <p className="lfv-legend">
        <span className="is-up">{kinds.up.label}</span>
        <span className="is-mid">{kinds.mid.label}</span>
        <span className="is-down">{kinds.down.label}</span>
      </p>
      {keys.length > 0 && (
        <>
          <h4 className="lfv-mini">꼭 기억해 둘 해</h4>
          <ul className="lfv-keys">
            {keys.map((y) => (
              <li key={y.year} className={open ? '' : 'is-blur'} aria-hidden={!open}>
                <p>
                  <b>{y.year}년</b>
                  <em className={`is-${y.kind}`}>{kinds[y.kind].label}</em>
                  <span>{kinds[y.kind].line}</span>
                </p>
                <small>
                  그해의 기운 {y.ko}({y.ganzhi}){y.why ? ` — ${y.why}` : ''}
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 7년 흐름 보기
        </button>
      )}
      <p className="lfv-note">{note}</p>
    </section>
  );
}

// ── 앞으로 12달 선 그래프 — 맛보기 요약의 잠금 달과 같은 계산(절기 달, storyScripts aheadMonths) ──
// months = { good: [십성] | (달) => bool, care: 'clash' | [십성] | (달) => bool }
export function FlowMonths({ f, months, title, goodLabel, goodWhy, careLabel, careWhy, open, onOpen, note }) {
  const ms = aheadMonths(f).map((x) => {
    const fn = typeof months.good === 'function';
    const g = fn ? months.good(x) : has(x, months.good);
    const c = typeof months.care === 'function' ? months.care(x) : months.care === 'clash' ? isClash(x.branch, f.day.branch) : has(x, months.care);
    const up = fn ? (g ? 44 : 0) : (months.good.includes(x.stemGod) ? 22 : 0) + (months.good.includes(x.branchGod) ? 22 : 0);
    const v = Math.max(8, Math.min(100, 50 + up - (c ? 34 : 0)));
    return { ...x, g, c, v };
  });
  if (!ms.length) return null;
  const SHOW = open ? 12 : 3;
  const W = 300;
  const H = 120;
  const x = (i) => 12 + (i * (W - 24)) / Math.max(1, ms.length - 1);
  const y = (v) => H - 8 - (v / 100) * (H - 26);
  const vis = ms.slice(0, SHOW);
  const pts = vis.map((m, i) => `${x(i)},${y(m.v)}`).join(' ');
  const best = ms.filter((m) => m.g && !m.c).slice(0, 2);
  const care = ms.filter((m) => m.c).slice(0, 1);
  const k = (m) => `${m.y}-${m.m}`;
  return (
    <section className="nyv-love">
      <p className="lfv-eyebrow">月 · 앞으로 열두 달</p>
      <h3 className="lfv-sub">{title}</h3>
      <svg className="nyv-line" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label={title}>
        <defs>
          <linearGradient id="mrv-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--ring, #c46a7a)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--ring, #c46a7a)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ms.map((m, i) => (
          <line key={k(m)} x1={x(i)} y1="8" x2={x(i)} y2={H - 8} className="nyv-grid" />
        ))}
        {vis.length > 1 && <polygon points={`${x(0)},${H - 8} ${pts} ${x(vis.length - 1)},${H - 8}`} fill="url(#mrv-area)" />}
        <polyline points={pts} className="nyv-pl" />
        {vis.map((m, i) => (
          <circle key={k(m)} cx={x(i)} cy={y(m.v)} r="3" className="nyv-dot" />
        ))}
        {!open && (
          <text x={(x(SHOW - 1) + x(ms.length - 1)) / 2} y={H / 2} textAnchor="middle" className="mrv-q">
            ? ? ?
          </text>
        )}
        {ms.map((m, i) => (
          <text key={k(m)} x={x(i)} y={H + 12} textAnchor="middle" className="nyv-mon">
            {m.m}
          </text>
        ))}
      </svg>
      <ul className="lfv-keys">
        {best.map((m) => (
          <li key={k(m)} className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{m.m}월</b>
              <em>{goodLabel}</em>
              <span>{goodWhy}</span>
            </p>
          </li>
        ))}
        {care.map((m) => (
          <li key={`c${k(m)}`} className={open ? '' : 'is-blur'} aria-hidden={!open}>
            <p>
              <b className="is-sm">{m.m}월</b>
              <em className="is-down">{careLabel}</em>
              <span>{careWhy}</span>
            </p>
          </li>
        ))}
      </ul>
      {!open && (
        <button type="button" className="lfv-more" onClick={onOpen}>
          나머지 아홉 달 보기
        </button>
      )}
      <p className="lfv-note">{note}</p>
    </section>
  );
}

// ── 이야기별 10년 점수 ──
export const marriageScore = (chart) => {
  const lg = chart.input.gender === 'male' ? ['정재', '편재'] : ['정관', '편관'];
  const br = chart.pillars.day.branch;
  return (s) => {
    const yb = s.ganzhi[1];
    const love = lg.includes(s.stemGod) || lg.includes(s.branchGod);
    const pt = (lg.includes(s.stemGod) ? 2 : 0) + (lg.includes(s.branchGod) ? 2 : 0) + (HAP[br] === yb ? 2 : 0) - (isClash(br, yb) ? 2 : 0);
    return { pt, why: [love && '인연의 별이 들어와요', HAP[br] === yb && '배우자 자리와 합이 돼요', isClash(br, yb) && '배우자 자리와 부딪혀요'].filter(Boolean).join(' · ') };
  };
};
export const familyScore = (chart) => {
  const mb = chart.pillars.month.branch;
  const near = ['정인', '편인', '비견'];
  return (s) => {
    const yb = s.ganzhi[1];
    const n = (near.includes(s.stemGod) ? 2 : 0) + (near.includes(s.branchGod) ? 2 : 0);
    const rob = (s.stemGod === '겁재' ? 2 : 0) + (s.branchGod === '겁재' ? 2 : 0);
    const cl = isClash(mb, yb);
    return { pt: n - rob - (cl ? 2 : 0), why: [n && '보살핌·형제의 기운이 들어와요', rob && '돈과 말로 부딪히기 쉬운 기운이에요', cl && '부모·형제 자리와 부딪혀요'].filter(Boolean).join(' · ') };
  };
};
export const childScore = (chart) => {
  const db = chart.pillars.day.branch;
  const hb = chart.pillars.hour?.branch;
  const give = ['식신', '상관'];
  return (s) => {
    const yb = s.ganzhi[1];
    const n = (give.includes(s.stemGod) ? 2 : 0) + (give.includes(s.branchGod) ? 2 : 0);
    const hap = hb && HAP[hb] === yb;
    const cl = isClash(db, yb);
    return { pt: n + (hap ? 2 : 0) - (cl ? 2 : 0), why: [n && '마음을 표현하는 기운이 들어와요', hap && '자녀 자리와 합이 돼요', cl && '내 자리가 흔들려 말다툼이 잦기 쉬워요'].filter(Boolean).join(' · ') };
  };
};
export const yearScore = (chart) => {
  const db = chart.pillars.day.branch;
  const good = ['정관', '정재', '정인', '식신'];
  return (s) => {
    const yb = s.ganzhi[1];
    const n = (good.includes(s.stemGod) ? 2 : 0) + (good.includes(s.branchGod) ? 2 : 0);
    const hap = HAP[db] === yb;
    const cl = isClash(db, yb);
    return { pt: n + (hap ? 1 : 0) - (cl ? 2 : 0), why: [n && '힘을 보태는 기운이 들어와요', hap && '내 자리와 합이 돼요', cl && '내 자리가 흔들려 바뀌는 일이 생기기 쉬워요'].filter(Boolean).join(' · ') };
  };
};
const scoreBy = (chart, plus, minus = [], clashW = 2, hapW = 0, base = 'day') => {
  const br = chart.pillars[base]?.branch || chart.pillars.day.branch;
  return (s) => {
    const yb = s.ganzhi[1];
    const p = (plus.includes(s.stemGod) ? 2 : 0) + (plus.includes(s.branchGod) ? 2 : 0);
    const m = (minus.includes(s.stemGod) ? 2 : 0) + (minus.includes(s.branchGod) ? 2 : 0);
    const hap = hapW && HAP[br] === yb;
    const cl = clashW && isClash(br, yb);
    return { pt: p - m + (hap ? hapW : 0) - (cl ? clashW : 0), p, m, hap, cl };
  };
};
const why = (f, w) => (s) => {
  const r = f(s);
  return { pt: r.pt, why: [r.p && w.p, r.m && w.m, r.hap && w.hap, r.cl && w.cl].filter(Boolean).join(' · ') };
};
export const remarryScore = marriageScore;
export const healthScore = (chart) => why(scoreBy(chart, ['정인', '편인'], ['정관', '편관']), { p: '채워 주는 기운이 들어와요', m: '부담을 주는 기운이 들어와요', cl: '내 자리가 흔들려 무리하기 쉬워요' });
export const spiritScore = (chart) => why(scoreBy(chart, ['정인', '편인', '식신']), { p: '마음을 들여다보고 꺼내기 좋은 기운이에요', cl: '내 자리가 흔들려 생각이 깊어지기 쉬워요' });
export const moneyScore = (chart) => why(scoreBy(chart, ['정재', '편재'], ['겁재'], 1), { p: '돈의 별이 들어와요', m: '나가는 돈의 기운이 들어와요', cl: '내 자리가 흔들려 큰돈 결정은 천천히' });
export const careerScore = (chart) => why(scoreBy(chart, ['정관', '편관', '식신'], [], 2, 1, 'month'), { p: '일에서 기회를 여는 기운이에요', hap: '사회의 자리와 합이 돼요', cl: '사회의 자리가 흔들려 옮김이 생기기 쉬워요' });
export const reunionScore = (chart) => {
  const br = chart.pillars.day.branch;
  const talk = ['식신', '상관'];
  return (s) => {
    const yb = s.ganzhi[1];
    const t = (talk.includes(s.stemGod) ? 2 : 0) + (talk.includes(s.branchGod) ? 2 : 0);
    const hap = HAP[br] === yb;
    const cl = isClash(br, yb);
    return { pt: t + (hap ? 2 : 0) - (cl ? 2 : 0), why: [t && '마음을 말로 꺼내기 쉬운 기운이에요', hap && '배우자 자리와 합이 돼요', cl && '배우자 자리가 흔들려 엇갈리기 쉬워요'].filter(Boolean).join(' · ') };
  };
};
