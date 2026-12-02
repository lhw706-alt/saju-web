// 이름 궁합 '읽는 중' 화면 (2026-12-03 사용자 지시: 이야기 맛보기 분석 화면과 같은 모양으로, 이름 궁합에 맞게)
// 단계 글은 모두 실제로 계산한 이름 소리 오행(nameSound·elRelation)으로 — 없는 숫자를 지어내지 않음.
// 단계를 다 보여 준 뒤에도 점수(ready)가 아직이면 마지막 단계에서 기다림.
import { useEffect, useMemo, useState } from 'react';
import { dosaById } from '../lib/dosas.js';
import { EL_KO, EL_HAN, relationById } from '../lib/nameSound.js';
import DosaStage from './DosaStage.jsx';

const STEP_MS = 700;
const Done = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const initials = (s) => s?.chars?.map((c) => c.cho).filter(Boolean).join('·') || '';
const FLOW_KO = { same: '닮은 기운끼리 만나는 쪽', give: '내가 상대를 북돋는 상생', take: '상대가 나를 북돋는 상생', press: '내가 이끄는 상극', pressed: '상대가 이끄는 상극' };
const elName = (e) => (e ? `${EL_KO[e]}${EL_HAN[e]}` : '');

export default function NameAnalyze({ sent, soundA, soundB, flow, ready, onDone }) {
  const dosa = dosaById('hongseon');
  const rel = relationById(sent.relation);
  const list = useMemo(
    () => [
      { doing: '두 이름을 부채 위에 올리는 중', done: <><b>{sent.me}</b>·<b>{sent.partner}</b> 두 이름을 펼쳤어요</> },
      { doing: `${sent.me} 이름의 첫소리 나누는 중`, done: <>{sent.me}의 첫소리 <b>{initials(soundA)}</b></> },
      { doing: `${sent.me} 이름의 소리 기운 찾는 중`, done: <>{sent.me} 이름은 <b>{elName(soundA?.main)}</b> 기운이 중심이에요</> },
      { doing: `${sent.partner} 이름의 소리 기운 찾는 중`, done: <>{sent.partner} 이름은 <b>{elName(soundB?.main)}</b> 기운이 중심이에요</> },
      { doing: '두 기운이 만나는 방향 보는 중', done: <>두 기운의 흐름은 <b>{FLOW_KO[flow?.kind] || '서로 맞물리는 쪽'}</b></> },
      { doing: `${rel?.label || ''} 사이로 맞춰 읽는 중`, done: <><b>{rel?.label}</b> 사이에 맞춰 읽었어요</> },
      { doing: '궁합 점수 계산하는 중', done: <>궁합 점수를 다 계산했어요</> },
    ],
    [sent, soundA, soundB, flow, rel]
  );
  const last = list.length - 1;
  const [at, setAt] = useState(0);
  const [pct, setPct] = useState(0);
  const [capped, setCapped] = useState(false); // 서버가 늦어도 25초면 결과 화면으로 (거기서 다시 받기 안내)
  useEffect(() => {
    const t = setTimeout(() => setCapped(true), 25000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (at > last) {
      const t = setTimeout(onDone, 520);
      return () => clearTimeout(t);
    }
    if (at === last && !ready && !capped) return undefined; // 점수가 나올 때까지 마지막 단계에서 기다림
    const t = setTimeout(() => setAt((x) => x + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [at, ready, capped]); // eslint-disable-line react-hooks/exhaustive-deps

  const target = Math.round((Math.min(at + 1, list.length) / list.length) * 100);
  useEffect(() => {
    const id = setInterval(() => setPct((p) => (p >= target ? p : p + 1)), 14);
    return () => clearInterval(id);
  }, [target]);
  const shown = at > last ? 100 : Math.min(pct, 99);

  return (
    <div className="sana nm-sana" style={{ '--ring': dosa.tone[0] }} role="status" aria-live="polite">
      <DosaStage dosa={dosa} className="sana-stage" />
      <div className="sana-in">
        <p className="sana-who">홍선 도령이 두 사람의 이름을 읽고 있어요</p>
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
