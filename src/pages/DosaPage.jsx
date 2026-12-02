// 도사 소개 화면 /dosa/:id (2026-12-02 hanji-renewal) — 큰 초상 자리 · 이름 · 맡은 고민 · 도사 대사 · 맡은 풀이 목록
// Design Ref: docs/02-design/features/hanji-renewal.design.md §5.2
import { useParams, useNavigate, Link } from 'react-router-dom';
import { dosaById, DOSAS } from '../lib/dosas.js';
import { contentById, SOON_MESSAGE } from '../lib/contents.js';
import { DosaCard, DosaPortrait } from '../components/DosaCard.jsx';
import { saveTopic } from '../lib/storage.js';
import { trackEvent } from '../lib/analytics.js';
import { showAlert } from '../components/ConfirmHost.jsx';
import NotFound from './NotFound.jsx';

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
    <article className="dosa-page">
      <div className="dosa-page-hero">
        <DosaPortrait dosa={d} size="hero" />
        <div className="dosa-page-id">
          <p className="dosa-page-role">{d.role}</p>
          <h1>
            {d.name} <span className="dosa-page-hanja">{d.hanja}</span>
          </h1>
          <p className="dosa-page-line">“{d.line}”</p>
        </div>
      </div>

      <section className="home-sec" aria-labelledby="dosa-items-h">
        <div className="home-sec-head">
          <h2 id="dosa-items-h">{d.name}에게 물어볼 수 있어요</h2>
        </div>
        <ul className="dosa-row is-wrap">
          {items.map((c) => (
            <li key={c.id}>
              <DosaCard c={c} dosaId={d.id} onOpen={open} />
            </li>
          ))}
        </ul>
      </section>

      <nav className="dosa-others" aria-label="다른 도사">
        <h2>다른 도사</h2>
        <ul>
          {others.map((x) => (
            <li key={x.id}>
              <Link to={`/dosa/${x.id}`}>
                <DosaPortrait dosa={x} size="thumb" />
                <span>
                  <strong>{x.name}</strong>
                  <small>{x.role}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  );
}
