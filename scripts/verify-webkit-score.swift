// swift scripts/verify-webkit-score.swift http://127.0.0.1:4173 artifacts/safari-score 1550
// Use the installed macOS WebKit. Older Playwright WebKit builds can engrave
// this score even when Safari's worker runs out of stack at LilyPond startup.
import AppKit
import WebKit

let args = CommandLine.arguments
guard (3...4).contains(args.count), let url = URL(string: args[1]), url.host != nil else {
    print("Usage: swift scripts/verify-webkit-score.swift <origin> <output> [width]")
    exit(2)
}
let output = URL(fileURLWithPath: args[2], isDirectory: true)
let width = args.count > 3 ? Double(args[3]) ?? 1550 : 1550
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
config.userContentController.addUserScript(WKUserScript(source: """
    localStorage.setItem('pianora.lastPiece', JSON.stringify({id:'mozart_sonata_k545_1'}))
    """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
let bounds = NSRect(x: 0, y: 0, width: width, height: 960)
let view = WKWebView(frame: bounds, configuration: config)
let window = NSWindow(contentRect: bounds, styleMask: .borderless, backing: .buffered, defer: false)
window.contentView = view
// A fully occluded web view suspends requestAnimationFrame, including the cursor.
window.hasShadow = false
window.ignoresMouseEvents = true
window.setFrameOrigin(NSPoint(x: (NSScreen.main?.visibleFrame.minX ?? 0) - width + 5, y: 0))
window.orderFrontRegardless()

func finish(_ result: [String: Any]) {
    let report = try! JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys])
    try! report.write(to: output.appendingPathComponent("report.json"))
    print(String(decoding: report, as: UTF8.self))
    view.takeSnapshot(with: nil) { image, _ in
        guard let data = image?.tiffRepresentation,
              let png = NSBitmapImageRep(data: data)?.representation(using: .png, properties: [:]) else { exit(2) }
        try! png.write(to: output.appendingPathComponent("k545.png"))
        exit(result["error"] == nil ? 0 : 1)
    }
}

let check = """
    (() => {
      const find = s => document.querySelector(s);
      const alert = find('.follow-score [role=alert]');
      if (alert) return {error:alert.innerText};
      if (find('#listeningVersion')?.dataset.value !== 'virtuosonet') return;
      const bar = Number(find('.follow-highlight')?.dataset.bar);
      if (!bar || !find('.score-note-hit') || !find('.playback-keyboard')) return;
      if (bar < 6) {
        if (Number(find('.page-turn b').textContent) === bar) find('.page-turn button:last-child').click();
        return;
      }
      const rows = [...document.querySelectorAll('.follow-system')].map(r => Number(r.dataset.row));
      if (bar !== 6 || rows.length !== 2 || rows[0] < 2) return {error:'Unexpected page', bar, rows};
      const note = find('.follow-highlight [data-seek-bar="6"]');
      if (!note) return {error:'Missing note targets'};
      if (!find('.follow-note image')) {
        note.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true}));
        return;
      }
      const compact = find('.follow-score').dataset.compact === 'true';
      const title = find('.score-book-title').textContent;
      const images = document.querySelectorAll('.follow-system image').length;
      if (!title.includes('545') || compact !== (innerWidth <= 560) || images < 3)
        return {error:'Unexpected score layout', title, compact, images};
      return {bar, rows, images, compact, title, browser:navigator.userAgent};
    })()
    """

func poll() {
    view.evaluateJavaScript(check) { value, error in
        if let error { return finish(["error":error.localizedDescription]) }
        if let result = value as? [String: Any] { return finish(result) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { poll() }
    }
}

view.load(URLRequest(url: URL(string: "#editor", relativeTo: url)!))
DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { poll() }
DispatchQueue.main.asyncAfter(deadline: .now() + 120) { finish(["error":"Score timed out"]) }
app.run()
