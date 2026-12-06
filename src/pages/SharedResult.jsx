// 친구가 공유한 결과 보기 /s/:id (2026-12-03 사용자 지시: 카톡 공유 → 도사 대화창이 아니라 그 결과 화면)
// 서버(/api/share/:id)에 저장된 풀이 글만 보여 줌 — 생년월일·이름 없음(이름은 공유할 때 가림). 검색 노출 안 함(Layout noindex).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { dosaOfItem, portraitSrc, faceSrc } from '../lib/dosas.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from '../components/Markdown.jsx';
import DarkPage from '../components/DarkPage.jsx';

export default function SharedResult() {
  const { id } = useParams();
  const [st, setSt] = useState({ loading: true });
  useEffect(() => {
    let off = false;
    fetch(`/api/share/${encodeURIComponent(id)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (off) return;
        if (ok && d.share) {
          setSt({ share: d.share });
          trackEvent('shared_open', { item: d.share.item });
        } else setSt({ error: d.error || '결과를 찾지 못했어요.' });
      })
      .catch(() => !off && setSt({ error: '네트워크 연결을 확인해 주세요.' }));
    return () => {
      off = true;
    };
  }, [id]);
  const s = st.share;
  const d = s ? dosaOfItem(s.item) : null;
  const go = s ? `/story/${s.item}` : '/';
  return (
    <DarkPage dosa={d?.id} className="nm-rep">
      <article className="srep-body shared-res">
        {st.loading && <p className="srep-wait">공유된 풀이를 펼치는 중이에요…</p>}
        {st.error && (
          <section className="srep-sec">
            <h2>{st.error}</h2>
            <p>공유 링크는 만든 날부터 180일 동안 볼 수 있어요.</p>
            <Link className="nm-rep-main shared-cta" to="/">
              사주천문 둘러보기
            </Link>
          </section>
        )}
        {s && (
          <>
            <p className="srep-who">친구가 보낸 풀이{s.sub ? ` · ${s.sub}` : ''}</p>
            {s.title && <h1 className="srep-title">{s.title}</h1>}
            {d && (
              <figure className="srep-art">
                <img src={faceSrc(d, s.item)} alt={`${d.name} 그림`} decoding="async" />
              </figure>
            )}
            {s.quote && <blockquote className="srep-quote">{s.quote}</blockquote>}
            {s.blocks.map((b, i) => (
              <section key={i} className="srep-sec">
                {b.h && <h2>{b.h}</h2>}
                {b.md && <Markdown text={b.md} terms={false} />}
              </section>
            ))}
            <section className="srep-sec shared-end">
              <h2>{d ? `나도 ${d.name}에게 물어볼까요?` : '나도 볼까요?'}</h2>
              <p>생년월일만 넣으면 내 여덟 글자로 같은 풀이를 받아 볼 수 있어요.</p>
              <Link className="nm-rep-main shared-cta" to={go} onClick={() => trackEvent('shared_cta', { item: s.item })}>
                {d ? `${d.name}에게 내 풀이 받기` : '내 풀이 받기'}
              </Link>
            </section>
          </>
        )}
      </article>
    </DarkPage>
  );
}
