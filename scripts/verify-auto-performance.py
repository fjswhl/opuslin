"""Exercise normal, cached, interrupted and unavailable VirtuosoNet listening in Chrome."""
import hashlib
import json
import os
import sys
from pathlib import Path
from time import monotonic

import mido
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option

origin, directory = sys.argv[1:]
url = origin.rstrip("/") + "/#editor"
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
report = {"origin": origin, "errors": [], "readyMs": {}, "exports": {}}
packs = "**/performance-packs/virtuosonet-*.pack"


def open_player(phone=False):
    ctx = browser.new_context(locale="zh-CN", viewport=dict(width=390 if phone else 1440, height=880),
                              has_touch=phone, is_mobile=phone)
    page = ctx.new_page()
    page.set_default_timeout(60000)
    page.on("pageerror", lambda error: report["errors"].append(str(error)))
    page.add_init_script("""window.attacks = 0; const send = MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage = function(...args) {
        if (args[0]?.type === 'noteOn') window.attacks++;
        return send.apply(this,args);
      }""")
    return page


def listen(page, label, preset=None):
    start = monotonic()
    if preset:
        choose_option(page.locator("#presetSelect"), preset)
    else:
        page.goto(url, wait_until="domcontentloaded")
    version = page.locator("#listeningVersion")
    expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
    expect(page.locator("#playBtn")).to_be_enabled(timeout=60000)
    report["readyMs"][label] = round(1000 * (monotonic() - start))
    expect(page.locator(".player")).to_have_attribute("data-playing", "false")
    expect(page.locator(".player-caption span")).to_have_text("VirtuosoNet")
    expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
    return version


def download(page, name, control):
    with page.expect_download() as file:
        control.click()
    path = out / (name + ".mid")
    file.value.save_as(path)
    midi = mido.MidiFile(path)
    notes = [m for m in midi if m.type == "note_on" and m.velocity]
    pedal = [m for m in midi if m.type == "control_change" and m.control in (64, 67)]
    report["exports"][name] = dict(notes=len(notes), pedals=len(pedal),
        sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    return path.read_bytes()


def snapshot(page, name):
    page.evaluate("scrollTo({top:0,behavior:'instant'})")
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    page.screenshot(path=out / (name + ".png"), animations="disabled")


def automatic(page):
    workers = []
    requests = []
    page.on("worker", lambda w: workers.append(w.url))
    page.on("request", lambda r: requests.append(r.url) if "/performance-packs/" in r.url else None)
    version = listen(page, "coldOpen")
    assert page.evaluate("window.attacks") == 0
    midi = page.get_by_role("button", name="下载 MIDI", exact=True)
    auto = download(page, "automatic", midi)
    assert report["exports"]["automatic"]["pedals"] > 0
    # Exercise Radix keyboard selection and focus restoration.
    version.press("Enter")
    expect(page.locator('[role=option][data-value=virtuosonet]')).to_be_focused()
    page.keyboard.press("End")
    expect(page.locator('[role=option][data-value=score]')).to_be_focused()
    page.keyboard.press("Enter")
    expect(version).to_have_attribute("data-value", "score")
    expect(version).to_be_focused()
    assert download(page, "score", midi) != auto
    expect(page.locator(".player-caption span")).to_have_text("原谱演奏")
    page.locator("#playBtn").click()
    page.wait_for_function("window.attacks > 0")
    choose_option(version, "virtuosonet")
    expect(page.locator(".player")).to_have_attribute("data-playing", "true")
    page.locator("#stopBtn").click()
    listen(page, "secondPiece", "bach_wtc1_prelude1")
    snapshot(page, "listening")
    worker_count = len(workers)
    listen(page, "backToFirst", "short_etude")
    assert len(workers) == worker_count, workers
    assert download(page, "repeat", midi) == auto
    assert not page.evaluate("""async () => {
        if (!(await indexedDB.databases()).some(d => d.name === 'pianora-generations')) return false;
        const db = await new Promise(r => {const q = indexedDB.open('pianora-generations');
            q.onsuccess=()=>r(q.result)});
        return new Promise(r => { const q = db.transaction('entries').objectStore('entries').count();
            q.onsuccess=()=>{db.close(); r(q.result)} });
    }""")
    report["packs"] = len(set(requests))
    report["reusedWithoutWorker"] = True
    report["automaticHistoryEntries"] = 0
    page.locator("#renderBtn").click()
    page.wait_for_url("**/#studio")
    page.get_by_role("button", name="音色与导出", exact=True).click()
    assert download(page, "manual", page.locator("#dlMidiBtn")) == auto
    page.context.close()


def unavailable(page):
    blocked = []
    def deny(route):
        blocked.append(route.request.url)
        route.abort()
    page.context.route(packs, deny)
    page.goto(url, wait_until="domcontentloaded")
    fallback = page.locator(".listening-fallback")
    expect(fallback).to_be_visible(timeout=60000)
    assert blocked
    expect(page.locator(".player-caption span")).to_have_text("原谱演奏")
    expect(page.locator("#playBtn")).to_be_enabled(timeout=60000)
    page.locator("#playBtn").tap()
    page.wait_for_function("window.attacks > 0")
    page.locator("#stopBtn").tap()
    expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
    snapshot(page, "unavailable")
    page.context.unroute(packs, deny)
    fallback.get_by_role("button", name="重试").tap()
    version = page.locator("#listeningVersion")
    expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
    expect(fallback).to_have_count(0)
    version.tap()
    page.locator('[role=option][data-value=score]').tap()
    expect(version).to_have_attribute("data-value", "score")
    expect(page.locator(".player")).to_have_attribute("data-playing", "false")
    report["fallbackPlaybackAndRetry"] = True
    page.locator("#fileInput").set_input_files(out / "score.mid")
    page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
    expect(version).to_have_attribute("data-value", "virtuosonet", timeout=60000)
    expect(page.locator(".listening-fallback")).to_have_count(0)
    report["midiImport"] = True
    page.context.close()


def interrupted(page):
    pending = []
    page.context.route(packs, lambda route: pending.append(route))
    page.goto(url, wait_until="domcontentloaded")
    skip = page.get_by_role("button", name="先听原谱")
    expect(skip).to_be_visible(timeout=60000)
    snapshot(page, "pending")
    # Change the score with the old worker still waiting for a model.
    choose_option(page.locator("#presetSelect"), "bach_wtc1_prelude1")
    expect(page.locator(".piece-pending h1")).to_contain_text("前奏曲", timeout=30000)
    expect(skip).to_be_enabled(timeout=30000)
    skip.tap()
    expect(page.locator(".piece-name")).to_contain_text("35 小节", timeout=60000)
    expect(page.locator(".listening-fallback")).to_have_count(0)
    expect(page.locator(".player-caption span")).to_have_text("原谱演奏")
    for route in pending:
        route.abort()
    page.locator("#playBtn").tap()
    page.wait_for_function("window.attacks > 0 && Number(document.querySelector('#seekSlider')?.value) > .5")
    expect(page.locator(".piece-name")).to_contain_text("35 小节")
    expect(page.locator("#listeningVersion")).to_have_count(0)
    report["cancelPreviousAndSkip"] = True
    page.context.close()


def stalled(page):
    pending = []
    page.context.route(packs, lambda route: pending.append(route))
    page.goto(url, wait_until="domcontentloaded")
    expect(page.get_by_role("button", name="先听原谱")).to_be_visible(timeout=60000)
    start = monotonic()
    expect(page.locator(".listening-fallback")).to_be_visible(timeout=30000)
    report["stalledFallbackMs"] = round(1000 * (monotonic() - start))
    assert pending
    expect(page.locator(".player-caption span")).to_have_text("原谱演奏")
    expect(page.locator("#playBtn")).to_be_enabled()
    expect(page.locator(".player")).to_have_attribute("data-playing", "false")
    page.context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    report["browser"] = browser.version
    try:
        for check in (automatic, unavailable, interrupted, stalled):
            page = open_player(check != automatic)
            if check != automatic:
                # A missing prepared take must fall back to local inference,
                # where download, abort, stall and retry behavior still applies.
                page.context.route("**/assets/*.take-*.bin", lambda route: route.abort())
            if check == unavailable:
                page.context.route("**/assets/*.compact-*.bin", lambda route: route.fulfill(body=b"broken"))
            check(page)
            print(check.__name__, report["readyMs"], flush=True)
        assert not report["errors"], report
    except Exception:
        if not page.is_closed():
            snapshot(page, "failure")
        raise
    finally:
        (out / "listening.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        browser.close()
