// 타로 (/tarot, 2026-11-14 사용자 요청) — 3D 천동이 앞 탁자 위 카드 → 무엇이 궁금한지·몇 장 볼지 고르기 → 섞기 → 엎어 둔 22장 중 직접 고르기
// → 한 장씩 뒤집기(카드 이름·핵심어까지는 무료 맛보기) → 단건결제(한 장 2,000원·세 장 4,000원, 2026-12-02 hanji-renewal) → 서아의 풀이(스트리밍, /api/tarot).
// 결제창으로 떠날 때 뽑은 카드를 이 탭(sessionStorage saju:tarot-draft)에 두고, 돌아오면(/tarot?pay=success&o=주문번호) 그대로 이어서 풀이. 카드 그림은 src/lib/tarot.js 창작 디자인. 질문은 저장하지 않음.
// 디자인: 반짝임·유리·이모지 없이 종이 카드와 얇은 선, 글자 계층(사용자 지시 'AI 티 없이').
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { TEASE, POS_LEAD } from '../lib/tarotTeaser.js';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { TAROT_SETUP } from '../components/TarotAskForm.jsx';
import { PRODUCTS, fmtWon, shownWon } from '../lib/products.js';
import { priceTextOf } from '../lib/app.js';
import { TAROT, TAROT_TOPICS, TAROT_SPREADS, TAROT_Q_MAX, tarotById, tarotFaceSvg, TAROT_BACK } from '../lib/tarot.js';
import { wishProblem } from '../lib/wish.js';
import { streamTarot, END_MESSAGES } from '../lib/stream.js';
import { dosaArtSvg } from '../brand/dosaArt.js';
import Markdown from '../components/Markdown.jsx';
import ResultShare from '../components/ShareRow.jsx';
import { trackEvent } from '../lib/analytics.js';
import PayButton, { usePayReturn } from '../components/PayButton.jsx';
import PriceOffer, { PriceInline } from '../components/PriceOffer.jsx';

import DosaFace from '../components/DosaFace.jsx'; // 2026-12-03 사용자 지시: 3D 천동이 대신 맡은 도사 그림
import DarkPage from '../components/DarkPage.jsx';
import StepsAnalyze from '../components/StepsAnalyze.jsx';
import { isFreePass } from '../lib/pay.js';
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const Face = ({ c, rev }) => <span className={`tarot-face${rev ? ' is-rev' : ''}`} dangerouslySetInnerHTML={{ __html: tarotFaceSvg(c) }} />;
const Back = () => <span className="tarot-back" dangerouslySetInnerHTML={{ __html: TAROT_BACK }} />;

// 풀이 글을 '## ' 단락으로
const sectionsOf = (text) => {
  const parts = text.split(/^##\s+(.+)$/m);
  const out = [];
  for (let i = 1; i < parts.length; i += 2) out.push({ title: parts[i].trim(), text: (parts[i + 1] || '').trim() });
  return out;
};

const SPARKS = [[8, 20, 0], [22, 70, 0.6], [80, 14, 0.3], [90, 62, 1.1], [50, 6, 0.9], [14, 46, 1.4], [70, 86, 0.2], [36, 92, 1.7], [62, 30, 1.2], [94, 38, 0.5], [4, 84, 0.8], [30, 10, 1.9]];

export default function Tarot() {
  const { auth, openLogin, notify } = useOutletContext();
  const [ticket, setTicket] = useState(''); // 이번 판에 쓸 결제 주문번호(1회권)
  const [tickets, setTickets] = useState([]); // 아직 안 쓴 이용권 [{orderId, item}]
  const [phase, setPhase] = useState('setup'); // setup | shuffle | pick | read(읽는 중) | reveal
  const [flipDone, setFlipDone] = useState(false); // 뒤집기 연출이 끝났는지 — 끝난 뒤 결과를 한 번에
  const [topic, setTopic] = useState('today');
  const [count, setCount] = useState(1);
  const [question, setQuestion] = useState('');
  const [qErr, setQErr] = useState('');
  const [deck, setDeck] = useState([]); // 섞은 카드 { id, rev }
  const [chosen, setChosen] = useState([]); // deck 의 자리
  const [shown, setShown] = useState(0); // 뒤집힌 장수
  const [reading, setReading] = useState({ text: '', status: 'idle', error: '', end: null });
  const ctrl = useRef(null);
  const top = useRef(null);
  const fanRef = useRef(null);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // 고르기는 별아기 서아 대화 창(/story/tarot)에서 (2026-12-03) — 고른 값을 받아 바로 섞음. 그냥 들어오면 대화 창으로
  const [boot, setBoot] = useState(null);
  useEffect(() => {
    if (params.get('pay')) return; // 결제창에서 돌아온 경우는 usePayReturn 이 이어 감
    let v = null;
    try {
      v = params.get('go') === '1' ? JSON.parse(sessionStorage.getItem(TAROT_SETUP) || 'null') : null;
    } catch {}
    if (!v) return navigate('/story/tarot', { replace: true });
    setTopic(v.topic || 'today');
    setCount(v.count === 3 ? 3 : 1);
    setQuestion(v.question || '');
    setBoot(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (boot) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot]);
  // 화면을 정말 떠날 때만 풀이 요청을 끊음 — 개발 모드(StrictMode)의 잠깐 떼었다 붙이기에서 끊으면 결제 뒤 풀이가 '다듬는 중'에 멈췄음(2026-12-04 점검)
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      setTimeout(() => !alive.current && ctrl.current?.abort(), 0);
    };
  }, []);

  const spread = TAROT_SPREADS[count];
  const topicLabel = TAROT_TOPICS.find((t) => t.id === topic)?.label || '타로';
  const picks = useMemo(() => chosen.map((k) => ({ ...deck[k], card: tarotById(deck[k].id) })), [chosen, deck]);

  // 단건결제 (2026-12-02 hanji-renewal) — 섞기·고르기·카드 이름은 무료, 풀이는 결제한 1회권으로
  const itemId = count === 3 ? 'tarot3' : 'tarot1';
  const won = shownWon(itemId); // 2026-12-03: 실제 가격(결제 준비 중이면 누르면 안내)
  const DRAFT = 'saju:tarot-draft';
  useEffect(() => {
    if (auth?.user) fetch('/api/pay/orders', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setTickets(d.tickets || [])).catch(() => {});
  }, [auth?.user]);
  const saveDraft = () => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ topic, count, question, deck, chosen }));
    } catch {}
  };
  // 결제창에서 돌아옴 → 뽑아 둔 카드로 바로 풀이
  usePayReturn(({ ok, orderId }) => {
    let d = null;
    try {
      d = JSON.parse(sessionStorage.getItem(DRAFT) || 'null');
    } catch {}
    if (!d?.deck?.length || !d.chosen?.length) return;
    setTopic(d.topic);
    setCount(d.count);
    setQuestion(d.question || '');
    setDeck(d.deck);
    setChosen(d.chosen);
    setShown(d.chosen.length);
    setFlipDone(true);
    setPhase('reveal');
    if (ok && orderId) {
      sessionStorage.removeItem(DRAFT);
      setTicket(orderId);
      readWith(orderId, d);
    }
  });
  const begin = () => {
    const q = question.trim();
    if (q && wishProblem(q) && q.length >= 2) return setQErr(wishProblem(q));
    start();
  };
  const start = () => {
    trackEvent('tarot_start', { topic, count });
    setTicket('');
    setDeck(shuffle(TAROT.map((c) => ({ id: c.id, rev: Math.random() < 0.3 })))); // 30% 는 역방향
    setChosen([]);
    setShown(0);
    setFlipDone(false);
    setReading({ text: '', status: 'idle', error: '', end: null });
    setPhase('shuffle');
    top.current?.scrollIntoView({ block: 'start' });
    setTimeout(() => {
      setPhase('pick');
      requestAnimationFrame(() => {
        const el = fanRef.current;
        if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      });
    }, 3500);
  };

  const pick = (k) => {
    if (chosen.includes(k) || chosen.length >= count) return;
    const next = [...chosen, k];
    setChosen(next);
    if (next.length === count) setTimeout(() => finishPick(next), 900); // 마지막 카드가 자리에 들어가는 것을 보고 넘어감
  };

  // 2026-12-03 사용자 지시: 카드를 다 고르면 → 읽는 중(서아, 풀이를 끝까지 받을 때까지) → 카드 뒤집기 연출 → 끝나면 결과를 한 번에
  const finishPick = (ks) => {
    trackEvent('tarot_reveal', { topic, count });
    // 안 쓴 이용권이 있으면 바로 풀이, 무료인 동안은 누구나 바로 풀이. 아니면 카드 이름까지만(맛보기) + 결제 카드
    const t = tickets.find((x) => x.item === itemId);
    let order = null;
    if (t) {
      setTickets((a) => a.filter((x) => x.orderId !== t.orderId));
      setTicket(t.orderId);
      order = t.orderId;
    } else if (won === 0 || (auth?.user && isFreePass())) {
      setTicket('free');
      order = '';
    }
    if (order === null) return reveal(ks);
    readWith(order, { topic, count, question, deck, chosen: ks });
    setPhase('read');
    window.scrollTo({ top: 0 });
  };
  const reveal = (ks) => {
    setPhase('reveal');
    window.scrollTo({ top: 0 });
    ks.forEach((_, i) => setTimeout(() => setShown(i + 1), 1100 + i * 1500));
    setTimeout(() => setFlipDone(true), 1100 + ks.length * 1500 + 700);
  };
  const readWith = async (orderId, d) => {
    const cards = d.chosen.map((k) => ({ id: d.deck[k].id, rev: d.deck[k].rev }));
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setReading({ text: '', status: 'loading', error: '', end: null });
    try {
      const r = await streamTarot({ cards, spread: d.count, topic: d.topic, question: String(d.question || '').trim(), order: orderId, signal: ctrl.current.signal, onText: (text) => setReading((x) => ({ ...x, text })) });
      setReading({ text: r.text, status: r.error ? 'error' : 'done', error: r.error || '', end: r.end });
    } catch (e) {
      if (e.name !== 'AbortError') setReading((x) => ({ ...x, status: 'error', error: '네트워크 연결을 확인하고 다시 시도해 주세요.' }));
    }
  };

  const again = () => {
    ctrl.current?.abort();
    window.scrollTo({ top: 0 });
    start();
  };

  const sections = sectionsOf(reading.text);

  return (
    <DarkPage dosa="seoa" className="nm-rep">
    <article className="tarot" ref={top}>
      {phase === 'setup' && false && (
        <div className="tarot-stage">
          <DosaFace id="seoa" busy={false} />
        </div>
      )}

      {phase === 'setup' && false && (
        <section className="tarot-setup">
          <p className="tarot-kicker">타로</p>
          <h1 className="tarot-title">별아기 서아가 카드를 읽어 드려요</h1>
          <p className="tarot-lead">마음을 가라앉히고, 궁금한 것을 떠올린 다음 카드를 골라 보세요.</p>

          <ol className="tarot-steps">
            <li>
              <span className="tarot-step-k">01</span>
              <div>
                <h2>무엇이 궁금한가요?</h2>
                <div className="tarot-opts" role="radiogroup" aria-label="궁금한 분야">
                  {TAROT_TOPICS.map((t) => (
                    <button key={t.id} type="button" role="radio" aria-checked={topic === t.id} className={topic === t.id ? 'on' : ''} onClick={() => setTopic(t.id)}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </li>
            <li>
              <span className="tarot-step-k">02</span>
              <div>
                <h2>몇 장을 볼까요?</h2>
                <div className="tarot-count" role="radiogroup" aria-label="카드 장수">
                  {[1, 3].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={count === n} className={count === n ? 'on' : ''} onClick={() => setCount(n)}>
                      <span className={`tarot-count-ic n${n}`} aria-hidden="true">
                        {Array.from({ length: n }, (_, i) => (
                          <i key={i} />
                        ))}
                      </span>
                      <span className="tarot-count-txt">
                        <b>{TAROT_SPREADS[n].label}</b>
                        <span>{TAROT_SPREADS[n].desc}</span>
                        <span className="tarot-price">{PRODUCTS[n === 3 ? 'tarot3' : 'tarot1'].won > 0 ? <PriceInline item={n === 3 ? 'tarot3' : 'tarot1'} /> : '무료'}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </li>
            <li>
              <span className="tarot-step-k">03</span>
              <div>
                <h2>
                  질문 <small>선택</small>
                </h2>
                <input
                  className="tarot-q"
                  value={question}
                  maxLength={TAROT_Q_MAX}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    setQErr('');
                  }}
                  placeholder="예: 이번 달 이직을 준비해도 될까요?"
                  aria-label="질문"
                />
                {qErr && <p className="nm-err">{qErr}</p>}
              </div>
            </li>
          </ol>
          <button type="button" className="btn-primary tarot-go" onClick={begin}>
            카드 섞기
          </button>
          <p className="tarot-left">{won > 0 ? `카드를 고르고 이름까지는 무료로 볼 수 있어요. 서아의 풀이는 ${priceTextOf(itemId, won)}이에요.` : '지금은 서아의 풀이까지 무료예요. 로그인하면 풀이 기록에 남아요.'}</p>
        </section>
      )}

      {phase === 'shuffle' && (
        <section className="tdraw" aria-live="polite">
          <p className="srep-who">{topicLabel}</p>
          <h1 className="srep-title">서아가 카드를 섞고 있어요</h1>
          <div className="tshuf" aria-hidden="true">
            <span className="tshuf-glow" />
            <span className="tshuf-ring" />
            {SPARKS.map(([x, y, d], i) => (
              <i key={i} className="tshuf-spark" style={{ left: x + '%', top: y + '%', animationDelay: d + 's' }} />
            ))}
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="tshuf-card" style={{ '--i': i, '--a': `${i * 36}deg`, '--d': i % 2 ? 1 : -1 }}>
                <Back />
              </span>
            ))}
          </div>
          <p className="tdraw-hint">{question.trim() ? `“${question.trim()}” — 이 질문을 마음속으로 떠올려 보세요` : '궁금한 것을 마음속으로 한 번 떠올려 보세요'}</p>
        </section>
      )}

      {/* 뽑기 화면 (2026-12-03 사용자 지시): 부채꼴로 펼친 22장 중 고르면 위 자리(과거·현재·미래)로 들어감 */}
      {phase === 'pick' && (
        <section className="tdraw is-pick">
          <p className="srep-who">
            {topicLabel} · {spread.label}
          </p>
          <h1 className="srep-title">마음이 가는 카드를 {count}장 골라 주세요</h1>
          <ol className={`tdraw-slots n${count}`}>
            {spread.pos.map((pos, i) => (
              <li key={pos} className={chosen[i] != null ? 'is-in' : i === chosen.length ? 'is-next' : ''}>
                <span className="tdraw-slot">{chosen[i] != null && <Back />}</span>
                <small>{pos}</small>
              </li>
            ))}
          </ol>
          <div className="tdraw-fan" ref={fanRef}>
            <ul style={{ '--n': deck.length }}>
              {deck.map((d, k) => {
                const mid = (deck.length - 1) / 2;
                const off = k - mid;
                return (
                  <li key={d.id} style={{ '--i': k, '--rot': `${off * 2.6}deg`, '--y': `${off * off * 0.55}px` }}>
                    <button type="button" className={`tdraw-card${chosen.includes(k) ? ' is-picked' : ''}`} onClick={() => pick(k)} aria-label={`${k + 1}번째 카드 고르기`} disabled={chosen.includes(k) || chosen.length >= count}>
                      <Back />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="tdraw-hint">
            옆으로 넘겨 보고, 끌리는 카드를 눌러 주세요 · {chosen.length} / {count}
          </p>
        </section>
      )}

      {phase === 'read' && (
        <StepsAnalyze
          dosaId="seoa" item="tarot"
          who="서아가 고른 카드를 읽고 있어요"
          maxMs={58000}
          list={[
            { doing: `고른 카드 ${count}장을 ${spread.pos.join('·')} 자리에 놓는 중`, done: `${count}장을 ${spread.pos.join('·')} 자리에 놓았어요` },
            { doing: `'${topicLabel}' 쪽으로 카드를 비춰 보는 중`, done: `'${topicLabel}' 쪽으로 읽을 준비를 마쳤어요` },
            ...(question.trim() ? [{ doing: '적어 준 질문을 카드에 물어보는 중', done: '질문에 맞춰 카드를 이어 봤어요' }] : []),
            { doing: '서아가 풀이를 쓰는 중', done: '풀이를 다 썼어요' },
          ]}
          ready={reading.status !== 'loading'}
          onDone={() => reveal(chosen)}
        />
      )}

      {phase === 'reveal' && (
        <section className="tres" aria-live="polite">
          <p className="srep-who">
            타로 · {topicLabel} · {spread.label}
          </p>
          <h1 className="srep-title">{question.trim() ? `“${question.trim()}”` : `${topicLabel}, 카드가 건넨 이야기`}</h1>
          <ul className={`tarot-table n${count}`}>
            {picks.map((p, i) => (
              <li key={p.id} className={i < shown ? 'is-open' : i === shown && !flipDone ? 'is-next' : ''}>
                <span className="tarot-pos">{spread.pos[i]}</span>
                <div className="tarot-cardwrap">
                  <span className="tarot-burst" aria-hidden="true" />
                  <div className={`tarot-flip${i < shown ? ' is-open' : ''}`}>
                    <Back />
                    <Face c={p.card} rev={p.rev} />
                  </div>
                </div>
                <span className={`tarot-name${i < shown ? ' is-open' : ''}`}>
                  {p.card.ko} <small>{p.rev ? '역방향' : '정방향'}</small>
                </span>
              </li>
            ))}
          </ul>

          {flipDone && reading.status === 'loading' && <p className="srep-wait">서아가 마지막 문장을 다듬고 있어요…</p>}
          {flipDone && reading.status !== 'loading' && (
            <section className="srep-sec tres-in">
              <h2>고른 카드</h2>
              <ul className="tres-keys">
                {picks.map((p, i) => (
                  <li key={p.id}>
                    <span>{spread.pos[i]}</span>
                    <b>
                      {p.card.ko} <small>{p.card.en} · {p.rev ? '역방향' : '정방향'}</small>
                    </b>
                    <em>{p.rev ? p.card.rev : p.card.up}</em>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {flipDone && !ticket && reading.status === 'idle' && (
            <TarotTeaser picks={picks} pos={spread.pos} topic={topic} topicLabel={topicLabel} question={question.trim()} three={count === 3} />
          )}
          {flipDone && !ticket && reading.status === 'idle' && (
            <div className="tres-pay">
              <PriceOffer item={itemId} won={won} />
              <PayButton
                order={{ kind: 'tarot', item: itemId, returnTo: '/tarot' }}
                won={won}
                label={count === 3 ? '세 장 풀이 듣기' : '한 장 풀이 듣기'}
                member={auth?.ready ? !!auth.user : null}
                openLogin={openLogin}
                loginReason="로그인하면 서아가 고른 카드를 자세히 읽어 드려요."
                onBefore={saveDraft}
                onFree={() => {
                  setTicket('free');
                  readWith('', { topic, count, question, deck, chosen });
                }}
                refundText="결제한 타로 풀이는 제공받은 후에는 청약철회(환불)가 어려워요. 풀이를 받지 못하면 이용권이 그대로 남아요."
              />
            </div>
          )}
          {flipDone && (ticket || reading.status !== 'idle') && reading.status !== 'loading' && (
            <div className="tres-in">
              {sections.map((s) =>
                s.title.includes('한마디') ? (
                  <blockquote key={s.title} className="srep-quote">
                    {s.text.replace(/^[-*>\s]+/, '')}
                  </blockquote>
                ) : (
                  <section key={s.title} className="srep-sec">
                    <h2>{s.title}</h2>
                    <Markdown text={s.text} terms={false} />
                  </section>
                )
              )}
              {(reading.status === 'error' || (reading.status === 'done' && reading.end && reading.end !== 'refusal')) && (
                <div className="notice">
                  <p>{reading.status === 'error' ? reading.error : END_MESSAGES[reading.end] || END_MESSAGES.error}</p>
                  <button type="button" className="btn-ghost" onClick={() => readWith(ticket === 'free' ? '' : ticket, { topic, count, question, deck, chosen })}>
                    다시 받기
                  </button>
                </div>
              )}
            </div>
          )}
          {flipDone && reading.status === 'done' && (
            <section className="srep-sec nm-rep-next">
              <h2>다시 물어볼까요?</h2>
              <button type="button" className="nm-rep-main" onClick={again}>
                카드 다시 섞기
              </button>
              <button type="button" className="nm-rep-sub" onClick={() => navigate('/story/tarot')}>
                다른 고민으로 다시 보기
              </button>
              <p className="tarot-note">타로는 지금의 마음을 비춰 보는 재미 콘텐츠예요. 중요한 결정은 스스로 판단해 주세요.</p>
            </section>
          )}
          {flipDone && reading.status === 'done' && (
            <ResultShare title="타로 결과를 나눠 보세요" path="/story/tarot" item="tarot" kakao={{ title: '별아기 서아가 읽어 준 나의 타로', description: '카드를 골라 별아기 서아의 타로 풀이를 받아 보세요.', button: '타로 보기' }} />
          )}
        </section>
      )}
    </article>
    </DarkPage>
  );
}

// 타로 맛보기 (2026-12-03 사용자 지시: 유료가 된 뒤에도 어느 정도 맛보기 — 사주처럼 보이는 한 줄 + 흐린 나머지, PDF 없음)
// 글은 고른 카드의 뜻(정·역방향 키워드)으로 만든 고정 문장 — 풀이 비용 없음. 흐린 부분도 그 카드에 맞는 문장.
const ieyo = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? `${w}이에요` : `${w}예요`; };
const kw = (p) => (p.rev ? p.card.rev : p.card.up).split('·').map((x) => x.trim()).filter(Boolean);
// 맛보기 (2026-12-08 사용자 지시 '금액에 비해 맛보기 양이 너무 적어'): 카드마다 자리 · 장면 · 키워드 · 방향별 뜻 · 분야에서 짚는 것까지 보이게(고정 글, 풀이 비용 0원 — src/lib/tarotTeaser.js), 그 사람에게 맞춘 풀이·이어 보기 뒷부분·한마디는 흐림
function TarotTeaser({ picks, pos, topic, topicLabel, question, three }) {
  const tz = (p) => TEASE[p.card.id] || {};
  const acts = picks.map((p) => tz(p).act).filter(Boolean);
  return (
    <section className="srep-sec tres-tease" aria-label="서아의 풀이 미리 보기">
      <p className="tres-tease-eyebrow">서아의 풀이 미리 보기</p>
      {question && (
        <p className="tres-tease-q">
          <span>물어본 것</span>“{question}”
        </p>
      )}
      {picks.map((p, i) => {
        const k = kw(p);
        const t = tz(p);
        const focus = t.focus?.[topic];
        return (
          <div key={p.id} className="tres-tease-card">
            <h3>
              {pos[i]} · {p.card.ko}
              <small>{p.rev ? '역방향' : '정방향'}</small>
            </h3>
            {POS_LEAD[pos[i]] && <p className="tres-tease-lead">{POS_LEAD[pos[i]]}</p>}
            {t.scene && <p>{t.scene}</p>}
            <ul className="tres-tease-kw" aria-label="이 카드의 키워드">
              {k.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p>{p.rev ? t.rev : t.up}</p>
            {focus && (
              <p>
                {topicLabel} 이야기에서 이 카드가 짚는 건 <b>{ieyo(focus)}</b>
              </p>
            )}
            <p className="srep-blur" aria-hidden="true">
              {k.join(', ')}의 흐름이 지금 {question ? '적어 준 질문' : topicLabel} 안에서 어떻게 움직이는지, 그리고 이 자리에서 놓치기 쉬운 마음과 바로 해 볼 수 있는 한 가지를 서아가 이어서 읽어 드려요. {p.card.ko} 카드가 {p.rev ? '거꾸로 나왔을 때' : '바로 나왔을 때'} 조심할 점도 함께요. 지금 상황에 맞춰 이 카드가 건네는 말을 한 줄씩 풀어 드려요.
            </p>
          </div>
        );
      })}
      {three && (
        <div className="tres-tease-card">
          <h3>세 장을 이어 보면</h3>
          <p>
            흐름: {picks.map((p) => `‘${kw(p)[0]}’`).join(' → ')}
          </p>
          <p className="srep-blur" aria-hidden="true">
            {picks.map((p, i) => `${pos[i]}의 ${p.card.ko}`).join(', ')}가 한 줄로 이어지면, 지금 마음이 어디서 와서 어디로 가는지 보여요. 세 장이 함께 말하는 한 가지 흐름과, 그 흐름을 바꿀 수 있는 지점을 짚어 드려요.
          </p>
        </div>
      )}
      <div className="tres-tease-card">
        <h3>이렇게 해 보세요</h3>
        {acts[0] && <p>1. {acts[0]}</p>}
        <p className="srep-blur" aria-hidden="true">
          2. 카드가 건넨 이야기를 오늘 바로 옮길 수 있는 두 번째 행동이 이어져요. 3. 그리고 이번 주 안에 해 볼 마지막 한 가지까지 서아가 골라 드려요.
        </p>
      </div>
      <div className="tres-tease-card">
        <h3>서아의 한마디</h3>
        <p className="srep-blur" aria-hidden="true">
          카드를 다 읽고 난 뒤, 서아가 지금의 당신에게 꼭 건네고 싶은 한마디가 남아 있어요.
        </p>
      </div>
      <p className="tres-tease-more">
        풀이 전체 약 {three ? '1,400~1,900' : '900~1,200'}자 · {question ? '적어 준 질문에 맞춘 답 · ' : ''}카드마다 {three ? '자리별 풀이 + 이어 보기' : '자세한 풀이'} · 해 볼 것 세 가지 · 서아의 한마디
      </p>
    </section>
  );
}
