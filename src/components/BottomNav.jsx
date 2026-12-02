// 하단 탭 (2026-12-03 사용자 지시: 트렌디하게 + 별마루 임시 비활성화로 뺌) — 홈 · 오늘 운세 · 마이 · 더보기(전체 메뉴)
// 화면 아래에 떠 있는 먹색 캡슐. 고른 탭은 한지색 알약이 미끄러져 와서 아이콘 + 이름이 함께 보이고, 나머지는 아이콘만.
// 아이콘은 사이트 선 아이콘 규칙(24×24, 선 1.7, 둥근 끝).
import { Link, useLocation } from 'react-router-dom';
import MenuIcon from './MenuIcon.jsx';

export default function BottomNav({ member, onLogin, onMore }) {
  const { pathname, search } = useLocation();
  if (pathname === '/byeolmaru') return null;
  const c = new URLSearchParams(search).get('c');
  const at = pathname === '/' && !c ? 0 : pathname === '/' && c === 'today' ? 1 : pathname.startsWith('/my') ? 2 : -1;
  const Item = ({ i, icon, label }) => (
    <>
      <MenuIcon id={icon} className="bnav-ic" />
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
