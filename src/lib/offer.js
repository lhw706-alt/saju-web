// 결제 칸 30분 할인 (2026-12-10 사용자 지시) — 서버 쿠폰(netlify/lib/offer.mjs)을 화면에서 같이 쓰는 곳
// 결제 칸(PriceOffer·PriceInline)이 처음 보이면 그 상품 쿠폰을 받고(지금부터 30분), 같은 화면의 가격 칸은 같은 쿠폰을 씀.
// 화면을 떠나 가격 칸이 모두 사라지면 2초 뒤 잊음 → 다시 들어오면 새 30분.
// 시간이 지나면 그 화면에서는 정가(서버 주문도 정가). 결제창을 열 때 startPayment 가 쿠폰을 같이 보냄.
import { useEffect, useState } from 'react';
import { priceInfo } from './products.js';

const offers = {}; // item → { token, until, users, timer, wait }
const subs = new Set();
const ping = () => subs.forEach((f) => f());

async function fetchOffer(item) {
  try {
    const r = await fetch('/api/pay/offer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [item] }) });
    const d = await r.json();
    const o = d?.offers?.[item];
    if (!o?.until) throw new Error('no offer');
    const skew = Number(d.now) ? Date.now() - Number(d.now) : 0; // 기기 시계가 틀려도 남은 시간은 서버 기준
    return { token: o.token, until: o.until + skew };
  } catch {
    return { token: null, until: Date.now() + 30 * 60 * 1000 }; // 못 받으면 결제할 때 다시 받음
  }
}

function hold(item) {
  let o = offers[item];
  if (!o) {
    o = offers[item] = { token: null, until: Date.now() + 30 * 60 * 1000, users: 0, timer: null };
    o.wait = fetchOffer(item).then((v) => {
      if (offers[item] === o) Object.assign(o, v);
      ping();
    });
  }
  clearTimeout(o.timer);
  o.users += 1;
  return () => {
    o.users -= 1;
    if (o.users <= 0) o.timer = setTimeout(() => offers[item] === o && o.users <= 0 && delete offers[item], 2000);
  };
}

// 결제 주문에 붙일 쿠폰 { item: token } — 받지 못했으면 지금 새로 받음
export async function offerFor(item) {
  if (!item) return undefined;
  let o = offers[item];
  if (o?.wait) await o.wait;
  o = offers[item];
  if (o && Date.now() > o.until) return undefined; // 이 화면의 시간이 지났으면 정가
  if (!o?.token) {
    const v = await fetchOffer(item);
    if (!v.token) return undefined;
    return { [item]: v.token };
  }
  return { [item]: o.token };
}

// 가격 칸이 쓰는 값: { left(ms), live(할인 중), info(priceInfo — 시간이 지나면 정가로 바꾼 것) }
export function useOffer(item) {
  const base = item ? priceInfo(item) : null;
  const sale = !!base?.on;
  const [, setN] = useState(0);
  useEffect(() => {
    if (!sale) return undefined;
    const rerender = () => setN((n) => n + 1);
    subs.add(rerender);
    const off = hold(item);
    const t = setInterval(rerender, 250);
    return () => {
      subs.delete(rerender);
      clearInterval(t);
      off();
    };
  }, [item, sale]);
  if (!sale) return { left: 0, live: false, ended: false, info: base };
  const o = offers[item];
  const left = o ? Math.max(0, o.until - Date.now()) : 30 * 60 * 1000;
  if (left > 0) return { left, live: true, ended: false, info: base };
  return { left: 0, live: false, ended: true, info: { ...base, won: base.list, on: false, pct: 0, save: 0 } };
}
