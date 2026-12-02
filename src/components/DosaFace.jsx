// 도사 얼굴 동그라미 (2026-12-03 사용자 지시: 천동이 캐릭터를 모두 빼고 맡은 도사 그림으로)
// 예전 3D 천동이(Mascot3D) 자리·로그인 권유·마이페이지 프로필 등에 씀. busy = 고르는 중·섞는 중(고리가 빨리 돎)
import { dosaById, portraitSrc } from '../lib/dosas.js';

export default function DosaFace({ id = 'cheondung', busy = false, size = 'lg', className = '' }) {
  const d = dosaById(id) || dosaById('cheondung');
  return (
    <span className={`dface is-${size}${busy ? ' is-busy' : ''}${className ? ` ${className}` : ''}`} style={{ '--ring': d.tone?.[0], '--ring-2': d.tone?.[2] }} aria-hidden="true">
      <span className="dface-ring" />
      {d.art ? <img src={portraitSrc(d, 'face')} alt="" decoding="async" /> : <span className="dface-hanja">{d.hanja}</span>}
    </span>
  );
}

// 도사 얼굴 그림을 HTML 문자열로 (dangerouslySetInnerHTML 로 그리던 자리용)
export const dosaFaceHtml = (id = 'cheondung') => {
  const d = dosaById(id) || dosaById('cheondung');
  return `<img src="${portraitSrc(d, 'face')}" alt="" decoding="async" style="width:100%;height:100%;object-fit:cover;border-radius:50%" />`;
};
