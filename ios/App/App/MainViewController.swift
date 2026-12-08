import UIKit
import Capacitor

// 사주천문 앱 화면 (2026-12-08) — Capacitor 기본 화면에 앱 전용 플러그인(인앱결제·Apple 로그인)을 붙임
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SajuStorePlugin())
        bridge?.registerPluginInstance(SajuAppleLoginPlugin())
    }
}
