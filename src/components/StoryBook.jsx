// 풀이 책 (2026-12-02 사용자 결정: 이야기 맛보기 뒤 전체 풀이는 결제 — 휴대폰 화면으로 보고 PDF 책으로도 저장)
// 결제 확인은 Result 의 PaidGate, 여기선 책 표지 + 맛보기에서 가려 둔 계산값 + 네 장(topics.js BOOK_PARTS, 동시에 받음) + 'PDF로 저장'.
// 장마다 한 번 받은 글은 이 브라우저·계정에 기억(history.js) — 다시 열어도 새로 부르지 않음. 인쇄할 때는 .sbook 만(styles.css @media print).
import { useEffect, useState } from 'react';
import { dosaById, productArtSrc, portraitSrc } from '../lib/dosas.js';
import { STORIES_BY_ITEM, storyFacts } from '../lib/storyScripts.js';
import { BOOK_PART_IDS } from '../lib/topics.js';
import { ELEMENT_KO } from '../lib/saju.js';
import { localParts, rememberPart, serverParts } from '../lib/history.js';
import Markdown from './Markdown.jsx';
import { Link, useLocation } from 'react-router-dom';
import { trackEvent } from '../lib/analytics.js';
import { streamReading } from '../lib/stream.js';
import { sendKakao } from '../lib/share.js';
import { myName, nameDeep, withName } from '../lib/callName.js';
import { showAlert } from './ConfirmHost.jsx';
import ReviewForm from './ReviewForm.jsx';
import AskMore from './AskMore.jsx';
import { DomainCharts } from './DomainStory.jsx';
import { askNote } from '../lib/asks.js';

// PDF 책 색감 (2026-12-03 사용자 지시 — 도사마다 그 색으로 몰입되게): 도사 tone [진한 색, 어두운 색, 빛] 을 CSS 변수로.
// 표지 = 어두운 색 한 장 + 풀이 그림, 본문 = 빛을 아주 옅게 섞은 종이 + 도사 색 제목. 인쇄할 때만(styles.css '풀이 책 PDF').
export function useBookTheme(d) {
  const [a, b, c] = d?.tone || ['#3a3530', '#14110e', '#f3e6cf'];
  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty('--bk-paper', `color-mix(in srgb, ${c} 14%, #fffdf9)`);
    return () => r.removeProperty('--bk-paper');
  }, [c]);
  return { '--bk-a': a, '--bk-b': b, '--bk-c': c };
}
export function BookCoverArt({ item, d }) {
  const src = productArtSrc(item) || portraitSrc(d);
  return src ? <img className="sbook-cover-art print-only" src={src} alt="" /> : null;
}
export const chapterTitle = (p) => String(p || '').replace(/^\d장\.\s*/, '');

// 책 아래 버튼: PDF 저장 · 카카오톡으로 보내기(내게 보내기 등 — 링크는 마이페이지 책) · 마이페이지에서 보기
export function BookActions({ item, link, member }) {
  const loc = useLocation();
  const st = STORIES_BY_ITEM[item];
  const onMy = loc.pathname.startsWith('/my/book');
  const save = () => {
    trackEvent('book_pdf', { item });
    window.print();
  };
  const kakao = async () => {
    trackEvent('book_kakao', { item });
    try {
      await sendKakao({ title: `${st.book.title}이 나왔어요`, description: '사주천문 마이페이지에서 언제든 다시 보고 PDF로 저장할 수 있어요.', path: link, button: '풀이 책 보기' });
    } catch {
      showAlert({ title: '카카오톡 보내기는 준비 중이에요', message: '마이페이지 › 풀이 기록에서 언제든 다시 볼 수 있어요.' });
    }
  };
  return (
    <div className="sbook-actions no-print">
      <button type="button" className="btn-primary" onClick={save}>
        PDF 책으로 저장하기
      </button>
      {member !== false && (
      <div className={`sbook-pair${onMy ? ' is-one' : ''}`}>
        <button type="button" className="sbook-kakao" onClick={kakao}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4C6.9 4 3 7.2 3 11.1c0 2.5 1.6 4.7 4.1 6l-.9 3.3c-.1.3.3.6.6.4l3.9-2.6c.4 0 .9.1 1.3.1 5.1 0 9-3.2 9-7.2S17.1 4 12 4z" fill="currentColor" />
          </svg>
          카카오톡 보내기
        </button>
        {!onMy && (
          <Link to={link} className="sbook-my">
            마이페이지에서 보기
            <span aria-hidden="true">›</span>
          </Link>
        )}
      </div>
      )}
      <p>{onMy ? '' : '모든 장이 나온 뒤 '}저장 창에서 ‘PDF로 저장’을 골라 주세요. {member === false ? '비회원 결제 풀이는 이 브라우저에서 결제일부터 30일 동안 다시 볼 수 있으니 PDF로 꼭 저장해 두세요.' : '이 책은 마이페이지 › 풀이 기록에 남아요.'}</p>
      <ReviewForm item={item} />
    </div>
  );
}


// 장 하나: 기억한 글 → 없으면 서버에서 받아 흘려 보여 줌
function Chapter({ id, input, member, n, title }) {
  const [st, setSt] = useState({ text: '', status: 'loading', error: null });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    let alive = true;
    const set = (p) => alive && setSt((s) => ({ ...s, ...p }));
    (async () => {
      set({ text: '', status: 'loading', error: null });
      let memo = localParts(input, id)[id];
      if (!memo && member) {
        memo = (await serverParts(input, id))[id];
        if (memo) rememberPart(input, id, id, memo);
      }
      if (memo) return set({ text: memo, status: 'done' });
      try {
        // 2026-12-04: 책 장은 백그라운드 작업(stream.js runJob)으로 끝까지 쓴 뒤 한 번에 받음 — 그동안 'N장을 쓰고 있어요'
        const r = await streamReading({ input, topic: id, signal: ctrl.signal });
        if (r.error && !r.text) return alive && set({ status: 'error', error: r.error || '이 장을 불러오지 못했어요.' });
        set({ text: r.text, status: r.end && r.end !== 'refusal' ? 'cut' : 'done' });
        if (!r.end) rememberPart(input, id, id, r.text, { member });
      } catch (e) {
        if (e.name !== 'AbortError') set({ status: 'error', error: '네트워크 연결을 확인하고 다시 시도해 주세요.' });
      }
    })();
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [id, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="sbook-ch">
      {title && <ChapterHead n={n} title={title} />}
      {st.status === 'loading' && !st.text && (
        <div className="loading">
          <span className="moon-spin" aria-hidden="true" />
          {n}장을 쓰고 있어요…
        </div>
      )}
      {st.text && <Markdown text={withName(st.text)} />}
      {st.status === 'loading' && st.text && <span className="cursor" aria-hidden="true" />}
      {(st.status === 'error' || st.status === 'cut') && (
        <div className="notice no-print">
          <p>{st.error || '이 장이 중간에 끊겼어요.'}</p>
          <button type="button" className="btn-ghost" onClick={() => setRetry((x) => x + 1)}>
            이 장 다시 받기
          </button>
        </div>
      )}
    </section>
  );
}

export function ChapterHead({ n, title }) {
  return (
    <header className="sbook-ch-head print-only">
      <span>제{n}장</span>
      <strong>{chapterTitle(title)}</strong>
    </header>
  );
}

export default function StoryBook({ item, chart, input, member }) {
  const st = STORIES_BY_ITEM[item];
  const d = dosaById(st.dosa);
  // 추가 질문·적은 고민(input.ask)은 계산 결과(chart.input)에 없어서 받은 입력에서 붙임 — 책의 장 요청에도 고민이 실리게 (2026-12-06)
  const inp = input?.ask ? { ...chart.input, ask: input.ask } : chart.input;
  const dm = chart.dayMaster;
  const name = myName();
  const locked = st.report ? nameDeep(st.report(storyFacts(chart)).locked, name) : []; // 맛보기에서 흐리게 가려 둔 계산값 — 책에선 그대로
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  const theme = useBookTheme(d);
  return (
    <article className="sbook" style={theme}>
      <header className="sbook-cover">
        <BookCoverArt item={item} d={d} />
        <p className="sbook-by">
          {d.name} <span>{d.hanja}</span>
        </p>
        <h1>{st.book.title}</h1>
        <p className="sbook-who">
          {name && `${name}님 · `}{inp.year}년생 · {inp.gender === 'female' ? '여성' : '남성'} · {dm.ko}{ELEMENT_KO[dm.element]} 일간
        </p>
        <p className="sbook-date">{today} · 사주천문</p>
      </header>
      <ol className="sbook-toc">
        <li>맛보기에서 가려 둔 이야기</li>
        <li>한눈에 보는 계산 그림</li>
        {st.book.points.map((p) => (
          <li key={p}>{chapterTitle(p)}</li>
        ))}
      </ol>
      {locked.length > 0 && (
        <section className="sbook-open">
          <h2>맛보기에서 가려 둔 이야기</h2>
          <dl>
            {locked.map((x) => (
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
      {askNote(inp.ask) && (
        <section className="sbook-note">
          <p className="sbook-note-h">적어 주신 고민 — 이 책은 이 고민을 중심에 두고 풀었어요</p>
          <blockquote>{askNote(inp.ask)}</blockquote>
        </section>
      )}
      <DomainCharts item={item} st={st} chart={chart} />
      {(BOOK_PART_IDS[item] || []).map((id, i) => (
        <Chapter key={id} id={id} n={i + 1} title={st.book.points[i]} input={inp} member={member} />
      ))}
      <AskMore paid={item} dosaId={st.dosa} input={inp} />
      <BookActions item={item} link={`/my/book/${item}`} member={member} />
    </article>
  );
}
