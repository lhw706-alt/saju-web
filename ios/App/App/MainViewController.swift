import UIKit
import WebKit
import Capacitor

// 사주천문 앱 화면 (2026-12-08) — Capacitor 기본 화면에 앱 전용 플러그인(인앱결제·Apple 로그인)을 붙임
// 앱에는 브라우저 뒤로 가기 버튼이 없어서:
//  - 화면 왼쪽 끝에서 밀면 뒤로 가기(사파리와 같은 몸짓)
//  - 사주천문 밖의 화면(카카오 로그인 등)이 열려 있을 때만 왼쪽 위에 '‹ 돌아가기' 버튼
class MainViewController: CAPBridgeViewController {
    private let backButton = UIButton(type: .system)
    private var urlObserver: NSKeyValueObservation?
    private static let homeHosts: Set<String> = ["sajucheonmun.com", "www.sajucheonmun.com", "localhost"]

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SajuStorePlugin())
        bridge?.registerPluginInstance(SajuAppleLoginPlugin())
        guard let web = webView else { return }
        web.allowsBackForwardNavigationGestures = true
        setupBackButton(over: web)
        urlObserver = web.observe(\.url, options: [.initial, .new]) { [weak self] web, _ in
            DispatchQueue.main.async { self?.updateBackButton(for: web.url) }
        }
    }

    private func setupBackButton(over web: WKWebView) {
        var config = UIButton.Configuration.filled()
        config.title = "‹ 돌아가기"
        config.baseBackgroundColor = UIColor(white: 0.1, alpha: 0.82)
        config.baseForegroundColor = .white
        config.cornerStyle = .capsule
        config.contentInsets = NSDirectionalEdgeInsets(top: 8, leading: 14, bottom: 8, trailing: 16)
        backButton.configuration = config
        backButton.isHidden = true
        backButton.accessibilityLabel = "사주천문으로 돌아가기"
        backButton.addTarget(self, action: #selector(goBack), for: .touchUpInside)
        backButton.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(backButton)
        NSLayoutConstraint.activate([
            backButton.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 12),
            backButton.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 8),
        ])
    }

    private func updateBackButton(for url: URL?) {
        let host = url?.host?.lowercased() ?? ""
        let outside = !host.isEmpty && !Self.homeHosts.contains(host) && url?.scheme != "capacitor"
        backButton.isHidden = !outside
        if outside { view.bringSubviewToFront(backButton) }
    }

    @objc private func goBack() {
        guard let web = webView else { return }
        // 사주천문 화면이 나올 때까지 뒤로. 기록이 없으면 첫 화면으로
        if let item = web.backForwardList.backList.last(where: { Self.homeHosts.contains($0.url.host?.lowercased() ?? "") }) {
            web.go(to: item)
        } else if let home = URL(string: "https://sajucheonmun.com/") {
            web.load(URLRequest(url: home))
        }
    }
}
