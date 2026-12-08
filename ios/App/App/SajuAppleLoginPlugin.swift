import Foundation
import Capacitor
import AuthenticationServices

// Apple로 로그인 (2026-12-08) — 앱스토어 심사 지침 4.8(카카오 로그인이 있으면 Apple 로그인도 있어야 함).
// 화면이 signIn({nonce}) 을 부르면 애플 로그인 창 → { identityToken, authorizationCode, name, email } 또는 { cancelled: true }.
// identityToken 은 서버 /api/auth/apple 이 애플 공개키로 확인함(앱은 확인하지 않음).
@objc(SajuAppleLoginPlugin)
public class SajuAppleLoginPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "SajuAppleLoginPlugin"
    public let jsName = "SajuAppleLogin"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise)
    ]

    private var pendingCall: CAPPluginCall?

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = call.getString("nonce")
            self.pendingCall = call
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = pendingCall else { return }
        pendingCall = nil
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let token = String(data: tokenData, encoding: .utf8) else {
            return call.reject("Apple 로그인 정보를 받지 못했어요.", "no_token")
        }
        // 한국식 이름 순서(성 + 이름, 띄어쓰기 없음). 이름·이메일은 처음 로그인할 때만 애플이 줌
        let name = [credential.fullName?.familyName, credential.fullName?.givenName]
            .compactMap { $0 }
            .joined()
        let code = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        call.resolve([
            "identityToken": token,
            "authorizationCode": code,
            "name": name,
            "email": credential.email ?? ""
        ])
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let call = pendingCall else { return }
        pendingCall = nil
        if let e = error as? ASAuthorizationError, e.code == .canceled {
            return call.resolve(["cancelled": true])
        }
        call.reject("Apple 로그인을 하지 못했어요.", "apple_login", error)
    }
}
