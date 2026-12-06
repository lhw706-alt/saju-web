// '읽는 중' 화면 공용 틀 (2026-12-03) — 이름 궁합(NameAnalyze)·사주 궁합(MatchReport)이 같이 씀.
// list = [{ doing, done }] — 단계 글은 실제로 계산한 값으로만. 마지막 단계에서 ready(풀이 첫 내용)를 기다림, 25초면 넘어감.
import { useEffect, useState } from 'react';
import { dosaById } from '../lib/dosas.js';
import DosaStage from './DosaStage.jsx';

const STEP_MS = 700;
// 마지막 단계에서 풀이를 기다리는 동안(99%) — '○○ 적는 중' 대신 거의 다 됐다는 말로 (2026-12-03 사용자 지시: 너무 오래 기다리는 느낌)
const NEAR = ['거의 다 준비됐어요', '마지막 문장을 다듬고 있어요', '곧 펼쳐 드릴게요'];
const Done = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function StepsAnalyze({ dosaId, item, who, list, ready, onDone, className = '', maxMs = 25000 }) {
  const dosa = dosaById(dosaId);
  const last = list.length - 1;
  const [at, setAt] = useState(0);
  const [pct, setPct] = useState(0);
  const [capped, setCapped] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setCapped(true), maxMs);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (at > last) {
      const t = setTimeout(onDone, 520);
      return () => clearTimeout(t);
    }
    if (at === last && !ready && !capped) return undefined;
    const t = setTimeout(() => setAt((x) => x + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [at, ready, capped]); // eslint-disable-line react-hooks/exhaustive-deps
  const target = Math.round((Math.min(at + 1, list.length) / list.length) * 100);
  useEffect(() => {
    const id = setInterval(() => setPct((p) => (p >= target ? p : p + 1)), 14);
    return () => clearInterval(id);
  }, [target]);
  const shown = at > last ? 100 : Math.min(pct, 99);
  const waiting = at === last && shown >= 99;
  const [near, setNear] = useState(0);
  useEffect(() => {
    if (!waiting) return undefined;
    const id = setInterval(() => setNear((n) => Math.min(n + 1, NEAR.length - 1)), 7000);
    return () => clearInterval(id);
  }, [waiting]);

  return (
    <div className={`sana ${className}`} style={{ '--ring': dosa.tone[0] }} role="status" aria-live="polite">
      <DosaStage dosa={dosa} item={item} className="sana-stage" />
      <div className="sana-in">
        <p className="sana-who">{who}</p>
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
                <span className="sana-tx">{done ? s.done : waiting && i === last ? `${NEAR[near]}…` : `${s.doing}…`}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
