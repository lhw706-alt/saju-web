import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Classic from './pages/Classic.jsx';
import Result from './pages/Result.jsx';
import Start from './pages/Start.jsx';
import Story from './pages/Story.jsx';
import SharedResult from './pages/SharedResult.jsx';
import { installTypingWatch } from './lib/useKeyboardSafe.js';
import MyBook from './pages/MyBook.jsx';
import CharmBook from './pages/CharmBook.jsx';
import MatchInvite from './pages/MatchInvite.jsx';
import Admin from './pages/Admin.jsx';
import My from './pages/My.jsx';
import Reset from './pages/Reset.jsx';
import Privacy from './pages/Privacy.jsx';
import Lucky from './pages/Lucky.jsx';
import Terms from './pages/Terms.jsx';
import NewYear from './pages/NewYear.jsx';
import Dict from './pages/Dict.jsx';
import Tti from './pages/Tti.jsx';
// 로컬 미리보기 전용 — '쓰고 있어요' 로딩 표시 확인 (빌드에는 안 들어감)
const DevWriting = import.meta.env.DEV ? React.lazy(() => import('./pages/DevWriting.jsx')) : null;
import NameMatch from './pages/NameMatch.jsx';
import Wish from './pages/Wish.jsx';
import Byeolmaru from './pages/Byeolmaru.jsx';
const BYEOLMARU_ON = false; // 별마루 임시 비활성화 (2026-12-03 사용자 지시)
import Talisman from './pages/Talisman.jsx';
import Tarot from './pages/Tarot.jsx';
import DosaPage from './pages/DosaPage.jsx';
import NotFound from './pages/NotFound.jsx';
import { initAnalytics } from './lib/analytics.js';
import { isApp } from './lib/app.js';
import { loadFonts } from './lib/fonts.js';
import './styles/tokens.css';
import './styles.css';

// 아이폰 앱(2026-12-08): 상태 표시줄·홈 막대 자리(safe area)를 CSS env() 로 쓰도록 viewport-fit=cover + html.is-app
if (isApp()) {
  document.documentElement.classList.add('is-app');
  const vp = document.querySelector('meta[name="viewport"]');
  if (vp && !/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover';
}
loadFonts();
initAnalytics();

installTypingWatch(); // 휴대폰 키보드가 뜨면 아래 고정 막대 숨김
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/fortune" element={<Home />} />
          <Route path="/classic" element={<Navigate to="/" replace />} /> {/* 2026-12-03 천동이 시절 페이지 닫음 */}
          <Route path="/charms" element={<Navigate to="/" replace />} />
          <Route path="/match/:token" element={<MatchInvite />} />
          <Route path="/start" element={<Start />} />
          <Route path="/s/:id" element={<SharedResult />} /> {/* 공유된 결과 (2026-12-03) */}
          <Route path="/story/:item" element={<Story />} /> {/* 이야기 맛보기 (2026-12-02) */}
          <Route path="/result" element={<Result />} />
          <Route path="/lucky" element={<Navigate to="/" replace />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          {DevWriting && <Route path="/__dev/writing" element={<React.Suspense fallback={null}><DevWriting /></React.Suspense>} />}
          <Route path="/order" element={<Navigate to="/" replace />} /> {/* 비회원 주문 조회는 2026-12-17 사용자 지시로 닫음 — 비회원은 PDF 저장 */}
          <Route path="/newyear" element={<NewYear />} />
          <Route path="/dict/:slug?" element={<Dict />} />
          <Route path="/tti" element={<Tti />} />
          <Route path="/iljoo" element={<Navigate to="/" replace />} /> {/* 2026-12-03 사용자 지시: 일주 캐릭터는 항목에서 제외 */}
          <Route path="/name-match" element={<NameMatch />} />
          <Route path="/wish" element={<Navigate to="/" replace />} />
          {/* 별마루 임시 비활성화 (2026-12-03 사용자 지시) — 다시 열려면 element 를 <Byeolmaru /> 로, contents.js status live */}
          <Route path="/byeolmaru" element={BYEOLMARU_ON ? <Byeolmaru /> : <Navigate to="/" replace />} />
          <Route path="/talisman" element={<Navigate to="/" replace />} />
          <Route path="/tarot" element={<Tarot />} />
          <Route path="/dosa/:id" element={<DosaPage />} />
          {/* 2026-12-02 충전 화면을 없앰 → 결제 내역으로 */}
          <Route path="/wallet" element={<Navigate to="/my/payments" replace />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/my/book/:id" element={<MyBook />} /> {/* 풀이 책 다시 보기·PDF·카톡 (2026-12-02) */}
          <Route path="/my/:tab?" element={<My />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
