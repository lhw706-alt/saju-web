// 광고 픽셀 (2026-12-04 사용자 지시 — 메타 광고 준비, 카카오는 선택).
// ID 를 넣는 순간 픽셀이 켜지고 개인정보 처리방침의 '맞춤형 광고와 행태정보' 항목도 함께 보임 — 실제 수집과 처리방침이 늘 같게.
// 픽셀 ID 는 사이트에 공개되는 값이라 코드에 둬도 됨(비밀 키 아님). 빈 값이면 아무것도 보내지 않음.
export const META_PIXEL_ID = '';
export const KAKAO_PIXEL_ID = '';
export const adPixelsOn = () => Boolean(META_PIXEL_ID || KAKAO_PIXEL_ID);
