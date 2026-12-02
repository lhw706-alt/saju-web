// 이름 궁합 입력 — 홍선 도령 대화 창 안에서 바로 (2026-12-03 사용자 지시: 페이지를 넘기지 않고 대화에서 이어지게)
// 이름은 서버에 저장하지 않음(NameMatch 와 같음). 다 적으면 onSubmit({ me, partner, relation })
import { useState } from 'react';
import { RELATIONS, nameOk, cleanName } from '../lib/nameSound.js';

export default function NameAskForm({ onSubmit }) {
  const [me, setMe] = useState('');
  const [partner, setPartner] = useState('');
  const [relation, setRelation] = useState('');
  const ok = nameOk(me) && nameOk(partner) && !!relation;
  return (
    <form
      className="steps card name-ask"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onSubmit({ me: cleanName(me), partner: cleanName(partner), relation });
      }}
      noValidate
    >
      <div className="steps-head">
        <p className="steps-count">두 사람의 이름을 한글로 적어 주세요</p>
      </div>
      <h2 className="step-q">나의 이름</h2>
      <input className="step-name-in" type="text" value={me} maxLength={10} autoComplete="off" placeholder="김서연" aria-label="나의 이름" aria-invalid={!!me && !nameOk(me)} onChange={(e) => setMe(e.target.value)} />
      {me && !nameOk(me) && <p className="nm-err">한글 2~5글자로 적어 주세요.</p>}
      <h2 className="step-q">상대 이름</h2>
      <input className="step-name-in" type="text" value={partner} maxLength={10} autoComplete="off" placeholder="이도윤" aria-label="상대 이름" aria-invalid={!!partner && !nameOk(partner)} onChange={(e) => setPartner(e.target.value)} />
      {partner && !nameOk(partner) && <p className="nm-err">한글 2~5글자로 적어 주세요.</p>}
      <h2 className="step-q">두 사람은 어떤 사이인가요?</h2>
      <div className="step-choices ask-choices" role="radiogroup" aria-label="두 사람의 관계">
        {RELATIONS.map((r) => (
          <button key={r.id} type="button" role="radio" aria-checked={relation === r.id} className={`step-choice${relation === r.id ? ' on' : ''}`} onClick={() => setRelation(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <p className="name-ask-note">이름은 궁합 풀이에만 쓰고 서버에 저장하지 않아요.</p>
      <div className="steps-nav">
        <button type="submit" className="btn-primary" disabled={!ok}>
          이름 궁합 보기
        </button>
      </div>
    </form>
  );
}
