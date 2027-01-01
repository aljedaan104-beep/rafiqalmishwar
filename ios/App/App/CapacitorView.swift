import SwiftUI
import UIKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        RafiqBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// آيفون ما يسمح بمنع لقطة الشاشة، فنعرف اللقطة والتسجيل ونبلّغ صفحة رفيق (حدث rfcap)، وهي تبلّغ الربع وتغطّي صور اللايف
class RafiqBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RafiqSecurePlugin())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        NotificationCenter.default.addObserver(self, selector: #selector(didShot), name: UIApplication.userDidTakeScreenshotNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(didCapture), name: UIScreen.capturedDidChangeNotification, object: nil)
    }

    @objc func didShot() { send("shot", true) }
    @objc func didCapture() { send("rec", UIScreen.main.isCaptured) }

    private func send(_ kind: String, _ on: Bool) {
        let js = "window.dispatchEvent(new CustomEvent('rfcap',{detail:{k:'\(kind)',on:\(on ? "true" : "false")}}))"
        DispatchQueue.main.async { [weak self] in self?.webView?.evaluateJavaScript(js, completionHandler: nil) }
    }
}

@objc(RafiqSecurePlugin)
public class RafiqSecurePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RafiqSecurePlugin"
    public let jsName = "RafiqSecure"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]

    @objc func set(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["captured": UIScreen.main.isCaptured]) }
    }
}
