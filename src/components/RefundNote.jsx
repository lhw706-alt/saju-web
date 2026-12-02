// 결제 버튼 바로 아래 청약철회 제한 안내 (2026-11-16 — 전자상거래법 제17조: 디지털 콘텐츠는 사기 전에 환불 제한을 알려야 제한이 인정됨)
// 2026-12-02 hanji-renewal: 금전 대신 단건결제 문구. 소원·등불 정성은 text 로 따로
export default function RefundNote({ what = '풀이', text }) {
  return <p className="refund-note">{text || `결제한 ${what}는 제공받은 후에는 청약철회(환불)가 어려워요. 서비스 잘못으로 받지 못하면 결제를 취소해 드려요.`}</p>;
}
