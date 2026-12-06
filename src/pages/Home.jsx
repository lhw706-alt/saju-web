// 메인 (2026-12-02 사용자 지시: 흰 바탕 + 레퍼런스 사이트 구성, 메뉴는 연애·결혼·가족·건강·신년운세·나처럼 직관적으로)
// 상단 고정 탭(GNB)은 Layout 이 그림 — 여기서는 주소 ?c=메뉴 를 읽어 그 묶음만 보여 줌.
// 위에서부터(전체): 큰 배너(넘기기) → 혹시 내 얘기? → 뭘 볼지 모르겠다면 → 맛보기 무료 → 고민 묶음들 → 하루 운세(가로 배너) → 놀이(가로 배너)
// 문구·도사 이름은 참고 사이트(cheongimun.com)와 겹치지 않게 (2026-12-02 사용자 지시)
import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CONTENTS, MENU, SECTIONS, HOME_SECTIONS, FUN_ITEMS, BANNERS, BANNER_POINTS, MOOD_CHIPS, SOON_MESSAGE, contentById } from '../lib/contents.js';
import { DOSAS, dosaById, dosaOfItem, portraitSrc, productArtSrc, faceSrc } from '../lib/dosas.js';
import { DosaArt, DosaCard, DosaPortrait, ItemRows, fitArt } from '../components/DosaCard.jsx';
import { saveTopic } from '../lib/storage.js';
import DosaTalk from '../components/DosaTalk.jsx';
import ReviewStrip from '../components/ReviewStrip.jsx';
import { recentStories } from '../lib/recentStory.js';
import { STORIES_BY_ITEM } from '../lib/storyScripts.js';
import MenuIcon from '../components/MenuIcon.jsx';
import { trackEvent } from '../lib/analytics.js';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// 큰 배너 (2026-12-03 사용자 지시: 레퍼런스와 다른 타입의 트렌디한 UI)
// 가운데 장이 크고 양옆 장이 살짝 기울어 작게 보이는 '커버플로' 넘기기 + 그림 밖 캡션(도사 이름·한마디·01/09 번호·멈춤)
function Banner({ onOpen }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const step = (el) => el.firstElementChild?.offsetWidth || el.clientWidth;
  const go = (k) => {
    const el = ref.current;
    if (!el) return;
    const n = (k + BANNERS.length) % BANNERS.length;
    el.scrollTo({ left: n * (step(el) + 10), behavior: 'smooth' });
  };
  // 가운데 카드를 누르면 뒤집혀 '이런 걸 알려 드려요' 3줄 + 시작 버튼 (2026-12-06 사용자 지시) — 뒤집힌 동안은 넘기기 멈춤
  const [flip, setFlip] = useState(-1);
  useEffect(() => { if (flip !== -1 && flip !== i) setFlip(-1); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  // 장마다 4.5초 뒤 다음 장 (손으로 넘기면 그 장부터 다시 셈)
  useEffect(() => {
    if (reduced() || paused || flip !== -1) return;
    const id = setTimeout(() => go(i + 1), 4500);
    return () => clearTimeout(id);
  }, [i, paused, flip]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="hbf">
      <ul className="hbf-track" ref={ref} onScroll={(e) => setI(Math.min(BANNERS.length - 1, Math.max(0, Math.round(e.currentTarget.scrollLeft / (step(e.currentTarget) + 10)))))} aria-label="추천 풀이">
        {BANNERS.map((x, k) => {
          const c = contentById(x.item);
          const dd = dosaOfItem(x.item);
          const off = k - i;
          // 뒷면 목록 = 풀이 책 장 제목 전체 (이야기 풀이는 대본의 책 목차, 평생·신년·타로는 BANNER_POINTS) — 2026-12-06 사용자 지시 '원래 더 많지 않아?'
          const pts = STORIES_BY_ITEM[x.item]?.book?.points?.map((s) => s.replace(/^\d+장\.?\s*/, '')) || BANNER_POINTS[x.item];
          const MAX = 5; // 휴대폰 카드 높이(약 340px)에 버튼까지 들어가는 수
          const flipped = flip === k;
          const src = productArtSrc(x.item, 'card') || portraitSrc(dd, 'card');
          return (
            <li key={x.item} className={`hbf-slide${off === 0 ? ' is-on' : off < 0 ? ' is-prev' : ' is-next'}`}>
              <div className={`hbf-flip${flipped ? ' is-flipped' : ''}`}>
                <button
                  type="button"
                  className="hbf-card hbf-front"
                  onClick={() => {
                    if (off !== 0) return go(k);
                    if (!pts) return onOpen(c, 'banner');
                    setFlip(k);
                    trackEvent('banner_flip', { item: x.item });
                  }}
                  aria-label={`${x.kicker} ${x.title}${pts ? ' — 무엇을 알려 주는지 보기' : ''}`}
                  tabIndex={off === 0 && !flipped ? 0 : -1}
                  aria-hidden={flipped}
                >
                  {/* 2026-12-06 사용자 지시: 칸 2:3 고정, 그림은 확대해 채움 */}
                  <span className="hbf-img is-card is-same" style={{ '--img': `url(${src})` }}>
                    <img src={src} alt="" loading={k < 2 ? 'eager' : 'lazy'} decoding="async" />
                  </span>
                </button>
                {pts && (
                  // 뒷면 빈 곳을 누르면 다시 앞면 (2026-12-06 사용자 지시 — 버튼은 제 할 일)
                  <div className="hbf-back" style={{ '--img': `url(${src})`, '--t0': dd?.tone?.[0], '--t1': dd?.tone?.[1] }} aria-hidden={!flipped} onClick={(e) => { if (!e.target.closest('button')) setFlip(-1); }}>
                    <span className="hbf-back-wm" aria-hidden="true">{dd?.hanja}</span>
                    <span className="hbf-back-ph"><img src={faceSrc(dd, x.item)} alt="" loading="lazy" decoding="async" /></span>
                    <span className="hbf-back-kicker">{x.kicker}</span>
                    <strong className="hbf-back-title">{x.title}</strong>
                    <span className="hbf-back-orn" aria-hidden="true"><i />✦<i /></span>
                    <span className="hbf-back-h">{x.item === 'tarot' ? '이런 걸 알려 드려요' : `풀이 책 ${pts.length}장`}</span>
                    <ol>
                      {pts.slice(0, MAX).map((p, n) => (
                        <li key={p}><b>{String(n + 1).padStart(2, '0')}</b><span>{p}</span></li>
                      ))}
                    </ol>
                    {pts.length > MAX && <span className="hbf-back-more">외 {pts.length - MAX}장 더</span>}
                    <button type="button" className="hbf-back-go" tabIndex={flipped ? 0 : -1} onClick={() => { trackEvent('banner_flip_go', { item: x.item }); onOpen(c, 'banner'); }}>
                      <span className="hbf-back-go-t">{x.title} 시작하기</span>
                      <span className="hbf-back-go-ar" aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h9M7.5 3.5L11 7l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </span>
                    </button>
                    <button type="button" className="hbf-back-close" tabIndex={flipped ? 0 : -1} onClick={() => setFlip(-1)} aria-label="다시 앞면으로">
                      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {/* 2026-12-03 사용자 지시: 캡션 글·보러 가기·진행 막대 빼고 번호·멈춤만 */}
      <div className="hbf-cap is-min" aria-live="polite">
        <div className="hbf-foot">
          <span className="hbf-num">
            <b>{String(i + 1).padStart(2, '0')}</b> / {String(BANNERS.length).padStart(2, '0')}
          </span>
          {/* 좌우 이동 (2026-12-03 사용자 지시) */}
          <button type="button" className="hbf-pause hbf-arrow" onClick={() => go(i - 1)} aria-label="이전 배너">
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M6.5 1.5L3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="hbf-pause" onClick={() => setPaused((v) => !v)} aria-label={paused ? '배너 다시 넘기기' : '배너 멈추기'}>
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              {paused ? <path d="M2 1l7 4-7 4z" fill="currentColor" /> : <path d="M2 1h2v8H2zM6 1h2v8H6z" fill="currentColor" />}
            </svg>
          </button>
          <button type="button" className="hbf-pause hbf-arrow" onClick={() => go(i + 1)} aria-label="다음 배너">
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M3.5 1.5L7 5 3.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

// 오늘의 일진 — 오늘(KST) 일주. 상자·검은 칸·알약 버튼 없이 위아래 얇은 줄과 글자 계층만 (2026-12-02 사용자 지시 'AI 티' 빼기)
// lunar 계산은 따로 불러옴(메인 묶음을 가볍게)
// 최근 본 이야기 이어 보기 (2026-12-02 UX: 자이가르닉 효과 · 제이콥의 법칙 — 다른 앱의 '이어 보기'와 같은 모양)
function RecentStories() {
  const [list] = useState(() => recentStories().filter((x) => STORIES_BY_ITEM[x.item]));
  if (!list.length) return null;
  return (
    <nav className="hrecent" aria-label="최근 본 이야기">
      <span className="hrecent-h">최근 본 이야기</span>
      <ul>
        {list.map((x) => {
          const d = dosaOfItem(x.item);
          return (
            <li key={x.item}>
              <Link to={`/story/${x.item}`} onClick={() => trackEvent('recent_story', { item: x.item })}>
                {d && <DosaPortrait dosa={d} size="thumb" />}
                {STORIES_BY_ITEM[x.item].title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// '이어서 보기' 알약 — 가장 최근에 맛보기를 본 이야기 하나 (2026-12-06 사용자 지시, 최근 7일·닫으면 이 탭에선 안 뜸)
const CONT_OFF = 'saju:continue-off';
function ago(at) {
  const d = Math.floor((Date.now() - at) / 86400e3);
  return d <= 0 ? '오늘' : d === 1 ? '어제' : `${d}일 전`;
}
function ContinuePill() {
  const [x, setX] = useState(() => {
    try { if (sessionStorage.getItem(CONT_OFF)) return null; } catch {}
    return recentStories().find((r) => STORIES_BY_ITEM[r.item] && Date.now() - r.at < 7 * 86400e3) || null;
  });
  if (!x) return null;
  const d = dosaOfItem(x.item);
  const close = () => { try { sessionStorage.setItem(CONT_OFF, '1'); } catch {} setX(null); };
  return (
    <div className="hcont" style={d ? { '--ring': d.tone[0] } : undefined}>
      <Link to={`/story/${x.item}`} className="hcont-a" aria-label={`${STORIES_BY_ITEM[x.item].title} 이어 보기`} onClick={() => trackEvent('continue_story', { item: x.item })}>
        <span className="hcont-ph"><img src={faceSrc(d, x.item)} alt="" decoding="async" /></span>
        <span className="hcont-t">
          <small>{ago(x.at)} 보던 이야기</small>
          <strong>{STORIES_BY_ITEM[x.item].title}</strong>
        </span>
        <span className="hcont-go" aria-hidden="true">이어 보기<svg width="12" height="12" viewBox="0 0 14 14"><path d="M5 2.5L9.5 7 5 11.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      </Link>
      <button type="button" className="hcont-x" onClick={close} aria-label="이어 보기 닫기">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}

// "지금 마음이 어때요?" — 고르면 맞는 풀이로 바로 (2026-12-06 사용자 지시, 카드 앞에서 망설이는 첫 방문자의 시작점)
function MoodChips({ onOpen }) {
  return (
    <section className="hmood" aria-labelledby="hmood-h">
      <div className="hmood-head">
        <span className="hmood-k">오늘의 고민</span>
        <h2 id="hmood-h" className="hmood-h">지금 마음이 어때요?</h2>
      </div>
      {/* 두 줄을 엇갈리게 한 번에 가로로 넘김 (칩 길이가 달라도 빈틈 없이 — 줄마다 따로 흐름) */}
      <div className="hmood-list">
        {[0, 1].map((row) => (
          <ul key={row} className={`hmood-row${row ? ' is-b' : ''}`}>
            {MOOD_CHIPS.filter((m, k) => k % 2 === row).map((m) => {
              const c = contentById(m.item);
              const d = dosaOfItem(m.item);
              if (!c || c.status !== 'live') return null;
              return (
                <li key={m.item}>
                  <button type="button" className="hmood-chip" style={d ? { '--ring': d.tone[0] } : undefined} onClick={() => { trackEvent('mood_pick', { item: m.item }); onOpen(c, 'mood'); }}>
                    {d && <span className="hmood-ph"><img src={faceSrc(d, m.item)} alt="" loading="lazy" decoding="async" /></span>}
                    <span className="hmood-t">{m.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </section>
  );
}

// 카드 손맛 — 손가락·마우스를 대면 카드가 살짝 기울고 금빛 반사가 지나감 (2026-12-06 사용자 지시)
function useCardTilt() {
  useEffect(() => {
    if (reduced()) return;
    let cur = null;
    const set = (art, e) => {
      const r = art.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      art.style.setProperty('--rx', `${((0.5 - py) * 10).toFixed(2)}deg`);
      art.style.setProperty('--ry', `${((px - 0.5) * 12).toFixed(2)}deg`);
      art.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    };
    const reset = () => {
      if (!cur) return;
      cur.classList.remove('is-tilt');
      cur.style.removeProperty('--rx');
      cur.style.removeProperty('--ry');
      cur = null;
    };
    const pick = (e) => e.target.closest?.('.home .dcard.is-card .art.has-img');
    const down = (e) => {
      const art = pick(e);
      if (!art) return;
      if (cur && cur !== art) reset();
      cur = art; art.classList.add('is-tilt'); set(art, e);
    };
    const move = (e) => {
      if (e.pointerType !== 'mouse') { if (cur) set(cur, e); return; }
      const art = pick(e);
      if (art !== cur) reset();
      if (art) { cur = art; art.classList.add('is-tilt'); set(art, e); }
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', reset);
    document.addEventListener('pointercancel', reset);
    document.addEventListener('scroll', reset, { passive: true, capture: true });
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', reset);
      document.removeEventListener('pointercancel', reset);
      document.removeEventListener('scroll', reset, { capture: true });
    };
  }, []);
}

function TodayIljin({ onOpen }) {
  const [t, setT] = useState(null);
  useEffect(() => {
    let on = true;
    import('../lib/todayIljin.js').then((m) => on && setT(m.todayIljin())).catch(() => {});
    return () => { on = false; };
  }, []);
  return (
    <button type="button" className="iljin" onClick={onOpen} aria-label={t ? `오늘은 ${t.dayKo}일, ${t.nickname} — 내 오늘의 운세 보기` : '오늘의 운세 보기'}>
      <span className="iljin-gz" aria-hidden="true">{t?.day || '　　'}</span>
      <span className="iljin-body">
        <span className="iljin-date">{t ? `${t.solar} · ${t.lunar}` : ' '}</span>
        <strong className="iljin-title">{t ? `오늘은 ${t.dayKo}일, ${t.nickname}` : ' '}</strong>
      </span>
      <span className="iljin-go">내 운세 보기</span>
    </button>
  );
}

// 도사 고르기 — 동그란 얼굴 + 맡은 고민 (누르면 그 도사 말투로 맞이하는 대화 화면 DosaTalk)
function DosaRing({ onTalk }) {
  return (
    <ul className="dring" aria-label="도사 고르기">
      {DOSAS.filter((d) => !d.supporting).map((d) => (
        <li key={d.id}>
          <button type="button" className="dring-a" onClick={() => onTalk(d)} style={{ '--ring': d.tone[0], '--ring-2': d.tone[2] }}>
            <span className="dring-ph">
              <DosaPortrait dosa={d} size="thumb" />
            </span>
            <strong>{d.name}</strong>
            <small>{d.role}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

// 도사 한 명이 맡은 묶음 (같은 그림이 줄지어 반복되지 않게, 2026-12-02 디자인 전면 수정)
//   기본: 도사 표지 한 장 + 풀이 목록 · 풀이 하나: 표지 + 도사 한마디 + 바로 가기 한 영역 · wide: 가로 배너 한 장 + 목록 한 영역
function Curated({ dosa, items, onOpen, place, wide }) {
  const list = items.map(contentById).filter(Boolean);
  const style = { '--ring': dosa.tone[0], '--ring-2': dosa.tone[2] };
  if (wide) {
    const cover = list.find((c) => productArtSrc(c.id, 'wide')) || list[0];
    return (
      <div className="hcur is-panel is-wide" style={style}>
        <button type="button" className="hcur-cover" onClick={() => onOpen(cover, place)} aria-label={`${cover.title} 보기`}>
          <DosaArt c={cover} dosa={dosa} size="wide" />
        </button>
        <ItemRows dosa={dosa} list={list} onOpen={(c) => onOpen(c, place)} />
      </div>
    );
  }
  if (list.length === 1) {
    const c = list[0];
    return (
      <button type="button" className="hcur is-panel is-single" style={style} onClick={() => onOpen(c, place)}>
        <span className="hcur-cover">
          <DosaArt c={c} dosa={dosa} size="card" />
        </span>
        <span className="hcur-one">
          <strong>{c.title}</strong>
          <span className="hcur-one-hook">{c.hook || c.desc}</span>
          <span className="hcur-one-line">{dosa.line}</span>
          <span className="hcur-one-go">풀이 보러 가기 <span aria-hidden="true">›</span></span>
        </span>
      </button>
    );
  }
  return (
    <div className="hcur" style={style}>
      <button type="button" className="hcur-cover" onClick={() => onOpen(list[0], place)} aria-label={`${list[0].title} 보기`}>
        <DosaArt dosa={dosa} size="card" />
      </button>
      <ItemRows dosa={dosa} list={list} onOpen={(c) => onOpen(c, place)} />
    </div>
  );
}

// 묶음 제목: 붉은 낙관 한자 + 제목 (+ 맡은 도사 한 줄)
function Sec({ id, seal, title, sub, dosa, children, anchor }) {
  return (
    <section id={anchor} className="hsec" aria-labelledby={`${id}-h`}>
      <div className="hsec-head">
        {seal && <span className="hsec-seal" aria-hidden="true">{seal}</span>}
        <span className="hsec-tt">
          <h2 id={`${id}-h`} className="hsec-h">{title}</h2>
          {sub && <span className="hsec-sub">{sub}</span>}
          {/* 2026-12-03 사용자 지시: 어느 도사가 보는지보다 어떤 사주인지가 중요 — 도사 줄 숨김 */}
          {false && dosa && (
            <Link to={`/dosa/${dosa.id}`} className="hsec-by">
              <DosaPortrait dosa={dosa} size="thumb" />
              {dosa.name}{(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 풀어요
              <span className="hsec-by-hanja">{dosa.hanja}</span>
              <span aria-hidden="true">›</span>
            </Link>
          )}
        </span>
      </div>
      {children}
    </section>
  );
}

// PC 에서 마우스로 끌어 가로 넘기기 (2026-12-03 사용자 지시 — 터치·트랙패드는 원래 됨)
function useDragScroll() {
  useEffect(() => {
    let el = null, x0 = 0, s0 = 0, moved = false;
    const down = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const t = e.target.closest('.hrow, .hbf-track, .dring');
      if (!t || t.scrollWidth <= t.clientWidth) return;
      el = t; x0 = e.clientX; s0 = t.scrollLeft; moved = false;
    };
    const move = (e) => {
      if (!el) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 6) { moved = true; el.classList.add('is-dragging'); }
      if (moved) { el.scrollLeft = s0 - dx; e.preventDefault(); }
    };
    const up = () => {
      if (!el) return;
      const t = el; el = null;
      t.classList.remove('is-dragging');
      if (moved) {
        // 끌고 난 뒤의 클릭은 막음 (카드가 열리지 않게)
        const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        t.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => t.removeEventListener('click', stop, { capture: true }), 0);
      }
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
    };
  }, []);
}

export default function Home() {
  useDragScroll();
  useCardTilt();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const tab = MENU.some((m) => m.id === params.get('c')) ? params.get('c') : 'all';
  const [toast, setToast] = useState(null);
  const [talk, setTalk] = useState(null); // 대화 중인 도사
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (reduced() || typeof IntersectionObserver === 'undefined') return;
    const els = [...document.querySelectorAll('.home .hsec, .home .hfree')];
    els.forEach((el) => el.classList.add('will-in'));
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('is-in'), io.unobserve(e.target))), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [tab]);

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
  // 고민 메뉴: 같은 도사 묶음이 두 번 나오면 하나로 합침(풀이는 겹치지 않게) — 세로 길이 줄이기 (2026-12-02)
  const sections = all
    ? []
    : SECTIONS.filter((s) => s.menu.includes(tab)).reduce((acc, s) => {
        const same = acc.find((x) => x.dosa === s.dosa);
        if (same) same.items = [...new Set([...same.items, ...s.items])];
        else acc.push({ ...s, items: [...s.items] });
        return acc;
      }, []);
  const showFun = false; // '잠깐 쉬어 가는 놀이'·준비 중 줄은 2026-12-03 사용자 지시로 잠시 숨김 (다시 보이려면 all || tab === 'fun')
  const soon = CONTENTS.filter((c) => c.status !== 'live' && c.status !== 'off');

  return (
    <div className="home">
      <h1 className="visually-hidden">사주천문 — 궁금한 건 천둥도사에게 물어봐요</h1>

      {all && (
        <>
          {/* 2026-12-02 사용자 지시: 맨 위는 큰 도사 그림 배너, 그 아래부터 고민별 섹션 */}
          {/* 2026-12-06 사용자 지시: 보던 이야기 이어 보기 · 지금 마음 고르기 → 큰 배너 */}
          <ContinuePill />
          {/* '지금 마음이 어때요?' 칩(MoodChips)은 2026-12-06 사용자 지시로 뺌 — 함수·MOOD_CHIPS 는 남김 */}
          <Banner onOpen={openContent} />
          {/* 도사 동그라미는 배너 바로 아래 (2026-12-03 사용자 지시) */}
          <Sec id="sec-dosa" seal="問" title="도사에게 직접 물어볼까요">
            <DosaRing onTalk={setTalk} />
          </Sec>
          {/* 오늘의 일진 띠(TodayIljin)는 2026-12-03 사용자 지시로 메인에서 뺌 — 함수는 남겨 둠 */}
          {/* 최근 본 이야기 목록(RecentStories)은 맨 위 '이어 보기' 알약으로 바꿈 (2026-12-06) */}

          {HOME_SECTIONS.map((s, i) => {
            const d = s.dosa ? dosaById(s.dosa) : null;
            return (
              <Fragment key={s.id}>
              {/* 후기는 고민 섹션 두 개를 본 뒤 (실제 후기 3개 이상일 때만) */}
              {i === 2 && <ReviewStrip Sec={Sec} />}
              <Sec key={s.id} id={s.id} anchor={s.anchor} seal={s.seal} title={s.title} sub={s.sub} dosa={d}>
                {s.grid ? (
                  // 하루 운세: 그림 4장 대신 선 아이콘 + 이름 2×2 칸 (2026-12-03 사용자 지시 '복잡해 보여, 다른 방법')
                  <ul className="hday">
                    {s.items.map(contentById).filter(Boolean).map((c) => (
                      <li key={c.id}>
                        <button type="button" id={`card-${c.id}`} onClick={() => openContent(c, s.id)}>
                          <MenuIcon id={c.id} className="hday-ic" />
                          <span className="hday-t">{c.title}</span>
                          <span className="hday-go" aria-hidden="true">›</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                <ul className={`hrow${s.wide ? ' is-wide' : ''}`}>
                  {s.items.map(contentById).filter(Boolean).map((c) => (
                    <li key={c.id}>
                      <DosaCard c={c} id={`card-${c.id}`} variant={s.wide ? 'wide' : 'card'} byline onOpen={(x) => openContent(x, s.id)} />
                    </li>
                  ))}
                </ul>
                )}
              </Sec>
              </Fragment>
            );
          })}

        </>
      )}

      {!all && <p className="home-lead">{MENU.find((m) => m.id === tab)?.label} — 맞는 도사가 풀어 드려요</p>}

      {sections.map((s) => {
        const d = dosaById(s.dosa);
        return (
          <Sec key={s.id} id={s.id} anchor={s.anchor} seal={s.seal} title={s.title} dosa={d}>
            {d?.art ? (
              <Curated dosa={d} items={s.items} onOpen={openContent} place={s.id} wide={s.wide} />
            ) : (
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
            )}
          </Sec>
        );
      })}

      {showFun && (
        <Sec id="sec-fun" anchor="luck" seal="樂" title="잠깐 쉬어 가는 놀이">
          {/* 놀이는 한 영역에 칸으로 묶음 (2026-12-02 사용자 지시) — 그림 없는 색·한자 배너 대신 선 아이콘 */}
          <ul className="hfun">
            {FUN_ITEMS.map(contentById).filter(Boolean).map((c) => (
              <li key={c.id}>
                <button type="button" id={`card-${c.id}`} className={c.status !== 'live' ? 'is-soon' : ''} onClick={() => openContent(c, 'fun')}>
                  <MenuIcon id={c.id} className="hfun-ic" />
                  <strong>{c.title}</strong>
                  <span>{c.status !== 'live' ? '준비중이에요' : c.hook || c.desc}</span>
                </button>
              </li>
            ))}
          </ul>
        </Sec>
      )}

      {showFun && all && soon.length > 0 && <p className="home-soon">준비 중 — {soon.map((c) => c.title).join(' · ')}</p>}

      {talk && <DosaTalk dosa={talk} onClose={() => setTalk(null)} onPick={(c) => openContent(c, `talk_${talk.id}`)} />}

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
