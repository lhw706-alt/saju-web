// 도사 초상 (2026-12-02 hanji-renewal) — 코드로 그린 웹툰풍 반신 초상, 한지·담채 바탕. 1080×1440(3:4).
// Design Ref: docs/02-design/features/hanji-renewal.design.md §5.5
// 사용자 결정: Figma·외부 생성 도구 없이 Claude 가 직접 제작 → scripts/render-dosa.mjs 가 고해상도 JPG/WebP 로 뽑음.
// 그림 속 글자는 붉은 낙관(한자)뿐 — 이름은 화면이 따로 씀.
// 도사마다 다른 점은 STYLES 의 값(머리 모양·색·옷·소품)으로만 바꿈. 공용 틀은 face/hair/robe 함수.

const W = 1080;
const H = 1440;
const CX = 540;
// 머리 묶음 배율 — 얼굴을 크게, 목을 짧게 (턱 818 → 약 880)
const HEAD = 'translate(540 600) scale(1.2) translate(-540 -560)';
const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => `${+(W - +x).toFixed(1)} ${y}`);

export const STYLES = {
  cheondung: {
    seal: '天動',
    skin: ['#f8e6d6', '#ecc9b2', '#d9a78e'],
    hair: ['#1b1715', '#2c2a33', '#56607a'],
    iris: ['#e0b04d', '#7a4a1f', '#1a110b'],
    robe: ['#fbf8f1', '#e8e0cf', '#c9bea8'],
    collar: '#28354f',
    trim: '#1f1b16',
    accent: '#b98a2e',
    halo: '#fff6e2',
    mantle: '#dde3ea',
    hairStyle: 'topknot',
    face: 'male',
    motif: 'thunder',
  },
};

// ── 바탕: 한지 + 먹 번짐 산 + 금빛 구름·번개 ──────────────────────────────
function backdrop(s) {
  return `
  <rect width="${W}" height="${H}" fill="#f2eadb"/>
  <rect width="${W}" height="${H}" filter="url(#paper)" opacity="0.9"/>
  <circle cx="${CX + 20}" cy="560" r="400" fill="url(#halo)"/>
  <g filter="url(#ink)" opacity="0.9">
    <path d="M0 1080 C120 990 210 1010 300 940 C380 880 430 900 470 960 L470 1440 L0 1440 Z" fill="url(#mtnL)"/>
    <path d="M1080 1000 C980 930 900 960 830 900 C760 840 700 880 650 960 L650 1440 L1080 1440 Z" fill="url(#mtnR)"/>
    <path d="M-40 1220 C160 1150 330 1180 520 1130 C700 1090 860 1140 1120 1110 L1120 1440 L-40 1440 Z" fill="url(#mtnF)"/>
  </g>
  ${s.motif === 'thunder' ? thunderMotif(s) : ''}`;
}

function cloud(x, y, k, color) {
  // 운문(구름 무늬) 한 송이 — 금빛 가는 선
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${color}" stroke-width="${2.2 / k}" stroke-linecap="round" opacity="0.85">
    <path d="M0 0 C-10 -24 18 -40 34 -26 C44 -50 82 -48 88 -20 C110 -28 128 -6 116 12 L-6 12 C-22 12 -20 -4 0 0 Z"/>
    <path d="M22 -12 C28 -22 40 -20 40 -10 C40 -2 30 0 28 -6"/>
    <path d="M70 -14 C74 -26 92 -24 92 -12 C92 -4 82 -2 80 -8"/>
  </g>`;
}

function thunderMotif(s) {
  return `
  ${cloud(92, 210, 1.35, s.accent)}
  ${cloud(770, 160, 1.1, s.accent)}
  ${cloud(850, 330, 0.75, s.accent)}
  <path d="M905 205 L870 300 L902 296 L856 410" fill="none" stroke="${s.accent}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity="0.55"/>
  <path d="M190 250 L172 310 L192 306 L168 372" fill="none" stroke="${s.accent}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" opacity="0.4"/>`;
}

// ── 뒷머리 (얼굴 뒤) ─────────────────────────────────────────────────────
function hairBack(s) {
  const L = 'M388 470 C368 560 372 690 392 800 C404 870 400 930 380 990 C430 960 452 900 448 820 C444 740 436 640 446 520 Z';
  return `
  <path d="M360 500 C336 330 440 236 540 236 C640 236 744 330 720 500 C736 600 742 720 760 860 C770 930 790 980 820 1020 C760 1010 712 960 694 880 C680 800 676 690 672 600 L408 600 C404 690 400 800 386 880 C368 960 320 1010 260 1020 C290 980 310 930 320 860 C338 720 344 600 360 500 Z" fill="url(#hairG)"/>
  <path d="${L}" fill="url(#hairG)"/>
  <path d="${mirror(L)}" fill="url(#hairG)"/>`;
}

// ── 앞머리·상투 ──────────────────────────────────────────────────────────
function hairFront(s) {
  const cap = 'M384 500 C370 370 450 292 540 292 C630 292 710 370 696 500 C676 440 628 398 548 392 C468 398 404 440 384 500 Z';
  const bangs = [
    'M532 300 C470 330 424 400 404 560 C424 488 452 436 500 404 Z',
    'M536 304 C504 346 470 400 456 470 C480 430 506 404 540 392 Z',
    'M552 304 C612 334 660 404 678 552 C660 488 628 436 580 404 Z',
    'M548 308 C566 350 590 396 598 462 C584 430 566 406 548 396 Z',
    'M540 300 C530 340 522 390 528 440 C534 404 544 380 560 362 Z',
    'M538 300 C496 334 440 392 414 540 C432 476 470 424 522 400 Z',
    'M540 304 C516 352 486 418 478 508 C498 452 520 420 550 398 Z',
    'M546 300 C600 330 652 392 670 528 C652 470 618 424 570 398 Z',
    'M546 306 C574 356 606 420 614 492 C598 450 578 420 552 400 Z',
    'M520 304 C500 330 470 360 452 420 C476 386 500 366 530 350 Z',
  ];
  const side = 'M444 410 C396 470 380 560 392 660 C400 740 412 800 398 920 C434 866 444 790 436 708 C428 620 426 520 452 430 Z';
  const shine = `
    <path d="M430 380 C470 340 520 326 560 328" fill="none" stroke="${s.hair[2]}" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
    <path d="M590 336 C628 346 660 372 676 404" fill="none" stroke="${s.hair[2]}" stroke-width="3.5" stroke-linecap="round" opacity="0.45"/>
    <path d="M412 520 C418 470 434 430 458 404" fill="none" stroke="${s.hair[2]}" stroke-width="2.5" stroke-linecap="round" opacity="0.35"/>`;
  const knot =
    s.hairStyle === 'topknot'
      ? `
    <ellipse cx="${CX}" cy="236" rx="62" ry="52" fill="url(#hairG)"/>
    <path d="M492 262 C510 282 570 282 588 262 L590 284 C570 300 510 300 490 284 Z" fill="${s.accent}"/>
    <path d="M500 220 C520 200 556 196 580 214" fill="none" stroke="${s.hair[2]}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
    <g transform="translate(${CX + 4} 214) rotate(-18)">
      <path d="M-70 0 A74 74 0 1 0 70 0 A60 60 0 1 1 -70 0 Z" fill="url(#goldG)" stroke="#8a6420" stroke-width="1.5"/>
    </g>
    <line x1="430" y1="268" x2="652" y2="196" stroke="url(#goldG)" stroke-width="7" stroke-linecap="round"/>
    <circle cx="652" cy="196" r="9" fill="url(#goldG)"/>`
      : '';
  const shade = 'M400 520 C430 452 480 420 540 418 C600 420 650 452 680 520 C656 476 606 448 540 446 C474 448 424 476 400 520 Z';
  return `
  ${knot}
  <path d="${shade}" fill="#7a4a38" opacity="0.22" filter="url(#soft)"/>
  <path d="${cap}" fill="url(#hairG)"/>
  ${bangs.map((d) => `<path d="${d}" fill="url(#hairG)"/>`).join('')}
  <path d="${side}" fill="url(#hairG)"/>
  <path d="${mirror(side)}" fill="url(#hairG)"/>
  ${shine}`;
}

// ── 얼굴 ─────────────────────────────────────────────────────────────────
function eye(s, flip) {
  const P = (d) => (flip ? mirror(d) : d);
  const almond = 'M428 600 C446 570 500 560 526 590 C504 620 452 626 428 600 Z';
  const id = flip ? 'eyeR' : 'eyeL';
  const cx = flip ? W - 480 : 480;
  return `
  <clipPath id="${id}"><path d="${P(almond)}"/></clipPath>
  <path d="${P(almond)}" fill="#fbf6f0"/>
  <g clip-path="url(#${id})">
    <ellipse cx="${cx}" cy="598" rx="25" ry="29" fill="url(#irisG)"/>
    <ellipse cx="${cx}" cy="598" rx="25" ry="29" fill="none" stroke="#1a110b" stroke-width="2.5" opacity="0.7"/>
    <ellipse cx="${cx}" cy="600" rx="9.5" ry="12" fill="#120b07"/>
    <path d="M${cx - 18} 612 A20 14 0 0 0 ${cx + 18} 612" fill="none" stroke="${s.iris[0]}" stroke-width="3" opacity="0.6"/>
    <path d="${P('M430 588 C452 566 500 560 526 588 L526 600 C500 580 452 584 430 604 Z')}" fill="#6b3d2a" opacity="0.28"/>
    <circle cx="${cx - (flip ? -9 : 9)}" cy="589" r="6.5" fill="#fff"/>
    <circle cx="${cx + (flip ? -8 : 8)}" cy="608" r="2.8" fill="#fff" opacity="0.85"/>
  </g>
  <path d="${P('M424 604 C440 572 498 556 528 588 C500 566 448 574 424 604 Z')}" fill="#1d1410" stroke="#1d1410" stroke-width="5" stroke-linejoin="round"/>
  <path d="${P('M428 600 C420 596 412 588 408 578 C418 588 426 592 434 592 Z')}" fill="#1d1410"/>
  <path d="${P('M436 612 C446 620 456 624 466 626')}" fill="none" stroke="#3a2418" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
  <path d="${P('M444 578 C462 560 500 556 518 572')}" fill="none" stroke="#9a6450" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
  <path d="${P('M446 612 C466 622 494 622 512 606')}" fill="none" stroke="#a46a55" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>`;
}

function face(s) {
  const outline = 'M398 470 C396 548 410 612 440 664 C470 716 508 754 540 764 C572 754 610 716 640 664 C670 612 684 548 682 470 C676 380 612 332 540 332 C468 332 404 380 398 470 Z';
  const brow = 'M426 554 C454 534 498 528 526 538 C498 538 458 544 426 554 Z';
  return `
  <clipPath id="faceClip"><path d="${outline}"/></clipPath>
  <path d="${outline}" fill="url(#skinG)" stroke="#8c5a46" stroke-width="2.4" stroke-opacity="0.55"/>
  <g clip-path="url(#faceClip)">
  <path d="M640 520 C658 590 650 642 622 692 C602 726 574 750 548 760 C588 742 624 702 642 654 C660 606 662 560 640 520 Z" fill="${s.skin[2]}" opacity="0.35"/>
  <path d="M410 500 C470 470 610 470 672 500 C640 470 600 452 540 452 C480 452 440 470 410 500 Z" fill="${s.skin[2]}" opacity="0.3"/>
  <ellipse cx="452" cy="650" rx="38" ry="15" fill="#f0a49a" opacity="0.32" filter="url(#soft)"/>
  <ellipse cx="628" cy="650" rx="38" ry="15" fill="#f0a49a" opacity="0.32" filter="url(#soft)"/>
  </g>
  <path d="${brow}" fill="#2a1f19"/>
  <path d="${mirror(brow)}" fill="#2a1f19"/>
  ${eye(s, false)}
  ${eye(s, true)}
  <path d="M549 614 C554 636 557 654 550 668" fill="none" stroke="#b9826c" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M530 674 C538 680 548 680 556 674" fill="none" stroke="#b9826c" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
  <path d="M518 710 C530 718 552 718 565 708" fill="none" stroke="#a24f45" stroke-width="3.2" stroke-linecap="round"/>
  <ellipse cx="541" cy="721" rx="14" ry="4" fill="#e59b8e" opacity="0.5"/>
  <g transform="translate(${CX + 2} 446)">
    <circle r="16" fill="${s.accent}" opacity="0.18" filter="url(#soft)"/>
    <path d="M0 -11 L5 0 L0 11 L-5 0 Z" fill="url(#goldG)"/>
  </g>`;
}

function neck(s) {
  return `
  <path d="M494 700 L586 700 L600 900 L480 900 Z" fill="url(#skinG)"/>
  <path d="M494 724 C514 764 566 764 586 724 L590 774 C566 800 514 800 490 774 Z" fill="${s.skin[2]}" opacity="0.5"/>`;
}

// ── 옷 ───────────────────────────────────────────────────────────────────
function robe(s) {
  const band2 = 'M612 912 C600 1010 540 1120 440 1260 L392 1236 C482 1112 548 1004 566 910 Z';
  const dongjeong = 'M612 912 C606 960 590 1006 566 1052 L548 1040 C570 998 584 954 590 910 Z';
  return `
  <path d="M120 1440 C130 1160 240 1010 420 934 L540 990 L660 934 C840 1010 950 1160 960 1440 Z" fill="url(#robeG)"/>
  <path d="M470 916 L540 1000 L610 916 C590 1010 570 1060 540 1100 C510 1060 490 1010 470 916 Z" fill="${s.robe[1]}"/>
  <path d="M468 912 C480 990 520 1060 600 1160 L640 1128 C570 1040 530 980 516 910 Z" fill="${s.collar}"/>
  <path d="${band2}" fill="${s.collar}"/>
  <path d="${dongjeong}" fill="#f9f6ef"/>
  ${[0, 1, 2, 3].map((i) => {
    const t = 0.22 + i * 0.2;
    const x = 589 - (589 - 416) * t;
    const y = 911 + (1248 - 911) * t;
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(-54) scale(0.32)">${spiral(s.accent)}</g>`;
  }).join('')}
  <path d="M300 1100 C330 1200 340 1320 330 1440" fill="none" stroke="${s.robe[2]}" stroke-width="3" opacity="0.7"/>
  <path d="M780 1100 C752 1200 744 1320 752 1440" fill="none" stroke="${s.robe[2]}" stroke-width="3" opacity="0.7"/>
  <path d="M200 1220 C230 1300 236 1380 232 1440" fill="none" stroke="${s.robe[2]}" stroke-width="2" opacity="0.5"/>
  <path d="M120 1440 C126 1200 210 1040 380 954 C330 1060 300 1220 300 1440 Z" fill="${s.mantle || '#dfe3e8'}" opacity="0.92"/>
  <path d="M960 1440 C954 1200 870 1040 700 954 C750 1060 780 1220 780 1440 Z" fill="${s.mantle || '#dfe3e8'}" opacity="0.92"/>
  <path d="M300 1440 C300 1220 330 1060 380 954" fill="none" stroke="${s.robe[2]}" stroke-width="3" opacity="0.8"/>
  <path d="M780 1440 C780 1220 750 1060 700 954" fill="none" stroke="${s.robe[2]}" stroke-width="3" opacity="0.8"/>
  <path d="M180 1300 C200 1240 230 1180 270 1130" fill="none" stroke="#a9b0bb" stroke-width="2.5" opacity="0.6"/>
  <path d="M900 1300 C880 1240 850 1180 810 1130" fill="none" stroke="#a9b0bb" stroke-width="2.5" opacity="0.6"/>
  <path d="M420 934 C460 960 500 980 540 990 C580 980 620 960 660 934 C640 990 600 1020 540 1030 C480 1020 440 990 420 934 Z" fill="${s.robe[2]}" opacity="0.35"/>`;
}

function spiral(color) {
  return `<path d="M-40 0 C-40 -30 0 -40 16 -20 C30 -2 12 16 -2 8 C-12 2 -6 -10 4 -8 M16 -20 C30 -40 64 -36 70 -10 C76 14 52 26 40 12" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"/>`;
}

function seal(s) {
  const [a, b] = [...s.seal];
  return `
  <g transform="translate(902 1236) rotate(-4)" filter="url(#rough)">
    <rect x="0" y="0" width="112" height="112" rx="10" fill="#b3261e"/>
    <rect x="9" y="9" width="94" height="94" rx="6" fill="none" stroke="#f6ead8" stroke-width="3"/>
    <text x="56" y="52" text-anchor="middle" font-family="ChosunSm, 'Noto Serif KR', serif" font-size="40" fill="#f8eee0">${a}</text>
    <text x="56" y="94" text-anchor="middle" font-family="ChosunSm, 'Noto Serif KR', serif" font-size="40" fill="#f8eee0">${b}</text>
  </g>`;
}

function defs(s) {
  return `<defs>
  <filter id="paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85 0.03" numOctaves="3" seed="11"/>
    <feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.34  0 0 0 0 0.2  0 0 0 0.16 0"/>
  </filter>
  <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="38"/>
    <feGaussianBlur stdDeviation="5"/>
  </filter>
  <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>
  <filter id="soft"><feGaussianBlur stdDeviation="7"/></filter>
  <radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${s.halo}" stop-opacity="0.95"/><stop offset="0.6" stop-color="${s.halo}" stop-opacity="0.35"/><stop offset="1" stop-color="${s.halo}" stop-opacity="0"/></radialGradient>
  <linearGradient id="mtnL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3e" stop-opacity="0.32"/><stop offset="1" stop-color="#3a3a3e" stop-opacity="0"/></linearGradient>
  <linearGradient id="mtnR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3e" stop-opacity="0.24"/><stop offset="1" stop-color="#3a3a3e" stop-opacity="0"/></linearGradient>
  <linearGradient id="mtnF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6470" stop-opacity="0.22"/><stop offset="1" stop-color="#5b6470" stop-opacity="0.04"/></linearGradient>
  <linearGradient id="hairG" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${s.hair[1]}"/><stop offset="0.55" stop-color="${s.hair[0]}"/><stop offset="1" stop-color="${s.hair[0]}"/></linearGradient>
  <linearGradient id="skinG" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${s.skin[0]}"/><stop offset="1" stop-color="${s.skin[1]}"/></linearGradient>
  <radialGradient id="irisG" cx="50%" cy="62%" r="60%"><stop offset="0" stop-color="${s.iris[0]}"/><stop offset="0.55" stop-color="${s.iris[1]}"/><stop offset="1" stop-color="${s.iris[2]}"/></radialGradient>
  <linearGradient id="goldG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc98"/><stop offset="0.5" stop-color="#c99a3e"/><stop offset="1" stop-color="#8a6420"/></linearGradient>
  <linearGradient id="robeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.robe[0]}"/><stop offset="0.7" stop-color="${s.robe[1]}"/><stop offset="1" stop-color="${s.robe[2]}"/></linearGradient>
  </defs>`;
}

export function dosaPortraitSvg(id) {
  const s = STYLES[id];
  if (!s) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  ${defs(s)}
  ${backdrop(s)}
  <g transform="${HEAD}">${hairBack(s)}${neck(s)}</g>
  <g transform="translate(0 -70) scale(1 1.051)">${robe(s)}</g>
  <g transform="${HEAD}">${face(s)}${hairFront(s)}</g>
  ${seal(s)}
</svg>`;
}
