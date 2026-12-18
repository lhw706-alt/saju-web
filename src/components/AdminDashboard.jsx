// 관리자 대시보드 (2026-12-04 사용자 지시 '내가 볼 데이터·유저 행동 데이터·결제 건수') — /api/admin/stats
// 숫자는 이름 없는 집계(netlify/lib/stats.mjs)뿐. 그래프는 한 지표 = 한 막대그래프(한 색, 축 하나), 순위는 표 + 막대.
import { useEffect, useMemo, useState } from 'react';
import { contentById } from '../lib/contents.js';
import { topicById } from '../lib/topics.js';
import { dosaById } from '../lib/dosas.js';

const RANGES = [
  { d: 1, label: '오늘' },
  { d: 7, label: '7일' },
  { d: 14, label: '14일' },
  { d: 30, label: '30일' },
];
// 모델 단가 어림 (Opus 5.5 — 입력 $4 · 출력 $20 / 100만 토큰, 1달러 1,400원)
const WON_PER_IN = (4 / 1e6) * 1400;
const WON_PER_OUT = (20 / 1e6) * 1400;
const n0 = (n) => Math.round(n || 0).toLocaleString('ko-KR');

const ITEM_ALIAS = { overall: 'life', newyearMonth: 'newyear', tarot1: 'tarot', tarot3: 'tarot' };
export function itemName(id = '') {
  const c = contentById(ITEM_ALIAS[id] || id);
  if (c) return c.title + (id === 'tarot1' ? ' 한 장' : id === 'tarot3' ? ' 세 장' : '');
  const t = topicById(id);
  if (t) return t.label;
  if (id.startsWith('namematch-')) return '이름 궁합';
  if (id === 'tti') return '띠별 운세(하루 3번)';
  return id || '-';
}
const PAGE = { home: '메인', story: '도사 대화', 'story-report': '맛보기 레포트', result: '결과', dosa: '도사 소개', my: '마이페이지', shared: '공유받은 풀이', tarot: '타로', tti: '띠별 운세', dict: '용어 사전', privacy: '처리방침', terms: '이용약관', reset: '비밀번호 재설정', 'name-match': '이름 궁합', newyear: '신년운세 소개' };
const RESULT = { life: '평생 사주', free: '무료 사주', match: '사주 궁합', newyear: '신년운세', day: '하루 운세', book: '풀이 책' };
const MY = { home: '첫 화면', account: '계정 정보', saju: '내 사주 정보', support: '고객센터', records: '풀이 기록', book: '풀이 책', diary: '운세 일기', payments: '결제 내역' };
export function pageName(k = '') {
  const [a, b, c] = k.split(':');
  if (a === 'home') return b ? `메인 · ${b}` : '메인';
  if (a === 'result') return `결과 · ${b === 'book' ? `풀이 책 ${itemName(c)}` : b === 'day' ? `하루 운세 ${itemName(c)}` : RESULT[b] || itemName(c || b)}`;
  if (a === 'story' || a === 'story-report') return `${PAGE[a]} · ${itemName(b)}`;
  if (a === 'my') return `마이페이지 · ${MY[b] || b}`;
  if (a === 'dosa') return `도사 소개 · ${dosaById(b)?.name || b}`;
  return PAGE[a] || a;
}

// 들어온 경로 이름 (src/lib/analytics.js sourceOf)
const SRC = { naver: '네이버 검색', 'naver-blog': '네이버 블로그', 'naver-cafe': '네이버 카페', 'naver-app': '네이버 앱', google: '구글 검색', 'daum-kakao': '다음·카카오 검색', bing: '빙 검색', instagram: '인스타그램', facebook: '페이스북', youtube: '유튜브', threads: '스레드', x: 'X(트위터)', band: '밴드', kakaotalk: '카카오톡(링크)', 'share-kakao': '공유받은 풀이 · 카카오톡', 'share-link': '공유받은 풀이 · 링크', direct: '직접 입력·즐겨찾기', unknown: '알 수 없음' };
export function srcName(k = '') {
  if (SRC[k]) return SRC[k];
  if (k.startsWith('utm-')) return `광고·캠페인 ${k.slice(4)}`;
  if (k.startsWith('site-')) return `다른 사이트 ${k.slice(5).replace(/_/g, '.')}`;
  return k || '-';
}
const flowName = (k) => k.split('__').map(pageName).join('  →  ');

// 여러 날 합치기
function merge(days) {
  const ev = {};
  const tok = {};
  for (const d of days) {
    for (const [e, vs] of Object.entries(d.ev || {})) for (const [v, n] of Object.entries(vs)) ((ev[e] ||= {})[v] = (ev[e][v] || 0) + n);
    for (const [k, t] of Object.entries(d.tok || {})) {
      const x = (tok[k] ||= { n: 0, i: 0, o: 0 });
      x.n += t.n;
      x.i += t.i;
      x.o += t.o;
    }
  }
  return { ev, tok };
}
const total = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const rank = (o, top = 12) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, top);

// 한 지표 막대그래프 (날짜 순, 한 색). 막대에 올리면 날짜·값
function DayBars({ title, data, unit = '' }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  const sum = data.reduce((a, d) => a + d.v, 0);
  return (
    <figure className="adb-chart">
      <figcaption>
        <b>{title}</b>
        <span>합계 {n0(sum)}{unit}</span>
      </figcaption>
      <div className="adb-bars" role="img" aria-label={`${title}: ${data.map((d) => `${d.day.slice(5)} ${d.v}`).join(', ')}`}>
        {data.map((d) => (
          <div key={d.day} className="adb-bar" title={`${d.day} · ${n0(d.v)}${unit}`}>
            <i style={{ height: `${(d.v / max) * 100}%` }} />
            <small>{data.length <= 14 || d.day.endsWith('1') || d.day.endsWith('5') ? d.day.slice(8) : ''}</small>
          </div>
        ))}
      </div>
    </figure>
  );
}

// 순위 표 (이름 · 막대 · 숫자)
// 끊긴 풀이 이유를 쉬운 말로 (2026-12-19) — end_turn 은 12-19 전 집계 오류(잘 끝난 풀이를 끊김으로 셌음)
const FAIL_WHY = { end_turn: '정상 끝(예전 집계 오류)', auth: 'API 키 오류', timeout: '시간 초과', busy: '사용량 많음', max_tokens: '길이 초과', refusal: '답 거절', empty: '빈 글', unknown: '알 수 없음' };

function RankTable({ title, rows, nameOf = (x) => x, unit = '', empty = '아직 기록이 없어요.' }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="adb-rank">
      <h3>{title}</h3>
      {rows.length === 0 ? (
        <p className="hint">{empty}</p>
      ) : (
        <table>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}>
                <th scope="row" title={nameOf(k)}>{nameOf(k)}</th>
                <td className="adb-rank-bar">
                  <i style={{ width: `${(v / max) * 100}%` }} />
                </td>
                <td className="num">{n0(v)}{unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function AdminDashboard({ pw }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [range, setRange] = useState(7);
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/stats', { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify({ days: 30 }), cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setErr(d.error || '통계를 불러오지 못했어요.');
      else setData(d);
    } catch {
      setErr('네트워크 연결을 확인해 주세요.');
    }
    setBusy(false);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const v = useMemo(() => {
    if (!data) return null;
    const days = data.days.slice(0, range);
    const { ev, tok } = merge(days);
    const series = (fn) => [...days].reverse().map((d) => ({ day: d.day, v: fn(d) }));
    const cost = Object.entries(tok).map(([k, t]) => [k, t.i * WON_PER_IN + t.o * WON_PER_OUT]);
    const joined = days.reduce((a, d) => a + (data.members.joined[d.day] || 0), 0);
    const paidN = days.reduce((a, d) => a + (data.orders.byDay[d.day]?.n || 0), 0);
    const paidWon = days.reduce((a, d) => a + (data.orders.byDay[d.day]?.won || 0), 0);
    // 이야기 깔때기: 대화 열기 → 레포트 보기 → 끝까지 읽기 → 결제 버튼
    const items = new Set([...Object.keys(ev.story_open || {}), ...Object.keys(ev.story_start || {}), ...Object.keys(ev.pay_soon || {})]);
    const funnel = [...items]
      .map((k) => ({ k, open: ev.story_open?.[k] || 0, start: ev.story_start?.[k] || 0, done: ev.story_done?.[k] || 0, pay: (ev.pay_soon?.[k] || 0) + (ev.pay_start?.[k] || 0) }))
      .sort((a, b) => b.open + b.start - (a.open + a.start))
      .slice(0, 16);
    return {
      ev,
      tok,
      joined,
      paidN,
      paidWon,
      funnel,
      costTotal: cost.reduce((a, [, w]) => a + w, 0),
      cost: cost.sort((a, b) => b[1] - a[1]),
      visits: series((d) => total(d.ev?.visit)),
      gens: series((d) => total(d.ev?.gen)),
      joins: series((d) => data.members.joined[d.day] || 0),
      pays: series((d) => total(d.ev?.pay_soon)),
    };
  }, [data, range]);

  if (err) return (
    <div className="adb">
      <p className="form-error">{err}</p>
      <button type="button" className="btn-ghost" onClick={load}>다시 불러오기</button>
    </div>
  );
  if (!v) return <p className="hint">통계를 불러오는 중이에요…</p>;
  const { ev } = v;
  const kpi = [
    ['방문', total(ev.visit), `처음 온 사람 ${n0(ev.visit?.new)} · 다시 온 사람 ${n0(ev.visit?.return)}`],
    ['화면 조회', total(ev.pv), '화면을 옮길 때마다 하나'],
    ['회원 방문', total(ev.member_visit), '로그인한 회원이 그날 처음 들른 수'],
    ['신규 가입', v.joined, `카카오 ${n0(ev.sign_up?.kakao)} · 이메일 ${n0(ev.sign_up?.email)}`],
    ['풀이 완성', total(ev.gen), `끊긴 풀이 ${n0(total(ev.gen_fail))}`],
    ['결제 버튼 누름', total(ev.pay_soon) + total(ev.pay_start), '결제 준비 중에 누른 수 = 구매 의사'],
    ['결제', v.paidN, `${n0(v.paidWon)}원`],
    ['풀이 비용(어림)', `${n0(v.costTotal)}원`, '모델 토큰 × 단가, 1달러 1,400원'],
  ];
  return (
    <div className="adb">
      <div className="adb-head">
        <div className="adb-range" role="tablist" aria-label="기간">
          {RANGES.map((r) => (
            <button key={r.d} type="button" role="tab" aria-selected={range === r.d} className={range === r.d ? 'on' : ''} onClick={() => setRange(r.d)}>
              {r.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn-ghost" onClick={load} disabled={busy}>
          {busy ? '불러오는 중…' : '새로고침'}
        </button>
      </div>
      <p className="hint">기준: 한국 시각 {data.today}까지. 2026년 12월 4일부터 모으기 시작했어요(그 전 날은 비어 있어요). 이름·회원번호 없이 숫자만 세요.</p>

      <div className="adb-kpis">
        {kpi.map(([label, num, sub]) => (
          <div key={label} className="adb-kpi">
            <span>{label}</span>
            <b>{typeof num === 'number' ? n0(num) : num}</b>
            <small>{sub}</small>
          </div>
        ))}
      </div>

      <div className="adb-kpis is-sub">
        <div className="adb-kpi"><span>전체 회원</span><b>{n0(data.members.total)}</b><small>카카오 {n0(data.members.kakao)} · 이메일 {n0(data.members.email)} · 테스트 {n0(data.members.test)}</small></div>
        <div className="adb-kpi"><span>7일 안에 로그인</span><b>{n0(data.members.active7)}</b><small>마지막 로그인 기준</small></div>
        <div className="adb-kpi"><span>휴대폰 인증 · 내 사주 등록</span><b>{n0(data.members.phone)} · {n0(data.members.birth)}</b><small>회원 수</small></div>
        <div className="adb-kpi"><span>문의 답변 대기</span><b>{n0(data.inquiries.waiting)}</b><small>전체 {n0(data.inquiries.total)} · 공개 후기 {n0(data.reviews)}</small></div>
        <div className="adb-kpi"><span>누적 결제</span><b>{n0(data.orders.paid)}건</b><small>{n0(data.orders.won)}원 · 환불 {n0(data.orders.refunded)}건{data.orders.from ? ' · 12월 19일부터' : ''}</small></div>
      </div>

      {range > 1 && (
        <div className="adb-charts">
          <DayBars title="방문(브라우저)" data={v.visits} />
          <DayBars title="풀이 완성" data={v.gens} />
          <DayBars title="신규 가입" data={v.joins} />
          <DayBars title="결제 버튼 누름" data={v.pays} />
        </div>
      )}

      <section className="adb-rank adb-funnel">
        <h3>이야기 흐름 — 어디서 떠나는지</h3>
        {v.funnel.length === 0 ? (
          <p className="hint">아직 기록이 없어요.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>풀이</th>
                  <th>대화 열기</th>
                  <th>맛보기 보기</th>
                  <th>끝까지 읽기</th>
                  <th>결제 버튼</th>
                  <th>열기→결제</th>
                </tr>
              </thead>
              <tbody>
                {v.funnel.map((f) => (
                  <tr key={f.k}>
                    <td>{itemName(f.k)}</td>
                    <td className="num">{n0(f.open)}</td>
                    <td className="num">{n0(f.start)}</td>
                    <td className="num">{n0(f.done)}</td>
                    <td className="num">{n0(f.pay)}</td>
                    <td className="num">{f.open ? `${Math.round((f.pay / f.open) * 100)}%` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <h3 className="adb-sec">회원 경로 — 어디서 와서 어디로 가는지</h3>
      <div className="adb-grid">
        <RankTable title="들어온 경로(방문)" rows={rank(ev.src, 15)} nameOf={srcName} />
        <RankTable title="가입한 회원이 처음 들어온 경로" rows={rank(ev.join_src)} nameOf={srcName} empty="아직 이 기간에 가입한 회원이 없어요." />
        <RankTable title="가입을 누른 화면" rows={rank(ev.signup_from)} nameOf={(k) => (k === 'unknown' ? '알 수 없음' : pageName(k))} empty="아직 이 기간에 가입한 회원이 없어요." />
        <RankTable title="처음 도착한 화면" rows={rank(ev.land, 15)} nameOf={pageName} />
      </div>
      <section className="adb-rank adb-flow">
        <h3>많이 지나간 화면 이동 (앞 화면 → 다음 화면)</h3>
        {rank(ev.flow, 20).length === 0 ? (
          <p className="hint">아직 기록이 없어요.</p>
        ) : (
          <table>
            <tbody>
              {rank(ev.flow, 20).map(([k, n]) => (
                <tr key={k}>
                  <th scope="row">{flowName(k)}</th>
                  <td className="num">{n0(n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <h3 className="adb-sec">풀이 · 행동</h3>
      <div className="adb-grid">
        <RankTable title="많이 본 화면" rows={rank(ev.pv, 15)} nameOf={pageName} />
        <RankTable title="많이 누른 풀이 카드" rows={rank(ev.content_click)} nameOf={itemName} />
        <RankTable title="완성된 풀이" rows={rank(ev.gen, 15)} nameOf={itemName} />
        <RankTable title="결제 버튼을 누른 풀이" rows={rank({ ...ev.pay_soon, ...Object.fromEntries(Object.entries(ev.pay_start || {}).map(([k, n]) => [k, n + (ev.pay_soon?.[k] || 0)])) })} nameOf={itemName} />
        <RankTable title="풀이 비용(어림)" rows={v.cost.slice(0, 15)} nameOf={itemName} unit="원" />
        <RankTable title="도사 대화 열기" rows={rank(ev.dosa_talk_open)} nameOf={(k) => dosaById(k)?.name || k} />
        <RankTable title="공유 · 저장" rows={rank({ ...Object.fromEntries(Object.entries(ev.result_share || {}).map(([k, n]) => [`공유 ${k === '-' ? '' : itemName(k)}`, n])), 'PDF 저장': total(ev.book_pdf), '카카오톡으로 책 보내기': total(ev.book_kakao), '공유 링크 열림': total(ev.shared_open) })} />
        <RankTable title="끊긴 풀이(이유)" rows={rank(ev.gen_fail)} nameOf={(k) => { const [t, why] = k.split(':'); return `${FAIL_WHY[why] || (why?.startsWith('api_') ? `API 오류 ${why.slice(4)}` : why)} · ${itemName(t)}`; }} empty="끊긴 풀이가 없어요." />
      </div>
    </div>
  );
}
