// 이야기 맛보기 레포트 (2026-12-02 사용자 지시 — 생년월일을 넣은 뒤엔 대화 대신 다크 화면의 긴 글로)
// 순서: 제목 → 도사 그림(둥근 카드) → 왼쪽 줄 인용 제목 → 본문 여러 단락(계산값 + 고정 문장, 풀이 비용 0원)
//       → 중요한 몇 가지는 흐리게(실제 계산값 — 결제하면 풀이 책 맨 앞에 그대로) → 아래 결제 영역(금액은 여기에만) + 아래 고정 버튼
// 정가·할인·마감 시계처럼 사실이 아닌 압박 표시는 쓰지 않음(표시광고법).
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { portraitSrc } from '../lib/dosas.js';
import { storyFacts } from '../lib/storyScripts.js';
import { ELEMENT_KO } from '../lib/saju.js';
import { PRODUCTS, fmtWon } from '../lib/products.js';
import { trackEvent } from '../lib/analytics.js';
import PayButton from './PayButton.jsx';

const Check = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 12.2l2.6 2.6L16 9.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Book = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z M12 6v13.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export default function StoryReport({ item, st, dosa, chart, input }) {
  const navigate = useNavigate();
  const { auth, openLogin } = useOutletContext() || {};
  const member = auth?.ready ? !!auth.user : null;
  const f = storyFacts(chart);
  const rep = st.report(f);
  const won = PRODUCTS[item].won;
  const payRef = useRef(null);
  const [payVisible, setPayVisible] = useState(false);
  const inp = chart.input;
  const bookUrl = `/result?v=book&t=${item}`;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const el = payRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setPayVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toPay = () => {
    trackEvent('story_book', { item, from: 'sticky' });
    payRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="srep" style={{ '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] }}>
      <div className="srep-top">
        <button type="button" onClick={() => navigate('/')} aria-label="나가기">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
        <p>
          {dosa.name} <span>{dosa.hanja}</span>
        </p>
      </div>

      <article className="srep-body">
        <p className="srep-who">
          {inp.year}년생 · {inp.gender === 'female' ? '여성' : '남성'} · {f.dm.ko}{ELEMENT_KO[f.dm.element]} 일간
        </p>
        <h1 className="srep-title">당신의 {st.head}</h1>
        <figure className="srep-art">
          <img src={portraitSrc(dosa, 'face')} alt={`${dosa.name} 그림`} decoding="async" />
        </figure>
        <blockquote className="srep-quote">{rep.quote}</blockquote>

        {rep.sections.map((s, i) => (
          <section key={s.h} className="srep-sec" style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
            <h2>{s.h}</h2>
            {s.ps.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}

        <section className="srep-sec srep-locked" aria-label="풀이 책에서 볼 수 있는 내용">
          <h2>여기부터는 풀이 책에서</h2>
          <p>{dosa.name}이 당신의 여덟 글자에서 미리 찾아 둔 것이에요. 결제하면 풀이 책 맨 앞에서 바로 볼 수 있어요.</p>
          <ul>
            {rep.locked.map((x) => (
              <li key={x.label}>
                <span className="srep-lk-label">{x.label}</span>
                <span className="srep-blur" aria-hidden="true">
                  {x.value}
                </span>
                <span className="visually-hidden">풀이 책에서 볼 수 있어요</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="srep-pay" ref={payRef} id="srep-pay" aria-labelledby="srep-pay-title">
          <p className="srep-pay-eyebrow">전체 풀이</p>
          <h2 id="srep-pay-title">
            {dosa.name}의 {st.book.title}
          </h2>
          <p className="srep-pay-lead">
            여기까지는 태어난 날의 글자로 읽은 맛보기예요. 풀이 책에서는 여덟 글자 전체와 대운·세운을 함께 놓고, 가려 둔 이야기까지 끝까지 풀어 드려요.
          </p>
          <p className="srep-pay-lead">듣기 편한 말만 담지는 않았어요. 그래도 알고 나면, 같은 장면 앞에서 다른 선택을 할 수 있어요.</p>

          <div className="srep-pkg">
            <p className="srep-pkg-head">
              <Book />
              {st.book.title}
            </p>
            <ul>
              {[...st.book.points, '흐리게 가려 둔 세 가지', '휴대폰으로 보고 PDF 책으로 저장'].map((p) => (
                <li key={p}>
                  <Check />
                  {p}
                </li>
              ))}
            </ul>
            <p className="srep-pkg-price">
              <span>결제 금액</span>
              <strong>{fmtWon(won)}</strong>
            </p>
          </div>

          <PayButton
            order={{ kind: 'product', item, input, returnTo: bookUrl }}
            won={won}
            label={`${st.book.title} 받기`}
            member={member}
            openLogin={openLogin}
            loginReason={`${st.book.title}는 로그인한 뒤 결제할 수 있어요.`}
            onOwned={() => navigate(bookUrl)}
            onBefore={() => trackEvent('story_book', { item, from: 'pay' })}
            className="srep-paybtn"
          />
          <p className="srep-pay-note">한 번 결제하면 같은 사람의 풀이 책은 다시 볼 때 결제가 들지 않고, 마이페이지 ‘풀이 기록’에 남아요.</p>
          <button type="button" className="srep-again" onClick={() => navigate(`/story/${item}`)}>
            {dosa.name}의 이야기 다시 듣기
          </button>
        </section>
      </article>

      <div className={`srep-sticky${payVisible ? ' is-hidden' : ''}`}>
        <button type="button" onClick={toPay}>
          {st.book.title} 받기
        </button>
      </div>
    </div>
  );
}
