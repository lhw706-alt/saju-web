// 이야기 레포트 앞 '읽는 중' 화면 (2026-12-02 사용자 지시 — 분석 진행도 % + 단계 목록, 세련되게)
// 단계 글은 모두 이 사람의 실제 계산값(storyFacts)으로 만듦 — 없는 숫자를 지어내지 않음. 풀이 비용 0원, 약 5초.
// 같은 탭에서 같은 사람·같은 이야기는 한 번만(sessionStorage saju:story-read).
import { useEffect, useMemo, useState } from 'react';
import { ELEMENT_KO } from '../lib/saju.js';
import { GROUP_NAME, topGroup } from '../lib/storyLong.js';
import { portraitSrc } from '../lib/dosas.js';

const STEP_MS = 640;

function steps(item, f) {
  const top = GROUP_NAME[topGroup(f.gods)].split('(')[0];
  const head = [
    { doing: '여덟 글자 펼치는 중', done: <>여덟 글자 <b>8자</b> 확인 완료</> },
    { doing: '타고난 기질 읽는 중', done: <>날 글자 <b>{f.dm.stem}({f.dm.ko})</b> · {ELEMENT_KO[f.dm.element]}의 기운 확인</> },
    { doing: '십성 구조 분석 중', done: <>가장 큰 무리 <b>{top}</b> 감지</> },
  ];
  const love = [
    { doing: '인연의 별 찾는 중', done: f.lover > 0 ? <>인연의 별 <b>{f.lover}개</b> 찾음</> : <>인연의 별은 <b>숨은 자리</b>에 — 운에서 찾아요</> },
    { doing: '끌림의 기운 살피는 중', done: f.peach > 0 ? <>도화 <b>{f.peach}개</b> 포착</> : <>도화 없음 — <b>천천히 스며드는</b> 인연</> },
    { doing: '마음이 머무는 자리 읽는 중', done: <>일지 <b>{f.day.animal}</b>의 자리 확인</> },
  ];
  const reunion = [
    { doing: '자존심의 별 세는 중', done: <>자존심의 별 <b>{f.self}개</b> 확인</> },
    { doing: '표현의 별 세는 중', done: <>표현의 별 <b>{f.express}개</b> 확인</> },
    { doing: '마음이 머무는 자리 읽는 중', done: <>일지 <b>{f.day.animal}</b>의 자리 확인</> },
  ];
  const tail = [
    { doing: '앞으로 12달 흐름 겹쳐 보는 중', done: <><b>12달</b> 흐름 계산 완료</> },
    { doing: '풀이 정리하는 중', done: <>풀이 준비 완료</> },
  ];
  return [...head, ...(item === 'reunion' ? reunion : love), ...tail];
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
      <div className="sana-in">
        <p className="sana-who">
          <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />
          {dosa.name}이 당신의 사주를 읽고 있어요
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
        <button type="button" className="sana-skip" onClick={finish}>
          바로 보기
        </button>
      </div>
    </div>
  );
}
