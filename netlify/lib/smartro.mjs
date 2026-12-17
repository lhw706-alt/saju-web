// 스마트로페이 일반결제 연동 (2026-11-18 처음, 2026-12-02 해지, 2026-12-04 단건결제로 다시 — 사용자 지시: 신용카드 + 간편결제만)
// 매뉴얼 https://manual.smartropay.co.kr/module.do
// 환경 변수: SMARTRO_MID(상점 번호), SMARTRO_MERCHANT_KEY(상점키, Secret), SMARTRO_MODE(STG = 테스트 / REAL = 운영)
// 결제 켜짐(payOn): 키가 있고 — 실제 사이트 주소(sajucheonmun.com 등)에서는 PAY_LIVE=1 일 때만(예전 키가 남아 저절로 켜지는 일 막기).
//   스마트로 심사(테스트 계정으로 실제 주소에서 결제창 확인)는 SMARTRO_MODE=STG + PAY_LIVE=1, 심사가 끝나면 운영 키 + REAL.
//   미리보기·배포 고유 주소에선 PAY_LIVE 없이도 켜짐(시험용).
// 흐름: /api/pay/order 가 주문 + EncryptData → 화면이 스마트로 결제창(tranMgr 폼, PayMethod CARD + ShowEasyPay Y)
//   → 인증이 끝나면 ReturnUrl(/api/pay/smartro/return)로 Tid·TrAuthKey POST → 서버가 승인 API + SignValue·금액 확인 → 상품 열기
// 결제 취소 API 는 공개 매뉴얼에 없어(2026-12-04 확인) 취소·환불은 스마트로 가맹점 관리자에서 직접.
import { createHash, timingSafeEqual } from 'node:crypto';

const PROD_HOSTS = new Set(['sajucheonmun.com', 'www.sajucheonmun.com', 'sajucheonmun.netlify.app']);

export function smartroEnv() {
  const mid = String(process.env.SMARTRO_MID || '').trim();
  const key = String(process.env.SMARTRO_MERCHANT_KEY || '').trim();
  const mode = String(process.env.SMARTRO_MODE || 'STG').toUpperCase() === 'REAL' ? 'REAL' : 'STG';
  return { mid, key, mode, ready: Boolean(mid && key) };
}
const hostOf = (req) => {
  try {
    return new URL(req.url).hostname;
  } catch {
    return '';
  }
};
// 2026-12-10 사용자 지시: 실결제 MID 를 받아 '오픈'이라고 할 때까지 실제 사이트에선 결제 버튼 = '결제 준비 중'(환경 변수와 상관없이).
// 2026-12-17 사용자 '오픈' — 운영 MID·상점키·SMARTRO_MODE=REAL·PAY_LIVE=1 을 Production 에 넣고 풂. 다시 막으려면 true.
export const PAY_HOLD = false;

export function payOn(req) {
  const e = smartroEnv();
  if (!e.ready) return false;
  if (req && PROD_HOSTS.has(hostOf(req))) return !PAY_HOLD && process.env.PAY_LIVE === '1';
  return true;
}

const sha64 = (s) => createHash('sha256').update(s, 'utf8').digest('base64');
const same = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};

// EdiDate: 한국 시각 YYYYMMDDHHmmss
export function ediDate(d = new Date()) {
  const k = new Date(d.getTime() + 9 * 3600e3).toISOString();
  return k.slice(0, 19).replace(/[-T:]/g, '');
}
// 결제 요청 위변조 방지: Base64(SHA256(EdiDate + Mid + Amt + 상점키))
export const encryptData = (edi, mid, amt, key) => sha64(`${edi}${mid}${amt}${key}`);
// 결제 결과 위변조 검증: Base64(SHA256(Tid[0:10] + ResultCode + Tid[10:15] + 상점키 + Tid[15:]))
export function signOk(res, key) {
  const tid = String(res?.Tid || '');
  if (!tid || !res?.SignValue) return false;
  return same(sha64(`${tid.slice(0, 10)}${res.ResultCode}${tid.slice(10, 15)}${key}${tid.slice(15)}`), res.SignValue);
}

const APPROVAL = { STG: 'https://tapproval.smartropay.co.kr', REAL: 'https://approval.smartropay.co.kr' };
// 승인 요청 (TrAuthKey 는 10분 안에 써야 함). 응답을 못 받으면 승인 결과 재요청(approvalInquiry.do, 1시간 안)으로 한 번 더 물어봄
export async function approve(mode, Tid, TrAuthKey) {
  const call = (p) =>
    fetch(`${APPROVAL[mode]}/payment/approval/${p}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', accept: 'application/json' },
      body: JSON.stringify({ Tid, TrAuthKey }),
      signal: AbortSignal.timeout(25_000),
    })
      .then((r) => r.json())
      .catch(() => null);
  return (await call('urlCallApproval.do')) || (await call('approvalInquiry.do'));
}

// 성공 결과 코드 — 통합코드조회 https://manual.smartropay.co.kr/code.do (2026-11-19 카카오페이 KP00 을 실패로 본 문제 고침)
//   카드·애플페이 3001, 카카오페이 KP00, 네이버페이 NP00, 페이코 PP00, L.PAY LP00, PINPAY PI00, 삼성페이·토스페이·스마일페이·티머니페이 0000
//   (계좌이체 4000·휴대폰 A000 은 쓰지 않지만 SignValue·금액·Mid 를 따로 확인하므로 남겨 둬도 안전)
export const PAID_CODES = new Set(['3001', '4000', 'A000', 'KP00', 'NP00', 'PP00', 'LP00', 'PI00', '0000']);

// 결제창 상품명 — 40자, 특수문자 일부는 빼고
export const goodsNameOf = (s) => String(s || '사주천문 풀이').replace(/["'<>|&]/g, '').slice(0, 40);
