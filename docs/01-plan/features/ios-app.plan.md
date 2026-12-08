# 아이폰 앱 (ios-app) — Plan

2026-12-08 사용자 지시: 애플 개발자 계정 승인 전에, 맥 Xcode 에서 바로 열어 시험할 수 있는 iOS 앱을 미리 만든다. 결제는 애플 인앱결제.

## 목표
- 앱스토어에서 내려받는 아이폰 앱 '사주천문'.
- 앱 = Capacitor 껍데기가 https://sajucheonmun.com 을 띄움(로그인 쿠키·카카오·풀이 서버를 그대로 씀, 사이트를 배포하면 앱도 바로 바뀜).
- 앱에서 유료 풀이는 스마트로 대신 **애플 인앱결제(StoreKit 2, 소모성 상품)**. 같은 서버 주문(orders)·산 상품(purchases)을 그대로 씀.
- 카카오 로그인이 있으므로 **Apple로 로그인**(심사 지침 4.8) 추가.

## 범위
1. Capacitor 9 iOS 프로젝트 `saju-web/ios` (appId com.innozero.sajucheonmun), 연결이 끊겼을 때 보이는 오프라인 화면(`app-shell/`).
2. 네이티브 결제 플러그인(Swift) `SajuStore` — 상품 정보·구매(appAccountToken = 주문 토큰)·끝내기·끝나지 않은 거래 목록.
3. 개발자 계정 없이 Xcode 시뮬레이터에서 시험하는 `Products.storekit` + 서버의 Xcode 환경 허용(환경 변수, 실제 사이트에선 끔).
4. 서버 `/api/pay/apple/*` — 주문 만들기(order) · 거래 확인(verify, 애플 서명·번들·상품·토큰·한 번만) · 환불 알림(notify, App Store Server Notifications V2).
5. 화면: 앱이면 결제 버튼이 인앱결제로, 가격은 애플 가격, 스마트로·비회원 결제 숨김, 메타 픽셀 끔(ATT).
6. Apple로 로그인: 앱(네이티브 버튼) → 서버가 identityToken 을 애플 공개키로 확인 → 회원(id `a_…`).
7. 맥에서 할 일 안내: `docs/ios-app.md`.

## 하지 않는 것(지금)
- 앱 안 외부 결제 안내 링크(지침 3.1.1 위반).
- 안드로이드 앱.
- 푸시 알림·위젯(지침 4.2 대비로 다음 단계 후보 — 문서에 적음).

## 완료 기준
- `npm run build`·`npm test` 통과, 서버 애플 결제 시나리오 시험 통과.
- 사이트(브라우저)는 지금과 똑같이 동작(스마트로 흐름 그대로).
- 맥에서 `npx cap sync ios` → Xcode 실행 → 시뮬레이터에서 StoreKit 테스트 결제까지 따라 할 수 있는 문서.
