// 하단 탭 (2026-12-02 사용자 지시: 레퍼런스처럼 화면 폭 기둥 아래에 늘 보임) — 홈 · 오늘 운세 · 별마루 · 마이 · 더보기(전체 메뉴)
// 아이콘은 사이트 선 아이콘 규칙(24×24, 선 1.7, 둥근 끝). 별마루 화면(.bm 전체 화면)에서는 그리지 않음.
import { Link, useLocation } from 'react-router-dom';
import MenuIcon from './MenuIcon.jsx';

export default function BottomNav({ member, onLogin, onMore }) {
  const { pathname, search } = useLocation();
  if (pathname === '/byeolmaru') return null;
  const c = new URLSearchParams(search).get('c');
  return (
    <nav className="bnav" aria-label="하단 메뉴">
      <Link to="/" className={pathname === '/' && !c ? 'on' : ''}>
        <MenuIcon id="home" className="bnav-ic" />
        <span className="bnav-label">홈</span>
      </Link>
      <Link to="/?c=today" className={pathname === '/' && c === 'today' ? 'on' : ''}>
        <MenuIcon id="fortune" className="bnav-ic" />
        <span className="bnav-label">오늘 운세</span>
      </Link>
      <Link to="/byeolmaru" className="bnav-bm" aria-label="별마루 — 밤하늘 마당에 들어가기">
        <MenuIcon id="byeolmaru" className="bnav-ic" />
        <span className="bnav-label">별마루</span>
      </Link>
      <Link
        to="/my"
        className={pathname.startsWith('/my') ? 'on' : ''}
        onClick={(e) => {
          if (member === false) {
            e.preventDefault();
            onLogin?.();
          }
        }}
        aria-label="마이페이지"
      >
        <MenuIcon id="my" className="bnav-ic" />
        <span className="bnav-label">마이</span>
      </Link>
      <button type="button" onClick={onMore} aria-haspopup="dialog">
        <MenuIcon id="more" className="bnav-ic" />
        <span className="bnav-label">더보기</span>
      </button>
    </nav>
  );
}
