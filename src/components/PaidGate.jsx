// 사람마다 한 번 사는 유료 상품(평생 사주·궁합)의 결제 확인 + 결제 카드.
// 2026-12-02 hanji-renewal(사용자 결정): 금전 차감 대신 단건결제(PayButton). 무료 맛보기(preview)를 결제 카드 위에 보여 줌.
// /api/wallet/owned 로 산 적 있는지 보고, 산 상품이면 children. 결제창에서 돌아오면(usePayReturn) 다시 확인해 바로 전체 풀이.
// Design Ref: docs/02-design/features/hanji-renewal.design.md §2.2·§5.4
import { useEffect, useState } from 'react';
import { shownWon } from '../lib/products.js';
import PayButton, { usePayReturn } from './PayButton.jsx';
import PriceOffer from './PriceOffer.jsx';
import { cleanInput } from '../lib/pay.js';

const post = (url, body) =>
  fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

export default function PaidGate({ item, input, member, openLogin, title, desc, points = [], onBought, same = '같은 사람의', preview = null, children }) {
  const won = shownWon(item); // 2026-12-04: 결제 준비 중에도 실제 가격 표시 → 누르면 '결제 준비 중' (PayButton)
  const [owned, setOwned] = useState(member === false ? false : null); // null = 확인 전 (member null = 로그인 확인 전)

  const check = () =>
    post('/api/wallet/owned', { item, input: cleanInput(input) }).then((r) => {
      const yes = r.ok && !!r.data.owned;
      setOwned(yes);
      return yes;
    });

  useEffect(() => {
    if (member === null || member === undefined) return; // 로그인 확인 전 — 새로고침 때 결제 카드가 잠깐 보이지 않게
    if (!member) return setOwned(false);
    check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member, item]);

  // 결제창에서 돌아옴 → 산 기록 확인 → 전체 풀이 시작
  usePayReturn(({ ok }) => {
    if (ok && member !== false) check().then((yes) => yes && onBought?.());
  });

  if (owned) return children;

  return (
    <>
      {preview}
      <section className="paygate card" aria-labelledby="paygate-title">
        {won > 0 ? <PriceOffer item={item} won={won} /> : <p className="paygate-price">무료</p>}
        <h2 id="paygate-title" className="paygate-title">
          {title}
        </h2>
        {desc && <p className="paygate-desc">{desc}</p>}
        {points.length > 0 && (
          <ul className="paygate-points">
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        <PayButton
          order={{ kind: 'product', item, input }}
          won={won}
          label={owned === null && member ? '확인 중…' : `${title} 열어 보기`}
          member={member}
          openLogin={openLogin}
          loginReason={`${title}는 결제한 뒤 볼 수 있어요. 로그인해 주세요.`}
          onOwned={() => check().then((yes) => yes && onBought?.())}
          disabled={owned === null && !!member}
        />
        <p className="paygate-note">
          {won > 0 ? `한 번 열면 ${same} ${title}는 다시 볼 때 결제가 들지 않고, 마이페이지 ‘풀이 기록’에 남아요.` : `지금은 결제 없이 무료로 열 수 있어요. 로그인하면 마이페이지 ‘풀이 기록’에 남아요.`}
        </p>
      </section>
    </>
  );
}
