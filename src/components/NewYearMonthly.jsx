// 신년운세 (유료, 2026-11-15 사용자 지시로 처음부터 유료 — 2026-12-02 hanji-renewal: 단건결제 5,000원 + 무료 맛보기 peek-newyear).
// 회원이 이 사람·이 해 상품을 결제하면(PayButton → 서버 승인) 한 해 흐름(newyear)·1~6월(nym1)·7~12월(nym2)을 동시에 받아 보여 줌.
// 한 번 산 건 다시 볼 때 결제가 들지 않음(서버 purchases). 받은 풀이는 풀이 기억하기 + 서버가 마이페이지 '풀이 기록'에 남김.
import { useEffect, useMemo, useState } from 'react';
import { NEXT_YEAR } from '../lib/topics.js';
import { PRODUCTS } from '../lib/products.js';
import { priceTextOf } from '../lib/app.js';
import { streamReading, END_MESSAGES } from '../lib/stream.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import Markdown from './Markdown.jsx';
import PayButton, { usePayReturn } from './PayButton.jsx';
import { PeekPreview } from './Preview.jsx';
import { DosaLoader } from './LifeReport.jsx';
import { clearFresh } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';

const KEY = 'newyearMonth';
const PARTS = ['newyear', 'ny2', 'ny3', 'nym1', 'nym2']; // 2026-12-03: 9가지 항목(돌아보기·미리보기·재물·일학업·연애결혼·가족·귀인과 악연·월별·질문에 대한 답)
const post = (url, body) =>
  fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

export const splitSections = (t = '') => {
  const sp = String(t).split(/^##\s+(.+)$/m);
  const out = [];
  for (let i = 1; i < sp.length; i += 2) out.push({ title: sp[i].trim(), text: (sp[i + 1] || '').trim() });
  return out;
};

export default function NewYearMonthly({ input, member, openLogin }) {
  const won = PRODUCTS.newyearMonth.won;
  const [state, setState] = useState({ owned: null });
  const [parts, setParts] = useState({});
  const [open, setOpen] = useState(false);
  // 천둥도사 로딩 (2026-11-15 사용자 지시): 입력을 막 마치고 들어왔을 때, 그리고 결제·열기 뒤 실제 풀이가 보일 때까지
  const [loader, setLoader] = useState(false); // 결제 카드 앞에서는 안 나옴 — load() 가 켬
  const [loaderKey, setLoaderKey] = useState(0);
  useEffect(() => clearFresh(), []);

  const load = async () => {
    setOpen(true);
    setLoader(true);
    setLoaderKey((k) => k + 1);
    const memo = localParts(input, KEY);
    const have = Object.fromEntries(PARTS.filter((id) => memo[id]).map((id) => [id, { text: memo[id], status: 'done' }]));
    let todo = PARTS.filter((id) => !have[id]);
    if (todo.length) {
      const srv = await serverParts(input, KEY);
      todo.forEach((id) => {
        if (srv[id]) {
          have[id] = { text: srv[id], status: 'done' };
          rememberPart(input, KEY, id, srv[id]);
        }
      });
      todo = todo.filter((id) => !have[id]);
    }
    setParts(have);
    await Promise.all(
      todo.map(async (id) => {
        const update = (patch) => setParts((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
        update({ text: '', status: 'loading' });
        const r = await streamReading({ input, topic: id, onText: (text) => update({ text }) }).catch(() => ({ error: '네트워크 연결을 확인해 주세요.' }));
        update({ text: r.text || '', status: r.error ? 'error' : 'done', error: r.error, end: r.end });
        if (!r.error && r.text && !r.end) rememberPart(input, KEY, id, r.text, { member: true });
      })
    );
  };

  // 산 적 있으면 바로 펼침
  useEffect(() => {
    if (member === null || member === undefined) return; // 로그인 확인 전 (새로고침 깜빡임 방지)
    if (!member) return setState({ owned: false });
    check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);
  const check = () =>
    post('/api/wallet/owned', { item: KEY, input }).then((r) => {
      const owned = r.ok && !!r.data.owned;
      setState({ owned });
      if (owned) load();
      return owned;
    });
  // 결제창에서 돌아옴 → 산 기록 확인 → 바로 풀이
  usePayReturn(({ ok }) => {
    if (ok) {
      trackEvent('nym_buy');
      check();
    }
  });

  // 월 제목은 연도 없이 '1월'처럼 (2026-11-15 사용자 지시)
  const months = useMemo(() => ['nym1', 'nym2'].flatMap((id) => splitSections(parts[id]?.text)).map((m) => ({ ...m, title: m.title.replace(/^\d{4}년\s*/, '') })), [parts]);
  const year = parts.newyear;
  const loading = PARTS.some((id) => parts[id]?.status === 'loading');
  const failed = PARTS.map((id) => parts[id]).find((p) => p?.status === 'error' || (p?.status === 'done' && p.end && p.end !== 'refusal'));

  const ready = (parts.newyear?.text || '').replace(/```json[\s\S]*?```/g, '').trim().length > 60 || months.length > 0 || Boolean(failed);
  const loaderEl = loader ? <DosaLoader key={loaderKey} dosaId="cheongmyeong" ready={ready} maxMs={50000} onDone={() => setLoader(false)} /> : null;

  if (!open)
    return (
      <section className="nym" aria-labelledby="nym-title">
        {loaderEl}
        {!state.owned && member !== null && <PeekPreview topic="peek-newyear" input={input} year={NEXT_YEAR} />}
        <div className="nym-head">
          <div>
            <p className="nym-kicker">{won > 0 ? priceTextOf('newyearMonth', won) : '무료'}</p>
            <h2 id="nym-title">{NEXT_YEAR}년 신년운세</h2>
            <p className="nym-desc">{NEXT_YEAR - 1}년 돌아보기 · {NEXT_YEAR}년 미리보기 · 재물운 · 일·학업운 · 연애·결혼운 · 가족운 · 귀인과 악연 · 월별 운세 · 질문에 대한 답까지 한 번에 짚어 드려요.</p>
          </div>
          {state.owned ? (
            <button type="button" className="pay-cta nym-btn" onClick={load}>
              <span>신년운세 보기</span>
            </button>
          ) : (
            <PayButton
              className="nym-btn"
              order={{ kind: 'product', item: KEY, input }}
              won={won}
              label="신년운세 열어 보기"
              member={member}
              openLogin={openLogin}
              loginReason={`${NEXT_YEAR} 신년운세는 결제한 뒤 볼 수 있어요. 로그인해 주세요.`}
              onOwned={check}
              disabled={state.owned === null && !!member}
            />
          )}
        </div>
      </section>
    );

  return (
    <section className="nym is-open" aria-labelledby="nym-title" aria-live="polite">
      {loaderEl}
      <h2 id="nym-title" className="nym-title">{NEXT_YEAR}년 한 해의 흐름</h2>
      {year?.text ? <Markdown text={year.text} /> : year?.status === 'loading' && <p className="hint">청명 선생이 한 해의 흐름을 읽고 있어요…</p>}
      {['ny2', 'ny3'].map((id) => (parts[id]?.text ? <Markdown key={id} text={parts[id].text} /> : parts[id]?.status === 'loading' ? <p key={id} className="hint">청명 선생이 쓰고 있어요…</p> : null))}
      <h2 className="nym-title">{NEXT_YEAR}년 월별 운세</h2>
      <div className="nym-body">
        {months.map((m) => (
          <article key={m.title} className="nym-month">
            <h3>{m.title}</h3>
            <Markdown text={m.text} />
          </article>
        ))}
        {loading && <p className="hint">청명 선생이 달마다 풀이를 쓰고 있어요…</p>}
        {failed && (
          <div className="notice">
            <p>{failed.error || END_MESSAGES[failed.end] || END_MESSAGES.error}</p>
            <button type="button" className="btn-ghost" onClick={load}>
              다시 받기
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
