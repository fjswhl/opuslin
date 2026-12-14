"""End-to-end cold listening, track changes and return visit, using the built app.
Run from the project root with the local packs installed. Each run starts fresh Chrome.
RSS is sampled for the largest renderer of this isolated browser (includes workers,
shared mappings and Chrome itself, excludes GPU/network/browser processes).
"""
import argparse
import hashlib
import json
import statistics
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from control_actions import reveal, menu_option

parser = argparse.ArgumentParser()
parser.add_argument("--dist", type=Path, default=Path("dist"))
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--runs", type=int, default=3)
parser.add_argument("--editions", action="store_true", help="check prepared takes and layouts instead of timing")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
scores = {}
files = {}
for number, item in enumerate(json.loads(Path("catalog/seed/manifest.json").read_text())["scores"], 1):
    if not item["file"].endswith(".ly"):
        continue
    data = (Path("catalog/seed/files") / item["file"]).read_bytes()
    item.update(number=number, url="/api/catalog/files/" + hashlib.sha256(data).hexdigest() + ".ly")
    scores[item["id"]] = item
    files[item["url"]] = data
first = "mozart_sonata_k545_1"
sequence = [first, "bach_wtc1_prelude1", "beethoven_fur_elise", first]


class Site(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if not path.startswith("/api/"):
            return super().do_GET()
        if path in files:
            body = files[path]
        else:
            result = {"items": [], "next": None}
            if path == "/api/catalog/scores":
                result["items"] = list(scores.values())
            if path.startswith("/api/catalog/scores/"):
                result = scores[path.split("/")[-1]]
            body = json.dumps(result).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/plain" if path in files else "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


# Use the same checkpoints for every release. Decode SVG images before reporting
# score ready. MIDI downloads and a real noteOn guard against benchmarking silence.
probe = r"""
localStorage.setItem('pianora.lastPiece', JSON.stringify({id:'mozart_sonata_k545_1'}));
let start=0, urls=new Map();
window.checkpoints = {};
window.resetTiming = () => { start=performance.now(); window.checkpoints={}; window.clicked=0; requestAnimationFrame(window.observe); };
document.addEventListener('click', e => {
  if (e.target.closest('#playBtn')) window.clicked = performance.now();
}, true);
const post=MessagePort.prototype.postMessage;
MessagePort.prototype.postMessage=function(...args) {
  if (args[0]?.type==='noteOn' && window.clicked && checkpoints.attackMs===undefined)
    checkpoints.attackMs=Math.round((performance.now()-window.clicked)*10)/10;
  return post.apply(this,args);
};
const create=URL.createObjectURL.bind(URL), revoke=URL.revokeObjectURL.bind(URL);
URL.createObjectURL=b=>{const u=create(b); if(b.type==='image/svg+xml')urls.set(u,b.size);return u};
URL.revokeObjectURL=u=>{urls.delete(u);revoke(u)};
window.blobs=()=>({svgCount:urls.size,svgKiB:Math.round([...urls.values()].reduce((s,v)=>s+v,0)/1024)});
window.observe=function observe(){
  const result=window.checkpoints;
  if(document.querySelector('#listeningVersion[data-value="virtuosonet"]')){
    result.versionMs??=Math.round(performance.now()-start);
    if(document.querySelector('#playBtn:enabled')) result.readyMs??=Math.round(performance.now()-start);
    const images=[...document.querySelectorAll('.follow-system image')];
    if(images.length>=2 && !result.decoding) {
      result.decoding=true;
      Promise.all(images.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()}))
        .then(()=>requestAnimationFrame(()=>{result.scoreMs=Math.round(performance.now()-start)}))
        .catch(()=>{result.decoding=false});
    }
  }
  if(!result.readyMs||!result.scoreMs) requestAnimationFrame(observe);
}
requestAnimationFrame(observe);
"""


def measure(pw, index):
    browser = pw.chromium.launch(channel="chrome", args=["--mute-audio"])
    cdp = browser.new_browser_cdp_session()
    page = browser.new_page(locale="zh-CN", viewport={"width": 1440, "height": 950}, service_workers="block")
    page.set_default_timeout(60000)
    errors, samples, times = [], [], []
    workers = []
    page.on("worker", lambda w: workers.append(urlsplit(w.url).path))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(probe)
    clock = monotonic()

    def sample():
        pids = [str(p["id"]) for p in cdp.send("SystemInfo.getProcessInfo")["processInfo"] if p["type"] == "renderer"]
        if pids:
            values = subprocess.run(["ps", "-o", "rss=", "-p", ",".join(pids)], capture_output=True, text=True)
            if values.stdout.strip():
                samples.append([round((monotonic()-clock)*1000), round(max(map(int, values.stdout.split()))/1024, 1)])

    def wait_for(test):
        deadline = monotonic()+90
        while not page.evaluate(test):
            sample()
            page.wait_for_timeout(65)
            if monotonic() > deadline:
                raise AssertionError([test, errors, page.evaluate("checkpoints"), page.locator("body").inner_text()[:450]])
        sample()

    for step, piece in enumerate(sequence):
        if step == 0:
            page.goto(origin+"/#editor", wait_until="commit")
        else:
            trigger = page.locator("#presetSelect")
            reveal(trigger)
            trigger.click()
            option = menu_option(trigger, piece)
            option.evaluate("el=>el.addEventListener('pointerup',resetTiming,{once:true,capture:true})")
            option.click()
        wait_for("window.checkpoints?.scoreMs && checkpoints.readyMs")
        page.locator("#playBtn").click()
        wait_for("checkpoints.attackMs!==undefined && document.querySelector('.playback-keyboard [data-hand]') !== null")
        for _ in range(8):
            page.wait_for_timeout(100)
            sample()
        stats = page.evaluate("({...checkpoints,...blobs()})")
        stats.pop("decoding")
        stats.update(piece=piece, rssMiB=samples[-1][1], peakMiB=max(n for _, n in samples))
        page.locator("#stopBtn").click()
        if index == 1:
            page.locator(".desk-reader").screenshot(path=args.out / f"{step}-{piece}.png", animations="disabled")
        with page.expect_download() as download:
            page.get_by_role("button", name="下载 MIDI", exact=True).click()
        stats["midi"] = hashlib.sha256(Path(download.value.path()).read_bytes()).hexdigest()
        times.append(stats)
        print(index, step, stats, flush=True)
    assert times[0]["midi"] == times[-1]["midi"] and not errors, errors
    result = dict(browser=browser.version, workers=workers, times=times, samples=samples, errors=errors, measures=page.evaluate(
        "performance.getEntriesByType('measure').map(m=>[m.name,Math.round(m.startTime),Math.round(m.duration)])"))
    browser.close()
    (args.out / f"run-{index}.json").write_text(json.dumps(result, indent=2))
    return times


def verify_editions(pw):
    """Cover every digest in both layouts. Any unexpected compiler/model job is a miss."""
    ids = json.loads(Path("src/assets/score-playback/index.json").read_text())
    browser = pw.chromium.launch(channel="chrome", args=["--mute-audio"])
    page = browser.new_page(locale="zh-CN", service_workers="block")
    report, errors, workers = {}, [], []
    page.on("worker", lambda w: workers.append(w.url))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""localStorage.setItem('pianora.lastPiece',
        JSON.stringify({id:new URL(location.href).searchParams.get('id')}))""")
    for piece in ids:
        page.set_viewport_size({"width": 1400, "height": 920})
        page.goto(origin+"/?id="+piece+"#editor", wait_until="domcontentloaded")
        page.locator('#listeningVersion[data-value="virtuosonet"]').wait_for()
        for compact in (False, True):
            if compact:
                page.set_viewport_size({"width": 390, "height": 844})
            page.locator('.follow-score[data-compact="'+str(compact).lower()+'"] .follow-system image').first.wait_for()
            assert page.evaluate("""async () => {
              const images = [...document.querySelectorAll('.follow-system image')];
              await Promise.all(images.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()}));
              return images.length && !!document.querySelector('.score-note-hit');
            }"""), piece
        paths = page.evaluate("""performance.getEntriesByType('resource')
            .map(r=>new URL(r.name).pathname).filter(p=>p.endsWith('.bin'))""")
        # Vite may deduplicate identical wide/compact pages when the source
        # explicitly specifies its own paper size. Compare the actual bytes.
        actual = {(args.dist / path.lstrip('/')).read_bytes() for path in paths}
        expected = {(Path('src/assets/listening') / f'{piece}.{kind}.bin').read_bytes()
                    for kind in ['wide', 'compact', 'take']}
        assert actual == expected, (piece, paths)
        assert not errors and not workers, (piece, errors, workers)
        report[piece] = paths
        print("Verified", piece, flush=True)
    browser.close()
    (args.out/"editions.json").write_text(json.dumps(report, indent=2))


# Keep the localhost listener from adding a one-second TCP retry when
# Chrome fetches application chunks, score files and audio packs together.
ThreadingHTTPServer.request_queue_size = 128
server = ThreadingHTTPServer(("127.0.0.1", 0), lambda *a: Site(*a, directory=str(args.dist)))
origin = "http://127.0.0.1:" + str(server.server_port)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as engine:
    if args.editions:
        verify_editions(engine)
    else:
        runs = [measure(engine, i+1) for i in range(args.runs)]
server.shutdown()
if args.editions:
    raise SystemExit
medians = [{k: statistics.median(t[k] for t in track) if isinstance(v, (float, int)) else v
            for k, v in track[0].items()} for track in zip(*runs)]
print(medians)
(args.out/"median.json").write_text(json.dumps(medians, indent=2))
