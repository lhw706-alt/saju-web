// 예전 메인 (천둥도사·3D 천동이 히어로 + 2열 콘텐츠 카드, 2026-11-13~12-01) — 2026-12-02 사용자 지시: 버리지 않고 관리자 화면에서 따로 들어가게 남김.
// 주소 /classic (noindex, 메뉴엔 없음 — /admin 의 '예전 메인 ↗'). 색은 예전 다크 값(.theme-night).
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogoSymbol } from '../components/Logo.jsx';
import { GROUPS, CONTENTS, SOON_MESSAGE } from '../lib/contents.js';
import { dosaArtSvg } from '../brand/dosaArt.js';
import { PRICE_WON, priceText } from '../lib/products.js';
import { saveTopic } from '../lib/storage.js';
import { TOPICS, NEXT_YEAR } from '../lib/topics.js';
import { trackEvent } from '../lib/analytics.js';

const Mascot3D = lazy(() => import('../components/Mascot3D.jsx'));
const ART = Object.fromEntries(CONTENTS.map((c) => [c.id, dosaArtSvg(c.id)]));

const WORDS = ['평생 사주', `${NEXT_YEAR} 신년운세`, '오행과 대운', '연애·재물운', '직업·적성'];
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Rotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="rotator" aria-hidden="true">
      {WORDS.map((w, n) => (
        <span key={w} className={`rotator-word${n === i ? ' is-on' : ''}`}>
          {w}
        </span>
      ))}
    </span>
  );
}

const ASK_CHIPS = ['overall', 'newyear', 'love', 'money', 'career']
  .map((id) => TOPICS.find((t) => t.id === id))
  .filter(Boolean)
  .map((t) => (t.id === 'overall' ? { ...t, label: '평생 사주' } : t))
  .concat([
    { id: 'number', label: '행운의 번호', path: '/lucky' },
    { id: 'wish', label: '소원 빌기', path: '/wish' },
  ]);

export default function Classic() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const openContent = (c) => {
    if (c.status && c.status !== 'live') {
      clearTimeout(timer.current);
      setToast({ key: Date.now(), text: `${c.title} — ${SOON_MESSAGE[c.status]}` });
      timer.current = setTimeout(() => setToast(null), 4000);
      return;
    }
    trackEvent('content_click', { content: c.id, place: 'classic' });
    if (c.path) return navigate(c.path);
    if (c.topic) saveTopic(c.topic);
    navigate('/start');
  };

  return (
    <div className="classic theme-night">
      <section className="hero">
        <h1>
          <span className="visually-hidden">{WORDS.join(', ')}까지 </span>
          <Rotator />
          <br />
          궁금한 건 천둥도사에게 물어봐요
        </h1>
        <p className="lead">생년월일시만 넣으면 사주 여덟 글자를 바로 계산하고, 천둥도사가 근거와 함께 쉽게 풀어 드려요.</p>
        <div className="hero-mascot">
          <Suspense fallback={<div className="mascot3d mascot-wait" aria-hidden="true" />}>
            <Mascot3D />
          </Suspense>
        </div>
        <ul className="ask-chips" aria-label="궁금한 것 고르기">
          {ASK_CHIPS.map((t) => (
            <li key={t.id}>
              <button type="button" className="ask-chip" onClick={() => openContent(t.path ? { id: `chip_${t.id}`, title: t.label, path: t.path } : { id: `chip_${t.id}`, title: t.label, topic: t.id })}>
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="contents">
        {GROUPS.map((g) => (
          <section key={g.id} className="content-group">
            <h2 className="section-title">{g.label}</h2>
            <ul className="content-grid">
              {CONTENTS.filter((c) => c.group === g.id && !c.feature)
                .sort((a, b) => (a.status === 'live' ? 0 : 1) - (b.status === 'live' ? 0 : 1))
                .map((c) => (
                  <li key={c.id}>
                    <button type="button" className={`content-card el-${c.el}${c.status === 'live' ? '' : ' is-soon'}`} onClick={() => openContent(c)}>
                      <span className="content-text">
                        <span className={`content-badge${c.status === 'live' ? (PRICE_WON[c.id] ? ' is-paid' : ' is-live') : ''}`}>
                          {c.status !== 'live' ? '준비중' : PRICE_WON[c.id] ? priceText(PRICE_WON[c.id]) : '무료'}
                        </span>
                        <strong>{c.title}</strong>
                        <span>{c.desc}</span>
                      </span>
                      <span className="content-dosa" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART[c.id] }} />
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="classic-note">
        <LogoSymbol size={20} /> 예전 메인 화면이에요 (관리자 보관용)
      </p>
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
