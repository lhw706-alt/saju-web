import Foundation
import Capacitor
import StoreKit

// 사주천문 앱 인앱결제 (2026-12-08) — StoreKit 2, 소모성 상품.
// 화면(sajucheonmun.com 의 src/lib/appStore.js)이 부름:
//   products({ids})            → { products: [{ id, displayPrice, price, currency }] }
//   purchase({productId, token}) → { status: success|cancelled|pending, jws, transactionId, productId, appAccountToken }
//       token = 서버 주문에 붙인 UUID(appAccountToken). 서버가 거래를 확인한 뒤에만 finish 를 부름.
//   finish({transactionId})    → 서버 확인이 끝난 거래를 끝냄(끝내지 않으면 다음 실행 때 다시 옴)
//   pending()                  → { transactions: [...] } 끝나지 않은 거래(앱이 꺼졌거나 확인 전에 끊긴 결제)
// 이벤트 'transaction' — 앱 밖에서 끝난 결제(승인 대기 뒤 승인 등)가 들어오면 알림
@objc(SajuStorePlugin)
public class SajuStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SajuStorePlugin"
    public let jsName = "SajuStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise)
    ]

    private var updatesTask: Task<Void, Never>?
    private var cache: [String: Product] = [:]

    override public func load() {
        updatesTask = Task { [weak self] in
            for await result in Transaction.updates {
                guard let self else { return }
                self.notifyListeners("transaction", data: Self.info(result))
            }
        }
    }

    deinit { updatesTask?.cancel() }

    // 서버가 애플 서명을 직접 확인하므로, 기기 쪽 확인 결과와 상관없이 JWS 원문을 그대로 넘김
    static func info(_ result: VerificationResult<Transaction>) -> [String: Any] {
        let t = result.unsafePayloadValue
        return [
            "jws": result.jwsRepresentation,
            "transactionId": String(t.id),
            "productId": t.productID,
            "appAccountToken": t.appAccountToken?.uuidString.lowercased() ?? ""
        ]
    }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task { @MainActor in
            do {
                let list = try await Product.products(for: ids)
                var out: [[String: Any]] = []
                for p in list {
                    self.cache[p.id] = p
                    out.append([
                        "id": p.id,
                        "displayPrice": p.displayPrice,
                        "price": NSDecimalNumber(decimal: p.price).doubleValue,
                        "currency": p.priceFormatStyle.currencyCode
                    ])
                }
                call.resolve(["products": out])
            } catch {
                call.reject("상품 정보를 불러오지 못했어요.", "products", error)
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let productId = call.getString("productId"),
              let tokenText = call.getString("token"),
              let token = UUID(uuidString: tokenText) else {
            return call.reject("잘못된 요청이에요.", "bad_request")
        }
        Task { @MainActor in
            do {
                var product = self.cache[productId]
                if product == nil {
                    product = try await Product.products(for: [productId]).first
                }
                guard let product else {
                    return call.reject("상품을 찾지 못했어요.", "no_product")
                }
                let options: Set<Product.PurchaseOption> = [.appAccountToken(token)]
                let result: Product.PurchaseResult
                if #available(iOS 17.0, *), let scene = self.bridge?.viewController?.view.window?.windowScene {
                    result = try await product.purchase(confirmIn: scene, options: options)
                } else {
                    result = try await product.purchase(options: options)
                }
                switch result {
                case .success(let verification):
                    var data = Self.info(verification)
                    data["status"] = "success"
                    call.resolve(data)
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                case .pending:
                    call.resolve(["status": "pending"])
                @unknown default:
                    call.resolve(["status": "unknown"])
                }
            } catch {
                call.reject("결제를 시작하지 못했어요.", "purchase", error)
            }
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        guard let text = call.getString("transactionId"), let id = UInt64(text) else {
            return call.reject("잘못된 요청이에요.", "bad_request")
        }
        Task {
            for await result in Transaction.unfinished {
                let t = result.unsafePayloadValue
                if t.id == id {
                    await t.finish()
                }
            }
            call.resolve()
        }
    }

    @objc func pending(_ call: CAPPluginCall) {
        Task {
            var list: [[String: Any]] = []
            for await result in Transaction.unfinished {
                list.append(Self.info(result))
            }
            call.resolve(["transactions": list])
        }
    }
}
