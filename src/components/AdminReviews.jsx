// 관리자 '후기' 탭 (2026-12-02) — 회원 후기 목록, 부적절한 후기 숨기기·다시 보이기
import { useEffect, useState } from 'react';
import { STORIES_BY_ITEM } from '../lib/storyScripts.js';
import { agoText } from '../lib/review.js';

export default function AdminReviews({ pw }) {
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState('');
  const post = async (body = {}) => {
    const r = await fetch('/api/admin/reviews', { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) return setMsg(d.error || '불러오지 못했어요.');
    setMsg('');
    setList(d.reviews || []);
  };
  useEffect(() => {
    post();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!list) return <p className="hint">{msg || '불러오는 중…'}</p>;
  if (!list.length) return <p className="hint">아직 후기가 없어요. 공개 후기가 3개 이상 모이면 메인에 보여요.</p>;
  return (
    <div className="admin-reviews">
      {msg && <p className="hint">{msg}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>남긴 때</th>
            <th>풀이</th>
            <th>별점</th>
            <th>후기</th>
            <th>닉네임</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id} style={r.hidden ? { opacity: 0.5 } : undefined}>
              <td>{agoText(r.createdAt)}</td>
              <td>{STORIES_BY_ITEM[r.item]?.title || r.item}</td>
              <td>{'★'.repeat(r.stars)}</td>
              <td>{r.text}</td>
              <td>{r.fullNick}</td>
              <td>
                <button type="button" className="btn-ghost" onClick={() => post({ id: r.id, hidden: !r.hidden })}>
                  {r.hidden ? '다시 보이기' : '숨기기'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
