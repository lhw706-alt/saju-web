// 도사 화면을 어두운 바탕으로 (2026-12-03 사용자 지시: 모든 도사 풀이 진행을 대화·다크 UI 로 통일)
// 이야기 레포트(.srep)와 같은 바탕·위 줄(나가기 + 도사 이름)을 두르고, 안쪽의 기존 화면은 밤 토큰(.theme-night + .dk)으로 어둡게 바꿔 그대로 씀.
// 타로·띠별 운세·풀이 책에서 사용. 머리 메뉴·아래 탭·푸터는 body:has(.srep) 규칙으로 숨겨짐.
import { useNavigate } from 'react-router-dom';
import { dosaById } from '../lib/dosas.js';

export default function DarkPage({ dosa, className = '', children }) {
  const navigate = useNavigate();
  const d = dosaById(dosa);
  return (
    <div className={`srep theme-night dk ${className}`} style={d ? { '--ring': d.tone[0], '--ring-deep': d.tone[1] } : undefined}>
      <div className="srep-top no-print">
        <button type="button" onClick={() => navigate('/')} aria-label="나가기">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
        {d && (
          <p>
            {d.name} <span>{d.hanja}</span>
          </p>
        )}
      </div>
      <div className="dk-body">{children}</div>
    </div>
  );
}
