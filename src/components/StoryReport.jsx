// 이야기 맛보기 레포트 (2026-12-02 사용자 지시 — 생년월일을 넣은 뒤엔 대화 대신 다크 화면의 긴 글로, 정보를 많이)
// 순서: 제목 → 둥근 도사 그림 → 들어가는 글 → 왼쪽 줄 인용 → 여덟 글자에서 먼저 읽은 것 → 첫 번째 이야기(+ 해 볼 것 3가지)
//       → 두 번째 이야기(+ 스스로 물어볼 질문) → 조심할 것(뒷부분 흐리게) → 올해 흐름 → 사주 요약 3묶음(하나씩 흐리게)
//       → 풀이 책 장 맛보기(뒷부분 흐리게) → 읽고 나면 → 아래 결제 영역(금액은 여기에만) + 아래 고정 버튼
// 글은 모두 계산값 + 고정 문장(src/lib/storyScripts.js · storyLong.js, 풀이 비용 0원). 흐리게 가린 글도 실제 이 사람에게 해당하는 내용.
// 정가·할인·마감 시계·'잠금 N개' 같은 지어낸 압박 표시는 쓰지 않음(표시광고법).
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { portraitSrc, productArtSrc } from '../lib/dosas.js';
import { BookTeaser } from './LifeVisuals.jsx';
import { storyFacts } from '../lib/storyScripts.js';
import { GROUP_OF, topGroup } from '../lib/storyLong.js';
import { BOOK_PART_IDS, topicById } from '../lib/topics.js';
import { ELEMENT_KO } from '../lib/saju.js';
import { PRODUCTS, fmtWon } from '../lib/products.js';
import { trackEvent } from '../lib/analytics.js';
import PayButton from './PayButton.jsx';
import StoryAnalyze, { analyzedKey, wasAnalyzed } from './StoryAnalyze.jsx';
import { myName, nameDeep } from '../lib/callName.js';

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
const Lock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

// 흐리게 가린 글 (실제 내용 — 결제하면 풀이 책에서)
// 2026-12-02 사용자 지시: 결제하면 3~4줄뿐이라고 느끼지 않게 — 같은 영역 안에서 겹친 종이 모양 + '이어지는 분량'
export function Blur({ children, toPay, more = '풀이 책에서 더 길게 이어져요' }) {
  return (
    <div className="srep-hide">
      <p className="srep-blur" aria-hidden="true">
        {children}
      </p>
      <button type="button" className="srep-hide-btn" onClick={toPay}>
        <span className="srep-hide-top">
          <Lock /> 풀이 책에서 이어져요
        </span>
        <span className="srep-hide-more">{more}</span>
      </button>
    </div>
  );
}

// 한눈에 보기 (2026-12-02 사용자 지시: 그래프로 표현할 수 있는 건 그래프로) — 여덟 글자 속 개수 그대로
const EL_ROWS = [['wood', '나무', '자라고 뻗는 힘'], ['fire', '불', '드러내고 달아오르는 힘'], ['earth', '흙', '버티고 감싸는 힘'], ['metal', '쇠', '자르고 정하는 힘'], ['water', '물', '스며들고 생각하는 힘']];
const GROUP_ROWS = [['self', '나를 지키는 힘'], ['give', '표현하는 힘'], ['wealth', '현실 감각'], ['power', '책임감'], ['mind', '생각의 깊이']];
export function Glance({ chart, f }) {
  const els = chart.elements || {};
  const elMax = Math.max(1, ...Object.values(els));
  const sum = { self: 0, give: 0, wealth: 0, power: 0, mind: 0 };
  for (const [g, n] of Object.entries(f.gods || {})) if (GROUP_OF[g]) sum[GROUP_OF[g]] += n;
  const gMax = Math.max(1, ...Object.values(sum));
  const top = topGroup(f.gods);
  return (
    <section className="srep-sec srep-glance" aria-label="한눈에 보기">
      <p className="srep-tag">한눈에 보기</p>
      <h2>여덟 글자를 그림으로 보면</h2>
      <div className="glance-card">
        <p className="glance-h">다섯 기운의 균형</p>
        <ul className="glance-bars">
          {EL_ROWS.map(([k, ko, desc]) => (
            <li key={k} className={`el-${k}`}>
              <span className="glance-lb">
                {ko}
                <small>{desc}</small>
              </span>
              <span className="glance-track">
                <i style={{ width: `${((els[k] || 0) / elMax) * 100}%` }} />
              </span>
              <b>{els[k] || 0}</b>
            </li>
          ))}
        </ul>
        {f.missing.length > 0 && <p className="glance-note">비어 있는 기운: {f.missing.map((k) => EL_ROWS.find((r) => r[0] === k)?.[1]).join(' · ')} — 운에서 채워질 때 달라져요</p>}
      </div>
      <div className="glance-card">
        <p className="glance-h">성향 다섯 가지</p>
        <ul className="glance-bars is-group">
          {GROUP_ROWS.map(([k, ko]) => (
            <li key={k} className={k === top ? 'is-top' : ''}>
              <span className="glance-lb">
                {ko}
                {k === top && <em>가장 강해요</em>}
              </span>
              <span className="glance-track">
                <i style={{ width: `${(sum[k] / gMax) * 100}%` }} />
              </span>
              <b>{sum[k]}</b>
            </li>
          ))}
        </ul>
        <p className="glance-note">숫자는 여덟 글자 가운데 그 성향에 해당하는 글자 수예요.</p>
      </div>
    </section>
  );
}

export default function StoryReport({ item, st, dosa, chart, input }) {
  const navigate = useNavigate();
  const { auth, openLogin } = useOutletContext() || {};
  const member = auth?.ready ? !!auth.user : null;
  const f = storyFacts(chart);
  const name = myName();
  const rep = nameDeep(st.report(f), name);
  const won = PRODUCTS[item].won;
  const payRef = useRef(null);
  const [payVisible, setPayVisible] = useState(false);
  const inp = chart.input;
  const bookUrl = `/result?v=book&t=${item}`;
  const cta = st.cta || `${st.book.title} 받기`;
  // 입력을 마치고 맛보기로 넘어올 때 '읽는 중' 화면 한 번 (2026-12-02 사용자 지시)
  const aKey = analyzedKey(item, inp);
  const [reading, setReading] = useState(() => !wasAnalyzed(aKey));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [reading]);
  useEffect(() => {
    const el = payRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setPayVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [reading]);

  const toPay = (from = 'sticky') => {
    trackEvent('story_book', { item, from });
    payRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const hideTo = () => toPay('blur');

  if (reading) return (
    <div className="srep" style={{ '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] }}>
      <StoryAnalyze item={item} f={f} dosa={dosa} storeKey={aKey} onDone={() => setReading(false)} />
    </div>
  );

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
          {name && `${name}님 · `}{inp.year}년생 · {inp.gender === 'female' ? '여성' : '남성'} · {f.stem.image} 같은 사람 · {st.head}
        </p>
        <h1 className="srep-title">{rep.hook}</h1>
        <figure className="srep-art">
          <img src={portraitSrc(dosa, 'face')} alt={`${dosa.name} 그림`} decoding="async" />
        </figure>

        <div className="srep-intro">
          {rep.intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <blockquote className="srep-quote">{rep.quote}</blockquote>

        <section className="srep-sec">
          <h2>{rep.base.h}</h2>
          {rep.base.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>

        <Glance chart={chart} f={f} />

        {rep.stories.map((s) => (
          <section key={s.h} className="srep-sec srep-story">
            <p className="srep-tag">{s.tag}</p>
            <h2>{s.h}</h2>
            {s.ps.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {s.steps && (
              <ol className="srep-steps">
                {s.steps.map((x) => (
                  <li key={x.h}>
                    <h3>{x.h}</h3>
                    {x.ps.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </li>
                ))}
              </ol>
            )}
            {s.hidden && (
              <>
                <h3 className="srep-sub">{s.hiddenLabel}</h3>
                <Blur toPay={hideTo}>{s.hidden}</Blur>
              </>
            )}
            {s.q && (
              <p className="srep-ask">
                스스로에게 물어보세요.
                <strong>“{s.q}”</strong>
              </p>
            )}
          </section>
        ))}

        <section className="srep-sec srep-story srep-warn">
          <p className="srep-tag">{rep.warning.tag}</p>
          <h2>{rep.warning.h}</h2>
          {rep.warning.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Blur toPay={hideTo}>{rep.warning.hidden}</Blur>
        </section>

        <section className="srep-sec">
          <h2>{rep.year.h}</h2>
          {rep.year.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>

        <section className="srep-sum" aria-label="사주 요약">
          <p className="srep-sum-title">당신의 사주 요약</p>
          {rep.summary.map((g) => (
            <div key={g.h} className="srep-sum-group">
              <h3>{g.h}</h3>
              <ul>
                {g.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
                <li className="is-lock">
                  <span>{g.lock.label}</span>
                  <span className="srep-blur" aria-hidden="true">
                    {g.lock.value}
                  </span>
                </li>
              </ul>
            </div>
          ))}
        </section>

        <BookTeaser item={item} dosa={dosa} art={productArtSrc(item)} title={st.book.title} chapters={st.book.points.map((x) => x.replace(/^\d+장\.?\s*/, ''))} who={name ? `${name}님` : '당신'} />
        <section className="srep-sec srep-chapters" aria-label="풀이 책 미리 보기">
          <p className="srep-tag">풀이 책 미리 보기</p>
          <h2>{st.book.title}에 담긴 {['', '한', '두', '세', '네', '다섯', '여섯'][rep.chapters.length] || rep.chapters.length} 장</h2>
          {rep.chapters.map((c, i) => (
            <div key={c.h} className="srep-ch">
              <h3>{c.h}</h3>
              {c.ps.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <Blur toPay={hideTo} more={`이 장 전체 약 1,800자 · 소제목 ${(topicById(BOOK_PART_IDS[item]?.[i])?.format.match(/^### /gm) || []).length || 5}개`}>{c.hidden}</Blur>
            </div>
          ))}
        </section>

        <section className="srep-sec srep-after">
          <h2>풀이 책을 읽고 나면</h2>
          <ul>
            {rep.after.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <section className="srep-pay" ref={payRef} id="srep-pay" aria-labelledby="srep-pay-title">
          <p className="srep-pay-eyebrow">{won > 0 ? '전체 풀이' : '전체 풀이 · 지금은 무료'}</p>
          <h2 id="srep-pay-title">
            {dosa.name}의 {st.book.title}
          </h2>
          <p className="srep-pay-lead">
            여기까지는 계산한 글자들로 읽은 맛보기예요. 풀이 책에서는 {dosa.name}{(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 여덟 글자 전체와 10년·올해의 흐름을 함께 놓고, 아래 장들을 {name ? `${name}님` : '당신'}의 사주에 맞춰 처음부터 새로 써 드려요.
          </p>
          <p className="srep-pay-lead">듣기 좋은 말로 덮어 두지 않아요. 여덟 글자에 보이는 그대로, 약한 곳은 약하다고 짚어 드려요.</p>

          {/* 분량: 장마다 1,500~2,000자 → 장 수 × 1,750자를 500자 단위로 (2026-12-03 사용자 지시: A4 쪽수 대신 글자 수) */}
          {/* 풀이 책 구성 — 표지 띠 + 장 목록(번호·글자 수) + 함께 오는 것 칩 (2026-12-02 사용자 지시: 트렌디하게) */}
          <div className="srep-pkg">
            <div className="srep-pkg-cover">
              <img src={portraitSrc(dosa, 'face')} alt="" decoding="async" />
              <div>
                <p className="srep-pkg-by">{dosa.name}{(dosa.name.charCodeAt(dosa.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 쓰는</p>
                <p className="srep-pkg-title">{st.book.title}</p>
                <p className="srep-pkg-stats">
                  <span>{st.book.points.length}장</span>
                  <span>약 {(Math.round((st.book.points.length * 1750) / 500) * 500).toLocaleString()}자</span>
                  <span>PDF 저장</span>
                </p>
              </div>
            </div>
            <ol className="srep-pkg-list">
              {st.book.points.map((x, i) => (
                <li key={x}>
                  <span className="srep-pkg-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="srep-pkg-tx">{x.replace(/^\d+장\.\s*/, '')}</span>
                </li>
              ))}
            </ol>
            <ul className="srep-pkg-extra">
              <li>
                <Check /> 맛보기에서 가려 둔 내용 전부
              </li>
              <li>
                <Check /> 마이페이지에 보관 · PDF 책
              </li>
            </ul>
            <p className="srep-pkg-price">
              <span>결제 금액</span>
              <strong>{won > 0 ? fmtWon(won) : '무료'}</strong>
            </p>
          </div>

          <PayButton
            order={{ kind: 'product', item, input, returnTo: bookUrl }}
            won={won}
            label={cta}
            member={member}
            openLogin={openLogin}
            loginReason={`로그인하면 ${st.book.title}을 무료로 받아 마이페이지에 보관할 수 있어요.`}
            onOwned={() => navigate(bookUrl)}
            onBefore={() => trackEvent('story_book', { item, from: 'pay' })}
            className="srep-paybtn"
          />
          <p className="srep-pay-note">{won > 0 ? '한 번 결제하면 같은 사람의 풀이 책은 다시 볼 때 결제가 들지 않고, 마이페이지 ‘풀이 기록’에 남아요.' : '지금은 결제 없이 무료로 받을 수 있어요. 로그인하면 마이페이지 ‘풀이 기록’에 남아 언제든 다시 보고 PDF로 저장할 수 있어요.'}</p>
        </section>
      </article>

      <div className={`srep-sticky${payVisible ? ' is-hidden' : ''}`}>
        <button type="button" onClick={() => toPay()}>
          {cta}
        </button>
      </div>
    </div>
  );
}
