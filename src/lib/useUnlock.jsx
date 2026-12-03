// 유료 풀이 열기 (2026-12-03 사용자 지시): 맛보기는 누구나 → '전체 보기' → 로그인(없으면 가입) → 처음 한 번 휴대폰 인증 → 열림.
// 평생 사주(LifeReport)와 같은 규칙 — 사주 궁합(MatchStory)이 이 훅을 씀.
// 카카오 로그인은 페이지를 다녀오므로 '전체 보기를 눌렀음'을 sessionStorage 에 기억해 두었다가 돌아오면 휴대폰 인증 창을 바로 엶.
// 결제(PG)가 다시 붙으면 인증 뒤 결제로 이음. 문자 인증을 못 쓰면(smsOn false) 로그인만으로 열림.
import { useEffect, useState } from 'react';
import PhoneVerifyModal from '../components/PhoneVerifyModal.jsx';
import { PRODUCTS } from './products.js';
import { trackEvent } from './analytics.js';

export function useUnlock({ member, openLogin, item, loginReason }) {
  const KEY = `saju:unlock-${item}`;
  const [gate, setGate] = useState(null); // null 확인 중 | 'locked' | 'open'
  const [phoneOpen, setPhoneOpen] = useState(false);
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
        setGate(ok ? 'open' : 'locked');
        if (!ok && asked) setPhoneOpen(true);
      });
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);
  const won = PRODUCTS[item]?.won || 0;
  const unlock = () => {
    trackEvent('pay_start', { kind: 'product', item, won });
    if (!member) {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {}
      return openLogin?.(loginReason);
    }
    setPhoneOpen(true);
  };
  const modal = (
    <PhoneVerifyModal
      open={phoneOpen}
      onClose={() => setPhoneOpen(false)}
      onDone={() => {
        setPhoneOpen(false);
        setGate('open');
        trackEvent('pay_done', { kind: 'product', item, won });
      }}
    />
  );
  return { gate, open: gate === 'open', unlock, modal, won };
}
