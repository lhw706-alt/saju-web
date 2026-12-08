# 아이폰 앱 (ios-app) — 맥 인계 문서

> 2026-12-08 윈도우 PC 에서 작업하던 Claude 가 맥의 Claude 에게 넘기는 문서.
> 맥의 Claude: **이 문서를 먼저 끝까지 읽고, 사용자에게 이미 정한 것을 다시 묻지 말 것.** 아래 '남은 작업' 순서대로 이어서 하면 됨.
> 계획 문서: `docs/01-plan/features/ios-app.plan.md`

---

## 0. 이 프로젝트 기본 규칙 (꼭 지킬 것)

- 사용자에게는 **한국어**로, 쉬운 말로. 큰 작업은 단계·예상 시간을 먼저 알리고 단계마다 한 줄 보고.
- 화면 문구는 모두 **해요체**. 화면에 **'AI' 라는 말 쓰지 않음**(도사 이름으로 부름).
- 글자 굵기 최대 600. 색은 `src/styles/tokens.css` 토큰(새 코드에 hex 직접 쓰지 않기).
- **push 는 사용자 승인 후에만.** 커밋 작성자 `lhw706-alt <354495190+lhw706-alt@users.noreply.github.com>`(실제 이메일 금지). `main` 에 push 하면 넷리파이가 sajucheonmun.com 에 자동 배포함 → 사이트가 깨지지 않게 `npm run build`·`npm test` 통과 후에만.
- 생년월일시는 서버에 저장·로그하지 않음. 수집 항목·위탁 업체가 바뀌면 `src/pages/Privacy.jsx`(처리방침)도 고침.
- 브라우저 기본 confirm/alert 대신 `src/components/ConfirmHost.jsx`(askConfirm / showAlert).
- 로컬 미리보기 `npm run dev` 는 가짜 로그인·가짜 풀이(토큰 0원)·가짜 결제창이 있음(`vite.config.js`, `dev/fakeReading.mjs`).
- 사이트 전체 안내 문서(`../CLAUDE.md`)는 사업자 정보가 있어 GitHub 에 없음. 사용자가 따로 옮겨 주면 그것도 읽을 것.

---

## 1. 사용자가 이미 정한 것 (다시 묻지 말 것)

| 항목 | 결정 |
|---|---|
| 앱 방식 | 앱스토어에서 내려받는 앱. **Capacitor 껍데기가 https://sajucheonmun.com 을 띄움**(사이트 배포 = 앱도 바로 바뀜) |
| 결제 | **애플 인앱결제(StoreKit 2, 소모성 상품)**. 앱 안에서는 스마트로 결제·외부 결제 링크 없음(심사 지침 3.1.1) |
| 로그인 | 카카오·이메일 그대로 + **Apple로 로그인** 추가(지침 4.8) |
| 개발자 계정 | 아직 승인 전. 지금은 Personal Team + 시뮬레이터 + `Products.storekit` 으로 시험 |
| 작업 장소 | 맥(Xcode). 윈도우에서는 더 하지 않음 |
| 웹 결제(스마트로) | 별개로 계약 진행 중(2026-12-08 내부·카드사 심사, 계약서 초안 대기). 웹은 스마트로, 앱은 애플 |

### 인앱결제 상품 7개 (`com.innozero.sajucheonmun.` + id, 모두 소모성)

| id | 이름 | 가격(원) | 사이트 상품(item) |
|---|---|---|---|
| life | 평생 사주 | 24,000 | life |
| newyear | 신년운세 | 32,000 | newyear |
| match | 사주 궁합 | 12,900 | match |
| book5 | 풀이 책 5장 | 29,000 | love·health·spirit·child·family·money·career·year·month |
| book4 | 풀이 책 4장 | 25,000 | reunion·marriage·remarry |
| tarot1 | 타로 한 장 | 3,900 | tarot1 |
| tarot3 | 타로 세 장 | 7,900 | tarot3 |

가격은 `src/lib/products.js` 의 정가(list). 애플 가격 등급(price tier)에 똑같은 값이 없을 수 있음 → 앱 화면에는 **애플이 주는 displayPrice** 를 보여 줄 것. 같은 사람에게 한 번 열면 계속(서버 `itemKey`) — 웹과 같음.

---

## 2. 이미 끝난 것 (커밋 7e8b60d)

- `capacitor.config.json` — appId `com.innozero.sajucheonmun`, appName 사주천문, `server.url` https://sajucheonmun.com, `allowNavigation` 카카오 도메인, `appendUserAgent: "SajuCheonmunApp/1"`(사이트가 앱인지 알 수 있는 표시), 배경 #14110e.
- `app-shell/index.html` — 인터넷이 끊겼을 때 보이는 화면(errorPath).
- `ios/App/App/SajuStorePlugin.swift` — JS 이름 `SajuStore`
  - `products({ids})` → `{products:[{id, displayPrice, price, currency}]}`
  - `purchase({productId, token})` → `{status: success|cancelled|pending|unknown, jws, transactionId, productId, appAccountToken}` (token = 서버 주문의 UUID → appAccountToken)
  - `finish({transactionId})` — **서버 확인이 끝난 뒤에만** 부를 것
  - `pending()` → 끝나지 않은 거래 목록, 리스너 `transaction`(Transaction.updates)
- `ios/App/App/SajuAppleLoginPlugin.swift` — JS 이름 `SajuAppleLogin`, `signIn({nonce})` → `{identityToken, authorizationCode, name, email}` 또는 `{cancelled:true}`
- `ios/App/App/MainViewController.swift` — 위 두 플러그인 등록, `CapacitorView.swift` 가 이 화면을 씀.
- `ios/App/App/Products.storekit` — 위 상품 7개(시뮬레이터 결제 시험용).
- `App.entitlements`(Sign in with Apple), Info.plist(한국어, 세로 고정, 암호화 면제), 아이폰 전용.
- 서버용 패키지 설치됨: `@apple/app-store-server-library`, `jose`. 애플 루트 인증서 `netlify/lib/apple/AppleRootCA-G3.cer`.

---

## 3. 맥에서 처음 할 일 (사용자와 같이 확인)

```
cd saju-web
git pull
npm install
npx cap sync ios          # 윈도우에서는 링크 만들기가 실패했음 — 맥에서 꼭 다시
open ios/App/App.xcodeproj
```

1. Signing & Capabilities → Team = 사용자 Personal Team. **Personal Team 은 Sign in with Apple 을 못 씀** → 서명 오류가 나면 그 Capability 를 잠시 지움(되돌릴 것을 기억).
2. iPhone 시뮬레이터 고르고 ▶ → 앱 안에 사이트가 뜨면 성공.
3. Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration = `Products.storekit`.
   (공유 scheme 이 아직 없음 — 만들어서 커밋하면 다음부터 자동.)

---

## 진행 상황 (2026-12-08 맥)

- [x] 3. 맥 준비 — npm install · cap sync · 시뮬레이터(iPhone 18 Pro, iOS 27.2)에서 사이트 뜸 · 공유 scheme(`App.xcscheme`, StoreKit = Products.storekit) 커밋
- [x] ① 서버 — `netlify/functions/pay-apple.mjs`(order·verify·notify) + `netlify/lib/apple.mjs`, `products.js APPLE_SKU`, `checkout.revoke`(관리자 환불과 공용), 유료 풀이 게이트 `payOn || appleOn`, 앱 요청이면 `/api/pay/config` = 애플·스마트로 주문 거절. 시나리오 24개 통과
- [x] ② 화면 — `src/lib/app.js`(isApp·결제·애플 가격·끝나지 않은 거래), `pay.js startPayment` 분기, PriceOffer·결제 칸 가격 = 애플 displayPrice, 메타 픽셀 끔, 앱에서만 viewport-fit=cover + `.is-app` 상단 여백
- [x] ③ Apple로 로그인 — `/api/auth/apple/nonce`·`/api/auth/apple`(jose JWKS), 회원 `a_<sub>`, LoginModal 검은 Apple 버튼(앱만), 관리자 가입 방법, 처리방침. 시나리오 9개 통과
- [ ] ④ 시뮬레이터 실제 결제 시험 — 앱이 실제 사이트를 띄우므로, 서버가 Xcode 거래를 받으려면 **배포 미리보기**(APPLE_IAP_XCODE=1 은 미리보기에만)를 띄우고 capacitor.config.json server.url 을 잠깐 그 주소로 바꿔 시험 → 되돌림
- [ ] 개발자 승인 뒤 (아래 5.)
- [x] 앱 점검(12-08) — 아이콘·실행 화면을 기본 파란 X 에서 붉은 낙관 天 으로(아이콘 1024 알파 없음, 흰 바탕 — 사이트가 밝은 테마), 첫 화면을 다 불러올 때까지 낙관 + 회전 표시(MainViewController launch cover, 10초면 걷음 → 검은 화면 없음), 배경색·오프라인 화면 흰색. 앱(WKWebView)은 `<a download>` 를 못 받아서 부적·별마루 사진 저장은 iOS 공유 시트(app.js saveImageInApp). 소원 정성·큰 등불(금액 직접 고르는 결제)은 애플 상품이 없어 앱에선 숨김(서버도 거절). 바깥 링크는 Capacitor 가 사파리로, kakaotalk:// 등은 시스템으로 넘김
- [ ] 승인 뒤 추가: **Apple 로그인 회원 탈퇴 때 애플 토큰 철회**(심사 지침 5.1.1(v) — Sign in with Apple 키(.p8)로 client_secret 만들어 `https://appleid.apple.com/auth/revoke`. 로그인 때 authorizationCode → refresh_token 받아 두기 필요)

## 4. 남은 작업 (이 순서로)

### ① 서버 — 애플 결제 (예상 2~3시간)
새 함수 `netlify/functions/pay-apple.mjs` (`export const config = { path: [...] }` 방식, 다른 함수 참고).

- **POST `/api/pay/apple/order`** `{kind: product|tarot, item, input, returnTo, cancelTo}`
  - 로그인 회원만(`netlify/lib/session.mjs sessionOf`). 앱에서는 비회원 결제 없음.
  - `netlify/lib/checkout.mjs buildOrder(uid, body)` 재사용 → 주문에 `pg: 'apple'`, `productId`(위 표로 item → SKU), `token = crypto.randomUUID()`.
  - `saveOrder(orderId, order)` + 토큰 색인(`orders` 저장소 `t/<token>` → orderId).
  - 응답 `{orderId, productId, token}`.
- **POST `/api/pay/apple/verify`** `{orderId, jws}`
  - `SignedDataVerifier`(루트 인증서 `netlify/lib/apple/AppleRootCA-G3.cer`, bundleId `com.innozero.sajucheonmun`, appAppleId 는 승인 뒤 받음).
  - 확인: 번들 · productId 가 주문 SKU 와 같음 · appAccountToken 이 주문 token 과 같음 · 주문 주인이 지금 회원 · 환경(Production / Sandbox / Xcode).
  - **Xcode 환경(로컬 StoreKit 시험)은 서명 확인을 건너뛰므로 환경 변수 `APPLE_IAP_XCODE=1` 일 때만 허용. 실제 사이트에서는 절대 켜지 않음.**
  - 같은 transactionId 는 한 번만(`orders` 저장소 `tx/<transactionId>` → orderId).
  - 통과하면 `fulfill(orderId, order)` → 주문 status `paid`, `transactionId` 저장 → `{ok:true, returnTo: backTo(order, true, '&o=' + orderId)}`.
- **POST `/api/pay/apple/notify`** — App Store Server Notifications V2. REFUND 면 주문 refunded + 상품 거두기(관리자 환불과 같은 방식, `auth.mjs` 의 `/api/admin/orders/refund` 참고).
- 결제 켜짐 게이트: 지금 `saju-reading.mjs`(약 133줄)·`tarot-reading.mjs`(74줄)가 `payOn(req)`(스마트로)일 때만 유료 풀이를 열어 줌 → **`payOn(req) || appleOn()`** 로(환경 변수 `APPLE_IAP=1`). 산 사람 확인(`owned`)은 그대로라 안전.
- 상품표: `src/lib/products.js` 에 `APPLE_SKU`(item → SKU) 한 곳에 두고 화면·서버 같이 씀.
- 시험: Blobs 를 메모리로 흉내 내 함수를 그대로 돌리는 스크립트(예전 방식). 주문 → verify(정상·토큰 다름·상품 다름·같은 거래 두 번·남의 주문) → owned 확인.

### ② 화면 — 앱 안에서는 인앱결제 (예상 2시간)
- 앱 감지: `window.Capacitor?.isNativePlatform?.()` 또는 userAgent 에 `SajuCheonmunApp`. `src/lib/app.js` 한 곳에.
- `src/components/PayButton.jsx payFor` / `src/lib/pay.js startPayment` 에서 앱이면:
  1. `/api/pay/apple/order` → 2. `SajuStore.purchase({productId, token})` → 3. success 면 `/api/pay/apple/verify {orderId, jws}` → 4. `SajuStore.finish({transactionId})` → 5. `location.href = returnTo` (이미 있는 `usePayReturn`·`useUnlock`·`PaidGate`·타로 draft 흐름이 그대로 열어 줌).
  - cancelled → 조용히 그대로, pending → '결제 승인을 기다리고 있어요' 토스트.
- 앱 시작할 때(`Layout`) `SajuStore.pending()` + `transaction` 리스너 → 끝나지 않은 거래를 verify → finish (결제 중 앱이 꺼진 경우).
- 가격: 앱이면 `SajuStore.products` 의 `displayPrice` 를 `PriceOffer`·결제 버튼에. 출시 기념가 취소선 표시는 앱에선 끔(애플 가격과 안 맞을 수 있음).
- 앱에서 숨길 것: 스마트로·비회원 결제(GuestCheckout), 결제 버튼 아래 외부 결제 안내, **메타 픽셀**(`src/lib/adPixels.js` — 앱이면 아예 안 불러옴, ATT 피하기).
- `/api/pay/config` 가 앱이면 `{on: appleOn}` 을 주도록(요청의 user-agent 로).

### ③ Apple로 로그인 (예상 1~2시간)
- 서버 `auth.mjs` 에 `/api/auth/apple/nonce`(무작위 nonce → HttpOnly 쿠키, 화면엔 sha256 값) · POST `/api/auth/apple` `{identityToken, name, email}`.
  - `jose` 로 `https://appleid.apple.com/auth/keys` JWKS 확인: iss `https://appleid.apple.com`, aud = bundleId, nonce 해시 일치, 만료.
  - 회원번호 `a_<sub>`, provider `apple`. 이름은 처음 로그인 때만 옴 → 있으면 displayNick(nameSet), 없으면 카카오 새 가입자처럼 이름 정하기 창(NickSetModal). 만 14세 확인도 같은 흐름.
  - 쿠키는 카카오와 같은 `sc_session`(30일). GA sign_up/login method `apple`.
- 화면: `LoginModal` 에 앱일 때만 'Apple로 로그인' 버튼(애플 가이드: 검은 버튼 + 애플 로고, 카카오 버튼과 같은 크기 이상).
- 탈퇴(`/api/auth/delete`) 그대로. (애플 토큰 철회 API 는 승인 뒤 키가 생기면 추가.)
- 처리방침(`Privacy.jsx`)·관리자 목록 가입 방법에 Apple 추가.
- **카카오 로그인 확인**: 앱(WKWebView) 안에서 카카오 로그인이 카카오톡 앱으로 넘어갔다가 안 돌아올 수 있음 → 시뮬레이터·실기기에서 시험, 안 되면 카카오 웹 로그인(accounts.kakao.com)으로만 하게 조정.

### ④ 마무리
- `npm run build`·`npm test` 통과 → 사이트(브라우저)는 예전과 똑같이 동작하는지 확인(스마트로 흐름 그대로).
- 시뮬레이터에서: 앱 실행 → 로그인 → 평생 사주 결제(StoreKit 테스트) → 열림 → 앱 껐다 켜도 열림 → 타로 이용권.
- 이 문서의 '남은 작업'을 체크하고, 사용자 승인 받아 커밋·푸시.
- 넷리파이 환경 변수(사용자가 넣음): `APPLE_IAP=1`(승인 뒤), `APPLE_APP_ID`(App Store Connect 앱 번호). `APPLE_IAP_XCODE=1` 은 **미리보기 사이트에서만**.

---

## 5. 개발자 계정 승인 뒤 (사용자 할 일 + 같이)

1. App Store Connect 에 앱 등록(번들 ID `com.innozero.sajucheonmun`, 이름 사주천문).
2. 인앱결제 상품 7개 등록(위 표, 소모성) + 계약·세금·은행 정보(유료 앱 계약) 입력.
3. Signing 을 진짜 Team 으로, Sign in with Apple Capability 되살림.
4. App Store Server Notifications V2 URL = `https://sajucheonmun.com/api/pay/apple/notify`.
5. 샌드박스 테스터 계정으로 실기기 결제 시험 → TestFlight.
6. 심사 준비: 스크린샷(6.7·6.5인치), 개인정보 처리방침 URL `https://sajucheonmun.com/privacy`, 앱 개인정보 라벨, 심사용 테스트 계정(관리자 '테스트 계정' 탭), 심사 메모(유료 풀이가 무엇인지·맛보기가 무료인지).

### 심사 위험
- **4.2 / 4.3 (웹 껍데기·운세 앱 스팸)**: 사이트를 그대로 띄우는 앱은 거절될 수 있음 → 앱만의 기능 후보: 오늘의 운세 **푸시 알림**(가장 먼저), 홈 화면 위젯(오늘의 일진), 오프라인 화면 다듬기.
- **3.1.1**: 앱 안에서 웹 결제로 가는 버튼·문구가 하나라도 있으면 거절.
- **5.1.1**: 회원 탈퇴가 앱 안에서 되어야 함(마이페이지에 있음 — 확인만).

---

## 6. 막혔던 것 / 알아 둘 것

- 윈도우에서 `npx cap add ios` 가 마지막 단계(CapApp-SPM 링크)에서 실패 → 맥에서 `npx cap sync ios` 로 해결.
- Swift: `capacitorDidLoad` 는 `override func`(open 아님).
- StoreKit 시험 결제는 Xcode 환경 JWS(서명 확인 불가) → 서버에서 `APPLE_IAP_XCODE=1` 일 때만 받음.
- 애플 원화 가격 등급이 우리 정가와 다를 수 있음 → 상품 등록할 때 가장 가까운 등급, 화면은 애플 가격 표시.
