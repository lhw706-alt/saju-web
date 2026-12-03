// 전체 메뉴 (2026-11-15 GNB 압축) — 머리 ☰를 누르면 모든 콘텐츠를 한 화면에. 휴대폰은 아래에서 올라오는 시트.
// 2026-11-19 사용자 지시: 묶음 탭 대신 한 화면에 여러 묶음 — 묶음마다 두 줄 글자 목록(작은 선 아이콘 · 이름 · 유료면 가격, 상자·아이콘 칸 없음 — 'AI 티' 빼기), 설명·무료 표시는 뺌. 준비중은 맨 아래 한 줄.
// 누르면 메인 카드와 같은 방식으로 들어감: path 가 있으면 그 주소, 아니면 주제를 고르고 입력 화면(/start).
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { HOME_SECTIONS, CONTENTS, SOON_MESSAGE, contentById } from '../lib/contents.js';
import { dosaOfItem, portraitSrc } from '../lib/dosas.js';
import { saveTopic } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';
import MenuIcon from './MenuIcon.jsx';

// 메뉴 묶음 = 메인 고민 묶음 + 내 기록(운세 일기 등, 메인 묶음에 없는 쓸 수 있는 것)
function GROUPS_MENU() {
  const groups = HOME_SECTIONS.map((h) => ({ id: h.id, seal: h.seal, label: h.menu || h.title, items: h.items.map(contentById).filter((c) => c?.status === 'live') }));
  const used = new Set(groups.flatMap((g) => g.items.map((c) => c.id)));
  const rest = CONTENTS.filter((c) => c.status === 'live' && !used.has(c.id) && !c.feature);
  if (rest.length) groups.push({ id: 'mine', seal: '記', label: '내 기록', items: rest });
  return groups.filter((g) => g.items.length);
}

export default function AllMenu({ onClose, notify }) {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const open = (c) => {
    if (c.status !== 'live') return notify?.(`${c.title} — ${SOON_MESSAGE[c.status]}`);
    trackEvent('content_click', { content: c.id, from: 'all_menu' });
    onClose();
    if (c.path) return navigate(c.path);
    if (c.topic) saveTopic(c.topic);
    navigate('/start');
  };

  return createPortal(
    <div className="contact-overlay all-menu-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="all-menu" role="dialog" aria-modal="true" aria-labelledby="all-menu-title">
        <div className="contact-head">
          <h2 id="all-menu-title" className="contact-title">
            전체 메뉴
          </h2>
          <button type="button" className="fortune__close" aria-label="닫기" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {/* 2026-12-03 사용자 지시 '없는 것들이 많아, 정돈 + 고급스럽게': 준비 중 목록을 빼고 메인 묶음(HOME_SECTIONS)과 같은 묶음으로,
            칸마다 선 아이콘 타일 · 이름 · 맡은 도사 */}
        {GROUPS_MENU().map((g) => (
          <section key={g.id} className="am-group" aria-labelledby={`am-${g.id}`}>
            <h3 id={`am-${g.id}`}>
              <span className="am-seal" aria-hidden="true">{g.seal}</span>
              {g.label}
            </h3>
            <ul className="am-grid">
              {g.items.map((c) => {
                const d = dosaOfItem(c.id);
                const face = d && !d.supporting ? portraitSrc(d, 'face') : null; // 2026-12-03 사용자 지시: 아이콘 대신 맡은 도사 얼굴
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => open(c)} style={d ? { '--tone': d.tone[0] } : undefined}>
                      <span className={`am-tile${face ? ' is-face' : ''}`} aria-hidden="true">
                        {face ? <img src={face} alt="" loading="lazy" decoding="async" /> : <MenuIcon id={c.id} size={18} className="am-ic" />}
                      </span>
                      <span className="am-txt">
                        <b>{c.title}</b>
                        {d && !d.supporting && <small>{d.name}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>,
    document.body
  );
}
