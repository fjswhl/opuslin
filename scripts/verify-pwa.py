"""Run from the repo root after npm run build. Use --playback with the local runtime and packs restored."""
import argparse
import functools
import hashlib
import json
import os
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
import threading
import time
from urllib.parse import urlsplit

from control_actions import choose_option, download_score, reveal
from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--output", required=True, type=Path)
parser.add_argument("--playback", action="store_true")
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
score = json.loads(Path("catalog/seed/manifest.json").read_text())["scores"][0]
source = (Path("catalog/seed/files") / score["file"]).read_bytes()
score["url"] = "/api/catalog/files/" + hashlib.sha256(source).hexdigest() + ".ly"
score["number"] = 1
revision = 0
down = False
allow_worker = threading.Event()
allow_worker.set()
worker = Path("dist/sw.js").read_text()
first_line, code = worker.split("\n", 1)
build = json.loads(first_line.removeprefix("const BUILD = ").removesuffix(";"))
app_routes = [re.compile(pattern) for pattern in build.get("routes", [])]
private = ["/api/account/options", "/api/library", "/p/" + "a" * 32 + "/performance"]


class TestServer(ThreadingHTTPServer):
    # The delayed worker request holds a connection during parallel module loads.
    request_queue_size = 64


class Site(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def body(self, data, mime, status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlsplit(self.path).path
        if down:
            return self.body(b"network unavailable", "text/plain", 503)
        html = build["html"].replace("</head>", f'<meta name="qa-release" content="{revision}"></head>')
        if path in ("/", "/index.html") or any(p.match(path) for p in app_routes):
            return self.body(html.encode(), "text/html; charset=utf-8")
        if path == "/sw.js":
            allow_worker.wait(timeout=90)
            cfg = dict(build, html=html)
            if revision > 1:
                cfg.update(assets=build["assets"] + ["/assets/test-release.css"],
                           core=build["core"] + ["/assets/test-release.css"])
            script = code
            if revision == 0:
                # Previously deployed worker always served the embedded document.
                script = """self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
                    self.addEventListener('fetch', e=>{if(e.request.mode==='navigate')
                    e.respondWith(new Response(BUILD.html,{headers:{'Content-Type':'text/html; charset=utf-8'}}))})"""
            return self.body(("const BUILD = " + json.dumps(cfg) + ";\n" + script).encode(), "text/javascript")
        if path == "/assets/test-release.css":
            return self.body(b"body{}", "text/css", 503 if revision == 2 else 200)
        if path.startswith("/assets/") and self.headers.get("Range"):
            self.send_response(206)
            self.send_header("Content-Range", "bytes 0-0/100")
            self.end_headers()
            self.wfile.write(b"x")
            return
        if self.headers.get("Authorization"):
            return self.body(b"authorized-network-response", "text/plain")
        if path == score["url"]:
            return self.body(source, "text/plain")
        metadata = {"/api/catalog/composers": {"items": [{"composer":"Pianora","pieces":1}], "total":1,"next":None},
                    "/api/catalog/scores": {"items":[score],"next":None},
                    "/api/catalog/scores/short_etude": score}
        if path in metadata:
            return self.body(json.dumps(metadata[path]).encode(), "application/json")
        if path in private:
            return self.body(b'{"publishableKey":null}', "application/json")
        super().do_GET()


def digest(page):
    with page.expect_download() as download:
        page.locator("#dlMidiBtn").click()
    return hashlib.sha256(Path(download.value.path()).read_bytes()).hexdigest()


server = TestServer(("127.0.0.1", 0), functools.partial(Site, directory="dist"))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin = "http://127.0.0.1:" + str(server.server_port)
report = {}
with TemporaryDirectory() as profile, sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(profile,channel=os.environ.get("PIANORA_BROWSER","chromium"),locale="zh-CN",accept_downloads=True)
    page = ctx.new_page()
    page.goto(origin + "/browse/scores")
    page.wait_for_function("!!navigator.serviceWorker.controller")
    release = 'meta[name="qa-release"]'
    other = ctx.new_page()
    # The editor fetches engraving and model runtimes on demand. Keep
    # both tabs on the library until installation traffic is measured.
    other.goto(origin + "/browse/scores")
    expect(other.locator(release)).to_have_attribute("content", "0")
    revision = 1
    page.reload(wait_until="commit")
    expect(page.locator(release)).to_have_attribute("content", "1", timeout=45000)
    expect(page).to_have_url(origin + "/browse/scores")
    assert not other.is_closed()
    other.close()
    report["legacyUpgradeOnSingleRefresh"] = True
    manifest = page.evaluate("fetch('/manifest.webmanifest').then(r=>r.json())")
    assert manifest["display"] == "standalone" and manifest["start_url"] == "/"
    paper = page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()")
    assert paper and manifest["background_color"] == manifest["theme_color"] == paper
    expect(page.locator('meta[name="theme-color"]')).to_have_attribute("content", paper)
    report["windowThemeColor"] = paper
    errors = ctx.new_cdp_session(page).send("Page.getInstallabilityErrors")["installabilityErrors"]
    assert not errors, errors
    report["installabilityErrors"] = errors
    for icon in manifest["icons"]:
        size = page.evaluate("""async src=>{const image=new Image();image.src=src;await image.decode();
                              return image.naturalWidth+'x'+image.naturalHeight}""", icon["src"])
        assert size == icon["sizes"]

    keys = "() => caches.open('pianora-pwa-static-v1').then(async c=>(await c.keys()).map(k=>new URL(k.url).pathname))"
    shell = page.evaluate(keys)
    assert all(p in shell for p in build["core"])
    assert not any(p.endswith((".pack",".wasm",".onnx",".bin")) for p in shell)
    sizes = {p: Path("dist"+p).stat().st_size for p in build["core"]}
    cached = page.evaluate("""async paths => {
      const cache = await caches.open('pianora-pwa-static-v1');
      return Object.fromEntries(await Promise.all(paths.map(async path => {
        const response = await cache.match(path, {ignoreSearch:true});
        return [path, (await response.arrayBuffer()).byteLength];
      })));
    }""", build["core"])
    assert cached == sizes, (cached, sizes)
    report["installBytesUncompressed"] = sum(sizes.values())
    report["installBudgetBytes"] = 1024 * 1024
    report["installedFiles"] = dict(sorted(cached.items(), key=lambda pair: -pair[1]))
    assert report["installBytesUncompressed"] < report["installBudgetBytes"], report
    css = next(path for path in build["core"] if path.endswith(".css"))
    # Bypass the separate HTTP cache to observe whether the service worker forwards each request.
    assert page.evaluate("p=>fetch(p,{cache:'no-store',headers:{Range:'bytes=0-0'}}).then(r=>r.status)",css) == 206
    assert page.evaluate("p=>fetch(p,{cache:'no-store',headers:{Authorization:'fixture'}}).then(r=>r.text())",css) == "authorized-network-response"
    expect(page.locator(".score-card").first).to_be_visible()
    page.locator(".score-card").first.click()
    assert download_score(page) == source.decode()
    for path in private:
        page.evaluate("path=>fetch(path).then(r=>r.text())",path)
    all_keys = """async()=> (await Promise.all((await caches.keys()).filter(k=>k.startsWith('pianora-pwa-'))
      .map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat()"""
    assert not set(private).intersection(page.evaluate(all_keys))
    if args.playback:
        choose_option(page.locator("#performanceModel"), "virtuosonet")
        page.locator("#renderBtn").click()
        page.wait_for_url("**/studio",timeout=200000)
        page.get_by_role("button", name="音色与导出", exact=True).click()
        expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
        expect(page.locator(".mixer-field small")).to_contain_text("就绪",timeout=120000)
        report["midi"] = digest(page)
    pack_cache = "pianora-asset-packs-v1"
    parts = page.evaluate("name=>caches.open(name).then(async c=>(await c.keys()).map(k=>k.url))",pack_cache)
    if args.playback:
        assert parts

    down = True
    ctx.set_offline(True)
    page.close()
    page = ctx.new_page()
    page.goto(origin + "/browse/scores")
    expect(page.locator(".pwa-offline")).to_be_visible()
    expect(page.locator(".score-card").first).to_be_visible()
    page.locator(".score-card").first.click()
    assert download_score(page) == source.decode()
    # The in-memory catalogue is lost on a direct editor reload. The opened
    # score must have its own metadata cached, even when selected from a list.
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#renderBtn")).to_be_enabled(timeout=15000)
    assert download_score(page) == source.decode()
    report["offlineEditorFromCatalog"] = True
    if args.playback:
        expect(page.locator(".follow-system").first).to_be_visible(timeout=60000)
        page.screenshot(path=args.output/"offline-score.png")
        page.locator(".pwa-offline").click()
        recent=page.locator(".recent-generations li button").first
        reveal(recent)
        recent.click()
        expect(page.locator(".recent-generations details[open]")).to_have_count(0)
        expect(page.locator(".follow-system").first).to_be_visible(timeout=60000)
        page.get_by_role("button", name="音色与导出", exact=True).click()
        assert digest(page) == report["midi"]
        page.locator("#playBtn").click()
        page.wait_for_function("Number(document.querySelector('#seekSlider').value) > 0.5")
        page.locator("#stopBtn").click()
        page.screenshot(path=args.output/"offline-studio.png")
        page.goto(origin + "/editor")
        choose_option(page.locator("#performanceModel"), "virtuosonet")
        page.locator("#renderBtn").click()
        page.wait_for_url("**/studio",timeout=200000)
        page.get_by_role("button", name="音色与导出", exact=True).click()
        assert digest(page) == report["midi"]
    report["offlineCatalogAndSource"] = True
    report["offlinePlaybackAndGeneration"] = args.playback
    ctx.set_offline(False)
    down = False
    # A failed install leaves the complete offline shell available.
    other = ctx.new_page()
    other.goto(origin + "/browse/scores")
    revision = 2
    update = """async()=>{const reg=await navigator.serviceWorker.ready;
      const result=new Promise(resolve=>reg.addEventListener('updatefound',()=>{const w=reg.installing;
        w.addEventListener('statechange',()=>{if(['installed','redundant'].includes(w.state))resolve(w.state)})},{once:true}));
      await reg.update();return result}"""
    assert page.evaluate(update) == "redundant"
    down = True
    other.reload()
    expect(other.locator(release)).to_have_attribute("content", "1")
    down = False
    # No explicit update() or tab closing before the user's single refresh.
    revision = 3
    other.reload()
    expect(other.locator(release)).to_have_attribute("content", "3")
    assert not page.is_closed()
    # Wait for the offline document to be committed before disconnecting.
    offline_revision = """async()=>{const cache=await caches.open('pianora-pwa-static-v1');
      const html=await (await cache.match('/')).text();
      return new DOMParser().parseFromString(html,'text/html').querySelector('meta[name=qa-release]').content}"""
    deadline = time.monotonic() + 30
    while other.evaluate(offline_revision) != "3":
        if time.monotonic() >= deadline:
            state = other.evaluate("""async()=>{const reg=await navigator.serviceWorker.getRegistration();
              const keys=await caches.keys();
              return {document:document.querySelector('meta[name=qa-release]')?.content,
                active:reg?.active?.state, waiting:!!reg?.waiting, installing:!!reg.installing,
                controlled:!!navigator.serviceWorker.controller, caches:keys,
                staticKeys:(await (await caches.open('pianora-pwa-static-v1')).keys()).map(k=>new URL(k.url).pathname+new URL(k.url).search)}}""")
            raise AssertionError("new offline document never activated: " + json.dumps(state))
        other.wait_for_timeout(100)
    down = True
    ctx.set_offline(True)
    other.reload()
    expect(other.locator(release)).to_have_attribute("content", "3")
    expect(other.locator(".score-card").first).to_be_visible()
    after = page.evaluate("name=>caches.open(name).then(async c=>(await c.keys()).map(k=>k.url))",pack_cache)
    assert set(parts).issubset(after)
    report["retainedPackChunks"] = len(parts)
    report["singleRefreshWithOtherWindowOpen"] = True
    report["offlineAfterUpgrade"] = True
    ctx.close()
    if args.playback:
        # Opening the editor shortcut can finish before the first worker installs.
        # Keep the first visit entirely outside service-worker control.
        down = False
        allow_worker.clear()
        browser = pw.chromium.launch(channel=os.environ.get("PIANORA_BROWSER","chromium"))
        ctx = browser.new_context(locale="zh-CN", has_touch=True, viewport={"width":390,"height":844})
        page = ctx.new_page()
        page.on("requestfailed", lambda req: print("Request failed", req.url, req.failure))
        page.on("pageerror", lambda error: print("Editor error", error))
        page.goto(origin + "/editor", wait_until="domcontentloaded")
        try:
            expect(page.locator(".follow-system").first).to_be_visible(timeout=60000)
            expect(page.locator("#playBtn")).to_be_enabled(timeout=60000)
            assert not page.evaluate("!!navigator.serviceWorker.controller")
        finally:
            allow_worker.set()
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        # Network idle may predate takeover. Wait for the actual cache writes.
        pending_assets = r"""async () => {
          const cache = await caches.open('pianora-pwa-static-v1');
          const paths = new Set((await cache.keys()).map(r => new URL(r.url).pathname));
          const loaded = new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).pathname)
            .filter(p => p.startsWith('/assets/')));
          loaded.add('/spessa/spessasynth_processor.min.js');
          const missing = [...loaded].filter(p => !paths.has(p));
          if (![...paths].some(p => /^\/assets\/manifest-[\w-]+\.js$/.test(p))) missing.push('pack manifest');
          return missing;
        }"""
        deadline = time.monotonic() + 30
        while missing := page.evaluate(pending_assets):
            if time.monotonic() >= deadline:
                raise AssertionError("Editor assets missing after worker takeover: " + json.dumps(missing))
            page.wait_for_timeout(100)
        page.wait_for_load_state("networkidle")
        down = True
        ctx.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        expect(page.locator(".pwa-offline")).to_be_visible()
        expect(page.locator(".follow-system").first).to_be_visible(timeout=15000)
        expect(page.locator("#playBtn")).to_be_enabled(timeout=15000)
        page.locator("#playBtn").press("Enter")
        page.wait_for_function("Number(document.querySelector('#seekSlider').value) > 0.5")
        page.screenshot(path=args.output/"offline-editor-mobile.png")
        report["offlineEditorAfterLateInstall"] = True
        browser.close()
server.shutdown()
(args.output/"pwa.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
