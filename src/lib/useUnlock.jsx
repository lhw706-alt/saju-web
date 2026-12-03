// 유료 풀이 열기 (2026-12-03 사용자 지시): 맛보기는 누구나 → 끝의 '풀이 책' 결제 영역에서 버튼 → 로그인(없으면 가입) → 처음 한 번 휴대폰 인증 → 열림.
// 평생 사주·사주 궁합·신년운세가 같이 씀. 연애 사주처럼 회원이어도 결제 영역을 거쳐야 열림(사용자 지시 — 예전엔 인증한 회원은 바로 열려서 결제 영역이 안 보였음).
// 연 기록은 localStorage saju:claimed 에 남기지만(입력 해시만), 다시 들어오면 늘 결제 영역부터 보여 줌 (2026-12-03).
// 카카오 로그인은 페이지를 다녀오므로 '버튼을 눌렀음'을 sessionStorage 에 기억했다가 돌아오면 이어서 엶(인증이 필요하면 인증 창).
// 결제(PG)가 다시 붙으면 인증 뒤 결제로 이음. 문자 인증을 못 쓰면(smsOn false) 로그인만으로 열림.
import { useEffect, useState } from 'react';
import PhoneVerifyModal from '../components/PhoneVerifyModal.jsx';
import { PRODUCTS, shownWon, PAY_READY } from './products.js';
import { paySoon } from '../components/PayButton.jsx';
import { trackEvent } from './analytics.js';

const hash = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};
const CLAIMED = 'saju:claimed';
const readClaimed = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAIMED) || '[]');
  } catch {
    return [];
  }
};

export function useUnlock({ member, openLogin, item, input, loginReason }) {
  const KEY = `saju:unlock-${item}`;
  const ck = `${item}:${hash(JSON.stringify(input || {}))}`;
  const [gate, setGate] = useState(null); // null 확인 중 | 'locked' | 'open'
  const [phoneOk, setPhoneOk] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const won = shownWon(item); // 보여 줄 가격(결제 준비 중이어도 실제 가격)
  const claim = () => {
    try {
      const list = readClaimed().filter((x) => x !== ck);
      localStorage.setItem(CLAIMED, JSON.stringify([ck, ...list].slice(0, 40)));
    } catch {}
    setGate('open');
    trackEvent('pay_done', { kind: 'product', item, won });
  };
  useEffect(() => {
    if (member === null || member === undefined) return undefined;
    if (!member) {
      setGate('locked');
      return undefined;
    }
    let off = false;
    fetch('/api/pay/orders?brief=1')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => {
        if (off) return;
        const ok = !d || !d.smsOn || Boolean(d.phone);
        let asked = false;
        try {
          asked = sessionStorage.getItem(KEY) === '1';
          sessionStorage.removeItem(KEY);
        } catch {}
        setPhoneOk(ok);
        // 2026-12-03 사용자 지시: 한 번 열었어도 들어올 때마다 맛보기 + 끝의 '풀이 책' 결제 영역부터 (예전엔 이 브라우저에 기억해 바로 열었음).
        // 결제(PG)가 붙으면 여기서 산 상품인지(서버 owned) 확인해 바로 열게 바꿈. 이미 받은 글은 풀이 기억에서 다시 꺼내 토큰을 다시 쓰지 않음.
        setGate('locked');
        if (asked) (ok ? claim() : setPhoneOpen(true));
      });
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);
  const unlock = () => {
    if (won > 0 && !PAY_READY) return paySoon(item); // 결제 준비 중 (2026-12-03 사용자 지시)
    trackEvent('pay_start', { kind: 'product', item, won });
    if (!member) {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {}
      return openLogin?.(loginReason);
    }
    if (phoneOk) return claim();
    setPhoneOpen(true);
  };
  const modal = (
    <PhoneVerifyModal
      open={phoneOpen}
      onClose={() => setPhoneOpen(false)}
      onDone={() => {
        setPhoneOpen(false);
        setPhoneOk(true);
        claim();
      }}
    />
  );
  return { gate, open: gate === 'open', unlock, modal, won };
}

