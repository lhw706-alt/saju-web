// 메인 (2026-12-02 사용자 지시: 흰 바탕 + 레퍼런스 사이트 구성, 메뉴는 연애·결혼·가족·건강·신년운세·나처럼 직관적으로)
// 상단 고정 탭(GNB)은 Layout 이 그림 — 여기서는 주소 ?c=메뉴 를 읽어 그 묶음만 보여 줌.
// 위에서부터(전체): 큰 배너(넘기기) → 혹시 내 얘기? → 뭘 볼지 모르겠다면 → 맛보기 무료 → 고민 묶음들 → 하루 운세(가로 배너) → 놀이(가로 배너)
// 문구·도사 이름은 참고 사이트(cheongimun.com)와 겹치지 않게 (2026-12-02 사용자 지시)
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CONTENTS, MENU, SECTIONS, CONCERN_TABS, STORIES, FIRST_ITEMS, FUN_ITEMS, BANNERS, SOON_MESSAGE, contentById } from '../lib/contents.js';
import { DOSAS, dosaById, dosaOfItem, productArtSrc } from '../lib/dosas.js';
import { DosaArt, DosaCard, DosaPortrait, ItemRows } from '../components/DosaCard.jsx';
import { saveTopic } from '../lib/storage.js';
import DosaTalk from '../components/DosaTalk.jsx';
import MenuIcon from '../components/MenuIcon.jsx';
import { trackEvent } from '../lib/analytics.js';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Banner({ onOpen }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  // 장마다 4.5초 뒤 다음 장 (손으로 넘기면 그 장부터 다시 셈 — 위쪽 진행 막대와 맞음, 멈춤 버튼)
  useEffect(() => {
    if (reduced() || paused) return;
    const id = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      el.scrollTo({ left: ((i + 1) % BANNERS.length) * el.clientWidth, behavior: 'smooth' });
    }, 4500);
    return () => clearTimeout(id);
  }, [i, paused]);
  return (
    <div className="hb">
      <ul className="hb-track" ref={ref} data-i={i} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} aria-label="추천 풀이">
        {BANNERS.map((b) => {
          const c = contentById(b.item);
          return (
            <li key={b.item} className={`hb-slide${BANNERS[i] === b ? ' is-on' : ''}`}>
              <button type="button" className="hb-card" onClick={() => onOpen(c, 'banner')} aria-label={`${b.kicker} ${b.title}`}>
                <DosaArt c={c} dosa={dosaOfItem(b.item)} kicker={b.kicker} title={b.title} size="hero" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className={`hb-bars${paused ? ' is-paused' : ''}`} aria-hidden="true">
        {BANNERS.map((b, k) => (
          <span key={b.item} className={k < i ? 'is-done' : k === i ? 'is-on' : ''}>
            <i key={k === i ? `on-${i}` : 'off'} />
          </span>
        ))}
      </div>
      <button type="button" className="hb-count" onClick={() => setPaused((p) => !p)} aria-label={paused ? '배너 다시 넘기기' : '배너 멈추기'}>
        <span className="visually-hidden">{i + 1} / {BANNERS.length}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          {paused ? <path d="M2 1l7 4-7 4z" fill="currentColor" /> : <path d="M2 1h2v8H2zM6 1h2v8H6z" fill="currentColor" />}
        </svg>
      </button>
    </div>
  );
}

// 오늘의 일진 — 오늘(KST) 일주. 상자·검은 칸·알약 버튼 없이 위아래 얇은 줄과 글자 계층만 (2026-12-02 사용자 지시 'AI 티' 빼기)
// lunar 계산은 따로 불러옴(메인 묶음을 가볍게)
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

// 고민 고르기 (메인 '전체') — 탭 하나에 도사 한 명, 아래 한 칸만 바뀜 (2026-12-02 사용자 지시: 세로 스크롤이 너무 김)
function ConcernPicker({ pick, setPick, onOpen }) {
  const t = CONCERN_TABS.find((x) => x.dosa === pick) || CONCERN_TABS[0];
  const d = dosaById(t.dosa);
  return (
    <section id={t.anchor} className="hsec hpick" aria-labelledby="sec-pick-h">
      <div className="hsec-head">
        <span className="hsec-seal" aria-hidden="true">選</span>
        <span className="hsec-tt">
          <h2 id="sec-pick-h" className="hsec-h">고민별로 골라 보기</h2>
        </span>
      </div>
      <div className="hpick-tabs" role="tablist" aria-label="고민">
        {CONCERN_TABS.map((x) => (
          <button key={x.dosa} type="button" role="tab" aria-selected={x.dosa === t.dosa} className={x.dosa === t.dosa ? 'on' : ''} onClick={() => { setPick(x.dosa); trackEvent('concern_tab', { tab: x.dosa }); }}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="hpick-body" role="tabpanel" key={t.dosa}>
        <p className="hpick-title">{t.title}</p>
        <Link to={`/dosa/${d.id}`} className="hsec-by">
          <DosaPortrait dosa={d} size="thumb" />
          {d.name}{(d.name.charCodeAt(d.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 풀어요
          <span className="hsec-by-hanja">{d.hanja}</span>
          <span aria-hidden="true">›</span>
        </Link>
        <Curated dosa={d} items={d.items} onOpen={onOpen} place={`pick_${d.id}`} wide={t.wide} />
      </div>
    </section>
  );
}

// 묶음 제목: 붉은 낙관 한자 + 제목 (+ 맡은 도사 한 줄)
function Sec({ id, seal, title, dosa, children, anchor }) {
  return (
    <section id={anchor} className="hsec" aria-labelledby={`${id}-h`}>
      <div className="hsec-head">
        {seal && <span className="hsec-seal" aria-hidden="true">{seal}</span>}
        <span className="hsec-tt">
          <h2 id={`${id}-h`} className="hsec-h">{title}</h2>
          {dosa && (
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

export default function Home() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const tab = MENU.some((m) => m.id === params.get('c')) ? params.get('c') : 'all';
  const [toast, setToast] = useState(null);
  const [talk, setTalk] = useState(null); // 대화 중인 도사
  const [pick, setPick] = useState(CONCERN_TABS[0].dosa); // 고민 고르기 탭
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
    const id = decodeURIComponent(hash.slice(1));
    const byAnchor = CONCERN_TABS.find((x) => x.anchor === id);
    const byCard = id.startsWith('card-') && CONCERN_TABS.find((x) => dosaById(x.dosa).items.includes(id.slice(5)));
    if (byAnchor || byCard) setPick((byAnchor || byCard).dosa);
  }, [hash]);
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
  const showFun = all || tab === 'fun';
  const soon = CONTENTS.filter((c) => c.status !== 'live');

  return (
    <div className="home">
      <h1 className="visually-hidden">사주천문 — 궁금한 건 천둥도사에게 물어봐요</h1>

      {all && (
        <>
          <TodayIljin onOpen={() => openContent(contentById('today'), 'iljin')} />
          <Banner onOpen={openContent} />

          <Sec id="sec-dosa" seal="問" title="오늘은 누구에게 물어볼까요">
            <DosaRing onTalk={setTalk} />
          </Sec>

          <Sec id="sec-story" seal="心" title="혹시, 지금 내 얘기?">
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

          <Sec id="sec-first" seal="始" title="뭘 볼지 모르겠다면">
            <ul className="hrow is-small">
              {FIRST_ITEMS.map((id) => (
                <li key={id}>
                  <DosaCard c={contentById(id)} onOpen={(x) => openContent(x, 'first')} />
                </li>
              ))}
            </ul>
          </Sec>

          <button type="button" className="hfree" onClick={() => openContent(contentById('free'), 'free_strip')}>
            <span className="hfree-t">맛보기 풀이는 무료예요</span>
            <span className="hfree-s">내 사주 핵심부터 연애·재물·가족·건강까지, 결제 전에 먼저 확인해요</span>
            <span className="hfree-go">무료로 먼저 보기 <span aria-hidden="true">›</span></span>
          </button>
          <ConcernPicker pick={pick} setPick={setPick} onOpen={openContent} />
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

      {all && soon.length > 0 && <p className="home-soon">준비 중 — {soon.map((c) => c.title).join(' · ')}</p>}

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
