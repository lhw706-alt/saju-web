// 도사 소개 화면 /dosa/:id (2026-12-02 hanji-renewal) — 큰 초상 자리 · 이름 · 맡은 고민 · 도사 대사 · 맡은 풀이 목록
// Design Ref: docs/02-design/features/hanji-renewal.design.md §5.2
import { useParams, useNavigate, Link } from 'react-router-dom';
import { dosaById, DOSAS, portraitSrc } from '../lib/dosas.js';
import { contentById, SOON_MESSAGE } from '../lib/contents.js';
import { DosaPortrait, ItemRows, fitArt } from '../components/DosaCard.jsx';
import { saveTopic } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';
import { showAlert } from '../components/ConfirmHost.jsx';
import NotFound from './NotFound.jsx';
import DarkPage from '../components/DarkPage.jsx';

export default function DosaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const d = dosaById(id);
  if (!d) return <NotFound />;

  const open = (c) => {
    if (c.status !== 'live') return showAlert({ title: c.title, message: SOON_MESSAGE[c.status] });
    trackEvent('content_click', { content: c.id, place: `dosa_${d.id}` });
    if (c.path) return navigate(c.path);
    if (c.topic) saveTopic(c.topic);
    navigate('/start');
  };
  const items = d.items.map(contentById).filter(Boolean);
  const others = DOSAS.filter((x) => x.id !== d.id);

  return (
    // 2026-12-03 사용자 지시: 도사 소개도 어두운 화면 (DarkPage — 위 줄 나가기·도사 이름, 머리 메뉴·아래 탭·푸터 숨김)
    <DarkPage dosa={d.id} className="nm-rep">
    <article className="dosa-page dp-dk" style={{ '--ring': d.tone[0], '--ring-2': d.tone[2], '--ring-deep': d.tone[1] }}>
      <header className="dp-hero">
        <div className="dp-art">
          {d.art ? <img src={portraitSrc(d, 'hero')} alt="" decoding="async" onLoad={fitArt} /> : <DosaPortrait dosa={d} size="hero" />}
        </div>
        <div className="dp-id">
          <p className="dp-role">
            <span className="dp-seal" aria-hidden="true">{d.hanja}</span>
            {d.role}
          </p>
          <h1>{d.name}</h1>
          <p className="dp-line">{d.line}</p>
          {items[0] && (
            <button type="button" className="nm-rep-main dp-go" onClick={() => open(items[0])}>
              {d.name}에게 물어보기
            </button>
          )}
        </div>
      </header>

      <section className="hsec is-in" aria-labelledby="dosa-items-h">
        <div className="hsec-head">
          <span className="hsec-seal" aria-hidden="true">問</span>
          <span className="hsec-tt">
            <h2 id="dosa-items-h" className="hsec-h">{d.name}에게 물어볼 수 있어요</h2>
          </span>
        </div>
        <ItemRows dosa={d} list={items} onOpen={open} />
      </section>

      <nav className="hsec is-in" aria-labelledby="dosa-others-h">
        <div className="hsec-head">
          <span className="hsec-seal" aria-hidden="true">師</span>
          <span className="hsec-tt">
            <h2 id="dosa-others-h" className="hsec-h">다른 도사</h2>
          </span>
        </div>
        <ul className="dring">
          {others.filter((x) => !x.supporting).map((x) => (
            <li key={x.id}>
              <Link to={`/dosa/${x.id}`} className="dring-a" style={{ '--ring': x.tone[0], '--ring-2': x.tone[2] }}>
                <span className="dring-ph">
                  <DosaPortrait dosa={x} size="thumb" />
                </span>
                <strong>{x.name}</strong>
                <small>{x.role}</small>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
    </DarkPage>
  );
}
