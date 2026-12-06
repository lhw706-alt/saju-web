// 긴 맛보기 위쪽 '읽은 정도' 막대 (2026-12-06 사용자 지시)
// 결제 칸(#srep-pay)까지 얼마나 내려왔는지 — 65% 를 넘으면 '거의 다 왔어요' 한 줄. 결제 칸이 없으면 그리지 않음.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const NEAR = 0.65;

export default function ReadProgress({ color }) {
  const [p, setP] = useState(-1);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const pay = document.getElementById('srep-pay');
      if (!pay) return setP(-1);
      const end = pay.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.55;
      if (end <= 0) return setP(-1);
      setP(Math.min(1, Math.max(0, window.scrollY / end)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    const t = setInterval(on, 1500); // 글이 늦게 채워져 길이가 바뀌어도
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(t);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, []);
  const near = p >= NEAR && p < 0.995;
  // 아래 고정 결제 버튼(LifeVisuals PayPackage)이 같이 뜨고 내려가게 알림
  useEffect(() => {
    window.__sajuNear = near;
    window.dispatchEvent(new CustomEvent('saju:near', { detail: near }));
  }, [near]);
  useEffect(() => () => { window.__sajuNear = false; window.dispatchEvent(new CustomEvent('saju:near', { detail: false })); }, []);
  if (p < 0 || p === 0) return null;
  return createPortal(
    <div className="rprog" style={color ? { '--rp': color } : undefined} aria-hidden="true">
      <span className="rprog-bar" style={{ transform: `scaleX(${p})` }} />
      <span className={`rprog-tag${near ? ' is-on' : ''}`}>거의 다 왔어요</span>
    </div>
  , document.body);
}
