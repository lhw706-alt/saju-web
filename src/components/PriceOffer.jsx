// 결제 칸 가격 상자 (2026-12-06 사용자 지시 — 혜택이 크게 보이는 결제 칸, 사주천문 디자인)
// 할인은 products.js SALE.start 이후에만 보임 — 그 전엔 상품 이름 + 가격만.
// 2026-12-10 사용자 지시: '출시 기념 혜택' 대신 30분 카운트다운(네모 칸 숫자, 화면에 들어올 때마다 30:00 부터).
// 시간이 끝나도 가격은 바뀌지 않음(사용자 결정 — 표시광고법 위험은 안내함). 같은 화면의 가격 상자들은 시계 하나를 같이 씀.
import { useEffect, useState } from 'react';
import { priceInfo } from '../lib/products.js';
import { isApp, useApplePrice } from '../lib/app.js';
// 아이폰 앱(2026-12-08): 가격은 애플이 주는 글자(displayPrice), 출시 기념가 표시는 끔(애플 가격과 안 맞을 수 있음)
const appInfo = (p) => (p && isApp() ? { ...p, on: false } : p);

const LIMIT = 30 * 60 * 1000;
let clockStart = 0;
let clockUsers = 0;
function useCountdown(on) {
  const [left, setLeft] = useState(LIMIT);
  useEffect(() => {
    if (!on) return undefined;
    if (!clockUsers++) clockStart = Date.now();
    const tick = () => setLeft(Math.max(0, LIMIT - (Date.now() - clockStart)));
    tick();
    const t = setInterval(tick, 250);
    return () => {
      clearInterval(t);
      clockUsers -= 1;
    };
  }, [on]);
  return left;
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
  const p = appInfo(priceInfo(item));
  const apple = useApplePrice(item);
  const left = useCountdown(!!p?.on);
  if (!p) return null;
  const price = won ?? p.won;
  return (
    <div className={`poff${p.on ? ' is-sale' : ''}`}>
      {p.on && (
        <div className="poff-h">
          <div className="poff-timer">
            <p className="poff-eyebrow">{left > 0 ? '할인가로 결제할 수 있는 시간' : '할인가가 적용돼 있어요'}</p>
            <Digits ms={left} />
          </div>
          <p className="poff-save">
            지금 결제하면 <b>{p.save.toLocaleString('ko-KR')}원</b> 할인돼요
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
