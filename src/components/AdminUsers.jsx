// 관리자 회원 관리 (2026-12-04 사용자 지시) — 검색·거르기·상세(/api/admin/user)·CSV 내려받기·강제 탈퇴(/api/admin/user-delete)
// 상세에도 생년월일·휴대폰 원문·비밀번호 해시는 없음(서버가 빼고 줌).
import { useMemo, useState } from 'react';
import { askConfirm, showAlert } from './ConfirmHost.jsx';
import { itemName, srcName, pageName } from './AdminDashboard.jsx';

const fmt = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const FILTERS = [
  ['all', '전체'],
  ['kakao', '카카오'],
  ['email', '이메일'],
  ['test', '테스트'],
  ['free', '무료 이용'],
  ['phone', '휴대폰 인증'],
  ['birth', '내 사주 등록'],
  ['recent', '7일 안 로그인'],
  ['search', '검색으로 가입'],
  ['share', '공유로 가입'],
];
const ST = { done: '결제 완료', refunded: '환불', mismatch: '확인 필요', fail: '실패', cancel: '취소' };

function csvOf(users) {
  const head = ['No', '이름', '가입 방법', '테스트', '회원번호', '가입', '마지막 로그인', '로그인 횟수', '휴대폰 인증', '내 사주 등록', '가입 경로', '가입한 화면'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = users.map((u) => [u.no, u.displayNick || '', ({ email: '이메일', apple: 'Apple' }[u.provider] || '카카오'), u.test ? 'Y' : '', u.id, fmt(u.joinedAt), fmt(u.lastLoginAt), u.loginCount || 0, u.phone ? 'Y' : '', u.birthSet ? 'Y' : '', u.joinSrc ? srcName(u.joinSrc) : '', u.joinFrom ? pageName(u.joinFrom) : '']);
  return '﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
}

export default function AdminUsers({ pw, users, onRemoved }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [open, setOpen] = useState(null); // 회원번호
  const [detail, setDetail] = useState({});
  const [busy, setBusy] = useState('');
  const [freeMap, setFreeMap] = useState({}); // 무료 이용 켜기·끄기 뒤 화면에 바로 (회원번호 → true/false)
  const isFree = (u) => (u.id in freeMap ? freeMap[u.id] : !!u.freePass);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    const week = Date.now() - 7 * 86400e3;
    return users.filter((u) => {
      if (f === 'kakao' && (u.provider === 'email' || u.provider === 'apple')) return false;
      if (f === 'email' && u.provider !== 'email') return false;
      if (f === 'test' && !u.test) return false;
      if (f === 'free' && !isFree(u)) return false;
      if (f === 'phone' && !u.phone) return false;
      if (f === 'birth' && !u.birthSet) return false;
      if (f === 'search' && !/^(naver|google|daum-kakao|bing)/.test(u.joinSrc || '')) return false;
      if (f === 'share' && !/^share|kakaotalk/.test(u.joinSrc || '')) return false;
      if (f === 'recent' && !(Date.parse(u.lastLoginAt) > week)) return false;
      if (!k) return true;
      return [u.displayNick, u.nick, u.email, u.id].some((x) => String(x || '').toLowerCase().includes(k));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, q, f, freeMap]);

  const toggle = async (u) => {
    if (open === u.id) return setOpen(null);
    setOpen(u.id);
    if (detail[u.id]) return;
    const r = await fetch('/api/admin/user', { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify({ userId: u.id }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setDetail((m) => ({ ...m, [u.id]: r?.ok ? d : { error: d?.error || '불러오지 못했어요.' } }));
  };

  const remove = async (u) => {
    const ok = await askConfirm({
      title: '이 회원을 탈퇴시킬까요?',
      message: `${u.displayNick || u.id} 님의 회원 기록과 풀이 기록·문의·후기·소원 등을 모두 지워요. 되돌릴 수 없어요.`,
      note: '결제 기록(주문)은 법에 따라 5년 보관돼요.',
      ok: '탈퇴시키기',
      cancel: '그만두기',
    });
    if (!ok) return;
    setBusy(u.id);
    const r = await fetch('/api/admin/user-delete', { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify({ userId: u.id }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setBusy('');
    if (!r?.ok) return showAlert({ title: '탈퇴시키지 못했어요', message: d?.error || '잠시 뒤 다시 시도해 주세요.' });
    setOpen(null);
    onRemoved?.(u.id);
    showAlert({ title: '탈퇴 처리했어요', message: `${u.displayNick || u.id} 님의 기록을 지웠어요. 그 브라우저도 다음에 들어올 때 로그아웃돼요.` });
  };

  // 무료 이용 (2026-12-05 사용자 지시): 켜면 이 회원은 결제 없이 모든 유료 풀이를 볼 수 있음
  const setFree = async (u, on) => {
    if (on) {
      const ok = await askConfirm({ title: '무료 이용을 켤까요?', message: `${u.displayNick || u.id} 님은 결제 없이 평생 사주·궁합·신년운세·풀이 책·타로를 모두 볼 수 있어요.`, note: '풀이를 볼 때마다 풀이 비용(API)은 그대로 나가요.', ok: '켜기', cancel: '그만두기' });
      if (!ok) return;
    }
    setBusy(u.id);
    const r = await fetch('/api/admin/free', { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify({ userId: u.id, on }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    setBusy('');
    if (!r?.ok) return showAlert({ title: '바꾸지 못했어요', message: d?.error || '잠시 뒤 다시 시도해 주세요.' });
    setFreeMap((m) => ({ ...m, [u.id]: !!d.freePass }));
    return undefined;
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([csvOf(list)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `회원목록-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="adu">
      <div className="adu-tools">
        <input className="contact-input" type="search" placeholder="이름 · 이메일 · 회원번호로 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="회원 찾기" />
        <button type="button" className="btn-ghost" onClick={download} disabled={!list.length}>
          CSV 내려받기
        </button>
      </div>
      <div className="adu-filters" role="tablist" aria-label="거르기">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={f === k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>
            {label}
          </button>
        ))}
      </div>
      <p className="hint">{list.length}명 · 줄을 누르면 그 회원의 풀이 기록·결제·문의 수가 펼쳐져요. CSV 에는 생년월일·휴대폰 번호가 들어가지 않아요.</p>
      {list.length === 0 ? (
        <p className="hint">맞는 회원이 없어요.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table adu-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>이름</th>
                <th>가입 방법</th>
                <th>카카오 이름 / 이메일</th>
                <th>가입</th>
                <th>가입 경로</th>
                <th>마지막 로그인</th>
                <th>로그인</th>
                <th>인증·등록</th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => {
                const d = detail[u.id];
                return [
                  <tr key={u.id} className={`adu-row${open === u.id ? ' is-open' : ''}`} onClick={() => toggle(u)} tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(u))} aria-expanded={open === u.id}>
                    <td className="num">{u.no}</td>
                    <td>{u.displayNick || '-'}</td>
                    <td>{({ email: '이메일', apple: 'Apple' }[u.provider] || '카카오')}{u.test ? ' · 테스트' : ''}{isFree(u) ? ' · 무료' : ''}</td>
                    <td>{(u.provider === 'email' ? u.email : u.nick) || '-'}</td>
                    <td>{fmt(u.joinedAt)}</td>
                    <td>{u.joinSrc ? srcName(u.joinSrc) : '-'}</td>
                    <td>{fmt(u.lastLoginAt)}</td>
                    <td className="num">{u.loginCount || 0}</td>
                    <td>{[u.phone && '휴대폰', u.birthSet && '내 사주'].filter(Boolean).join(' · ') || '-'}</td>
                  </tr>,
                  open === u.id && (
                    <tr key={`${u.id}-d`} className="adu-detail">
                      <td colSpan={9}>
                        {!d ? (
                          <p className="hint">불러오는 중이에요…</p>
                        ) : d.error ? (
                          <p className="form-error">{d.error}</p>
                        ) : (
                          <div className="adu-box">
                            <dl className="adu-facts">
                              <div><dt>회원번호</dt><dd className="mono">{u.id}</dd></div>
                              <div><dt>가입 경로</dt><dd>{u.joinSrc ? srcName(u.joinSrc) : '기록 전 가입'}{u.joinFrom ? ` · ${pageName(u.joinFrom)}에서` : ''}</dd></div>
                              <div><dt>휴대폰</dt><dd>{d.user.phone || '없음'}</dd></div>
                              <div><dt>만 14세 확인</dt><dd>{d.user.age14At ? fmt(d.user.age14At) : '아직'}</dd></div>
                              <div><dt>풀이 기록</dt><dd>{d.counts.records}건</dd></div>
                              <div><dt>기억해 둔 풀이</dt><dd>{d.counts.history}건</dd></div>
                              <div><dt>결제</dt><dd>{d.counts.paid}건 / 주문 {d.counts.orders}건</dd></div>
                              <div><dt>문의</dt><dd>{d.counts.inquiries}건</dd></div>
                              <div><dt>후기</dt><dd>{d.counts.reviews}건</dd></div>
                            </dl>
                            {d.records.length > 0 && (
                              <>
                                <h4>풀이 기록</h4>
                                <ul className="adu-list">
                                  {d.records.slice(0, 20).map((r) => (
                                    <li key={r.id}>
                                      <b>{itemName(r.kind)}</b>
                                      <span>{r.who || ''}</span>
                                      <span>{r.parts ? `${r.parts}장` : ''}</span>
                                      <span className="inq-meta">{fmt(r.at)}</span>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            )}
                            {d.orders.length > 0 && (
                              <>
                                <h4>주문</h4>
                                <ul className="adu-list">
                                  {d.orders.slice(0, 20).map((o) => (
                                    <li key={o.id}>
                                      <b>{o.goods || o.kind}</b>
                                      <span>{(o.won || 0).toLocaleString('ko-KR')}원</span>
                                      <span>{ST[o.status] || o.status}</span>
                                      <span className="inq-meta">{fmt(o.at)}</span>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            )}
                            <div className="adu-actions">
                              <button type="button" className="btn-ghost" disabled={busy === u.id} onClick={(e) => (e.stopPropagation(), setFree(u, !isFree(u)))}>
                                {isFree(u) ? '무료 이용 끄기' : '무료 이용 켜기'}
                              </button>
                              <button type="button" className="btn-ghost adu-danger" disabled={busy === u.id} onClick={(e) => (e.stopPropagation(), remove(u))}>
                                {busy === u.id ? '지우는 중…' : '강제 탈퇴'}
                              </button>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
