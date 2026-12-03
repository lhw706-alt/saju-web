// 풀이 책 다시 보기 /my/book/:id (2026-12-02 사용자 지시 — 결제 전 로그인 → 마이페이지에서 꾸준히 보고, PDF 저장, 카카오톡으로 보내기)
// :id = 풀이 기록 id, 또는 이야기 종류 id(love·money 등 — 그 종류의 가장 최근 책, 카카오톡으로 보낸 링크).
// 생년월일 없이 서버 풀이 기록(/api/records)만으로 그림: 표지(who) · 가려 둔 계산값(locked) · 네 장(parts lv1~4 / rn1~4).
import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { dosaById } from '../lib/dosas.js';
import { STORIES_BY_ITEM } from '../lib/storyScripts.js';
import { BOOK_PART_IDS } from '../lib/topics.js';
import Markdown from '../components/Markdown.jsx';
import { withName } from '../lib/callName.js';
import { BookActions, BookCoverArt, ChapterHead, useBookTheme } from '../components/StoryBook.jsx';
import DarkPage from '../components/DarkPage.jsx';

export default function MyBook() {
  const { id } = useParams();
  const { auth, openLogin } = useOutletContext();
  const [recs, setRecs] = useState(null);

  useEffect(() => {
    if (!auth.ready || !auth.user) return;
    fetch('/api/records', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { records: [] }))
      .then((d) => setRecs(d.records || []))
      .catch(() => setRecs([]));
  }, [auth.ready, auth.user]);

  const r0 = recs && (recs.find((x) => x.id === id) || recs.find((x) => x.kind === id));
  const st0 = r0 && STORIES_BY_ITEM[r0.kind];
  const theme = useBookTheme(st0 ? dosaById(st0.dosa) : null); // PDF 도사 색감 — 훅이라 앞에서
  // 풀이 책도 어두운 화면 (2026-12-03 사용자 지시 — /result?v=book 과 같은 DarkPage)
  if (!auth.ready) return <DarkPage className="nm-rep"><div className="loading center">불러오고 있어요…</div></DarkPage>;
  if (!auth.user)
    return (
      <DarkPage className="nm-rep">
      <section className="mybook-empty">
        <h1>풀이 책은 로그인하면 볼 수 있어요</h1>
        <p>결제한 계정으로 로그인하면 언제든 다시 보고 PDF로 저장할 수 있어요.</p>
        <button type="button" className="btn-primary" onClick={() => openLogin('풀이 책을 보려면 로그인해 주세요.')}>
          로그인하기
        </button>
      </section>
      </DarkPage>
    );
  if (!recs) return <DarkPage className="nm-rep"><div className="loading center">풀이 책을 찾고 있어요…</div></DarkPage>;

  const r = recs.find((x) => x.id === id) || recs.find((x) => x.kind === id);
  const st = r && STORIES_BY_ITEM[r.kind];
  if (!r || !st)
    return (
      <DarkPage className="nm-rep">
      <section className="mybook-empty">
        <h1>아직 받은 풀이 책이 없어요</h1>
        <p>도사의 이야기 맛보기를 듣고 풀이 책을 받으면 여기에 남아요.</p>
        <Link to={`/story/${STORIES_BY_ITEM[id] ? id : 'love'}`} className="btn-primary inline">
          이야기 맛보기 듣기
        </Link>
      </section>
      </DarkPage>
    );

  const d = dosaById(st.dosa);
  const ids = BOOK_PART_IDS[r.kind] || [];
  const parts = r.parts || {};
  const old = parts[r.kind]; // 네 장으로 나누기 전(한 편짜리) 책
  const missing = ids.filter((x) => !parts[x]).length;
  const date = r.at ? new Date(r.at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

  return (
    <DarkPage dosa={st.dosa} className="nm-rep mybook">
      <Link to="/my/records" className="mybook-back no-print">
        ‹ 풀이 기록
      </Link>
      <article className="sbook" style={theme}>
        <header className="sbook-cover">
          <BookCoverArt item={r.kind} d={d} />
          <p className="sbook-by">
            {d.name} <span>{d.hanja}</span>
          </p>
          <h1>{st.book.title}</h1>
          {r.who && <p className="sbook-who">{r.who}</p>}
          <p className="sbook-date">{date} · 사주천문</p>
        </header>
        {r.locked?.length > 0 && (
          <section className="sbook-open">
            <h2>맛보기에서 가려 둔 이야기</h2>
            <dl>
              {r.locked.map((x) => (
                <div key={x.label}>
                  <dt>{x.label}</dt>
                  <dd>
                    {x.value}
                    {x.note && <small>{x.note}</small>}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {old && (
          <section className="sbook-ch">
            <Markdown text={withName(old, '')} />
          </section>
        )}
        {ids.map((x, i) =>
          parts[x] ? (
            <section key={x} className="sbook-ch">
              <ChapterHead n={i + 1} title={st.book.points[i]} />
              <Markdown text={withName(parts[x], '')} />
            </section>
          ) : null,
        )}
        {missing > 0 && !old && (
          <p className="notice no-print">아직 다 받지 못한 장이 {missing}개 있어요. 결제한 기기에서 이야기 맛보기 → 풀이 책을 다시 열면 이어서 받아요.</p>
        )}
        <BookActions item={r.kind} link={`/my/book/${r.id}`} />
      </article>
    </DarkPage>
  );
}
