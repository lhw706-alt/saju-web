// 도깨비불 인트로 (2026-12-05 사용자 요청): 평생 사주 결과 맨 위.
// 큰 도깨비불 하나(캔버스) + 둘레를 도는 작은 혼불 셋 + 떠다니는 빛가루(손가락을 피함).
// 오행 문장이 나오면 불빛이 그 기운의 색으로 바뀌고, 불티 수백 개가 날아올라 그 한자(木·火…) 모양으로 모임.
// 누르면 불이 확 일고 불티가 터지며, 글자는 흩어졌다가 다시 모임. 문장은 모두 실제 계산값.
import { useEffect, useRef, useState } from 'react';
import { STEM_ELEMENT, BRANCH_ELEMENT } from '../lib/saju.js';
import { cameFromPay } from './PayButton.jsx';
// 손가락 끝 진동 (안드로이드 — 아이폰 브라우저는 진동을 지원하지 않음). 소리는 2026-12-05 사용자 지시로 뺌.
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* 무시 */ } };

const EL = {
  wood: ['목', '木', [110, 240, 160]],
  fire: ['화', '火', [255, 120, 70]],
  earth: ['토', '土', [250, 200, 100]],
  metal: ['금', '金', [225, 235, 255]],
  water: ['수', '水', [70, 150, 255]],
};
const WISP = [110, 215, 255]; // 처음 도깨비불 빛(도사 색이 없을 때)
// 도사 프라이머리 색(#rrggbb) → 어둠 속에서 빛나는 [r,g,b] — 색조는 그대로, 밝기·채도만 올림. 처음 불빛은 도사 색, 기운 줄부터 오행 색
const hexRgb = (h) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || "");
  if (!m) return null;
  const v = parseInt(m[1], 16);
  const [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255].map((x) => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let hh = 0;
  if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hh = (hh * 60 + 360) % 360;
  const S = Math.max(0.7, d / (1 - Math.abs(mx + mn - 1) || 1)), L = 0.68;
  const c = (1 - Math.abs(2 * L - 1)) * S, x = c * (1 - Math.abs(((hh / 60) % 2) - 1)), o = L - c / 2;
  const [a, bb, cc] = hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
  return [a, bb, cc].map((y) => Math.round((y + o) * 255));
};

function timeText(inp) {
  if (!inp.timeKnown || inp.hour == null) return '';
  const h = Number(inp.hour);
  const m = Number(inp.minute) || 0;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return ` ${h < 12 ? '오전' : '오후'} ${h12}시${m ? ` ${m}분` : ''}`;
}

// 빛 한 점 그림 (가운데 흰빛 → 색 → 투명)
function glowSprite(rgb, hot = 0.18) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(hot, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.9)`);
  gr.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`);
  gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return c;
}

// 한자 모양의 점 목록 (가운데 기준, size 크기)
function glyphPoints(ch, size) {
  const S = 220;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.font = `600 ${S * 0.86}px ChosunSm, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, S / 2, S / 2 + S * 0.04);
  const d = g.getImageData(0, 0, S, S).data;
  const pts = [];
  for (let y = 0; y < S; y += 4) {
    for (let x = 0; x < S; x += 4) {
      if (d[(y * S + x) * 4 + 3] > 140) pts.push([((x - S / 2) / S) * size, ((y - S / 2) / S) * size]);
    }
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  return pts.slice(0, 560);
}

// partner = { chart, name } 이면 두 사람(사주 궁합) — 두 이름·두 기운·여덟 글자 두 묶음 (2026-12-05 사용자 지시)
// 결제창에서 돌아왔을 때(?pay=success|fail)는 인트로를 다시 보이지 않음 (2026-12-06 사용자 지시) — 각 화면 lit 의 처음 값
export const wispStart = () => (cameFromPay() ? 2 : 0);

export default function WispIntro({ chart, name, partner, tone, who = "천둥도사", gap = 1500, onOpen, onDone }) {
  const base = hexRgb(tone) || WISP;
  const inp = chart.input || {};
  const el = EL[chart.dayMaster.element] || EL.earth;
  const lunar = inp.calendar === 'lunar' ? '음력 ' : '';
  const elB = partner && (EL[partner.chart.dayMaster.element] || EL.earth);
  const lines = partner ? [
    { t: `${name || '그대'} 그리고 ${partner.name || '그 사람'}…`, cls: 'is-name' },
    { t: '두 사람의 여덟 글자가 마주 앉았구나.', cls: 'is-date' },
    { t: el === elB ? `둘 다 ${el[0]}(${el[1]})의 기운이로군.` : `${el[0]}(${el[1]})${/[목금]/.test(el[0]) ? '과' : '와'} ${elB[0]}(${elB[1]})의 기운이 만나는군.`, cls: 'is-el' },
    { t: '어디, 두 사람의 여덟 글자를 나란히 펼쳐 보자.', cls: 'is-last' },
  ] : [
    { t: name ? `${name}…` : '그대…', cls: 'is-name' },
    { t: `${lunar}${inp.year}년 ${inp.month}월 ${inp.day}일${timeText(inp)}생이로구나.`, cls: 'is-date' },
    { t: `몸속에 ${el[0]}(${el[1]})의 기운이 흐르는군.`, cls: 'is-el' },
    { t: '어디, 네 여덟 글자를 펼쳐 보자.', cls: 'is-last' },
  ];
  // 마지막 단계: 여덟 글자 (전통 순서대로 오른쪽부터 년·월·일·시 → 화면은 시·일·월·년)
  const colsOf = (c) => [['시', c.pillars.hour], ['일', c.pillars.day], ['월', c.pillars.month], ['년', c.pillars.year]];
  const groups = partner ? [[name || '그대', colsOf(chart)], [partner.name || '그 사람', colsOf(partner.chart)]] : [[null, colsOf(chart)]];
  const STEPS = lines.length + 1;
  const [n, setN] = useState(0);
  const boxRef = useRef(null);
  const canRef = useRef(null);
  const nRef = useRef(0);
  const [leaving, setLeaving] = useState(false);
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  nRef.current = n;

  useEffect(() => {
    const ts = Array.from({ length: STEPS }, (_, i) => setTimeout(() => setN((v) => Math.max(v, i + 1)), 1300 + i * gap));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  useEffect(() => {
    const box = boxRef.current;
    const cv = canRef.current;
    if (!box || !cv) return undefined;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = box.clientWidth;
      H = box.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(() => { size(); measure(); });
    ro.observe(box);

    const flames = [];
    const embers = [];
    const rings = [];
    const glyph = []; // 글자를 이루는 불티
    let gpts = null;
    const GSIZE = Math.min(160, box.clientWidth * 0.42);
    (document.fonts?.load ? document.fonts.load(`600 100px ChosunSm`) : Promise.resolve()).catch(() => {}).then(() => { gpts = glyphPoints(el[1], GSIZE); });
    const motes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), vx: 0, vy: 0, s: 1 + Math.random() * 2.2, ph: Math.random() * 6.28, sp: 0.15 + Math.random() * 0.35 }));
    const spirits = [0, 1, 2].map((i) => ({ a: (i * Math.PI * 2) / 3, r: 70 + i * 14, sp: 0.018 + i * 0.004, trail: [] }));

    let col = [...base];
    let spr = glowSprite(col), hot = glowSprite(col.map((c) => (c + 255 * 2) / 3), 0.35);
    let sprKey = '';
    let lean = 0, leanT = 0, px = -999, py = -999;
    let opening = 0, doneFired = false; // 눌러서 펼치는 중 (0 → 1)
    let flare = 0, gA = 0, born = performance.now(), last = born, raf = 0, on = true;

    // 불은 글 바로 위에 붙임 (2026-12-05 사용자 지시 — 불과 글 사이를 좁게)
    let textTop = 0;
    const measure = () => { textTop = box.querySelector('.wisp-lines')?.offsetTop || H * 0.4; };
    measure();
    document.fonts?.ready?.then(measure);
    const center = () => ({ x: W / 2 + lean * 26, y: Math.max(GSIZE * 0.62, textTop - 126) });

    const burst = (x, y) => {
      const c = center();
      flare = 1;
      const by = c.y + 40 + gA * 42;
      for (let i = 0; i < 110; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 2 + Math.random() * 7;
        embers.push({ x: c.x, y: by - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 0, max: 45 + Math.random() * 55, s: 2 + Math.random() * 4 });
      }
      rings.push({ x: c.x, y: by - 20, r: 8, life: 0, w: 2.2 });
      rings.push({ x: c.x, y: by - 20, r: 0, life: -8, w: 1.2 });
      glyph.forEach((p) => { const a = Math.random() * 6.28; const v = 4 + Math.random() * 10; p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v; p.free = 26 + Math.random() * 20; });
      motes.forEach((m) => { const dx = m.x * W - c.x, dy = m.y * H - by; const d = Math.hypot(dx, dy) || 1; m.vx += (dx / d) * 3; m.vy += (dy / d) * 3; });
      if (x != null) leanT = Math.max(-1, Math.min(1, (x - W / 2) / (W / 2)));
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (!on) return;
      const dt = Math.min(2, Math.max(0, (t - last) / 16.7));
      last = t;
      const g = Math.max(0, Math.min(1, (t - born) / 1500)) ** 1.5;
      lean += (leanT - lean) * 0.05 * dt;
      flare = Math.max(0, flare - 0.018 * dt);
      const elOn = nRef.current >= 3;
      gA += ((elOn ? 1 : 0) - gA) * 0.025 * dt;
      const target = elOn ? el[2] : base;
      col = col.map((c, i) => c + (target[i] - c) * 0.03 * dt);
      const key = col.map((c) => Math.round(c / 6)).join();
      if (key !== sprKey) { sprKey = key; spr = glowSprite(col.map(Math.round)); hot = glowSprite(col.map((c) => Math.round((c + 510) / 3)), 0.35); }
      const [r0, g0, b0] = col.map(Math.round);
      const c = center();
      const fs = (1 - gA * 0.3) * (1 + flare * 0.6) * g; // 불 크기
      const bx = c.x, by = c.y + 40 + gA * 42; // 불 바닥
      const flick = 0.86 + Math.sin(t / 90) * 0.06 + Math.sin(t / 37) * 0.04 + Math.random() * 0.04;

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      // 주변을 물들이는 빛
      const halo = ctx.createRadialGradient(bx, by - 40, 0, bx, by - 40, (260 + flare * 120) * g + 1);
      halo.addColorStop(0, `rgba(${r0},${g0},${b0},${(0.3 + flare * 0.25) * flick})`);
      halo.addColorStop(0.4, `rgba(${r0},${g0},${b0},${0.08 * flick})`);
      halo.addColorStop(1, `rgba(${r0},${g0},${b0},0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = 'lighter';
      // 떠다니는 빛가루 — 손가락을 피해 감
      motes.forEach((m) => {
        let x = m.x * W, y = m.y * H;
        const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
        if (d < 90 && d > 0) { m.vx += (dx / d) * 0.6 * dt; m.vy += (dy / d) * 0.6 * dt; }
        m.vx *= 0.94; m.vy *= 0.94;
        x += (m.vx + Math.sin(t / 1400 + m.ph) * 0.15) * dt;
        y += (m.vy - m.sp) * dt;
        if (y < -10) { y = H + 10; x = Math.random() * W; }
        if (x < -10) x = W + 10; else if (x > W + 10) x = -10;
        m.x = x / W; m.y = y / H;
        ctx.globalAlpha = (0.25 + 0.35 * Math.sin(t / 500 + m.ph) ** 2) * g;
        const s = m.s * 3;
        ctx.drawImage(spr, x - s, y - s, s * 2, s * 2);
      });

      // 불꽃: 바깥 색 불 + 안쪽 흰 불
      const spawn = Math.round((8 + flare * 14) * g * dt);
      for (let i = 0; i < spawn; i++) {
        const a = Math.random() * 6.28, rr = Math.random() * 18 * fs;
        const inner = Math.random() < 0.4;
        flames.push({ x: bx + Math.cos(a) * rr, y: by + Math.sin(a) * rr * 0.4, vx: (Math.random() - 0.5) * 0.6, vy: -(1.2 + Math.random() * 1.8) * (1 + flare * 0.8), life: 0, max: (inner ? 26 : 46) + Math.random() * 26, s: (inner ? 10 : 20) + Math.random() * 16, w: Math.random() * 6.28, inner });
      }
      for (let i = flames.length - 1; i >= 0; i--) {
        const p = flames[i];
        p.life += dt;
        if (p.life > p.max) { flames.splice(i, 1); continue; }
        const k = p.life / p.max;
        p.vx += ((bx - p.x) * 0.014 - lean * 0.07 + Math.sin(t / 150 + p.w) * 0.07) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const s = p.s * (1 - k * 0.8) * fs;
        ctx.globalAlpha = Math.min(1, (1 - k) * 1.6) * (p.inner ? 0.35 : 0.24);
        ctx.drawImage(p.inner ? hot : spr, p.x - s, p.y - s, s * 2, s * 2);
      }
      const core = (18 + flare * 14) * fs * flick;
      ctx.globalAlpha = 0.5;
      ctx.drawImage(hot, bx - core, by - 14 - core, core * 2, core * 2);

      // 둘레를 도는 혼불 셋 (꼬리 달린)
      spirits.forEach((s, i) => {
        s.a += s.sp * dt * (1 + flare * 3);
        const ox = bx + Math.cos(s.a) * s.r * (1 + gA * 0.5);
        const oy = by - 50 + Math.sin(s.a) * s.r * 0.38 + Math.sin(t / 700 + i) * 10;
        s.trail.unshift([ox, oy]);
        if (s.trail.length > 16) s.trail.pop();
        s.trail.forEach(([x, y], j) => {
          ctx.globalAlpha = (1 - j / 16) * 0.45 * g;
          const z = (6 - j * 0.3) * (Math.sin(s.a) > 0 ? 1.15 : 0.8);
          ctx.drawImage(j === 0 ? hot : spr, x - z, y - z, z * 2, z * 2);
        });
      });

      // 한자를 이루는 불티
      if (elOn && gpts && glyph.length < gpts.length) {
        const add = Math.min(gpts.length - glyph.length, Math.round(10 * dt) + 1);
        for (let i = 0; i < add; i++) {
          const [tx, ty] = gpts[glyph.length];
          glyph.push({ x: bx + (Math.random() - 0.5) * 20, y: by - 30, vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 5, tx, ty, ph: Math.random() * 6.28, free: 0 });
        }
      }
      if (glyph.length) {
        const gx = c.x, gy = c.y - 18;
        // 글자 뒤의 옅은 번짐
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.16 * gA;
        ctx.font = `600 ${GSIZE * 0.86}px ChosunSm, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = `rgb(${r0},${g0},${b0})`;
        ctx.shadowBlur = 40;
        ctx.fillStyle = `rgb(${r0},${g0},${b0})`;
        ctx.fillText(el[1], gx, gy + GSIZE * 0.04);
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'lighter';
        glyph.forEach((p) => {
          if (p.free > 0) p.free -= dt;
          else {
            const k = 0.035;
            p.vx += (gx + p.tx - p.x) * k * dt;
            p.vy += (gy + p.ty - p.y) * k * dt;
          }
          p.vx *= p.free > 0 ? 0.95 : 0.84;
          p.vy *= p.free > 0 ? 0.95 : 0.84;
          p.x += p.vx * dt + Math.sin(t / 400 + p.ph) * 0.12;
          p.y += p.vy * dt + Math.cos(t / 450 + p.ph) * 0.12;
          ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t / 260 + p.ph) ** 2;
          const s = 4.2;
          ctx.drawImage(Math.sin(t / 380 + p.ph) > 0.7 ? hot : spr, p.x - s, p.y - s, s * 2, s * 2);
        });
      }

      // 날아가는 불티
      if (Math.random() < (0.14 + flare * 0.6) * g * dt) embers.push({ x: bx + (Math.random() - 0.5) * 24, y: by - 40, vx: (Math.random() - 0.5) * 1.4, vy: -(1.4 + Math.random() * 2), life: 0, max: 80 + Math.random() * 60, s: 1.6 + Math.random() * 2.6 });
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += dt;
        if (e.life > e.max) { embers.splice(i, 1); continue; }
        e.vx = e.vx * 0.975 + Math.sin(t / 200 + i) * 0.04;
        e.vy = e.vy * 0.975 - 0.03;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        ctx.globalAlpha = (1 - e.life / e.max) * (0.6 + Math.random() * 0.4);
        const s = e.s * 2.6;
        ctx.drawImage(e.life < 8 ? hot : spr, e.x - s, e.y - s, s * 2, s * 2);
      }
      // 퍼지는 빛 고리
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life += dt;
        if (r.life > 55) { rings.splice(i, 1); continue; }
        if (r.life < 0) continue;
        r.r += (7 - r.life * 0.08) * dt;
        ctx.globalAlpha = (1 - r.life / 55) * 0.8;
        ctx.strokeStyle = `rgb(${r0},${g0},${b0})`;
        ctx.lineWidth = r.w;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 펼치기: 불빛 자리에서 빛의 구멍이 퍼지며 아래 사주 화면이 드러남
      if (opening > 0) {
        opening = Math.min(1, opening + 0.017 * dt);
        flare = Math.max(flare, 0.8);
        const e = opening < 0.5 ? 4 * opening ** 3 : 1 - (-2 * opening + 2) ** 3 / 2; // 천천히 → 빠르게 → 천천히
        const hx = bx, hy = by - 40;
        const R = (Math.hypot(Math.max(hx, W - hx), Math.max(hy, H - hy)) + 90) * e;
        const m = `radial-gradient(circle at ${hx}px ${hy}px, transparent ${R}px, #000 ${R + 46}px)`;
        box.style.webkitMaskImage = m;
        box.style.maskImage = m;
        // 구멍 가장자리의 빛 테
        ctx.globalCompositeOperation = 'lighter';
        const edge = ctx.createRadialGradient(hx, hy, Math.max(0, R), hx, hy, R + 70);
        edge.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - e * 0.5)})`);
        edge.addColorStop(0.25, `rgba(${r0},${g0},${b0},0.7)`);
        edge.addColorStop(1, `rgba(${r0},${g0},${b0},0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, W, H);
        // 가장자리에서 튀는 불티
        for (let i = 0; i < 4 * dt; i++) {
          const a = Math.random() * 6.28;
          embers.push({ x: hx + Math.cos(a) * (R + 30), y: hy + Math.sin(a) * (R + 30), vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 0, max: 30 + Math.random() * 20, s: 2 + Math.random() * 2.5 });
        }
        if (opening >= 1 && !doneFired) { doneFired = true; doneRef.current?.(); }
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; last = performance.now(); });
    io.observe(box);
    const pos = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const move = (e) => { [px, py] = pos(e); leanT = Math.max(-1, Math.min(1, (px - W / 2) / (W / 2))); };
    const leave = () => { leanT = 0; px = py = -999; };
    const down = (e) => {
      const [x, y] = pos(e);
      px = x; py = y;
      if (opening > 0) return;
      burst(x, y);
      const ready = nRef.current >= STEPS;
      buzz(ready ? [18, 40, 30] : 12);
      if (ready) {
        // 문장을 다 본 뒤 누르면 사주를 펼침
        window.scrollTo(0, 0);
        const r = box.getBoundingClientRect();
        Object.assign(box.style, { position: 'fixed', top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px`, minHeight: '0', zIndex: '60', margin: '0' });
        opening = 0.01;
        setLeaving(true);
        openRef.current?.(); // 아래에 사주 화면을 깔아 둠
      } else setN((v) => Math.min(STEPS, v + 1)); // 아직이면 다음 단계를 바로
    };
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('pointerdown', down);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerleave', leave);
      box.removeEventListener('pointerdown', down);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={boxRef} className={`wisp no-print${leaving ? ' is-leaving' : ''}`} style={{ '--wt': `${base.join(',')}` }} aria-label={`${who}의 첫마디`}>
      <canvas ref={canRef} className="wisp-canvas" aria-hidden="true" />
      <div className="wisp-lines">
        {lines.map((l, i) => (
          <p key={i} className={`wisp-line ${l.cls}${i < n ? ' is-on' : ''}`} style={l.cls === 'is-el' ? { '--elc': `rgb(${el[2].join(',')})` } : undefined} aria-label={l.t}>
            {/* 붓으로 쓰듯 한 글자씩 */}
            {(() => {
              let k = 0;
              return l.t.split(' ').map((w, wi) => (
                <span key={wi} className="wisp-word" aria-hidden="true">
                  {wi > 0 && ' '}
                  {[...w].map((ch) => (
                    <i key={k} style={{ animationDelay: `${k++ * 55}ms` }}>
                      {ch}
                    </i>
                  ))}
                </span>
              ));
            })()}
          </p>
        ))}
      </div>
      <div className={`wisp-pillars${partner ? ' is-pair' : ''}${n > lines.length ? ' is-on' : ''}`} aria-label="여덟 글자">
        {groups.map(([gname, cols], gi) => (
          <div key={gi} className="wisp-pgroup">
            <div className="wisp-prow">
              {cols.map(([lb, p], i) => (
                <div key={lb} className="wisp-pill" style={{ '--d': `${120 + (gi * 4 + i) * (partner ? 200 : 320)}ms` }}>
                  {p ? (
                    <>
                      <b style={{ '--c': `rgb(${EL[STEM_ELEMENT[p.stem]][2].join(',')})` }}>{p.stem}</b>
                      <b style={{ '--c': `rgb(${EL[BRANCH_ELEMENT[p.branch]][2].join(',')})`, animationDelay: 'calc(var(--d) + 160ms)' }}>{p.branch}</b>
                    </>
                  ) : (
                    <>
                      <b className="is-unknown">x</b>
                      <b className="is-unknown" style={{ animationDelay: 'calc(var(--d) + 160ms)' }}>x</b>
                    </>
                  )}
                  <small>{lb}</small>
                </div>
              ))}
            </div>
            {gname && <p className="wisp-pname" style={{ '--d': `${120 + (gi * 4 + 3) * 200}ms` }}>{gname}</p>}
          </div>
        ))}
      </div>
      <p className={`wisp-hint${n >= STEPS ? ' is-on' : ''}`}>불빛을 눌러 사주를 펼쳐 보세요</p>
    </section>
  );
}

// 펼친 뒤 여운: 화면 가장자리에 불티 몇 개가 천천히 떠오름 (누르기·읽기를 막지 않음, 2026-12-05 사용자 지시)
export function WispEmbers({ element }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    const rgb = (EL[element] || EL.earth)[2];
    const spr = glowSprite(rgb);
    let W = 0, H = 0, raf = 0, last = performance.now();
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);
    // 가장자리 쪽에서만 (가운데 글을 가리지 않게)
    const edgeX = () => (Math.random() < 0.5 ? Math.random() * 0.16 : 0.84 + Math.random() * 0.16);
    const es = Array.from({ length: 14 }, () => ({ x: edgeX(), y: Math.random(), sp: 0.12 + Math.random() * 0.25, s: 1.5 + Math.random() * 2.5, ph: Math.random() * 6.28 }));
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(2, Math.max(0, (t - last) / 16.7));
      last = t;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      es.forEach((e) => {
        e.y -= (e.sp * dt) / H;
        if (e.y < -0.05) { e.y = 1.05; e.x = edgeX(); }
        const x = e.x * W + Math.sin(t / 1300 + e.ph) * 10;
        const y = e.y * H;
        ctx.globalAlpha = 0.18 + 0.22 * Math.sin(t / 700 + e.ph) ** 2;
        const s = e.s * 3;
        ctx.drawImage(spr, x - s, y - s, s * 2, s * 2);
      });
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, [element]);
  return <canvas ref={ref} className="wisp-after no-print" aria-hidden="true" />;
}
