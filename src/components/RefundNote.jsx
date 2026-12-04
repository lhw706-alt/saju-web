// 결제 버튼 바로 아래 청약철회 제한 안내 (2026-11-16 — 전자상거래법 제17조: 디지털 콘텐츠는 사기 전에 환불 제한을 알려야 제한이 인정됨)
// 2026-12-02 hanji-renewal: 금전 대신 단건결제 문구. 소원·등불 정성은 text 로 따로
// 2026-12-04: 결제 확인 창을 없애서 약관 동의 문구도 여기에
export default function RefundNote({ what = '풀이', text }) {
  return (
    <p className="refund-note">
      {text || `결제한 ${what}는 받은 뒤에는 청약철회(환불)가 어려워요. 서비스 잘못으로 받지 못하면 결제를 취소해 드려요.`} 결제하면 <a href="/terms#refund">이용약관</a>에 동의한 것으로 봐요.
    </p>
  );
}
