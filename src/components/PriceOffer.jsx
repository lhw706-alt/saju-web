// 결제 칸 가격 상자 (2026-12-06 사용자 지시 — 혜택이 크게 보이는 결제 칸, 사주천문 디자인)
// 할인은 products.js SALE.start 이후에만 보임 — 그 전엔 상품 이름 + 가격만.
// 2026-12-10 사용자 지시: '출시 기념 혜택' 대신 30분 카운트다운(네모 칸 숫자). 화면에 들어올 때마다 30:00 부터(서버 쿠폰 — src/lib/offer.js),
// 시간이 끝나면 그 화면에서는 실제로 정가(서버 주문 금액도 정가). 같은 화면의 가격 칸은 쿠폰 하나를 같이 씀.
import { priceInfo } from '../lib/products.js';
import { useOffer } from '../lib/offer.js';
import { isApp, useApplePrice } from '../lib/app.js';
// 아이폰 앱(2026-12-08): 가격은 애플이 주는 글자(displayPrice), 출시 기념가 표시는 끔(애플 가격과 안 맞을 수 있음)
function usePrice(item) {
  const app = isApp();
  const o = useOffer(app ? null : item);
  if (app) {
    const p = priceInfo(item);
    return { left: 0, ended: false, info: p && { ...p, on: false } };
  }
  return o;
}

function Digits({ ms }) {
  const sec = Math.ceil(ms / 1000);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  const box = (d, i) => (
    <span className="poff-dg" key={i}>
      <span key={d}>{d}</span>
    </span>
  );
  return (
    <span className="poff-clock" role="timer" aria-label={`남은 시간 ${Number(mm)}분 ${Number(ss)}초`}>
      {box(mm[0], 'm0')}
      {box(mm[1], 'm1')}
      <span className="poff-colon" aria-hidden="true">:</span>
      {box(ss[0], 's0')}
      {box(ss[1], 's1')}
    </span>
  );
}

export default function PriceOffer({ item, won }) {
  const { info: p, left, ended } = usePrice(item);
  const apple = useApplePrice(item);
  if (!p) return null;
  const price = ended ? p.won : won ?? p.won;
  return (
    <div className={`poff${p.on ? ' is-sale' : ''}`}>
      {p.on && (
        <div className="poff-h">
          <div className="poff-timer">
            <p className="poff-eyebrow">이 페이지에서만 할인가로 결제할 수 있는 시간</p>
            <Digits ms={left} />
          </div>
          <p className="poff-save">
            지금 결제하면 <b>{p.save.toLocaleString('ko-KR')}원</b> 할인돼요
          </p>
        </div>
      )}
      {ended && (
        <div className="poff-h">
          <p className="poff-eyebrow">이 페이지의 할인 시간이 끝났어요</p>
          <p className="poff-save">지금은 정가로 결제돼요</p>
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
  const { info: p, ended } = usePrice(item);
  const apple = useApplePrice(item);
  const price = ended ? p?.won ?? 0 : won ?? p?.won ?? 0;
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
