// 풀이 책 끝 후기 남기기 (2026-12-02 사용자 요청 '리뷰') — 다 읽은 순간(피크엔드 규칙)에 한 번 묻기.
// 실제로 책을 받은 회원만 서버가 받아 줌. 닉네임은 첫 글자만 보이게 가림(src/lib/review.js).
import { useEffect, useState } from 'react';
import { REVIEW_MAX, reviewProblem } from '../lib/review.js';
import { STORIES_BY_ITEM } from '../lib/storyScripts.js';
import { trackEvent } from '../lib/analytics.js';

const Star = ({ on }) => (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9L3.4 9.5l6-.8z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

export default function ReviewForm({ item }) {
  const st = STORIES_BY_ITEM[item];
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | done
  const [had, setHad] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let off = false;
    fetch('/api/review?mine=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { reviews: [] }))
      .then((d) => {
        const mine = (d.reviews || []).find((x) => x.item === item);
        if (!off && mine) {
          setStars(mine.stars);
          setText(mine.text);
          setHad(true);
        }
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [item]);

  if (!st) return null;
  const send = async () => {
    if (!stars) return setError('별점을 골라 주세요.');
    const p = reviewProblem(text);
    if (p) return setError(p);
    setError('');
    setState('sending');
    try {
      const r = await fetch('/api/review', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ item, stars, text: text.trim() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || '후기를 남기지 못했어요. 잠시 뒤 다시 해 주세요.');
      trackEvent('review_post', { item, stars, edit: had });
      setHad(true);
      setState('done');
    } catch (e) {
      setError(e.message);
      setState('idle');
    }
  };

  return (
    <section className="rvf no-print" aria-label="후기 남기기">
      <h3>{st.title} 풀이, 어땠나요?</h3>
      <p className="rvf-sub">남겨 주신 후기는 닉네임 첫 글자만 보이게 해서 다른 분들께 보여 드려요.</p>
      <div className="rvf-stars" role="radiogroup" aria-label="별점">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n}점`} className={n <= stars ? 'on' : ''} onClick={() => (setStars(n), setState('idle'))}>
            <Star on={n <= stars} />
          </button>
        ))}
      </div>
      <textarea
        value={text}
        maxLength={REVIEW_MAX}
        rows={3}
        placeholder="어떤 이야기가 마음에 남았는지 적어 주세요."
        onChange={(e) => (setText(e.target.value), setState('idle'))}
        aria-label="후기"
      />
      <div className="rvf-foot">
        <span>
          {text.trim().length}/{REVIEW_MAX}
        </span>
        <button type="button" className="btn-primary" onClick={send} disabled={state === 'sending'}>
          {state === 'sending' ? '남기는 중…' : had ? '후기 고치기' : '후기 남기기'}
        </button>
      </div>
      {error && <p className="rvf-err">{error}</p>}
      {state === 'done' && <p className="rvf-ok">고마워요. 후기가 남았어요.</p>}
    </section>
  );
}
