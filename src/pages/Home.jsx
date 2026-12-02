// 메인 (2026-12-02 사용자 지시: 흰 바탕 + 레퍼런스 사이트 구성, 메뉴는 연애·결혼·가족·건강·신년운세·나처럼 직관적으로)
// 상단 고정 탭(GNB)은 Layout 이 그림 — 여기서는 주소 ?c=메뉴 를 읽어 그 묶음만 보여 줌.
// 위에서부터(전체): 큰 배너(넘기기) → 혹시 내 얘기? → 뭘 볼지 모르겠다면 → 맛보기 무료 → 고민 묶음들 → 하루 운세(가로 배너) → 놀이(가로 배너)
// 문구·도사 이름은 참고 사이트(cheongimun.com)와 겹치지 않게 (2026-12-02 사용자 지시)
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CONTENTS, MENU, SECTIONS, STORIES, FIRST_ITEMS, FUN_ITEMS, BANNERS, SOON_MESSAGE, contentById } from '../lib/contents.js';
import { dosaById, dosaOfItem } from '../lib/dosas.js';
import { DosaArt, DosaCard } from '../components/DosaCard.jsx';
import { saveTopic } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Banner({ onOpen }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  // 4.5초마다 다음 장 (손으로 넘기면 그 자리부터, 멈춤 버튼)
  useEffect(() => {
    if (reduced() || paused) return;
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || el.matches(':hover')) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % BANNERS.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 4500);
    return () => clearInterval(id);
  }, [paused]);
  return (
    <div className="hb">
      <ul className="hb-track" ref={ref} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} aria-label="추천 풀이">
        {BANNERS.map((b) => {
          const c = contentById(b.item);
          return (
            <li key={b.item} className="hb-slide">
              <button type="button" className="hb-card" onClick={() => onOpen(c, 'banner')} aria-label={`${b.kicker} ${b.title}`}>
                <DosaArt c={c} dosa={dosaOfItem(b.item)} kicker={b.kicker} title={b.title} size="hero" />
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="hb-count" onClick={() => setPaused((p) => !p)} aria-label={paused ? '배너 다시 넘기기' : '배너 멈추기'}>
        {i + 1} / {BANNERS.length}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          {paused ? <path d="M2 1l7 4-7 4z" fill="currentColor" /> : <path d="M2 1h2v8H2zM6 1h2v8H6z" fill="currentColor" />}
        </svg>
      </button>
    </div>
  );
}

function Sec({ id, emoji, title, children, anchor }) {
  return (
    <section id={anchor} className="hsec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="hsec-h">
        {emoji && <span className="hsec-emoji" aria-hidden="true">{emoji}</span>}
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const tab = MENU.some((m) => m.id === params.get('c')) ? params.get('c') : 'all';
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  // 예전 주소(#saju·#fortune·#luck·#card-match)로 들어오면 그 자리로
  useEffect(() => {
    if (!hash) return;
    const go = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: el.id.startsWith('card-') ? 'center' : 'start' });
    };
    setTimeout(go, 60);
  }, [hash]);

  const openContent = (c, place = 'card') => {
    if (!c) return;
    if (c.status !== 'live') {
      clearTimeout(timer.current);
      setToast({ key: Date.now(), text: `${c.title} — ${SOON_MESSAGE[c.status]}` });
      timer.current = setTimeout(() => setToast(null), 4000);
      return;
    }
    trackEvent('content_click', { content: c.id, place });
    if (c.path) return navigate(c.path);
    if (c.topic) saveTopic(c.topic);
    navigate('/start');
  };

  const all = tab === 'all';
  const sections = SECTIONS.filter((s) => all || s.menu.includes(tab));
  const showFun = all || tab === 'fun';
  const soon = CONTENTS.filter((c) => c.status !== 'live');

  return (
    <div className="home">
      <h1 className="visually-hidden">사주천문 — 궁금한 건 천둥도사에게 물어봐요</h1>

      {all && (
        <>
          <Banner onOpen={openContent} />

          <Sec id="sec-story" emoji="🫣" title="혹시, 지금 내 얘기?">
            <ul className="hrow is-story">
              {STORIES.map((st) => {
                const c = contentById(st.item);
                return (
                  <li key={st.item}>
                    <button type="button" className="story" onClick={() => openContent(c, 'story')}>
                      <DosaArt c={c} dosa={dosaOfItem(st.item)} size="story" />
                      <strong className="story-text">{st.text}</strong>
                      <span className="story-sub">{c.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Sec>

          <Sec id="sec-first" emoji="🧭" title="뭘 볼지 모르겠다면">
            <ul className="hrow is-small">
              {FIRST_ITEMS.map((id) => (
                <li key={id}>
                  <DosaCard c={contentById(id)} onOpen={(x) => openContent(x, 'first')} />
                </li>
              ))}
            </ul>
          </Sec>

          <div className="hfree">
            <span className="hfree-fan" aria-hidden="true">
              {['life', 'love', 'match', 'money', 'newyear', 'tarot'].map((id) => (
                <DosaArt key={id} c={contentById(id)} dosa={dosaOfItem(id)} size="mini" />
              ))}
            </span>
            <span className="hfree-k">결제 전에</span>
            <strong className="hfree-t">맛보기 풀이는 무료예요</strong>
            <span className="hfree-s">내 사주 핵심부터 연애·재물·가족·건강까지, 돈 내기 전에 먼저 확인해요</span>
            <button type="button" className="hfree-btn" onClick={() => openContent(contentById('free'), 'free_strip')}>
              맛보기 풀이 보기 <span aria-hidden="true">→</span>
            </button>
          </div>
        </>
      )}

      {!all && <p className="home-lead">{MENU.find((m) => m.id === tab)?.label} — 맞는 도사가 풀어 드려요</p>}

      {sections.map((s) => {
        const d = dosaById(s.dosa);
        return (
          <Sec key={s.id} id={s.id} anchor={s.anchor} emoji={s.emoji} title={s.title}>
            <ul className={`hrow${s.wide ? ' is-wide' : ''}`}>
              {s.items.map((id) => {
                const c = contentById(id);
                return c ? (
                  <li key={id}>
                    <DosaCard c={c} dosaId={s.wide ? null : d?.id} id={`card-${id}`} variant={s.wide ? 'wide' : 'card'} onOpen={(x) => openContent(x, s.id)} />
                  </li>
                ) : null;
              })}
            </ul>
          </Sec>
        );
      })}

      {showFun && (
        <Sec id="sec-fun" anchor="luck" emoji="🎐" title="잠깐 쉬어 가는 놀이">
          <ul className="hrow is-wide">
            {FUN_ITEMS.map((id) => (
              <li key={id}>
                <DosaCard c={contentById(id)} variant="wide" onOpen={(x) => openContent(x, 'fun')} />
              </li>
            ))}
          </ul>
        </Sec>
      )}

      {all && soon.length > 0 && <p className="home-soon">준비 중 — {soon.map((c) => c.title).join(' · ')}</p>}

      <div className="toast-wrap" role="status" aria-live="polite">
        {toast && (
          <p key={toast.key} className="toast">
            {toast.text}
          </p>
        )}
      </div>
    </div>
  );
}
