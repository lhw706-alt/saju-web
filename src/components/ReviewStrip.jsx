// 메인 '먼저 읽어 본 분들의 후기' (2026-12-02 사용자 요청 '리뷰' — 사회적 증거)
// 실제 회원 후기만(/api/review). 지어낸 후기는 넣지 않음 — 공개 후기가 REVIEW_MIN_SHOW 개 미만이면 칸 자체를 숨김.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { REVIEW_MIN_SHOW, agoText } from '../lib/review.js';
import { STORIES_BY_ITEM } from '../lib/storyScripts.js';
import { dosaOfItem } from '../lib/dosas.js';
import { DosaPortrait } from './DosaCard.jsx';

const Stars = ({ n }) => (
  <span className="rvs-stars" aria-label={`별점 ${n}점`}>
    {'★★★★★'.slice(0, n)}
    <span className="off">{'★★★★★'.slice(n)}</span>
  </span>
);

export default function ReviewStrip({ Sec }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch('/api/review?limit=20')
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, []);
  if (!data || data.count < REVIEW_MIN_SHOW) return null;
  return (
    <Sec id="sec-review" seal="評" title="먼저 읽어 본 분들의 후기" sub={`풀이 책을 받은 회원 ${data.count}명이 남긴 이야기 · 평균 ★ ${data.avg}`}>
      <ul className="hrow rvs">
        {data.reviews.map((r) => {
          const st = STORIES_BY_ITEM[r.item];
          const d = dosaOfItem(r.item);
          return (
            <li key={r.id}>
              <Link to={`/story/${r.item}`} className="rvs-card">
                <span className="rvs-top">
                  {d && <DosaPortrait dosa={d} size="thumb" />}
                  <span className="rvs-meta">
                    <Stars n={r.stars} />
                    <span className="rvs-who">
                      {r.nick} · {st?.title || '풀이'}
                    </span>
                  </span>
                  <span className="rvs-ago">{agoText(r.createdAt)}</span>
                </span>
                <span className="rvs-text">{r.text}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Sec>
  );
}
