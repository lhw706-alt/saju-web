// 결제 버튼 바로 아래 한 줄 (2026-12-05 사용자 지시 — 환불 설명은 길게 쓰지 않고 이용약관으로)
// 디지털 콘텐츠 청약철회 제한은 이용약관 제7조의3(환불)과 무료 맛보기로 알림. text·what 은 예전 호출 호환용(쓰지 않음)
export default function RefundNote() {
  return (
    <p className="refund-note">
      결제하면 <a href="/privacy">개인정보 처리방침</a>과 <a href="/terms">서비스 이용약관</a>에 동의한 것으로 봐요.
    </p>
  );
}
