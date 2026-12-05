// 유료 풀이 열기 — 평생 사주·사주 궁합·신년운세 공용 (2026-12-03 사용자 지시, 2026-12-04 스마트로 결제 연동)
// 맛보기는 누구나 → 끝의 '풀이 책' 결제 영역 버튼 → (결제 꺼짐이면 '결제 준비 중') → 비회원은 로그인 → 결제창 → 돌아오면 열림.
// 이미 산 사람(서버 owned — 회원 + 상품 + 그 사람 해시)은 들어오자마자 열림. 결제 한 번 = 한 사람.
// 카카오 로그인은 페이지를 다녀오므로 '버튼을 눌렀음'을 sessionStorage 에 기억했다가 돌아오면 이어서 결제창을 엶.
import { useEffect, useState } from 'react';
import { shownWon, productById } from './products.js';
import { payOn, cleanInput, isFreePass } from './pay.js';
import { payFor, usePayReturn } from '../components/PayButton.jsx';

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// input: 서버 itemKey 와 같은 모양 — 궁합은 { ...나, partner: 상대 }
// onPayStart: 결제창이 뜰 때(손님이 확인 창에서 '결제하기'를 누른 뒤) — 나머지 장을 서버가 미리 만들기 시작하는 데 씀
export function useUnlock({ member, openLogin, item, input, loginReason, onPayStart }) {
  const KEY = `saju:unlock-${item}`;
  const [gate, setGate] = useState(null); // null 확인 중 | 'locked' | 'open'
  const won = shownWon(item);
  const order = { kind: 'product', item, input };
  const pay = () => payFor({ order, won, member, openLogin, loginReason, onOwned: () => setGate('open'), onLogin: () => remember(), onStart: onPayStart });
  const remember = () => {
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
  };
  const check = async () => {
    const d = await post('/api/wallet/owned', { item, input: cleanInput(input) });
    return Boolean(d?.owned);
  };

  useEffect(() => {
    if (member === null || member === undefined) return undefined;
    if (!member) {
      setGate('locked');
      return undefined;
    }
    let off = false;
    (async () => {
      let asked = false;
      try {
        asked = sessionStorage.getItem(KEY) === '1';
        sessionStorage.removeItem(KEY);
      } catch {}
      const on = await payOn();
      const yes = (on || isFreePass()) && (await check()); // 무료 이용 회원은 결제 준비 중이어도 서버 owned 가 true
      if (off) return;
      setGate(yes ? 'open' : 'locked');
      if (!yes && asked && on) pay(); // 로그인하고 돌아옴 → 이어서 결제창
    })();
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);

  // 결제창에서 돌아옴 → 산 기록 확인 → 열기
  usePayReturn(({ ok }) => {
    if (ok && member !== false) check().then((yes) => yes && setGate('open'));
  });

  const unlock = () => pay();
  return { gate, open: gate === 'open', unlock, modal: null, won, label: productById(item)?.short || '' };
}
