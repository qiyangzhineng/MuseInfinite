import Cocoa
import WebKit

let program = Bundle.main.resourceURL!.appendingPathComponent("Runtime")
let support = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/MuseCanvas")

final class Desktop: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandler {
    var windows: [NSWindow] = []
    var mainView: WKWebView!
    var base = URL(string: "http://localhost:3000")!
    var pool = URL(string: "http://127.0.0.1:18610/admin")!
    var starter: Process?
    var downloads: [WKDownload] = []
    var startTimer: Timer?
    let proxyBridge = MuseProxyBridge()
    let commerceBridge = CommerceBridge()
    var proxyTimer: Timer?
    var connecting = false
    var startLog: FileHandle?

    func readPorts() {
        guard let data = try? Data(contentsOf: support.appendingPathComponent("data/install.json")),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String:Any],
              let ports = obj["ports"] as? [String:Int] else { return }
        if let port = ports["web"], (1...65535).contains(port) { base = URL(string:"http://localhost:\(port)")! }
        if let port = ports["pool"], (1...65535).contains(port) { pool = URL(string:"http://127.0.0.1:\(port)/admin")! }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        readPorts()
        if let iconURL=Bundle.main.url(forResource:"MuseInfinite",withExtension:"icns"), let icon=NSImage(contentsOf:iconURL) {
            NSApp.applicationIconImage=icon
        }
        buildMenu()
        mainView = makeWindow(title: "Muse Infinite", url: nil)
        mainView.loadHTMLString("<html><body style='background:#111318;color:#e8ebf2;font:18px -apple-system;display:grid;place-content:center;height:90vh'><h1>Muse Infinite</h1><p>正在启动本地创作服务…</p></body></html>", baseURL: nil)
        proxyTimer = Timer.scheduledTimer(withTimeInterval: 30, repeats: true) { [weak self] _ in self?.syncGenerationProxy() }
        connectOrStart()
    }
    func buildMenu() {
        let bar = NSMenu()
        let appItem = NSMenuItem(); bar.addItem(appItem)
        let appMenu = NSMenu(); appItem.submenu = appMenu
        add(appMenu,"关于 Muse Infinite",#selector(about),"")
        appMenu.addItem(.separator())
        add(appMenu,"退出 Muse Infinite",#selector(quit),"q")
        let editItem = NSMenuItem(); editItem.title = "编辑"; bar.addItem(editItem)
        let edit = NSMenu(title:"编辑"); editItem.submenu = edit
        for (title, action, key) in [("撤销","undo:","z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a")] {
            edit.addItem(withTitle:title,action:Selector(action),keyEquivalent:key)
        }
        let redo = NSMenuItem(title:"重做",action:Selector(("redo:")),keyEquivalent:"z")
        redo.keyEquivalentModifierMask = [.command,.shift]; edit.insertItem(redo,at:1)
        let navItem = NSMenuItem(); navItem.title = "工作区"; bar.addItem(navItem)
        let nav = NSMenu(title:"工作区"); navItem.submenu = nav
        add(nav,"快速操作",#selector(commands),"k")
        add(nav,"创作首页",#selector(home),"1")
        add(nav,"画布",#selector(canvas),"2")
        add(nav,"电商成片",#selector(commerce),"9")
        add(nav,"账号管理",#selector(accounts),"3")
        add(nav,"图片创作",#selector(images),"4")
        add(nav,"视频创作",#selector(videos),"5")
        add(nav,"模板与案例",#selector(templates),"6")
        add(nav,"素材库",#selector(assets),"7")
        add(nav,"提示词库",#selector(prompts),"8")
        add(nav,"设置与数据导入导出",#selector(settings),",")
        nav.addItem(.separator())
        add(nav,"刷新当前窗口",#selector(reload),"r")
        add(nav,"返回",#selector(back),"[")
        add(nav,"重新连接服务",#selector(retry),"")
        add(nav,"查看启动日志",#selector(logs),"")
        add(nav,"在原浏览器中打开（旧作品）",#selector(browser),"")
        add(nav,"打开数据文件夹",#selector(dataFolder),"")
        let windowItem = NSMenuItem(); windowItem.title = "窗口"; bar.addItem(windowItem)
        let windowMenu = NSMenu(title:"窗口"); windowItem.submenu = windowMenu
        windowMenu.addItem(withTitle:"最小化",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        windowMenu.addItem(withTitle:"缩放",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        windowMenu.addItem(.separator())
        NSApp.windowsMenu = windowMenu
        add(windowMenu,"紧凑工作区",#selector(compactWindow),"")
        add(windowMenu,"标准工作区",#selector(standardWindow),"")
        NSApp.mainMenu = bar
    }
    func add(_ menu: NSMenu,_ title:String,_ action:Selector,_ key:String) {
        let item = NSMenuItem(title:title,action:action,keyEquivalent:key); item.target = self; menu.addItem(item)
    }
    func makeWindow(title:String,url:URL?) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.userContentController.add(self, name:"museAppearance")
        config.userContentController.add(self, name:"museCommerce")
        config.userContentController.addUserScript(WKUserScript(source:"""
        (()=>{const send=()=>window.webkit.messageHandlers.museAppearance.postMessage(document.documentElement.classList.contains('dark'));new MutationObserver(send).observe(document.documentElement,{attributes:true,attributeFilter:['class']});document.addEventListener('DOMContentLoaded',send);send()})();
        """,injectionTime:.atDocumentEnd,forMainFrameOnly:true))
        config.preferences.javaScriptCanOpenWindowsAutomatically = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.applicationNameForUserAgent = "Safari/605.1.15 MuseInfinite/1.0"
        if let path = Bundle.main.path(forResource:"clean",ofType:"js"), let script = try? String(contentsOfFile:path,encoding:.utf8) {
            config.userContentController.addUserScript(WKUserScript(source:script,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        let view = WKWebView(frame:.zero,configuration:config)
        view.navigationDelegate = self; view.uiDelegate = self
        view.allowsBackForwardNavigationGestures = true
        let win = NSWindow(contentRect:NSRect(x:0,y:0,width:1320,height:860),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        win.title = title; win.minSize = NSSize(width:900,height:620)
        win.contentView = view; win.isReleasedWhenClosed = false
        let restored = win.setFrameUsingName(title)
        win.setFrameAutosaveName(title)
        if !restored { win.center() }
        win.makeKeyAndOrderFront(nil)
        windows.append(win)
        if let url = url { view.load(URLRequest(url:url)) }
        NSApp.activate(ignoringOtherApps:true)
        return view
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "museCommerce", message.frameInfo.isMainFrame,
           let url=message.frameInfo.request.url, local(url), [base.port,18612].contains(url.port),
           let route=message.body as? String {
            if route == "/commerce" { commerce() }
            else if ["/","/canvas","/templates","/accounts","/image","/video"].contains(route) { mainView.load(URLRequest(url:URL(string:route,relativeTo:base)!)) }
            return
        }
        guard message.name == "museAppearance", message.frameInfo.isMainFrame,
              let url = message.frameInfo.request.url, local(url), url.port == base.port,
              let dark = message.body as? Bool else { return }
        NSApp.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
    }
    @objc func compactWindow() { resizeWorkspace(width:980,height:700) }
    @objc func standardWindow() { resizeWorkspace(width:1320,height:860) }
    func resizeWorkspace(width:CGFloat,height:CGFloat) {
        guard let window = mainView.window else { return }
        let available = window.screen?.visibleFrame.size ?? NSSize(width:width,height:height+40)
        window.setContentSize(NSSize(width:min(width,available.width),height:min(height,available.height-40)))
        window.center()
    }
    func connectOrStart() {
        guard !connecting, starter == nil else { return }
        connecting = true
        readPorts()
        var request = URLRequest(url:base); request.timeoutInterval = 3
        request.cachePolicy = .reloadIgnoringLocalCacheData
        URLSession.shared.dataTask(with:request) { [weak self] data, response, error in
            DispatchQueue.main.async {
                guard let self=self else{return}
                self.connecting = false
                if (response as? HTTPURLResponse)?.statusCode == 200,
                   let data=data, let html=String(data:data,encoding:.utf8), html.contains("index-CA3nBMhf.js") {
                    self.loadReadyWorkspace()
                } else { self.startServices() }
            }
        }.resume()
    }
    func startServices() {
        guard starter == nil else { return }
        let script = program.appendingPathComponent("scripts/manage.sh")
        guard FileManager.default.fileExists(atPath:script.path) else { showError("找不到本地运行组件，请重新安装应用。"); return }
        let p = Process(); starter = p
        var environment = ProcessInfo.processInfo.environment
        environment["PATH"] = "/usr/bin:/bin:/usr/sbin:/sbin"
        environment["LANG"] = "en_US.UTF-8"
        p.environment = environment
        startTimer?.invalidate()
        startTimer = Timer.scheduledTimer(withTimeInterval:120,repeats:false){ [weak self] _ in
            guard let self=self, self.starter != nil else{return}
            let process = self.starter; self.starter = nil
            process?.terminate(); self.closeStartLog()
            self.showError("启动超过两分钟。请查看启动日志，再重试连接。")
        }
        p.executableURL = URL(fileURLWithPath:"/bin/bash")
        p.arguments = [script.path,"start","--no-browser","--data-directory",support.appendingPathComponent("data").path]
        try? FileManager.default.createDirectory(at:support,withIntermediateDirectories:true)
        let logURL = support.appendingPathComponent("desktop-start.log")
        FileManager.default.createFile(atPath:logURL.path,contents:nil)
        if let handle = try? FileHandle(forWritingTo:logURL) { startLog = handle; p.standardOutput = handle; p.standardError = handle }
        p.terminationHandler = { [weak self] process in
            DispatchQueue.main.async {
                guard let self = self, self.starter === process else { return }
                self.startTimer?.invalidate()
                self.closeStartLog()
                self.starter = nil
                self.readPorts()
                if process.terminationStatus == 0 { self.loadReadyWorkspace() }
                else { self.showError("本地服务启动失败。请从工作区菜单打开启动日志。若端口被占用，请先退出旧版，再重试。") }
            }
        }
        do { try p.run() } catch {
            starter = nil; startTimer?.invalidate(); closeStartLog()
            showError("无法启动本地服务：" + error.localizedDescription)
        }
    }
    func syncGenerationProxy(completion: @escaping () -> Void = {}) {
        proxyBridge.synchronize(pool: pool, install: support.appendingPathComponent("data/install.json"), completion: completion)
    }
    func loadReadyWorkspace() {
        syncGenerationProxy { [weak self] in
            guard let self else { return }
            self.mainView.load(URLRequest(url: self.base))
        }
    }
    func closeStartLog() { try? startLog?.close(); startLog = nil }
    func showError(_ message:String) {
        let safe = message.replacingOccurrences(of:"&",with:"&amp;").replacingOccurrences(of:"<",with:"&lt;")
        mainView.loadHTMLString("<html><body style='background:#111318;color:#e8ebf2;font:16px -apple-system;display:grid;place-content:center;height:90vh'><h1>暂时无法启动</h1><p>\(safe)</p><p>使用「工作区 → 重新连接服务」重试。</p></body></html>",baseURL:nil)
    }
    @objc func retry(){connectOrStart()}
    @objc func logs(){NSWorkspace.shared.open(support.appendingPathComponent("desktop-start.log"))}
    func fail(_ message:String) { let a=NSAlert();a.messageText="Muse Infinite";a.informativeText=message;a.runModal() }
    func navigate(_ path: String) {
        windows.first?.makeKeyAndOrderFront(nil)
        let value = String(data:try! JSONSerialization.data(withJSONObject:[path]),encoding:.utf8)!
        let script = "typeof window.museNavigate === 'function' ? (window.museNavigate(\(value)[0]), true) : false"
        mainView.evaluateJavaScript(script) { [weak self] result, _ in
            guard let self = self else { return }
            if result as? Bool != true { self.mainView.load(URLRequest(url:URL(string:path,relativeTo:self.base)!)) }
        }
    }
    @objc func commerce() {
        syncGenerationProxy { [weak self] in
            guard let self else { return }
            self.commerceBridge.open(runtime:program,data:support.appendingPathComponent("data")) { [weak self] url in
                guard let self else { return }
                if let url { self.mainView.load(URLRequest(url:url)) }
                else { self.fail("电商成片服务未能启动。请查看数据文件夹中的 commerce/service.log 后重试。") }
            }
        }
    }
    func applicationWillTerminate(_ notification: Notification) { commerceBridge.stop() }
    @objc func home(){ navigate("/") }
    @objc func canvas(){ navigate("/canvas") }
    @objc func images(){ navigate("/image") }
    @objc func videos(){ navigate("/video") }
    @objc func templates(){ navigate("/templates") }
    @objc func assets(){ navigate("/assets") }
    @objc func prompts(){ navigate("/prompts") }
    @objc func accounts(){
        navigate("/accounts")
    }
    @objc func commands(){
        windows.first?.makeKeyAndOrderFront(nil)
        mainView.evaluateJavaScript("window.dispatchEvent(new Event('muse:commands'))",completionHandler:nil)
    }
    @objc func settings(){ navigate("/config") }
    @objc func reload(){ (NSApp.keyWindow?.contentView as? WKWebView)?.reload() }
    @objc func back(){ (NSApp.keyWindow?.contentView as? WKWebView)?.goBack() }
    @objc func browser(){ NSWorkspace.shared.open(base) }
    @objc func dataFolder(){ NSWorkspace.shared.open(support) }
    @objc func about(){
        let version = Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String ?? ""
        let a=NSAlert();a.messageText="Muse Infinite Desktop " + version;a.informativeText="基于本机 MuseCanvas 0.23.1。独立 macOS 窗口，保留画布、生成、素材、提示词、账号管理与导出。\n\n浏览器旧作品请在原浏览器导出后导入此应用。退出窗口不会中断后台生成任务。\n\n第三方组件版权及许可证保留在运行组件目录。";a.runModal()
    }
    @objc func quit(){ NSApp.terminate(nil) }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool { true }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool { windows.first?.makeKeyAndOrderFront(nil);return true }
    func local(_ url:URL)->Bool { url.scheme == "http" && ["localhost","127.0.0.1"].contains(url.host ?? "") && [base.port,pool.port,18612].contains(url.port) }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        let failure = error as NSError
        if let address = failure.userInfo[NSURLErrorFailingURLStringErrorKey] as? String,
           URL(string:address)?.port == pool.port { return }
        if webView === mainView && ![NSURLErrorCancelled,102].contains(failure.code) {showError("页面无法连接，请检查服务状态并重试。")}
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){webView.reload()}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        guard let url=action.request.url else { decisionHandler(.cancel);return }
        if action.shouldPerformDownload { decisionHandler(.download);return }
        if ["blob","data","about"].contains(url.scheme ?? "") { decisionHandler(.allow);return }
        if local(url) && url.port == pool.port && url.path == "/admin" && action.targetFrame?.isMainFrame != false {
            accounts(); decisionHandler(.cancel); return
        }
        if local(url) { decisionHandler(.allow);return }
        if (action.navigationType == .linkActivated || action.targetFrame == nil) && ["http","https","mailto"].contains(url.scheme ?? "") { NSWorkspace.shared.open(url) }
        decisionHandler(.cancel)
    }
    func webView(_ webView:WKWebView,decidePolicyFor response:WKNavigationResponse,decisionHandler:@escaping(WKNavigationResponsePolicy)->Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }
    func webView(_ webView:WKWebView,createWebViewWith configuration:WKWebViewConfiguration,for action:WKNavigationAction,windowFeatures:WKWindowFeatures)->WKWebView? {
        if let url=action.request.url {
            if local(url){ if url.port == pool.port && url.path == "/admin" { accounts() } else { mainView.load(URLRequest(url:url)); windows.first?.makeKeyAndOrderFront(nil) } }
            else if ["http","https"].contains(url.scheme ?? ""){ NSWorkspace.shared.open(url) }
        }; return nil
    }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping([URL]?)->Void) {
        let panel=NSOpenPanel();panel.allowsMultipleSelection=parameters.allowsMultipleSelection;panel.canChooseDirectories=parameters.allowsDirectories
        panel.beginSheetModal(for:webView.window!) { completionHandler($0 == .OK ? panel.urls : nil) }
    }
    func webView(_ webView:WKWebView,runJavaScriptAlertPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping()->Void) {
        let a=NSAlert();a.messageText=message;a.beginSheetModal(for:webView.window!){_ in completionHandler()}
    }
    func webView(_ webView:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void) {
        let a=NSAlert();a.messageText=message;a.addButton(withTitle:"确定");a.addButton(withTitle:"取消");a.beginSheetModal(for:webView.window!){completionHandler($0 == .alertFirstButtonReturn)}
    }
    func webView(_ webView:WKWebView,runJavaScriptTextInputPanelWithPrompt prompt:String,defaultText:String?,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(String?)->Void) {
        let a=NSAlert();a.messageText=prompt;a.addButton(withTitle:"确定");a.addButton(withTitle:"取消");let field=NSTextField(string:defaultText ?? "");field.frame=NSRect(x:0,y:0,width:320,height:24);a.accessoryView=field;a.beginSheetModal(for:webView.window!){completionHandler($0 == .alertFirstButtonReturn ? field.stringValue : nil)}
    }
    func webView(_ webView:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload){download.delegate=self;downloads.append(download)}
    func webView(_ webView:WKWebView,navigationResponse:WKNavigationResponse,didBecome download:WKDownload){download.delegate=self;downloads.append(download)}
    func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,suggestedFilename:String,completionHandler:@escaping(URL?)->Void){
        let panel=NSSavePanel();panel.nameFieldStringValue=suggestedFilename;panel.canCreateDirectories=true
        panel.begin { completionHandler($0 == .OK ? panel.url : nil) }
    }
    func downloadDidFinish(_ download:WKDownload){downloads.removeAll{$0 === download}}
    func download(_ download:WKDownload,didFailWithError error:Error,resumeData:Data?){downloads.removeAll{$0 === download};if (error as NSError).code != NSURLErrorCancelled {fail("下载失败：\(error.localizedDescription)")}}
}
@main
struct MuseInfiniteApplication {
    static func main() {
        let app = NSApplication.shared
        app.setActivationPolicy(.regular)
        let delegate = Desktop()
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }
}
