import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MainViewController() // 사주천문 플러그인(인앱결제·Apple 로그인)을 등록하는 화면
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
