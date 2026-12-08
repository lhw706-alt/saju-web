// 결제 칸 가격 상자 (2026-12-06 사용자 지시 — 혜택이 크게 보이는 결제 칸, 사주천문 디자인)
// 할인은 products.js SALE.start 이후(정가로 먼저 판 뒤)에만 보임 — 그 전엔 상품 이름 + 가격만. 지어낸 마감 시계·인원 수 없음.
import { priceInfo, SALE } from '../lib/products.js';
import { isApp, useApplePrice } from '../lib/app.js';
// 아이폰 앱(2026-12-08): 가격은 애플이 주는 글자(displayPrice), 출시 기념가 표시는 끔(애플 가격과 안 맞을 수 있음)
const appInfo = (p) => (p && isApp() ? { ...p, on: false } : p);

const endText = () => {
  if (!SALE.end) return '';
  const [, m, d] = SALE.end.split('-').map(Number);
  return `${m}월 ${d}일까지`;
};

export default function PriceOffer({ item, won }) {
  const p = appInfo(priceInfo(item));
  const apple = useApplePrice(item);
  if (!p) return null;
  const price = won ?? p.won;
  return (
    <div className={`poff${p.on ? ' is-sale' : ''}`}>
      {p.on && (
        <div className="poff-h">
          <p className="poff-eyebrow">
            출시 기념 혜택{endText() && <span> · {endText()}</span>}
          </p>
          <p className="poff-save">
            <b>{p.save.toLocaleString('ko-KR')}원</b> 혜택이 적용됐어요
          </p>
        </div>
      )}
      <div className="poff-card">
        <span className="poff-name">{p.name}</span>
        <span className="poff-price">
          {p.on && <s>{p.list.toLocaleString('ko-KR')}원</s>}
          <span className="poff-now">
            {p.on && <em>{p.pct}%</em>}
            <strong>{apple || `${price.toLocaleString('ko-KR')}원`}</strong>
          </span>
        </span>
      </div>
    </div>
  );
}

// 버튼·고정 버튼 안 작은 가격: 할인 중이면 취소선 정가 + % (compact = 버튼 안 — 취소선 빼고 %만, 줄이 꺾이지 않게)
export function PriceInline({ item, won, compact = false }) {
  const p = appInfo(priceInfo(item));
  const apple = useApplePrice(item);
  const price = won ?? p?.won ?? 0;
  return (
    <span className="pinl">
      {p?.on && (
        <>
          {!compact && <s>{p.list.toLocaleString('ko-KR')}</s>}
          <em>{p.pct}%</em>
        </>
      )}
      <b>{apple || `${price.toLocaleString('ko-KR')}원`}</b>
    </span>
  );
}
