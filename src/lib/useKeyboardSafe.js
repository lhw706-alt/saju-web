// 휴대폰 키보드가 올라올 때 (2026-12-05 사용자 지시 — 이름 칸·로그인 창이 키보드에 가려짐)
// iOS 는 키보드가 떠도 화면 높이(100dvh·fixed)가 그대로라, 보이는 화면(visualViewport) 기준으로 맞춤.
//  - --kb  : 키보드 높이(px) → 도사 창은 맨 아래에 그만큼 빈 자리를 둬서 입력칸을 위로 올릴 수 있게
//  - --vvh : 보이는 화면 높이(px) → 로그인 시트 최대 높이
//  - pin   : 덮개(overlay)를 보이는 화면에 딱 붙임(키보드 때문에 화면이 밀려 뒤 화면이 드러나지 않게)
//  - 입력칸에 커서가 가면 보이는 화면 위쪽 1/3 쯤으로 스크롤
import { useEffect } from 'react';

const isField = (a) => a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button|submit)$/.test(a.type);

export function useKeyboardSafe(ref, { on = true, pin = false, scroller } = {}) {
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const el = ref.current;
    if (!on || !vv || !el) return undefined;
    let t = 0;
    const fit = () => {
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      el.style.setProperty('--kb', `${kb}px`);
      el.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
      el.dataset.kb = kb > 80 ? '1' : ''; // 키보드가 떠 있음 → CSS 로 촘촘하게
      if (pin) {
        el.style.top = `${Math.round(vv.offsetTop)}px`;
        el.style.height = `${Math.round(vv.height)}px`;
        el.style.bottom = 'auto';
      }
      const a = document.activeElement;
      if (kb < 80 || !isField(a) || !el.contains(a)) return;
      const box = (scroller?.current || el);
      const r = a.getBoundingClientRect();
      const top = vv.offsetTop;
      const bottom = vv.offsetTop + vv.height;
      if (r.top < top + 12 || r.bottom > bottom - 24) box.scrollTop += r.top - (top + vv.height * 0.3);
    };
    const later = () => {
      clearTimeout(t);
      t = setTimeout(fit, 320); // 키보드가 다 올라온 뒤
    };
    fit();
    vv.addEventListener('resize', later);
    vv.addEventListener('scroll', later);
    el.addEventListener('focusin', later);
    return () => {
      clearTimeout(t);
      vv.removeEventListener('resize', later);
      vv.removeEventListener('scroll', later);
      el.removeEventListener('focusin', later);
      ['--kb', '--vvh'].forEach((k) => el.style.removeProperty(k));
      delete el.dataset.kb;
      if (pin) ['top', 'height', 'bottom'].forEach((k) => el.style.removeProperty(k));
    };
  }, [ref, on, pin, scroller]);
}

// 터치 화면에선 창을 열자마자 입력칸에 커서를 넣지 않음 — 키보드가 바로 올라와 창을 가림
export const canAutoFocus = () => typeof window !== 'undefined' && !window.matchMedia?.('(pointer: coarse)').matches;

// 사이트 전체 한 번 (main.jsx) — 휴대폰에서 입력칸에 커서가 가면 html[data-typing]
//  → CSS 가 아래 탭·고정 버튼 등 화면 아래에 떠 있는 것을 숨김 (키보드 위로 따라 올라와 입력칸을 가렸음, 2026-12-05 검수)
//  → 위 고정 머리(.topbar)에도 안 가리게, 보이는 화면 위쪽 1/3 쯤으로 페이지를 스크롤
export function installTypingWatch() {
  if (typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)').matches) return;
  const root = document.documentElement;
  let t = 0;
  const place = () => {
    const a = document.activeElement;
    if (!isField(a)) return;
    const vv = window.visualViewport;
    const r = a.getBoundingClientRect();
    const top = (vv?.offsetTop || 0) + (document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0);
    const bottom = (vv?.offsetTop || 0) + (vv?.height || window.innerHeight);
    if (r.top < top + 8 || r.bottom > bottom - 16) window.scrollBy({ top: r.top - (top + (bottom - top) * 0.28), behavior: 'smooth' });
  };
  document.addEventListener('focusin', (e) => {
    if (!isField(e.target)) return;
    root.dataset.typing = '1';
    clearTimeout(t);
    t = setTimeout(place, 380); // 키보드가 다 올라온 뒤
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => { if (!isField(document.activeElement)) delete root.dataset.typing; }, 120);
  });
}
