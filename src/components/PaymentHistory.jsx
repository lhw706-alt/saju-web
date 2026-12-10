// 마이페이지 '결제 내역' 탭 (/my/payments, 2026-12-02 hanji-renewal — 예전 '복채' 탭(WalletHistory) 대신)
// 데이터는 /api/pay/orders (내 주문 최근 50건 — 결제 완료·실패·확인 필요·환불됨) + 아직 안 쓴 타로 이용권.
// Design Ref: docs/02-design/features/hanji-renewal.design.md §5.4 마이
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtWon, ORDER_STATUS, PRODUCTS } from '../lib/products.js';

const when = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function PaymentHistory() {
  const [d, setD] = useState(null);
  const [copied, setCopied] = useState('');
  const copyNo = (id) => {
    navigator.clipboard?.writeText(id).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(''), 1600);
    }).catch(() => {});
  };
  useEffect(() => {
    fetch('/api/pay/orders', { cache: 'no-store' })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || '결제 내역을 불러오지 못했어요.');
        setD(j);
      })
      .catch((e) => setD({ error: e.message }));
  }, []);

  if (!d) return <p className="hint">결제 내역을 불러오는 중이에요…</p>;
  if (d.error) return <p className="error">{d.error}</p>;
  return (
    <div className="pay-hist">
      <h2 className="my-sec-title">결제 내역</h2>
      <p className="pay-hist-lead">풀이마다 그때그때 결제해요. 결제한 풀이는 ‘풀이 기록’에서 다시 볼 수 있어요. 환불·문의 때는 주문번호를 알려 주세요.</p>
      {d.tickets?.length > 0 && (
        <p className="pay-hist-ticket">
          아직 쓰지 않은 타로 이용권 {d.tickets.length}장이 있어요 — <Link to="/tarot">타로 보러 가기</Link>
        </p>
      )}
      {d.orders?.length ? (
        <ul className="pay-hist-list">
          {d.orders.map((o) => (
            <li key={o.id} className={`is-${o.status}`}>
              <span className="pay-hist-what">
                {o.goods || PRODUCTS[o.item]?.label || '주문'}
                <small>
                  {when(o.at)} · {ORDER_STATUS[o.status] || o.status}
                </small>
                <small className="pay-hist-no">
                  주문번호 {o.id}
                  <button type="button" onClick={() => copyNo(o.id)}>{copied === o.id ? '복사했어요' : '복사'}</button>
                </small>
              </span>
              <b className="pay-hist-won">{fmtWon(o.won)}</b>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pay-hist-empty">
          <p>아직 결제한 풀이가 없어요.</p>
          <Link to="/" className="rec-go">
            풀이 보러 가기
          </Link>
        </div>
      )}
    </div>
  );
}
