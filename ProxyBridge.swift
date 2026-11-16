import Foundation
import CFNetwork

// Only manage an empty setting or a value previously written by this bridge.
// A manually configured proxy always takes precedence.
func museSystemHTTPProxy(_ settings: [String: Any]) -> String? {
    for kind in ["HTTPS", "HTTP"] {
        guard (settings[kind + "Enable"] as? NSNumber)?.boolValue == true,
              let host = settings[kind + "Proxy"] as? String, !host.isEmpty,
              let port = settings[kind + "Port"] as? Int, (1...65535).contains(port) else { continue }
        var url = URLComponents(); url.scheme = "http"; url.host = host; url.port = port
        if let value = url.url?.absoluteString { return value }
    }
    return nil // PAC/SOCKS are not HTTP endpoints. Never guess a port.
}
func museProxyUpdate(current: String, previous: String?, system: String?) -> String? {
    guard current.isEmpty || current == previous else { return nil }
    let desired = system ?? ""
    return desired == current ? nil : desired
}
final class MuseProxyBridge {
    private var busy = false
    private let defaults = UserDefaults.standard
    private let key = "MuseInfiniteAutomaticGenerationProxy"
    private let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.connectionProxyDictionary = [:]
        config.timeoutIntervalForRequest = 4
        return URLSession(configuration: config)
    }()
    func synchronize(pool: URL, install: URL, completion: @escaping () -> Void = {}) {
        // Called on the main queue; callbacks return there as well.
        guard !busy else { completion(); return }
        guard let bytes = try? Data(contentsOf: install),
              let config = try? JSONSerialization.jsonObject(with: bytes) as? [String: Any],
              let token = config["poolKey"] as? String else { completion(); return }
        let settings = CFNetworkCopySystemProxySettings()?.takeRetainedValue() as? [String: Any] ?? [:]
        let system = museSystemHTTPProxy(settings)
        var request = URLRequest(url: pool.appendingPathComponent("protocol/proxy"))
        request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        busy = true
        session.dataTask(with: request) { data, response, _ in
            DispatchQueue.main.async {
                guard (response as? HTTPURLResponse)?.statusCode == 200, let data,
                      let result = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                      result["configured"] as? Bool == true,
                      let current = result["proxy"] as? String,
                      let desired = museProxyUpdate(current: current, previous: self.defaults.string(forKey: self.key), system: system) else {
                    self.busy = false; completion(); return
                }
                var update = request; update.httpMethod = "PUT"
                update.setValue("application/json", forHTTPHeaderField: "Content-Type")
                update.httpBody = try? JSONSerialization.data(withJSONObject: ["proxy": desired])
                self.session.dataTask(with: update) { _, response, _ in
                    DispatchQueue.main.async {
                        if (response as? HTTPURLResponse)?.statusCode == 200 { self.defaults.set(desired, forKey: self.key) }
                        self.busy = false; completion()
                    }
                }.resume()
            }
        }.resume()
    }
}
