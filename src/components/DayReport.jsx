// 하루 운세 화면 (/result?v=day&t=today|tomorrow|date) — 2026-11-13
// 위쪽 탭 두 개: 그날 운세(오늘·내일·지정일 중 고른 것) | 띠 운세. 들어오면 두 풀이를 함께 요청.
// 그날 운세: 천둥도사 + 점수 + 한 줄 요약 → 분야별 육각형 그래프 → 오전·오후·밤 원형 그래프 → 총운·오전·오후·밤 탭 글.
// 띠 운세(topics.js TTI_TOPIC): 점수 + 요약 → 행운 포인트(색·숫자·방향) → 띠 운세 글 → 한 줄 조언.
// 같은 사람·같은 날이면 기억한 풀이를 그대로 (키 주제@날짜, tti@날짜).
import { useEffect, useMemo, useState } from 'react';
import { streamReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import { DAY_TOPICS, dayTopicDate, ymdOf, ttiYears } from '../lib/topics.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from './Markdown.jsx';
import Writing from './Writing.jsx';
import { FreshLoader } from './LifeReport.jsx';
import { dosaFaceHtml } from './DosaFace.jsx';
import { computeSaju } from '../lib/saju.js';
import { growAction } from '../lib/grow.js';
import { zodiacSvg } from '../brand/zodiacArt.js';
import { useNavigate } from 'react-router-dom';
import { dosaById, portraitSrc } from '../lib/dosas.js';
import { peekFresh, clearFresh } from '../lib/storage.js';
import { myName, withName } from '../lib/callName.js';
import StepsAnalyze from './StepsAnalyze.jsx';
import WispIntro, { WispEmbers, wispStart } from './WispIntro.jsx';
import ResultShare from './ShareRow.jsx';

const AXES = ['총운', '재물운', '연애운', '사업운', '건강운', '학업운'];
const TIMES = ['총운', '오전', '오후', '밤'];
const WEEK = '일월화수목금토';

// 맨 앞 json(점수) 과 '## ' 단락 나누기. 받는 중인 열린 코드블록은 숨김
function parseDay(text) {
  let data = null;
  let body = text.replace(/```(?:json)?\s*([\s\S]*?)```/, (_, j) => {
    try {
      data = JSON.parse(j);
    } catch {
      data = null;
    }
    return '';
  });
  const open = body.indexOf('```');
  if (open >= 0) {
    // json 이 아직 다 오지 않았어도 점수·요약은 먼저 보여 줌 (기다리는 시간 줄이기)
    const head = body.slice(open);
    const sc = /"score"\s*:\s*(\d+)/.exec(head);
    const su = /"summary"\s*:\s*"([^"]+)"/.exec(head);
    if (!data && (sc || su)) data = { score: sc ? Number(sc[1]) : undefined, summary: su ? su[1] : undefined };
    body = body.slice(0, open);
  }
  const sections = {};
  const parts = body.split(/^##\s+(.+)$/m);
  if (parts[0].trim()) sections['총운'] = parts[0].trim(); // 제목 없이 시작한 글
  for (let i = 1; i < parts.length; i += 2) sections[parts[i].trim()] = (parts[i + 1] || '').trim();
  return { data, sections };
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(n) || 0)));

// 점수 옆 천둥도사 표정 (2026-11-13 사용자 지시: 등급 글자·금색 원 대신 캐릭터 + 점수). 낮아도 겁주지 않는 차분한 얼굴
const faceOf = (s) =>
  s >= 85 ? { eyes: 'happy', mouth: 'open' }
  : s >= 70 ? { eyes: 'dot', mouth: 'smile', brows: 'soft' }
  : s >= 55 ? { eyes: 'closed', mouth: 'smile' }
  : { eyes: 'dot', mouth: 'flat', brows: 'soft' };
// 시간대 점수(times)가 없는 예전 풀이는 기억에서 꺼내지 않고 새로 받음
const hasTimes = (t) => typeof t === 'string' && t.includes('"times"');

// 시간대 점수: 숫자 (예전 풀이는 분야별 객체 → 그 안의 총운)
const timeScore = (v) => (v && typeof v === 'object' ? v['총운'] : v);

// 오전·오후·밤 원형 진행 그래프 (한 번에 보여 줌, 누르면 그때의 글로)
function TimeRings({ times, current, onPick }) {
  const R = 30;
  const C = 2 * Math.PI * R;
  return (
    <div className="day-rings">
      {['오전', '오후', '밤'].map((t) => {
        const v = times ? clamp(timeScore(times[t]), 0, 100) : null;
        return (
          <button key={t} type="button" className={`day-ring${current === t ? ' on' : ''}`} onClick={() => onPick(t)} aria-label={v != null ? `${t} ${v}점, 글 보기` : `${t} 글 보기`}>
            <svg viewBox="0 0 76 76" aria-hidden="true">
              <circle cx="38" cy="38" r={R} fill="none" stroke="rgba(31,27,22,0.1)" strokeWidth="6" />
              {v != null && (
                <circle cx="38" cy="38" r={R} fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(C * v) / 100} ${C}`} transform="rotate(-90 38 38)" />
              )}
              <text x="38" y="44" textAnchor="middle" fill="var(--text)" fontSize="18" fontWeight="600">{v ?? '–'}</text>
            </svg>
            <span>{t}</span>
          </button>
        );
      })}
    </div>
  );
}

// 분야별 점수 육각형 그래프 (0~100)
function Radar({ scores }) {
  const cx = 160;
  const cy = 150;
  const R = 100;
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const ring = (k) => AXES.map((_, i) => pt(i, R * k).join(',')).join(' ');
  const shape = AXES.map((a, i) => pt(i, (R * clamp(scores?.[a], 0, 100)) / 100).join(',')).join(' ');
  return (
    <svg className="day-radar" viewBox="0 0 320 300" role="img" aria-label={`분야별 운: ${AXES.map((a) => `${a} ${clamp(scores?.[a], 0, 100)}점`).join(', ')}`}>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} points={ring(k)} fill={k === 1 ? 'rgba(31,27,22,0.03)' : 'none'} stroke="rgba(31,27,22,0.16)" strokeDasharray={k === 1 ? '' : '3 4'} />
      ))}
      {AXES.map((_, i) => {
        const [x, y] = pt(i, R);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(31,27,22,0.16)" strokeDasharray="3 4" />;
      })}
      {scores && <polygon className="day-radar-shape" points={shape} fill="rgba(138,100,32,0.18)" stroke="var(--gold)" strokeOpacity="0.75" strokeWidth="1.25" strokeLinejoin="round" />}
      {AXES.map((a, i) => {
        const [x, y] = pt(i, R + 26);
        return (
          <text key={a} x={x} y={y + 5} textAnchor="middle" fill="rgba(31,27,22,0.85)" fontSize="14">
            {a}
          </text>
        );
      })}
    </svg>
  );
}

// 풀이 한 개 받기: 기억한 풀이 → (회원) 계정 → 새로 받기. valid: 기억한 풀이를 써도 되는지
function useDayPart(input, member, id, date, valid) {
  const [parts, setParts] = useState({}); // '주제@날짜' -> { text, status, error, end }
  const [tries, setTries] = useState(0);
  const key = date ? `${id}@${date}` : null;

  useEffect(() => {
    if (!key || parts[key]) return undefined;
    const update = (patch) => setParts((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
    const memo = localParts(input, key)[id];
    if (valid(memo)) {
      update({ text: memo, status: 'done', error: '', end: null });
      return undefined;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      update({ text: '', status: 'loading', error: '', end: null });
      if (member) {
        const srv = (await serverParts(input, key))[id];
        if (valid(srv)) {
          rememberPart(input, key, id, srv);
          return update({ text: srv, status: 'done' });
        }
      }
      trackEvent('reading_start', { topic: id });
      try {
        const r = await streamReading({ input, topic: id, date, signal: ctrl.signal, onText: (text) => update({ text }) });
        update({ text: r.text, status: r.error ? 'error' : 'done', error: r.error || '', end: r.end });
        if (!r.error && r.text && !r.end) rememberPart(input, key, id, r.text, { member });
        trackEvent(r.error ? 'reading_fail' : 'reading_done', { topic: id, end: r.end || 'ok' });
      } catch (e) {
        if (e.name === 'AbortError') setParts(({ [key]: _drop, ...rest }) => rest);
        else update({ status: 'error', error: '네트워크 연결을 확인하고 다시 시도해 주세요.' });
      }
    }, 0);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tries]);

  const retry = () => {
    setParts(({ [key]: _drop, ...rest }) => rest);
    setTries((n) => n + 1);
  };
  return [key ? parts[key] : null, retry];
}

// 점수 + 천둥도사 + 한 줄 요약
// artOf(score) → 점수 위에 놓을 그림 SVG (그날 운세 = 천둥도사, 띠 운세 = 내 띠 십이지신)
function ScoreHead({ date, data, cur, artOf, sub }) {
  const score = data && Number.isFinite(Number(data.score)) ? clamp(data.score, 0, 100) : null;
  return (
    <section className="day-top">
      <p className="day-date">{sub || dateTitle(date)}</p>
      <div className="day-score" aria-live="polite">
        {score != null ? (
          <>
            <span className="day-dosa" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artOf(score) }} />
            <b>
              {score}
              <small>점</small>
            </b>
          </>
        ) : (
          <span className="day-score-wait" aria-label="점수를 계산하는 중">
            <span className="moon-spin" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="day-summary">{data?.summary || (cur?.status === 'loading' ? '천둥도사가 그날의 기운을 읽고 있어요…' : '')}</p>
    </section>
  );
}

function EndNotice({ cur, retry }) {
  if (!(cur?.status === 'error' || (cur?.status === 'done' && cur.end && cur.end !== 'refusal'))) return null;
  return (
    <div className="notice">
      <p>{cur.status === 'error' ? cur.error : END_MESSAGES[cur.end] || END_MESSAGES.error}</p>
      <button type="button" className="btn-ghost" onClick={retry}>
        다시 받기
      </button>
    </div>
  );
}

// 지정일로 볼 수 있는 날인지 (오늘 ~ 1년 뒤)
export const dayInRange = (ymd) => {
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const d = new Date();
  d.setDate(d.getDate() + 365);
  return ymd >= ymdOf() && ymd <= ymdOf(d);
};
const dateTitle = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${m}월 ${d}일 ${WEEK[new Date(y, m - 1, d).getDay()]}요일`;
};
const ANIMAL_BRANCH = { 쥐: '子', 소: '丑', 호랑이: '寅', 토끼: '卯', 용: '辰', 뱀: '巳', 말: '午', 양: '未', 원숭이: '申', 닭: '酉', 개: '戌', 돼지: '亥' };

// 2026-12-03 사용자 지시: 하루 운세 결과도 홍선 도령 이야기 레포트와 같은 어두운 긴 글(.srep) — 서린 천기가 읽어 줌.
// 탭·육각형·원형 그래프·점수 큰 숫자 대신 글로: 들어가는 한 줄(summary) → 총운·오전·오후·밤 → 띠 운세·행운 포인트(문장)·나이별 운세·한 줄 조언.
// pickedDate: 지정일 운세에서 고른 날 (주소 &d=YYYY-MM-DD). 없으면 이 화면 안에서 고름.
export default function DayReport({ input, member = false, initial = 'today', pickedDate = null }) {
  const navigate = useNavigate();
  const host = dosaById('seorin');
  const topic = DAY_TOPICS.some((t) => t.id === initial) ? initial : 'today';
  const label = DAY_TOPICS.find((t) => t.id === topic).label;
  useEffect(() => {
    if (member) growAction('fortune'); // 천동이 키우기 (2026-11-19)
  }, [member]);
  const [picked, setPicked] = useState('');
  const [pickedFor, setPickedFor] = useState(() => (topic === 'date' && dayInRange(pickedDate) ? pickedDate : null));
  const [fresh, setFresh] = useState(peekFresh);
  const [lit, setLit] = useState(wispStart); // 도깨비불: 0 보는 중 · 1 펼치는 중 · 2 다 펼침 (결제창에서 돌아오면 2 — 다시 안 보임)
  useEffect(() => clearFresh(), []);

  const date = dayTopicDate(topic, pickedFor);
  const [cur, retry] = useDayPart(input, member, topic, date, hasTimes);
  const [ttiCur, ttiRetry] = useDayPart(input, member, 'tti', date, (t) => typeof t === 'string' && t.includes('년생'));
  const { data, sections } = useMemo(() => parseDay(cur?.text || ''), [cur?.text]);
  const tti = useMemo(() => parseDay(ttiCur?.text || ''), [ttiCur?.text]);

  const chart = useMemo(() => {
    try {
      return computeSaju(input);
    } catch {
      return null;
    }
  }, [input]);
  const animal = chart ? { name: chart.animal, year: chart.solarDate.slice(0, 4) } : null;
  const years = animal && date ? ttiYears(animal.name, date) : [];
  const name = myName();
  const who = name ? `${name}님` : '당신';
  const call = (t) => withName(t, name);
  const style = { '--ring': host.tone[0], '--ring-deep': host.tone[1] };
  const today = ymdOf();
  const maxDate = ymdOf(new Date(Date.now() + 365 * 864e5));
  const pickOk = dayInRange(picked);
  const score = data && Number.isFinite(Number(data.score)) ? clamp(data.score, 0, 100) : null;

  const Top = (
    <div className="srep-top">
      <button type="button" onClick={() => navigate('/')} aria-label="나가기">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      <p>
        {host.name} <span>{host.hanja}</span>
      </p>
    </div>
  );

  const steps = useMemo(
    () => [
      { doing: '그날 하늘의 기운 읽는 중', done: <>{date ? <><b>{dateTitle(date)}</b>의 기운을 읽었어요</> : '그날의 기운을 읽었어요'}</> },
      { doing: '여덟 글자와 맞춰 보는 중', done: chart ? <><b>{chart.pillars.day.stem}{chart.pillars.day.branch}</b>일에 태어난 기운과 맞춰 봤어요</> : <>여덟 글자와 맞춰 봤어요</> },
      { doing: '아침·오후·밤으로 나누는 중', done: <>하루를 세 때로 나눠 봤어요</> },
      { doing: `${animal?.name || ''}띠 기운 살피는 중`, done: <>{animal ? <><b>{animal.name}띠</b>의 그날 기운도 살폈어요</> : '띠 기운도 살폈어요'}</> },
    ],
    [date, chart, animal?.name] // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (fresh && date) {
    return (
      <div className="srep" style={style}>
        <StepsAnalyze dosaId="seorin" who={`서린 천기가 ${label}를 읽고 있어요`} list={steps} ready={!!data?.summary || data?.score != null || (!!cur && cur.status !== 'loading')} onDone={() => { setFresh(false); window.scrollTo(0, 0); }} />
      </div>
    );
  }

  const lucky = tti.data?.lucky;
  const luckyLine = lucky
    ? [lucky['색'] && <>행운의 색은 <strong>{String(lucky['색']).trim()}</strong></>, lucky['숫자'] && <>숫자는 <strong>{String(lucky['숫자']).trim()}</strong></>, lucky['방향'] && <>방향은 <strong>{String(lucky['방향']).trim()}</strong></>].filter(Boolean)
    : [];
  const wait = (c) => c?.status === 'loading' && <Writing text="서린 천기가 쓰고 있어요" />;

  return (
    <div className={`srep nm-rep${lit ? ' is-lit' : ''}`} style={style}>
      {Top}
      {chart && date && lit > 0 && <WispEmbers element={chart.dayMaster.element} />}
      {chart && date && lit < 2 && <WispIntro chart={chart} name={name} tone={host.tone[0]} who={host.name} onOpen={() => setLit(1)} onDone={() => setLit(2)} />}
      <article className="srep-body">
        <p className="srep-who">
          {name ? `${name} · ` : ''}
          {label}
        </p>
        {!date ? (
          <>
            <h1 className="srep-title">운세를 볼 날을 골라 주세요</h1>
            <form
              className="srep-sec"
              onSubmit={(e) => {
                e.preventDefault();
                if (pickOk) setPickedFor(picked);
              }}
            >
              <input type="date" className="srep-date" min={today} max={maxDate} value={picked} onChange={(e) => setPicked(e.target.value)} aria-label="운세를 볼 날" />
              <button type="submit" className="nm-rep-main" disabled={!pickOk}>
                이 날 운세 보기
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="srep-title">
              {who}의 {dateTitle(date)},
              <br />
              {score != null ? `${score}점의 하루` : '하루의 기운'}
            </h1>
            <figure className="srep-art">
              <img src={portraitSrc(host, 'face')} alt={`${host.name} 그림`} decoding="async" />
            </figure>
            {data?.summary ? (
              <div className="srep-intro">
                <p>{call(data.summary)}</p>
              </div>
            ) : (
              wait(cur)
            )}
            {TIMES.filter((t) => sections[t]).map((t) => (
              <section key={t} className="srep-sec">
                <h2>{t === '총운' ? '하루 전체' : t}</h2>
                <Markdown text={call(sections[t])} terms={false} />
              </section>
            ))}
            {sections['총운'] && wait(cur)}
            <EndNotice cur={cur} retry={retry} />

            {animal && (
              <section className="srep-sec">
                <h2>
                  {animal.name}띠의 하루
                </h2>
                {tti.data?.summary && <p>{call(tti.data.summary)}</p>}
                {tti.sections['띠 운세'] && <Markdown text={call(tti.sections['띠 운세'])} terms={false} />}
                {luckyLine.length > 0 && (
                  <p>
                    {luckyLine.map((x, i) => (
                      <span key={i}>
                        {i ? ', ' : ''}
                        {x}
                      </span>
                    ))}
                    이에요.
                  </p>
                )}
                {!tti.sections['띠 운세'] && wait(ttiCur)}
                <EndNotice cur={ttiCur} retry={ttiRetry} />
              </section>
            )}
            {tti.sections['나이별 운세'] && (
              <section className="srep-sec">
                <h2>나이별로 보면</h2>
                <p className="srep-small">{years.map((y) => `${String(y).slice(2)}년생`).join(' · ')}</p>
                <Markdown text={tti.sections['나이별 운세']} terms={false} />
              </section>
            )}
            {tti.sections['한 줄 조언'] && <blockquote className="srep-quote">{call(tti.sections['한 줄 조언']).replace(/^[-*>\s]+/, '')}</blockquote>}
          </>
        )}

        <section className="srep-sec nm-rep-next">
          <h2>더 알고 싶다면</h2>
          {/* 2026-12-03 사용자 지시: 추천은 내일 운세 / 오늘 운세 다시 보기 하나만 */}
          <button type="button" className="nm-rep-main" onClick={() => navigate(topic === 'today' ? '/story/tomorrow' : '/story/today')}>
            {topic === 'today' ? '내일의 운세 보기' : '오늘의 운세 다시 보기'}
          </button>
        </section>
        <ResultShare
          ready={cur?.status !== 'loading' && ttiCur?.status !== 'loading'}
          title="운세를 나눠 보세요"
          path={`/story/${topic}`}
          item={topic}
          kakao={{ title: `서린 천기가 본 나의 ${label}`, description: '그날 하늘의 기운과 내 사주로 본 하루 운세예요. 나도 볼까요?', button: '내 운세 보기' }}
        />
      </article>
    </div>
  );
}

// ── 띠 운세 조각 ──
// 행운의 색 이름 → 실제 색 (AI 에게 이 목록 안에서 고르게 함, topics.js TTI_FORMAT)
const LUCKY_COLORS = [
  [/빨|적색|붉/, '#e5484d'],
  [/주황|오렌지/, '#f08a3e'],
  [/노랑|노란|황색/, '#f2c94c'],
  [/초록|녹색|연두/, '#4caf6a'],
  [/하늘/, '#6ec6f0'],
  [/남색|네이비/, '#3949ab'],
  [/파랑|파란|청색/, '#3b82f6'],
  [/보라|자주/, '#9b6dd6'],
  [/분홍|핑크/, '#f28cb1'],
  [/흰|하양|백색|화이트/, '#f5f5f2'],
  [/검|흑색|블랙/, '#111214'],
  [/회색|그레이/, '#9aa0a6'],
  [/갈색|브라운/, '#9a6b45'],
  [/금색|황금|골드/, '#e2c27a'],
  [/은색|실버/, '#c0c6cc'],
  [/베이지/, '#e8d7b5'],
];
const colorOf = (name) => (LUCKY_COLORS.find(([re]) => re.test(name)) || [null, '#e2c27a'])[1];
// 방향 → 나침반 바늘 각도 (북 = 0°, 시계 방향)
const DIRS = [
  [/^(북동|동북)/, 45],
  [/^(동남|남동)/, 135],
  [/^(남서|서남)/, 225],
  [/^(북서|서북)/, 315],
  [/^북/, 0],
  [/^동/, 90],
  [/^남/, 180],
  [/^서/, 270],
];
const angleOf = (name) => {
  const d = DIRS.find(([re]) => re.test(String(name).trim()));
  return d ? d[1] : null;
};

export function LuckyPoints({ lucky }) {
  const color = String(lucky['색'] || '').trim();
  const num = String(lucky['숫자'] || '').trim();
  const dir = String(lucky['방향'] || '').trim();
  const ang = angleOf(dir);
  return (
    <section className="lucky" aria-label="행운 포인트">
      <h2 className="day-sub">행운 포인트</h2>
      <ul className="lucky-list">
        {color && (
          <li>
            <span className="lucky-swatch" style={{ '--c': colorOf(color) }} aria-hidden="true" />
            <span className="lucky-k">행운의 색</span>
            <b>{color}</b>
          </li>
        )}
        {num && (
          <li>
            <span className="lucky-coin" aria-hidden="true">
              <span>{num}</span>
            </span>
            <span className="lucky-k">행운의 숫자</span>
            <b>{num}</b>
          </li>
        )}
        {dir && (
          <li>
            <svg className="lucky-compass" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="29" fill="#fbf8f1" stroke="rgba(138,100,32,0.55)" strokeWidth="1.5" />
              <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(31,27,22,0.16)" strokeDasharray="2 3" />
              <text x="32" y="12.5" textAnchor="middle" fontSize="8" fill="#1f1b16">북</text>
              <text x="54" y="35" textAnchor="middle" fontSize="8" fill="#6b6258">동</text>
              <text x="32" y="58" textAnchor="middle" fontSize="8" fill="#6b6258">남</text>
              <text x="10" y="35" textAnchor="middle" fontSize="8" fill="#6b6258">서</text>
              {ang != null && (
                <g transform={`rotate(${ang} 32 32)`}>
                  <path d="M32 15 L36 32 L32 30 L28 32z" fill="var(--seal)" />
                  <path d="M32 49 L36 32 L32 34 L28 32z" fill="rgba(31,27,22,0.28)" />
                </g>
              )}
              <circle cx="32" cy="32" r="2.6" fill="#fbf8f1" stroke="var(--gold)" strokeWidth="1.2" />
            </svg>
            <span className="lucky-k">행운의 방향</span>
            <b>{dir}</b>
          </li>
        )}
      </ul>
    </section>
  );
}

// 나이별 운세: "- 08년생: …" 줄들을 연도 배지 + 글로. 내 출생 연도 줄은 강조
function AgeList({ text, mine }) {
  const rows = text
    .split('\n')
    .map((l) => /^\s*[-*•]?\s*\**\s*(\d{2})\s*년생\s*\**\s*[:：]?\s*(.+)$/.exec(l))
    .filter(Boolean)
    .map((m) => ({ yy: m[1], body: m[2].replace(/\*\*/g, '').trim() }));
  return (
    <article className="day-text ages">
      <h2>나이별 운세</h2>
      {rows.length === 0 ? (
        <Markdown text={text} />
      ) : (
        <ol className="age-list">
          {rows.map((r) => (
            <li key={r.yy} className={mine === r.yy ? 'is-mine' : ''}>
              <span className="age-yy">
                {r.yy}
                <small>년생</small>
              </span>
              <p>
                {mine === r.yy && <span className="age-me">나</span>}
                {r.body}
              </p>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
