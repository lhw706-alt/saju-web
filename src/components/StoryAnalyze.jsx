// 이야기 레포트 앞 '읽는 중' 화면 (2026-12-02 사용자 지시 — 분석 진행도 % + 단계 목록, 세련되게)
// 단계 글은 모두 이 사람의 실제 계산값(storyFacts)으로 만듦 — 없는 숫자를 지어내지 않음. 풀이 비용 0원, 약 5초.
// 같은 탭에서 같은 사람·같은 이야기는 한 번만(sessionStorage saju:story-read).
import { useEffect, useMemo, useState } from 'react';
import { ELEMENT_KO } from '../lib/saju.js';
import { GROUP_NAME, topGroup } from '../lib/storyLong.js';
import { portraitSrc } from '../lib/dosas.js';
import { myName } from '../lib/callName.js';
import { STORIES_BY_ITEM } from '../lib/storyScripts.js';
import DosaStage from './DosaStage.jsx';

const STEP_MS = 640;

function steps(item, f) {
  const top = GROUP_NAME[topGroup(f.gods)].split('(')[0];
  // 전문 용어 대신 바로 이해되는 말로 (2026-12-02 사용자 지시)
  const head = [
    { doing: '태어난 날의 여덟 글자 펼치는 중', done: <>태어난 날의 <b>여덟 글자</b>를 펼쳤어요</> },
    { doing: '타고난 성격 읽는 중', done: <>타고난 성격은 <b>{f.stem.image}</b>를 닮았어요</> },
    { doing: '가장 강한 성향 찾는 중', done: <>가장 강한 성향은 <b>{top}</b></> },
  ];
  const love = [
    { doing: '사랑이 들어오는 자리 찾는 중', done: f.lover > 0 ? <>사랑이 들어오는 자리 <b>{f.lover}곳</b>을 찾았어요</> : <>사랑은 <b>운이 들어올 때</b> 또렷해지는 타입이에요</> },
    { doing: '첫인상의 매력 살피는 중', done: f.peach > 0 ? <>사람 눈을 끄는 매력이 <b>{f.peach}곳</b>에 있어요</> : <>첫눈보다 <b>천천히 스며드는</b> 매력이에요</> },
    { doing: '연인 앞에서의 모습 읽는 중', done: <>연인 앞에서 보이는 <b>진짜 모습</b>을 읽었어요</> },
  ];
  const reunion = [
    { doing: '자존심이 얼마나 센지 보는 중', done: <>자존심 기운 <b>{f.self > 2 ? '강한 편' : f.self > 0 ? '보통' : '약한 편'}</b></> },
    { doing: '마음을 말로 꺼내는 힘 보는 중', done: <>마음을 표현하는 힘 <b>{f.express > 2 ? '강한 편' : f.express > 0 ? '보통' : '약한 편'}</b></> },
    { doing: '헤어진 뒤 마음이 남는 곳 읽는 중', done: <>헤어진 뒤에도 <b>마음이 남는 곳</b>을 읽었어요</> },
  ];
  const tail = [
    { doing: '앞으로 12달 흐름 겹쳐 보는 중', done: <>앞으로 <b>12달</b>의 흐름을 계산했어요</> },
    { doing: '풀이 정리하는 중', done: <>풀이를 다 정리했어요</> },
  ];
  // 다른 도사 풀이 (2026-12-02): 대본의 달 이름으로
  const st = STORIES_BY_ITEM[item];
  const other = st?.months
    ? [
        { doing: `${st.title} 쪽 기운 살피는 중`, done: <><b>{st.title}</b>에서 드러나는 성향을 읽었어요</> },
        { doing: `${st.months.goodLabel} 찾는 중`, done: <>앞으로 1년 중 <b>{st.months.goodLabel}</b>을 찾았어요</> },
        { doing: `${st.months.careLabel} 찾는 중`, done: <><b>{st.months.careLabel}</b>도 짚어 뒀어요</> },
      ]
    : null;
  return [...head, ...(item === 'reunion' ? reunion : item === 'love' ? love : other || love), ...tail];
}

const Done = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const analyzedKey = (item, input) =>
  `${item}:${input.year}-${input.month}-${input.day}-${input.timeKnown ? `${input.hour}:${input.minute}` : 'x'}-${input.gender}-${input.calendar}`;

export function wasAnalyzed(key) {
  try {
    return (JSON.parse(sessionStorage.getItem('saju:story-read') || '[]') || []).includes(key);
  } catch {
    return false;
  }
}
function markAnalyzed(key) {
  try {
    const a = JSON.parse(sessionStorage.getItem('saju:story-read') || '[]') || [];
    sessionStorage.setItem('saju:story-read', JSON.stringify([...a.filter((x) => x !== key), key].slice(-10)));
  } catch {
    /* 저장 못 해도 다음에 한 번 더 보일 뿐 */
  }
}

export default function StoryAnalyze({ item, f, dosa, storeKey, onDone }) {
  const list = useMemo(() => steps(item, f), [item, f]);
  const [at, setAt] = useState(0); // 지금 진행 중인 단계
  const [pct, setPct] = useState(0);
  const finish = () => {
    markAnalyzed(storeKey);
    onDone();
  };

  useEffect(() => {
    if (at >= list.length) {
      const t = setTimeout(finish, 520);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setAt((x) => x + 1), STEP_MS + (at === list.length - 1 ? 260 : 0));
    return () => clearTimeout(t);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  // 숫자는 다음 단계 목표까지 부드럽게 올라감
  const target = Math.round((Math.min(at + 1, list.length) / list.length) * 100);
  useEffect(() => {
    const id = setInterval(() => setPct((p) => (p >= target ? p : p + 1)), 14);
    return () => clearInterval(id);
  }, [target]);
  const shown = at >= list.length ? 100 : Math.min(pct, 99);

  return (
    <div className="sana" style={{ '--ring': dosa.tone[0] }} role="status" aria-live="polite">
      <DosaStage dosa={dosa} item={item} className="sana-stage" />
      <div className="sana-in">
        <p className="sana-who">
          {dosa.name}{(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} {myName() ? `${myName()}님` : '당신'}의 사주를 읽고 있어요
        </p>
        <p className="sana-pct">
          {shown}
          <span>%</span>
        </p>
        <div className="sana-bar" aria-hidden="true">
          <i style={{ transform: `scaleX(${shown / 100})` }} />
        </div>
        <ol className="sana-list">
          {list.slice(0, Math.min(at + 1, list.length)).map((s, i) => {
            const done = i < at;
            return (
              <li key={i} className={done ? 'is-done' : 'is-now'}>
                <span className="sana-ic">{done ? <Done /> : <span className="sana-spin" />}</span>
                <span className="sana-tx">{done ? s.done : `${s.doing}…`}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
