// 월하 아씨 결혼운 맛보기 (2026-12-03 사용자 지시: 사주 궁합·신년운세와 같은 방식)
// 장마다 '제N장 · 풀이 목록 · 월하 아씨 한마디' + 계산 그림(배우자 자리 프로필·앞으로 10년·앞으로 12달),
// 풀이 책 네 장은 잠긴 장(LockCard)으로 → 끝은 사주 요약 → PDF 모자이크 → 풀이 책 미리 보기 → 읽고 나면 → 결제 영역.
// 맛보기 글은 모두 고정 대본 + 계산값(src/lib/stories/wolha.js, 풀이 비용 0원). 결제 뒤에는 예전처럼 /result?v=book&t=marriage 풀이 책.
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { portraitSrc, productArtSrc } from '../lib/dosas.js';
import { storyFacts } from '../lib/storyScripts.js';
import { BOOK_PART_IDS, topicById } from '../lib/topics.js';
import { PRODUCTS } from '../lib/products.js';
import { trackEvent } from '../lib/analytics.js';
import { myName, nameDeep } from '../lib/callName.js';
import PayButton from './PayButton.jsx';
import StoryAnalyze, { analyzedKey, wasAnalyzed } from './StoryAnalyze.jsx';
import { Blur, Glance } from './StoryReport.jsx';
import { ChapterCard, LockCard, SummaryBox, PayPackage, BookTeaser, BookPreview } from './LifeVisuals.jsx';
import { SpouseSeat, MarriageYears, MarriageMonths } from './MarriageVisuals.jsx';

const ITEM = 'marriage';
const subsOf = (id) => (topicById(id)?.format.match(/^### .*/gm) || []).map((x) => x.replace(/^###\s*/, ''));

export default function MarriageStory({ st, dosa, chart, input }) {
  const navigate = useNavigate();
  const { auth, openLogin } = useOutletContext() || {};
  const member = auth?.ready ? !!auth.user : null;
  const f = storyFacts(chart);
  const name = myName();
  const who = name ? `${name}님` : '당신';
  const rep = nameDeep(st.report(f), name);
  const won = PRODUCTS[ITEM].won;
  const inp = chart.input;
  const bookUrl = `/result?v=book&t=${ITEM}`;
  const cta = st.cta || `${st.book.title} 받기`;
  const aKey = analyzedKey(ITEM, inp);
  const [reading, setReading] = useState(() => !wasAnalyzed(aKey));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [reading]);

  const toPay = (from = 'lock') => {
    trackEvent('story_book', { item: ITEM, from });
    document.getElementById('srep-pay')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const hideTo = () => toPay('blur');
  const style = { '--ring': dosa.tone[0], '--ring-deep': dosa.tone[1] };

  if (reading)
    return (
      <div className="srep" style={style}>
        <StoryAnalyze item={ITEM} f={f} dosa={dosa} storeKey={aKey} onDone={() => setReading(false)} />
      </div>
    );

  const [core, palace] = rep.stories;
  const bookIds = BOOK_PART_IDS[ITEM] || [];
  const bookCh = rep.chapters.map((c, i) => ({ ...c, title: c.h.replace(/^\d+장\.?\s*/, ''), subs: subsOf(bookIds[i]) }));
  // 맛보기 다섯 장 (고정 대본) — 제목·풀이 목록·한마디
  const FREE = [
    { title: '여덟 글자로 본 나의 결혼', items: ['태어난 날의 기운', '결혼에서 빛나는 점', '나도 모르게 생기는 습관', '배우자 자리와 인연의 별'], say: '먼저 당신이 어떤 사람인지부터 봐요. 집은 사람을 닮으니까요.' },
    { title: core.h, items: core.steps.map((x) => x.h), say: '가장 많은 기운이 결혼에서 어떻게 드러나는지, 장면으로 짚어 드릴게요.' },
    { title: palace.h, items: ['마음이 머무는 자리', '이 자리와 잘 맞는 사람', '스스로에게 물어볼 질문'], say: '배우자 자리에 어떤 기운이 앉아 있는지 보면, 편한 사람이 보여요.' },
    { title: rep.warning.h, items: ['이 기운이 결혼에서 만드는 장면', '굳어지기 전에 할 일'], say: '듣기 좋은 말만 하면 실이 엉켜요. 약한 곳도 그대로 말할게요.' },
    { title: '결혼 이야기가 움직이는 때', items: [rep.year.h, '앞으로 10년 결혼 흐름', '앞으로 열두 달의 흐름'], say: '때를 알면 서두르지도, 놓치지도 않아요.' },
  ];

  return (
    <div className="srep nm-rep" style={style}>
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
          {name && `${name}님 · `}
          {inp.year}년생 · {inp.gender === 'female' ? '여성' : '남성'} · {f.stem.image} 같은 사람 · {st.head}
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

        {/* 제1장 — 여덟 글자로 본 나의 결혼 */}
        <section className="srep-sec lfv-sec">
          <ChapterCard no={1} {...FREE[0]} dosa="wolha" />
          <div className="lfv-text">
            {rep.base.ps.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <SpouseSeat chart={chart} f={f} open={false} />
        </section>
        <Glance chart={chart} f={f} />

        {/* 제2장 — 가장 많은 기운 */}
        <section className="srep-sec lfv-sec srep-story">
          <ChapterCard no={2} {...FREE[1]} dosa="wolha" />
          {core.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <ol className="srep-steps">
            {core.steps.map((x) => (
              <li key={x.h}>
                <h3>{x.h}</h3>
                {x.ps.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </li>
            ))}
          </ol>
        </section>

        {/* 제3장 — 배우자 자리 */}
        <section className="srep-sec lfv-sec srep-story">
          <ChapterCard no={3} {...FREE[2]} dosa="wolha" />
          {palace.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {palace.q && (
            <p className="srep-ask">
              스스로에게 물어보세요.
              <strong>“{palace.q}”</strong>
            </p>
          )}
        </section>

        {/* 제4장 — 조심할 것 */}
        <section className="srep-sec lfv-sec srep-story srep-warn">
          <ChapterCard no={4} {...FREE[3]} dosa="wolha" />
          {rep.warning.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Blur toPay={hideTo}>{rep.warning.hidden}</Blur>
        </section>

        {/* 제5장 — 때 */}
        <section className="srep-sec lfv-sec">
          <ChapterCard no={5} {...FREE[4]} dosa="wolha" />
          {rep.year.ps.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <MarriageYears chart={chart} open={false} onOpen={() => toPay('years')} />
          <MarriageMonths f={f} open={false} onOpen={() => toPay('months')} />
        </section>

        {/* 풀이 책 네 장 — 잠긴 장 */}
        {bookCh.map((c, i) => (
          <section key={c.h} className="srep-sec lfv-sec">
            <ChapterCard no={i + 1} label={`풀이 책 ${i + 1}장`} title={c.title} items={c.subs.length ? c.subs : c.ps} say={c.ps[0]} dosa="wolha" />
            <div className="lfv-peek">
              <p className="srep-blur" aria-hidden="true">
                {c.hidden} {who}의 여덟 글자에 맞춰 월하 아씨가 장면처럼 이어서 풀어 드려요.
              </p>
              <LockCard hooks={c.subs.slice(0, 3)} label={`${c.title} 펼쳐 보기`} onOpen={() => toPay('lock')} />
            </div>
          </section>
        ))}

        {/* 끝 — 연애·재회와 같은 순서: 요약 → PDF 모자이크 → 풀이 책 미리 보기 → 읽고 나면 → 결제 영역 */}
        <SummaryBox title={`${who}의 결혼운 요약`} groups={rep.summary} open={false} />
        <BookTeaser item={ITEM} dosa={dosa} art={productArtSrc(ITEM)} title={st.book.title} chapters={bookCh.map((c) => c.title)} who={who} />
        <BookPreview
          title={st.book.title}
          chapters={bookCh.map((c, i) => ({ h: c.h, line: c.ps[0], hidden: c.hidden, more: `이 장 전체 약 1,800자 · 소제목 ${c.subs.length || 4}개` }))}
          after={rep.after}
        />
        <PayPackage
          dosa={dosa}
          eyebrow={won > 0 ? '결혼운 전체 풀이' : '결혼운 전체 풀이 · 지금은 무료'}
          title={`${dosa.name}의 ${st.book.title}`}
          lead={`여기까지는 계산한 글자들로 읽은 맛보기예요. 풀이 책에서는 ${dosa.name}가 여덟 글자 전체와 10년·올해의 흐름을 함께 놓고, 아래 장들을 ${who}의 사주에 맞춰 처음부터 새로 써 드려요.`}
          chapters={bookCh.map((c) => c.title)}
          perChar={1750}
          won={won}
          cta={cta}
          member={member}
          button={
            <PayButton
              order={{ kind: 'product', item: ITEM, input, returnTo: bookUrl }}
              won={won}
              label={cta}
              member={member}
              openLogin={openLogin}
              loginReason={`로그인하면 ${st.book.title}를 무료로 받아 마이페이지에 보관할 수 있어요.`}
              onOwned={() => navigate(bookUrl)}
              onBefore={() => trackEvent('story_book', { item: ITEM, from: 'pay' })}
              className="srep-paybtn"
            />
          }
          note={won > 0 ? '한 번 결제하면 같은 사람의 풀이 책은 다시 볼 때 결제가 들지 않고, 마이페이지 ‘풀이 기록’에 남아요.' : '지금은 결제 없이 무료로 받을 수 있어요. 로그인하면 마이페이지 ‘풀이 기록’에 남아 언제든 다시 보고 PDF로 저장할 수 있어요.'}
        />
      </article>
    </div>
  );
}
