// 풀이를 쓰는 중 표시 (2026-12-17 사용자 지시 — 글자만 있으면 멈춘 건지 쓰는 중인지 몰라서)
// 붓끝이 움직이는 글자 + 흐르는 빛 + 한 줄씩 그려지는 먹 줄. 결제 뒤 장 쓰기·더 묻기 답 기다림에 같이 씀.
export default function Writing({ text, sub, lines = 3, className = '' }) {
  return (
    <div className={`writing no-print ${className}`} role="status" aria-live="polite">
      <p className="writing-label">
        <span className="writing-pen" aria-hidden="true" />
        <span className="writing-text">{text}</span>
        <span className="writing-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </p>
      <div className="writing-lines" aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <i key={i} style={{ '--i': i }} />
        ))}
      </div>
      {sub && <p className="writing-sub">{sub}</p>}
    </div>
  );
}
