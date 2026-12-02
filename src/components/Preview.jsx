// 무료 맛보기 (2026-12-02 hanji-renewal, 사용자 결정: 상품마다 무료 맛보기) — 결제 카드 위에 보여 줌
// Design Ref: docs/02-design/features/hanji-renewal.design.md §3.3 맛보기 열
//  평생 사주: 계산값만(원국·오행 — 풀이 비용 없음) + 무료 사주로 이어 줌
//  궁합·신년운세: 짧은 json 풀이(peek-match·peek-newyear, 서버 maxTokens 300). 이 브라우저에 기억(saju:peeks)해 다시 부르지 않음
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { streamReading } from '../lib/stream.js';
import { personKey } from '../lib/history.js';
import { saveTopic } from '../lib/storage.js';
import ChartTable from './ChartTable.jsx';
import ElementChart from './ElementChart.jsx';

const PEEK_KEY = 'saju:peeks';
const loadPeeks = () => {
  try {
    return JSON.parse(localStorage.getItem(PEEK_KEY) || '{}');
  } catch {
    return {};
  }
};
const savePeek = (k, v) => {
  try {
    const all = loadPeeks();
    all[k] = { ...v, at: Date.now() };
    const keep = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 20); // 최근 20건만
    localStorage.setItem(PEEK_KEY, JSON.stringify(Object.fromEntries(keep)));
  } catch {}
};
const jsonOf = (text) => {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]);
  } catch {
    return null;
  }
};

function PreviewShell({ children, note }) {
  return (
    <section className="peek-box" aria-label="무료 맛보기">
      <p className="peek-kicker">무료로 먼저</p>
      {children}
      {note && <p className="peek-note">{note}</p>}
    </section>
  );
}

// 평생 사주 — 계산값만
export function LifePreview({ chart }) {
  return (
    <PreviewShell note="전체 리포트에서는 이 여덟 글자로 성향·재물·직업·연애·건강과 10년마다의 흐름을 풀어 드려요.">
      <h2 className="peek-title">내 사주 여덟 글자</h2>
      <ChartTable chart={chart} />
      <div className="peek-gap" />
      <ElementChart elements={chart.elements} />
      <Link to="/start" className="peek-link" onClick={() => saveTopic('free')}>
        핵심 풀이부터 무료로 볼래요 →
      </Link>
    </PreviewShell>
  );
}

// 궁합·신년운세 — 짧은 풀이
export function PeekPreview({ topic, input, partner = null, year }) {
  const key = `${topic}#${personKey(input)}${partner ? `&${personKey(partner)}` : ''}#${year || ''}`;
  const [data, setData] = useState(() => loadPeeks()[key] || null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (data) return;
    const ac = new AbortController();
    streamReading({ input, topic, partner, signal: ac.signal }).then((r) => {
      const j = jsonOf(r.text);
      if (j) {
        setData(j);
        savePeek(key, j);
      } else if (!ac.signal.aborted) setErr(r.error || '맛보기를 불러오지 못했어요.');
    }).catch(() => !ac.signal.aborted && setErr('맛보기를 불러오지 못했어요.'));
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (err) return null; // 맛보기가 안 돼도 결제 카드는 그대로
  if (topic === 'peek-match') {
    return (
      <PreviewShell note="전체 리포트에서는 두 사람의 기질·오행의 조화·잘 맞는 점과 조심할 점·함께하면 좋은 시기를 풀어 드려요.">
        {data ? (
          <div className="peek-match">
            <p className="peek-score">
              <b>{Number(data.score) || '–'}</b>점
            </p>
            {Array.isArray(data.keywords) && (
              <ul className="peek-tags">
                {data.keywords.slice(0, 3).map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            )}
            {data.line && <p className="peek-line">{data.line}</p>}
          </div>
        ) : (
          <p className="peek-wait">두 사람의 사주를 나란히 놓는 중이에요…</p>
        )}
      </PreviewShell>
    );
  }
  return (
    <PreviewShell note="전체 풀이에서는 한 해의 흐름과 1월부터 12월까지 달마다의 운을 풀어 드려요.">
      {data ? (
        <div className="peek-ny">
          <p className="peek-title">{data.keyword}</p>
          {data.line && <p className="peek-line">{data.line}</p>}
        </div>
      ) : (
        <p className="peek-wait">한 해의 바람을 읽는 중이에요…</p>
      )}
    </PreviewShell>
  );
}
