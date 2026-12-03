// 도사 상품 카드 (2026-12-02 hanji-renewal → 같은 날 사용자 지시로 흰 바탕·레퍼런스 구성)
// 그림 자리: 도사 그림이 아직 없어서(사용자 지시: 시안 대신 빈 자리) 도사 색 그라데이션 + 큰 한자 무늬 + 포스터 제목('○○의 / 제목')으로 채움.
// 그림이 생기면 dosas.js 의 art: true → public/dosa/<id>@540.webp 를 같은 자리에 깔고 제목만 위에 얹음.
import { dosaById, dosaOfItem, portraitSrc, productArtSrc } from '../lib/dosas.js';
import MenuIcon from './MenuIcon.jsx';
import { CARD_SAY, CARD_BADGE } from '../lib/contents.js';

// 도사가 없는 콘텐츠(부적·번호 등)는 오행 색으로
const EL_TONE = {
  wood: ['#3f7a5a', '#12291d', '#bff0cf'],
  fire: ['#b8455b', '#4a1222', '#ffc2cc'],
  earth: ['#a07a2e', '#3a2a0e', '#ffe2a0'],
  metal: ['#5d6470', '#1b1e24', '#e3e7ef'],
  water: ['#2f4f7a', '#0e1a2c', '#b7d3ff'],
};
const toneOf = (c, d) => d?.tone || EL_TONE[c?.el] || EL_TONE.earth;

// 그림 비율이 칸 비율과 8% 안쪽으로 비슷하면 칸을 꽉 채움(cover, 가장자리 조금만 잘림) — 빈 띠가 생기지 않게 (2026-12-03 사용자 지시)
// 많이 다르면 그대로 전체 보여 주기(contain + 흐린 배경). 많이 다른 그림 목록은 docs/assets/dosa-fit-request.md
export function fitArt(e) {
  const img = e.currentTarget;
  const box = img.parentElement;
  if (!box || !img.naturalWidth) return;
  // 2026-12-03 사용자 지시 "비율 좀 신경써": 자르지도(cover) 늘이지도 않고 칸을 그림 비율 그대로 맞춤
  box.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
  box.classList.add("is-fit");
  box.classList.remove("is-crop");
  // 가로로 넘기는 카드 줄: 그림마다 비율이 조금씩 달라 높이가 들쭉날쭉 → 높이는 기본 3:5 카드에 맞추고 폭을 그림 비율대로 (2026-12-03 사용자 지시 '높이가 안 맞아')
  const li = box.closest('.hrow:not(.is-mini):not(.is-story):not(.is-wide):not(.rvs) > li');
  if (li) {
    if (!li.dataset.base) li.dataset.base = String(parseFloat(getComputedStyle(li).flexBasis) || li.offsetWidth);
    li.style.flexBasis = `${Math.round((Number(li.dataset.base) / 0.6) * (img.naturalWidth / img.naturalHeight))}px`;
  }
}

export function DosaArt({ c, dosa, kicker, title, size = 'card' }) {
  const [top, bottom, glow] = toneOf(c, dosa);
  const style = { '--art-top': top, '--art-bottom': bottom, '--art-glow': glow };
  // 도사 그림이 있으면 그림 속 이름 글씨·띠가 곧 제목 — 위에 글자를 얹지 않음 (2026-12-02 사용자 지시)
  if (dosa?.art) {
    // 상품별 그림(띠에 상품 이름)이 있으면 그것, 없으면 도사 그림
    const card = productArtSrc(c?.id, 'card') || portraitSrc(dosa, 'card');
    const plate = productArtSrc(c?.id, 'plate') || portraitSrc(dosa, 'plate');
    const wide = productArtSrc(c?.id, 'wide'); // 가로 배너 통그림이 있으면 그것 한 장
    if (size === 'wide' && wide) {
      return (
        <span className="art is-wide has-img is-whole" style={style} aria-hidden="true">
          <img src={wide} alt="" loading="lazy" decoding="async" />
        </span>
      );
    }
    return size === 'wide' ? (
      <span className="art is-wide has-img" style={{ ...style, '--plate': `url(${plate})` }} aria-hidden="true">
        <img className="art-face" src={portraitSrc(dosa, 'face')} alt="" loading="lazy" decoding="async" />
        <img className="art-plate" src={plate} alt="" loading="lazy" decoding="async" />
      </span>
    ) : (
      <span className={`art is-${size} has-img`} style={size === 'hero' ? { ...style, '--hero': `url(${portraitSrc(dosa, 'hero')})` } : { ...style, '--img': `url(${card})` }} aria-hidden="true">
        <img src={size === 'hero' ? portraitSrc(dosa, 'hero') : card} alt="" loading={size === 'hero' ? 'eager' : 'lazy'} decoding="async" onLoad={fitArt} />
      </span>
    );
  }
  return (
    <span className={`art is-${size}`} style={style} aria-hidden="true">
      <span className="art-mark">{c?.glyph || dosa?.hanja?.[0] || '天'}</span>
      <span className="art-text">
        {kicker !== '' && <span className="art-kicker">{kicker ?? (dosa && !dosa.supporting ? `${dosa.name}의` : '')}</span>}
        <span className="art-title">{title ?? c?.title}</span>
      </span>
    </span>
  );
}

// 예전 이름 (DosaPage·StartIntro·결과 화면에서 씀): 초상 자리
export function DosaPortrait({ dosa, size = 'card', className = '' }) {
  const src = portraitSrc(dosa, size === 'thumb' ? 'face' : 'card');
  const [top, bottom, glow] = toneOf(null, dosa);
  return (
    <span className={`dosa-ph is-${size}${className ? ` ${className}` : ''}`} style={{ '--art-top': top, '--art-bottom': bottom, '--art-glow': glow }} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <span className="dosa-ph-seal">{dosa?.hanja || '天文'}</span>}
    </span>
  );
}

// 메인·도사 화면의 상품 카드: 그림(포스터 제목) → 상품명 → 한 줄 질문
// variant: card(세로 3:4) · wide(가로 배너)
// byline: 메인 카드 — 제목 = 풀이 이름, 아래 = 무엇을 알 수 있는지 한 줄(CARD_SAY) (2026-12-03 사용자 지시: 도사 이름은 빼고)
export function DosaCard({ c, dosaId, onOpen, id, variant = 'card', byline = false }) {
  const d = dosaOfItem(c?.id) || dosaById(dosaId); // 상품마다 맡은 도사 그림 (묶음 도사는 맡은 도사가 없을 때만)
  const soon = c.status !== 'live';
  const badge = !soon && variant === 'card' ? CARD_BADGE[c.id] : null;
  return (
    <button type="button" id={id} className={`dcard is-${variant}${soon ? ' is-soon' : ''}`} onClick={() => onOpen(c)}>
      <DosaArt c={c} dosa={d} size={variant} kicker={variant === 'wide' ? (soon ? '준비중이에요' : c.hook || c.desc) : undefined} />
      {badge && (
        <span className={`dcard-badge is-${badge.kind}`}>
          {badge.label || badge.text}
        </span>
      )}
      {(variant !== 'wide' || d?.art) && (
        <>
          <strong className="dcard-title">{c.title}</strong>
          {badge?.label && <span className="dcard-tease">{badge.text}</span>}
          <span className="dcard-hook">{soon ? '준비중이에요' : (byline && CARD_SAY[c.id]) || c.hook || c.desc}</span>
        </>
      )}
    </button>
  );
}

// 도사가 맡은 풀이 목록 (메인 도사 묶음·도사 소개 — 같은 그림을 줄지어 반복하지 않게, 2026-12-02 디자인 전면 수정)
// 앞 아이콘은 무엇인지 바로 알 수 있는 선 아이콘(MenuIcon) — 한자 동그라미는 뜻을 몰라 뺌 (2026-12-02 사용자 지시)
export function ItemRows({ dosa, list, onOpen }) {
  return (
    <ul className="hcur-list">
      {list.map((c) => {
        const soon = c.status !== 'live';
        return (
          <li key={c.id}>
            <button type="button" id={`card-${c.id}`} className={`hcur-row${soon ? ' is-soon' : ''}`} onClick={() => onOpen(c)}>
              <MenuIcon id={c.id} className="hcur-ic" />
              <span className="hcur-text">
                <strong>{c.title}</strong>
                <span>{soon ? '준비중이에요' : c.hook || c.desc}</span>
              </span>
              <span className="hcur-go" aria-hidden="true">›</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// 결과 화면 맨 위 도사 머리줄: 작은 초상 + 이름 + 대사 (M4)
export function DosaHost({ dosa }) {
  if (!dosa) return null;
  return (
    <div className="dosa-host">
      <DosaPortrait dosa={dosa} size="thumb" />
      <span className="dosa-host-text">
        <strong>
          {dosa.name} <span className="dosa-host-hanja">{dosa.hanja}</span>
        </strong>
        <span>{dosa.line}</span>
      </span>
    </div>
  );
}
