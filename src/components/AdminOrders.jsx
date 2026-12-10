// 관리자 '주문' 탭 (2026-12-02 hanji-renewal — 예전 '금전' 탭(AdminWallet) 대신)
// 주문 목록은 /api/admin/orders {status?, days?}, 환불 표시는 /api/admin/orders/refund {orderId, won?}
// (실제 결제 취소는 스마트로 관리자 화면에서 직접 — 여기서는 산 상품을 거두고 주문에 환불 표시만 남김)
// 아래 '결제 휴대폰 직접 등록'은 솔라피 문자 승인 전 테스트용 (/api/admin/phone).
// Design Ref: docs/02-design/features/hanji-renewal.design.md §4 관리자 · §5.4 관리자
import { useEffect, useState } from 'react';
import { fmtWon, ORDER_STATUS } from '../lib/products.js';
import { askConfirm } from './ConfirmHost.jsx';
import Select from './Select.jsx';

const KIND = { product: '풀이', tarot: '타로', wish: '소원 정성', lantern: '큰 등불', charge: '예전 충전' };
const fmt = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const TEL_RE = /^01[016789][0-9]{7,8}$/;
// 풀이를 끝까지 받았는지 (2026-12-10 사용자 지시) — 서버 delivery {total, got, last, revoked}
const deliveryText = (d) => {
  if (!d) return null;
  if (d.revoked) return { cls: 'is-off', text: '상품 거둠' };
  if (d.got >= d.total) return { cls: 'is-ok', text: d.total > 1 ? `풀이 받음 ${d.got}/${d.total}` : '풀이 받음' };
  if (d.got > 0) return { cls: 'is-part', text: `일부만 받음 ${d.got}/${d.total}` };
  return { cls: 'is-none', text: d.total > 1 ? `아직 못 받음 0/${d.total}` : '아직 못 받음' };
};
const notDelivered = (o) => o.delivery && !o.delivery.revoked && o.delivery.got < o.delivery.total;

export default function AdminOrders({ pw, users = [], onPhone }) {
  const [status, setStatus] = useState('');
  const [days, setDays] = useState('30');
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [won, setWon] = useState({});
  const [onlyMiss, setOnlyMiss] = useState(false);
  const [find, setFind] = useState('');
  const post = (url, body) =>
    fetch(url, { method: 'POST', headers: { authorization: `Bearer ${pw}`, 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, d: {} }));

  const load = async () => {
    setBusy('load');
    const { ok, d } = await post('/api/admin/orders', { status, days: Number(days) });
    setBusy('');
    if (!ok) return setMsg(d.error || '주문을 불러오지 못했어요.');
    setList(d.orders || []);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, days]);

  const refund = async (o) => {
    const w = won[o.id] === undefined || won[o.id] === '' ? o.won : Number(won[o.id]);
    if (!(await askConfirm({ title: '환불로 표시할까요?', message: `${o.nick || o.uid} 님의 ‘${o.goods}’ 주문을 ${fmtWon(w)} 환불로 표시해요. 산 풀이·이용권은 거둬요.`, note: '실제 결제 취소는 스마트로 관리자 화면에서 따로 해 주세요.', ok: '환불로 표시' }))) return;
    setBusy(o.id);
    const { ok, d } = await post('/api/admin/orders/refund', { orderId: o.id, won: w });
    setBusy('');
    if (!ok) return setMsg(d.error || '환불로 표시하지 못했어요.');
    setMsg(`${o.id} 주문을 ${fmtWon(w)} 환불로 표시했어요.`);
    load();
  };

  // 결제 휴대폰 직접 등록 (테스트용)
  const [q, setQ] = useState('');
  const [tel, setTel] = useState({});
  const savePhone = async (u, clear) => {
    setBusy(`p${u.id}`);
    const { ok, d } = await post('/api/admin/phone', { userId: u.id, tel: clear ? '' : tel[u.id] || '' });
    setBusy('');
    if (!ok) return setMsg(d.error || '저장하지 못했어요.');
    onPhone?.(u.id, d.phone || undefined);
    setMsg(d.phone ? `${u.displayNick || u.id} 님 결제 휴대폰 ${d.phone} 을 등록했어요.` : '결제 휴대폰을 지웠어요.');
  };
  const found = q.trim() ? users.filter((u) => [u.displayNick, u.nick, u.email, u.id].join(' ').toLowerCase().includes(q.trim().toLowerCase())).slice(0, 20) : [];

  const total = (list || []).filter((o) => o.status === 'done').reduce((n, o) => n + (o.won || 0), 0);
  const missN = (list || []).filter(notDelivered).length;
  const fq = find.trim().toLowerCase();
  const shown = (list || []).filter((o) => (!onlyMiss || notDelivered(o)) && (!fq || [o.id, o.nick, o.uid, o.buyerTel, o.goods].join(' ').toLowerCase().includes(fq)));

  return (
    <div className="admin-orders">
      <p className="hint">단건결제 주문이에요. 환불은 스마트로 관리자에서 결제를 취소한 뒤, 여기서 ‘환불로 표시’를 눌러 산 풀이를 거둬 주세요(이용약관 제7조의3).</p>
      <div className="admin-orders-filter">
        <Select
          value={status}
          onChange={setStatus}
          ariaLabel="주문 상태"
          options={[{ value: '', label: '결제 전 빼고 전체' }, ...Object.entries(ORDER_STATUS).map(([value, label]) => ({ value, label }))]}
        />
        <Select
          value={days}
          onChange={setDays}
          ariaLabel="기간"
          options={[
            { value: '7', label: '최근 7일' },
            { value: '30', label: '최근 30일' },
            { value: '90', label: '최근 90일' },
            { value: '3650', label: '전체' },
          ]}
        />
        <label className="admin-orders-miss">
          <input type="checkbox" checked={onlyMiss} onChange={(e) => setOnlyMiss(e.target.checked)} /> 풀이 못 받은 주문만
        </label>
        <input className="contact-input admin-orders-find" placeholder="주문번호·이름·휴대폰 끝 4자리" value={find} onChange={(e) => setFind(e.target.value)} aria-label="주문 찾기" />
        <button type="button" className="btn-ghost inline" onClick={load} disabled={busy === 'load'}>
          {busy === 'load' ? '불러오는 중…' : '새로고침'}
        </button>
      </div>
      {msg && (
        <p className="inq-meta" role="status">
          {msg}
        </p>
      )}
      {list && (
        <p className="admin-orders-sum">
          {list.length}건 · 결제 완료 합계 <b>{fmtWon(total)}</b>
          {missN > 0 && <> · <span className="admin-deliv is-none">풀이 못 받은 주문 {missN}건</span></>}
        </p>
      )}
      <ul className="admin-credit-list admin-orders-list">
        {shown.map((o) => (
          <li key={o.id} className={`is-${o.status}`}>
            <span className="admin-credit-who">
              <b>{o.goods || KIND[o.kind] || '주문'}</b>
              <small>
                {fmt(o.at)} · {o.nick || o.uid}{o.guest && o.buyerTel ? ` (${o.buyerTel})` : ''} · {KIND[o.kind] || o.kind} · {o.id}
              </small>
              {deliveryText(o.delivery) && (
                <small className={`admin-deliv ${deliveryText(o.delivery).cls}`}>
                  {deliveryText(o.delivery).text}
                  {o.delivery.last ? ` · 마지막 ${fmt(o.delivery.last)}` : ''}
                </small>
              )}
            </span>
            <span className="admin-credit-bal">
              {fmtWon(o.won)}
              <small> {ORDER_STATUS[o.status] || o.status}</small>
              {o.refundWon != null && <small> (환불 {fmtWon(o.refundWon)})</small>}
            </span>
            {(o.status === 'done' || o.status === 'mismatch') && (
              <>
                <input
                  className="contact-input"
                  inputMode="numeric"
                  placeholder={String(o.won)}
                  value={won[o.id] ?? ''}
                  onChange={(e) => setWon((m) => ({ ...m, [o.id]: e.target.value.replace(/[^0-9]/g, '').slice(0, 7) }))}
                  aria-label="환불 금액(원)"
                />
                <button type="button" className="btn-ghost inline" disabled={busy === o.id} onClick={() => refund(o)}>
                  {busy === o.id ? '처리 중…' : '환불로 표시'}
                </button>
              </>
            )}
          </li>
        ))}
        {list && !shown.length && <li className="hint">이 조건의 주문이 없어요.</li>}
      </ul>

      <h3 className="admin-orders-h">결제 휴대폰 직접 등록 (테스트용)</h3>
      <p className="hint">문자 인증 없이 회원의 결제 휴대폰을 등록해요. 등록하면 그 회원은 결제할 때 인증 창이 뜨지 않아요.</p>
      <input className="contact-input admin-credit-search" placeholder="닉네임·이메일·회원번호로 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="회원 찾기" />
      <ul className="admin-credit-list">
        {found.map((u) => (
          <li key={u.id}>
            <span className="admin-credit-who">
              <b>{u.displayNick || '-'}</b>
              <small>
                {(u.provider === 'email' ? u.email : u.nick) || u.id} · 지금 {u.phone || '없음'}
              </small>
            </span>
            <input className="contact-input" type="tel" inputMode="numeric" placeholder="01012345678" value={tel[u.id] || ''} onChange={(e) => setTel((m) => ({ ...m, [u.id]: e.target.value.replace(/[^0-9]/g, '').slice(0, 11) }))} aria-label="결제 휴대폰" />
            <button type="button" className="btn-ghost inline" disabled={busy === `p${u.id}` || !TEL_RE.test(tel[u.id] || '')} onClick={() => savePhone(u, false)}>
              등록
            </button>
            {u.phone && (
              <button type="button" className="btn-ghost inline" disabled={busy === `p${u.id}`} onClick={() => savePhone(u, true)}>
                지우기
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
