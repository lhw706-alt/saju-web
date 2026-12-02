// 풀이 책 (2026-12-02 사용자 결정: 이야기 맛보기 뒤 전체 풀이는 결제 — 휴대폰 화면으로 보고 PDF 책으로도 저장)
// 결제 확인은 Result 의 PaidGate, 여기선 책 표지 + 전체 풀이(Reading only) + 'PDF로 저장'(브라우저 인쇄 → PDF).
// 인쇄할 때는 .sbook 만 보이게(styles.css @media print).
import { dosaById } from '../lib/dosas.js';
import { STORIES_BY_ITEM, storyFacts } from '../lib/storyScripts.js';
import { ELEMENT_KO } from '../lib/saju.js';
import Reading from './Reading.jsx';
import { trackEvent } from '../lib/analytics.js';

export default function StoryBook({ item, chart, input, member, openLogin }) {
  const st = STORIES_BY_ITEM[item];
  const d = dosaById(st.dosa);
  const inp = chart.input;
  const dm = chart.dayMaster;
  const locked = st.report ? st.report(storyFacts(chart)).locked : []; // 맛보기에서 흐리게 가려 둔 계산값 — 책에선 그대로
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  const save = () => {
    trackEvent('book_pdf', { item });
    window.print();
  };
  return (
    <article className="sbook">
      <header className="sbook-cover">
        <p className="sbook-by">
          {d.name} <span>{d.hanja}</span>
        </p>
        <h1>{st.book.title}</h1>
        <p className="sbook-who">
          {inp.year}년생 · {inp.gender === 'female' ? '여성' : '남성'} · {dm.ko}{ELEMENT_KO[dm.element]} 일간
        </p>
        <p className="sbook-date">{today} · 사주천문</p>
      </header>
      <ol className="sbook-toc">
        {st.book.points.map((p) => (
          <li key={p}>{p}</li>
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
      <Reading input={inp} initialTopic={st.topic} member={member} openLogin={openLogin} only={st.topic} paidOk />
      <div className="sbook-actions no-print">
        <button type="button" className="btn-primary" onClick={save}>
          PDF 책으로 저장하기
        </button>
        <p>저장 창이 뜨면 ‘PDF로 저장’을 골라 주세요. 휴대폰은 공유 → 인쇄에서 PDF로 저장할 수 있어요. 이 풀이는 마이페이지 ‘풀이 기록’에도 남아요.</p>
      </div>
    </article>
  );
}
