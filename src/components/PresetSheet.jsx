// 입력했던 정보 불러오기 — 손잡이가 있는 아래 시트 (2026-12-06 사용자 지시)
// 이름 단계(입력 첫 단계)에서 이 브라우저에 기억한 정보가 있을 때만 저절로 올라옴. 세로 목록(최대 3줄 — 2026-12-06 사용자 지시, PC 에서 가로 넘기기가 잘 안 돼서)(이름·생년월일·시각·성별·태어난 곳),
// 카드를 누르면 그 정보로 바로 풀이, 연필 = 이 자리에서 수정, 휴지통 = 지우기. 최대 3명(storage.js MAX_PRESETS) — 회원·비회원 같음.
// 회원의 '내 정보'(마이페이지에 등록한 사주 정보)는 맨 앞 카드(수정은 계정에 저장, 지우기 없음).
// 손잡이를 아래로 끌거나 바깥을 누르거나 '새로 입력할게요'를 누르면 닫힘.
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CITIES } from '../lib/saju.js';
import { removePreset, updatePreset } from '../lib/storage.js';
import { presetMain } from '../lib/presetText.js';
import { askConfirm } from './ConfirmHost.jsx';
import { EditPanel } from './SavedPresets.jsx';

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (x) => [x.calendar, x.leap ? 1 : 0, x.year, x.month, x.day, x.timeKnown ? `${x.hour}:${x.minute || 0}` : '-', x.gender, x.city].join('|');

function Pencil() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.21a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  );
}
function Trash() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

export default function PresetSheet({ presets, mine, onPick, onClose, onChange, onMine }) {
  const [editing, setEditing] = useState(null); // 카드 key
  const [drag, setDrag] = useState(0);
  const start = useRef(null);
  const others = mine ? presets.filter((x) => keyOf(x) !== keyOf(mine)) : presets;
  const cards = [...(mine ? [{ ...mine, _mine: true }] : []), ...others].slice(0, 3);
  const cur = editing && cards.find((x) => (x._mine ? 'mine' : keyOf(x)) === editing);

  const saveEdit = async (data) => {
    if (cur._mine) {
      const { name, ...birth } = data; // eslint-disable-line no-unused-vars
      const r = await fetch('/api/auth/birth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ input: birth }) }).catch(() => null);
      const d = await r?.json().catch(() => ({}));
      if (!r?.ok) return d?.error || '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
      onMine?.(d.birth || birth);
    } else {
      onChange(updatePreset(cur, data));
    }
    setEditing(null);
    return '';
  };
  const del = async (x) => {
    if (!(await askConfirm({ title: '이 정보를 지울까요?', message: `${x.name ? `${x.name} · ` : ''}${presetMain(x)} 정보를 지워요.`, ok: '지우기' }))) return;
    onChange(removePreset(x));
    setEditing(null);
  };

  // 손잡이 끌어서 닫기
  const down = (e) => {
    start.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => start.current != null && setDrag(Math.max(0, e.clientY - start.current));
  const up = () => {
    if (start.current == null) return;
    start.current = null;
    if (drag > 70) onClose();
    setDrag(0);
  };

  // 도사 창(.dtalk) 안이면 그 안에(어두운 색 토큰을 그대로), 아니면 body 에 — 폼 상자 안 transform 에 갇히지 않게
  const host = (typeof document !== 'undefined' && document.querySelector('.dtalk')) || document.body;
  return createPortal(
    <div className="psheet-overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="psheet" role="dialog" aria-modal="true" aria-labelledby="psheet-title" style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}>
        <div className="psheet-grip" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="button" tabIndex={0} aria-label="닫기" onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && onClose()}>
          <span />
        </div>
        <h2 id="psheet-title" className="psheet-title">방문하신 적이 있네요</h2>
        <p className="psheet-sub">전에 입력하신 사주 정보예요. 고르시면 다시 적지 않고 바로 이어서 볼 수 있어요.</p>
        <ul className="psheet-list">
          {cards.map((x) => {
            const k = x._mine ? 'mine' : keyOf(x);
            const city = CITIES.find((c) => c.id === x.city)?.name || '';
            return (
              <li key={k} className={`psheet-card${editing === k ? ' is-editing' : ''}`}>
                <div className="psheet-line">
                <button type="button" className="psheet-main" onClick={() => onPick(x)} aria-label={`${x.name || (x._mine ? '내 정보' : '')} ${presetMain(x)} 정보로 보기`}>
                  <span className="psheet-name">{x._mine ? <em>내 정보</em> : x.name || '이름 없음'}</span>
                  <span className="psheet-meta">
                    <b>
                      {x.year}.{pad(x.month)}.{pad(x.day)}
                      {x.calendar === 'lunar' ? ' (음)' : ''}
                    </b>
                    {' · '}
                    {x.timeKnown ? `${pad(x.hour)}:${pad(x.minute || 0)}` : '시각 모름'} · {x.gender === 'male' ? '남성' : '여성'}
                    {city ? ` · ${city}` : ''}
                  </span>
                </button>
                <div className="psheet-acts">
                  <button type="button" aria-label="수정" aria-expanded={editing === k} onClick={() => setEditing(editing === k ? null : k)}>
                    <Pencil />
                  </button>
                  {!x._mine && (
                    <button type="button" aria-label="지우기" onClick={() => del(x)}>
                      <Trash />
                    </button>
                  )}
                </div>
                </div>
                {editing === k && <EditPanel key={editing} value={x} isMine={!!x._mine} withName onSave={saveEdit} onDelete={() => del(x)} onCancel={() => setEditing(null)} />}
              </li>
            );
          })}
        </ul>
        <button type="button" className="psheet-new" onClick={onClose}>
          새로 입력할게요
        </button>
      </div>
    </div>,
    host
  );
}
