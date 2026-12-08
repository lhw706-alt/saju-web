// 아이폰 앱 애플 인앱결제 공통 (2026-12-08, docs/ios-app.md)
// 환경 변수:
//   APPLE_IAP=1          — 앱 인앱결제 켜짐(개발자 계정 승인·상품 등록 뒤)
//   APPLE_APP_ID         — App Store Connect 앱 번호(숫자). 실제(Production) 거래 확인에 꼭 필요
//   APPLE_IAP_XCODE=1    — Xcode StoreKit 시험 거래(애플 서명 없음)도 받음. **미리보기 사이트에서만. 실제 사이트엔 절대 넣지 않음**
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SignedDataVerifier, Environment } from '@apple/app-store-server-library';
import { APPLE_BUNDLE } from '../../src/lib/products.js';

export const appleOn = () => process.env.APPLE_IAP === '1' || xcodeOn();
export const xcodeOn = () => process.env.APPLE_IAP_XCODE === '1';
// 앱(Capacitor) 안에서 온 요청 — capacitor.config.json appendUserAgent
export const isAppReq = (req) => /SajuCheonmunApp\//.test(req?.headers?.get('user-agent') || '');

let roots = null;
const rootCerts = () => {
  if (!roots) roots = [readFileSync(fileURLToPath(new URL('./apple/AppleRootCA-G3.cer', import.meta.url)))];
  return roots;
};

// JWS 안의 environment 를 먼저 읽고(서명 확인 전), 그 환경으로 확인하는 verifier 를 만듦.
// 받는 환경: Production · Sandbox(APPLE_IAP=1) / Xcode(APPLE_IAP_XCODE=1). 그 밖은 거절
const peek = (jws) => {
  try {
    return JSON.parse(Buffer.from(String(jws).split('.')[1] || '', 'base64url').toString());
  } catch {
    return null;
  }
};
const verifierFor = (env) => {
  if (env === Environment.XCODE) {
    if (!xcodeOn()) throw new Error('xcode-off');
    return new SignedDataVerifier(rootCerts(), false, Environment.XCODE, APPLE_BUNDLE);
  }
  if (process.env.APPLE_IAP !== '1') throw new Error('apple-off');
  if (env === Environment.SANDBOX) return new SignedDataVerifier(rootCerts(), true, Environment.SANDBOX, APPLE_BUNDLE);
  if (env === Environment.PRODUCTION) {
    const id = Number(process.env.APPLE_APP_ID);
    if (!id) throw new Error('no-app-id');
    return new SignedDataVerifier(rootCerts(), true, Environment.PRODUCTION, APPLE_BUNDLE, id);
  }
  throw new Error('bad-env');
};

// 기기가 보낸 거래 JWS → 확인된 거래 정보 (실패면 throw)
export async function verifyTransaction(jws) {
  const env = peek(jws)?.environment;
  const tx = await verifierFor(env).verifyAndDecodeTransaction(String(jws));
  if (tx.bundleId !== APPLE_BUNDLE) throw new Error('bad-bundle');
  return tx;
}
// App Store Server Notifications V2 의 signedPayload → 확인된 알림 (실패면 throw)
export async function verifyNotification(signedPayload) {
  const env = peek(signedPayload)?.data?.environment;
  return verifierFor(env).verifyAndDecodeNotification(String(signedPayload));
}
