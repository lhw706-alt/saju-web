// 관리자 '사주 본 기록' 탭 (2026-12-10 사용자 지시 — 결제를 안 했어도 회원·비회원 모두 풀이를 봤는지)
// 서버 /api/admin/views — 풀이 글을 끝까지 받은 때(AI 풀이)·이야기 맛보기가 펼쳐진 때만 남음. 같은 풀이를 이 기기에 기억해 둔 걸 다시 열면 새로 남지 않음.
// 방문자 = 로그인 안 한 사람(IP·브라우저 해시 8자로만 구분 — 같은 사람도 기기·와이파이가 바뀌면 다르게 보일 수 있음)
import { useEffect, useMemo, useState } from 'react';
import { CONTENTS } from '../lib/contents.js';
import Select from './Select.jsx';

const ALIAS = { newyearMonth: 'newyear', tarot1: 'tarot', tarot3: 'tarot', overall: 'life', namematch: 'namematch' };
const EXTRA = { tti: '띠별 운세', namematch: '이름 궁합', tarot1: '타로 한 장', tarot3: '타로 세 장' };
const titleOf = (v) => {
  const id = v.item || v.topic;
  if (EXTRA[id]) return EXTRA[id];
  const c = CONTENTS.find((x) => x.id === (ALIAS[id] || id)) || CONTENTS.find((x) => x.topic === v.topic);
  if (c) return c.title;
  if (/^life\d/.test(v.topic)) return '평생 사주';
  if (/^match\d/.test(v.topic)) return '사주 궁합';
  return id || '-';
};
const kindOf = (v) => (v.via === 'story' ? '맛보기' : v.paid ? '결제 풀이' : v.item ? '맛보기' : '무료');
const whoText = (v) => (v.who === 'member' ? v.name || '회원' : v.who === 'buyer' ? `비회원 결제 · ${v.vid}` : `방문자 · ${v.vid}`);
const personKey = (v) => (v.uid ? `u:${v.uid}` : `v:${v.vid}`);
const timeText = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function AdminViews({ pw }) {
  const [days, setDays] = useState('7');
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState('');
  const [who, setWho] = useState('');
  const [kind, setKind] = useState('');
  const [person, setPerson] = useState('');

  useEffect(() => {
    let live = true;
    setList(null);
    setMsg('');
    fetch('/api/admin/views', { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify({ days: Number(days) }) })
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }))
      .then(({ ok, d }) => {
        if (!live) return;
        if (!ok) return setMsg(d.error || '기록을 불러오지 못했어요.');
        setList(d.views || []);
      })
      .catch(() => live && setMsg('기록을 불러오지 못했어요.'));
    return () => {
      live = false;
    };
  }, [days, pw]);

  // 한 풀이가 여러 장(평생 사주 1~4부·책 장 등)으로 와서 여러 줄이 남으면, 같은 사람·같은 풀이·같은 구분이 30분 안이면 한 줄로 (장 수 표시)
  const merged = useMemo(() => {
    const out = [];
    for (const v of list || []) {
      const last = out[out.length - 1];
      if (last && personKey(last) === personKey(v) && titleOf(last) === titleOf(v) && kindOf(last) === kindOf(v) && Math.abs(Date.parse(last.at) - Date.parse(v.at)) < 30 * 60e3) last.n += 1;
      else out.push({ ...v, n: 1 });
    }
    return out;
  }, [list]);
  const shown = useMemo(() => merged.filter((v) => (!who || (who === 'guest' ? v.who !== 'member' : v.who === who)) && (!kind || kindOf(v) === kind) && (!person || personKey(v) === person)), [merged, who, kind, person]);
  const sum = useMemo(() => {
    const all = merged;
    const people = (f) => new Set(all.filter(f).map(personKey)).size;
    return {
      total: all.length,
      members: people((v) => v.who === 'member'),
      guests: people((v) => v.who !== 'member'),
      paid: all.filter((v) => v.paid).length,
    };
  }, [merged]);

  return (
    <section className="admin-orders admin-views">
      <div className="admin-orders-filter">
        <Select value={days} onChange={setDays} ariaLabel="기간" options={[{ value: '1', label: '오늘' }, { value: '7', label: '7일' }, { value: '30', label: '30일' }, { value: '90', label: '90일' }]} />
        <Select value={who} onChange={setWho} ariaLabel="누가" options={[{ value: '', label: '모두' }, { value: 'member', label: '회원' }, { value: 'guest', label: '비회원' }]} />
        <Select value={kind} onChange={setKind} ariaLabel="풀이 구분" options={[{ value: '', label: '모든 풀이' }, { value: '맛보기', label: '맛보기' }, { value: '무료', label: '무료 풀이' }, { value: '결제 풀이', label: '결제 풀이' }]} />
        {person && (
          <button type="button" className="admin-views-clear" onClick={() => setPerson('')}>
            이 사람만 보기 풀기 ✕
          </button>
        )}
      </div>
      {list && (
        <dl className="admin-views-sum">
          <div><dt>본 풀이</dt><dd>{sum.total.toLocaleString()}건</dd></div>
          <div><dt>본 회원</dt><dd>{sum.members.toLocaleString()}명</dd></div>
          <div><dt>본 비회원</dt><dd>{sum.guests.toLocaleString()}명</dd></div>
          <div><dt>결제 풀이</dt><dd>{sum.paid.toLocaleString()}건</dd></div>
        </dl>
      )}
      <p className="hint">풀이 글을 끝까지 받았거나 이야기 맛보기가 펼쳐졌을 때 남아요. 같은 기기에 기억해 둔 풀이를 다시 열면 새로 남지 않아요. 비회원은 IP·브라우저로만 구분해서 같은 사람도 다르게 보일 수 있어요. 이름(사람)을 누르면 그 사람 기록만 보여요.</p>
      {msg && <p className="hint admin-views-err">{msg}</p>}
      {!list && !msg && <p className="hint">불러오는 중…</p>}
      {list && !shown.length && <p className="hint">기록이 없어요.</p>}
      {shown.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>시간</th><th>누가</th><th>풀이</th><th>구분</th></tr>
            </thead>
            <tbody>
              {shown.map((v, i) => (
                <tr key={`${v.at}-${i}`}>
                  <td>{timeText(v.at)}</td>
                  <td>
                    <button type="button" className={`admin-views-who is-${v.who}`} onClick={() => setPerson(personKey(v))}>
                      {whoText(v)}
                    </button>
                  </td>
                  <td>{titleOf(v)}{v.n > 1 && <span className="admin-views-n"> · {v.n}장</span>}</td>
                  <td><span className={`admin-deliv ${v.paid ? 'is-ok' : 'is-off'}`}>{kindOf(v)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
