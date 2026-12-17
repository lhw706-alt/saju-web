// 더 묻고 싶은 고민 (2026-12-03 사용자 지시: 평생 사주·신년운세 등 유료 풀이 마지막에 주관식으로 고민을 더 적는 칸,
// 그 글에 실제로 잘 맞는 답이 나오게). 서버 topic qa-<상품>(topics.js QA_TOPICS) — 그 사람 원국 + 적은 고민으로 답.
// 고민 글은 서버에 저장하지 않음. 받은 답은 이 탭(sessionStorage)에만 잠시 둠. 한 화면에서 3번까지.
import { useEffect, useMemo, useState } from 'react';
import { dosaById } from '../lib/dosas.js';
import { streamReading } from '../lib/stream.js';
import { trackEvent } from '../lib/analytics.js';
import Markdown from './Markdown.jsx';
import Writing from './Writing.jsx';
import DosaFace from './DosaFace.jsx';

const MAX_Q = 3;
const MAX_LEN = 300;
const EXAMPLES = {
  life: ['지금 하는 일을 계속해도 될지, 바꿔야 할지 고민이에요.', '돈이 모이지 않아요. 무엇부터 바꿔야 할까요?', '결혼은 언제쯤 생각하면 좋을까요?'],
  newyearMonth: ['내년에 이직해도 괜찮을까요?', '내년에 시험 준비를 시작해도 될까요?', '내년에는 연애를 시작할 수 있을까요?'],
  match: ['이 사람과 결혼까지 생각해도 될까요?', '자꾸 같은 일로 다투는 이유가 뭘까요?', '연락 문제로 서운할 때가 많아요.'],
  love: ['좋아하는 사람이 있는데 먼저 다가가도 될까요?', '연애가 늘 비슷하게 끝나는 이유가 궁금해요.'],
  reunion: ['헤어진 지 석 달 됐는데 먼저 연락해도 될까요?', '이 관계를 놓아줘야 할지 모르겠어요.'],
  marriage: ['지금 만나는 사람과 결혼해도 될까요?', '결혼을 서두르는 게 맞을까요?'],
  remarry: ['다시 누군가를 만나도 괜찮을까요?', '아이가 있는데 새 출발을 해도 될까요?'],
  child: ['아이와 자꾸 부딪혀요. 어떻게 대하면 좋을까요?', '아이 진로를 어떻게 도와주면 좋을까요?'],
  family: ['부모님과 자주 다퉈요. 어떻게 지내면 좋을까요?', '형제와 멀어졌는데 다시 가까워질 수 있을까요?'],
  money: ['부업을 시작해도 될까요?', '돈이 새는 곳을 어떻게 막을 수 있을까요?'],
  career: ['지금 회사를 그만두고 이직해도 될까요?', '창업과 직장 중 어느 쪽이 맞을까요?'],
  health: ['요즘 쉽게 지쳐요. 생활을 어떻게 바꾸면 좋을까요?', '잠이 부족한데 리듬을 어떻게 잡을까요?'],
  spirit: ['사람들 앞에서 왜 자꾸 나를 숨기게 될까요?', '혼자 있는 시간이 너무 길어져요.'],
  year: ['올해 꼭 해야 할 한 가지가 뭘까요?', '올해 이사를 해도 될까요?'],
  month: ['이번 달 중요한 면접이 있어요. 어떻게 준비할까요?', '이번 달에 큰 결정을 해도 될까요?'],
};

// 받침 있으면 이, 없으면 가 (청명 선생이 · 천둥도사가)
const iga = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '이' : '가'; };
const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

// paid: 상품 키(life·match·newyearMonth·love·marriage…), dosaId: 답하는 도사
export default function AskMore({ paid, dosaId, input, partner = null, who = '당신' }) {
  const d = dosaById(dosaId) || dosaById('cheondung');
  const key = useMemo(() => `saju:qa:${paid}:${hash(JSON.stringify([input?.year, input?.month, input?.day, input?.hour, input?.minute, input?.gender, partner?.year, partner?.month, partner?.day]))}`, [paid, input, partner]);
  const [list, setList] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) || '[]');
    } catch {
      return [];
    }
  });
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(list.slice(-MAX_Q)));
    } catch { /* 저장 공간 없음 */ }
  }, [key, list]);

  const left = MAX_Q - list.length;
  const ask = async () => {
    const text = q.trim();
    if (text.length < 5) return setErr('고민을 5자 이상 적어 주세요.');
    setErr('');
    setBusy(true);
    trackEvent('qa_ask', { item: paid });
    const r = await streamReading({ input, partner, topic: `qa-${paid}`, question: text });
    setBusy(false);
    if (r.error || !r.text.trim()) return setErr(r.error || '답을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.');
    setList((l) => [...l, { q: text, a: r.text }]);
    setQ('');
    trackEvent('qa_done', { item: paid, end: r.end || 'ok' });
  };

  return (
    <section className="srep-sec askmore no-print" style={{ '--ring': d.tone?.[0] }}>
      <div className="askmore-head">
        <DosaFace id={d.id} size="sm" busy={busy} />
        <div>
          <p className="askmore-eyebrow">더 묻고 싶은 고민</p>
          <h2>{d.name}에게 직접 물어보세요</h2>
        </div>
      </div>
      <p className="askmore-lead">풀이를 읽고도 남은 고민이 있다면 상황을 적어 주세요. {who}의 여덟 글자로 그 고민 하나에 답해 드려요.</p>

      {list.map((x, i) => (
        <div key={i} className="askmore-qa">
          <p className="askmore-q">
            <span>Q.</span> {x.q}
          </p>
          <div className="askmore-a">
            <Markdown text={x.a} terms={false} />
          </div>
        </div>
      ))}

      {left > 0 ? (
        <div className="askmore-form">
          {!list.length && !q && (
            <ul className="askmore-ex">
              {(EXAMPLES[paid] || EXAMPLES.life).map((e) => (
                <li key={e}>
                  <button type="button" onClick={() => setQ(e)} disabled={busy}>
                    {e}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="visually-hidden" htmlFor={`askmore-${paid}`}>
            고민 적기
          </label>
          <textarea
            id={`askmore-${paid}`}
            value={q}
            maxLength={MAX_LEN}
            rows={4}
            disabled={busy}
            placeholder="예) 3년 다닌 회사를 그만두고 디자인 공부를 다시 시작할까 고민 중이에요. 지금 움직여도 될까요?"
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="askmore-meta">
            <span>이름·연락처는 적지 말아 주세요</span>
            <span>
              {q.length}/{MAX_LEN}
            </span>
          </div>
          {err && <p className="askmore-err" role="alert">{err}</p>}
          <button type="button" className="nm-rep-main askmore-go" onClick={ask} disabled={busy || q.trim().length < 5}>
            {busy ? '답을 기다리고 있어요' : list.length ? `한 번 더 물어보기 (${left}번 남음)` : `${d.name}에게 물어보기`}
          </button>
          {busy && <Writing text={`${d.name}${iga(d.name)} 답을 적고 있어요`} sub="여덟 글자와 적어 주신 상황을 함께 읽는 중이에요. 30초쯤 걸려요." lines={2} />}
        </div>
      ) : (
        <p className="askmore-done">이 풀이에서는 {MAX_Q}번까지 물어볼 수 있어요.</p>
      )}
    </section>
  );
}
