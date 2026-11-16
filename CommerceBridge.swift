import Foundation
final class CommerceBridge {
    private var process: Process?
    private var log: FileHandle?
    private var starting = false
    private let session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.connectionProxyDictionary = [:]; c.timeoutIntervalForRequest = 2
        return URLSession(configuration: c)
    }()
    func open(runtime: URL, data: URL, completion: @escaping (URL?) -> Void) {
        let folder = data.appendingPathComponent("commerce")
        let keyFile = folder.appendingPathComponent("access-key")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        if !FileManager.default.fileExists(atPath: keyFile.path) {
            let token = UUID().uuidString.replacingOccurrences(of:"-",with:"") + UUID().uuidString.replacingOccurrences(of:"-",with:"")
            try? token.write(to: keyFile, atomically: true, encoding: .utf8)
            try? FileManager.default.setAttributes([.posixPermissions:0o600], ofItemAtPath:keyFile.path)
        }
        guard let token = try? String(contentsOf:keyFile,encoding:.utf8).trimmingCharacters(in:.whitespacesAndNewlines), !token.isEmpty else { completion(nil); return }
        probe(token:token) { ready in
            if ready { completion(URL(string:"http://127.0.0.1:18612/#" + token)); return }
            guard !self.starting else { completion(nil); return }
            self.starting = true
            let p = Process(); p.executableURL = runtime.appendingPathComponent("node/node")
            p.arguments = [runtime.appendingPathComponent("commerce/server.cjs").path]
            var env = ProcessInfo.processInfo.environment
            env["MUSE_RUNTIME"] = runtime.path; env["MUSE_DATA_DIRECTORY"] = data.path
            p.environment = env
            let file = folder.appendingPathComponent("service.log")
            FileManager.default.createFile(atPath:file.path,contents:nil)
            if let handle = try? FileHandle(forWritingTo:file) { self.log=handle; p.standardOutput=handle; p.standardError=handle }
            do { try p.run(); self.process=p; self.waitReady(token:token,remaining:20,completion:completion) }
            catch { self.starting=false; completion(nil) }
        }
    }
    private func probe(token:String, completion:@escaping(Bool)->Void) {
        var req = URLRequest(url:URL(string:"http://127.0.0.1:18612/health")!)
        req.setValue("Bearer " + token, forHTTPHeaderField:"Authorization")
        session.dataTask(with:req) { bytes,response,_ in
            let obj = bytes.flatMap { try? JSONSerialization.jsonObject(with:$0) as? [String:Any] }
            let ok = (response as? HTTPURLResponse)?.statusCode == 200 && obj?["service"] as? String == "MuseInfiniteCommerce"
            DispatchQueue.main.async { completion(ok) }
        }.resume()
    }
    private func waitReady(token:String,remaining:Int,completion:@escaping(URL?)->Void) {
        probe(token:token) { ok in
            if ok { self.starting=false; completion(URL(string:"http://127.0.0.1:18612/#" + token)); return }
            if remaining<=0 { self.starting=false; completion(nil); return }
            DispatchQueue.main.asyncAfter(deadline:.now()+0.3) { self.waitReady(token:token,remaining:remaining-1,completion:completion) }
        }
    }
    func stop() { process?.terminate(); process=nil; try? log?.close(); log=nil }
}
