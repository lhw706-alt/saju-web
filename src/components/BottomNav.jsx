// 하단 탭 (2026-12-03 사용자 지시: 트렌디하게 + 별마루 임시 비활성화로 뺌) — 홈 · 오늘 운세 · 마이 · 더보기(전체 메뉴)
// 화면 아래에 떠 있는 유리(글래스) 캡슐 — 아이콘 위·이름 아래, 고른 탭은 밝은 유리판이 미끄러져 오고 아이콘이 채워진 모양.
import { Link, useLocation } from 'react-router-dom';
// 하단 탭 전용 아이콘 (2026-12-03 사용자 지시: 선은 더 얇게(1.4), 고른 탭은 면이 채워진 모양)
const ICONS = {
  home: {
    line: <><path d="M3.5 10.6 12 4l8.5 6.6" /><path d="M5.6 9.2v10.3h12.8V9.2" /><path d="M10 19.5v-5h4v5" /></>,
    fill: <><path d="M12 3.2c.3 0 .6.1.8.3l8.2 6.4c.5.4.3 1.1-.3 1.1h-1.2v8.3c0 .7-.6 1.2-1.2 1.2H14.6v-5h-5.2v5H5.7c-.7 0-1.2-.5-1.2-1.2V11H3.3c-.6 0-.8-.7-.3-1.1l8.2-6.4c.2-.2.5-.3.8-.3z" fill="currentColor" stroke="none" /></>,
  },
  fortune: {
    line: <><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /><path d="M17 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" /></>,
    fill: <><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor" /><path d="M17 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="currentColor" /></>,
  },
  my: {
    line: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-3.6 3.8-6 7.5-6s6.7 2.4 7.5 6" /></>,
    fill: <><circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4.5 20.5c.8-3.6 3.8-6 7.5-6s6.7 2.4 7.5 6z" fill="currentColor" /></>,
  },
  more: {
    line: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
    fill: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" fill="currentColor" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" fill="currentColor" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" fill="currentColor" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" fill="currentColor" /></>,
  },
};
const NavIcon = ({ id, on }) => (
  <svg className="bnav-ic" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {on ? ICONS[id].fill : ICONS[id].line}
  </svg>
);

export default function BottomNav({ member, onLogin, onMore }) {
  const { pathname, search } = useLocation();
  if (pathname === '/byeolmaru') return null;
  const c = new URLSearchParams(search).get('c');
  const at = pathname === '/' && !c ? 0 : pathname === '/' && c === 'today' ? 1 : pathname.startsWith('/my') ? 2 : -1;
  const Item = ({ i, icon, label }) => (
    <>
      <NavIcon id={icon} on={at === i} />
      <span className="bnav-label">{label}</span>
      {at === i && <span className="visually-hidden">(지금 화면)</span>}
    </>
  );
  return (
    <nav className="bnav" aria-label="하단 메뉴" style={{ '--at': at }}>
      {at >= 0 && <span className="bnav-pill" aria-hidden="true" />}
      <Link to="/" className={at === 0 ? 'on' : ''} aria-label="홈">
        <Item i={0} icon="home" label="홈" />
      </Link>
      <Link to="/?c=today" className={at === 1 ? 'on' : ''} aria-label="오늘 운세">
        <Item i={1} icon="fortune" label="오늘 운세" />
      </Link>
      <Link
        to="/my"
        className={at === 2 ? 'on' : ''}
        onClick={(e) => {
          if (member === false) {
            e.preventDefault();
            onLogin?.();
          }
        }}
        aria-label="마이페이지"
      >
        <Item i={2} icon="my" label="마이" />
      </Link>
      <button type="button" onClick={onMore} aria-haspopup="dialog" aria-label="더보기 — 전체 메뉴">
        <Item i={3} icon="more" label="더보기" />
      </button>
    </nav>
  );
}
