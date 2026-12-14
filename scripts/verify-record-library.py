"""Exercise Pianora's record library against a seeded Worker with local asset packs.

python scripts/verify-record-library.py http://127.0.0.1:8795 --output artifacts/record-library
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright
from control_actions import choose_language

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("--output", type=Path, required=True)
parser.add_argument("--through", action="store_true", help="Run each full MP3 to its natural end in Chrome at 8x")
parser.add_argument("--compare-editor", action="store_true", help="Compare each recording's MIDI with the standard VirtuosoNet export")
parser.add_argument("--featured-only", action="store_true", help="Check full recordings, note sync and transport only")
parser.add_argument("--transcribe", action="store_true", help="Also transcribe a bundled recording with the Small Q4 model on WebGPU")
args = parser.parse_args()
base = args.url.rstrip("/")
out = args.output
out.mkdir(parents=True, exist_ok=True)
errors = []
checks = {}
screens = []
etude = "ks_chopin_etude_op25_no1"
sonata = "mozart_sonata_k545_1"
scores = [sonata, etude, "satie_gymnopedie_1", "chopin_op9_2", "clair_de_lune", "bach_wtc1_prelude1"]


def capture(page, name):
    page.evaluate("document.fonts.ready")
    width = page.evaluate("document.documentElement.scrollWidth")
    assert width <= page.viewport_size['width'] + 1, (name, width)
    page.screenshot(path=out / (name + ".png"), animations="disabled")
    screens.append(name)
    print(name, flush=True)


def watch(page):
    page.set_default_timeout(15000)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base + "/")
    expect(page.locator(".score-card").first).to_be_visible()
    expect(page.locator(".album")).to_have_count(len(scores) - 1)
    expect(page.locator('[data-recording="beethoven_fur_elise"]')).to_have_count(0)
    expect(page.locator(f'[data-recording="{sonata}"]')).to_have_count(1)


def playing(page, score, after=0.02):
    page.wait_for_function("""([score,after]) => {
      const player = document.querySelector('.shell > audio');
      return player.dataset.score === score && !player.paused && player.currentTime > after && player.readyState >= 2;
    }""", arg=[score, after])
    return page.locator(".shell > audio").evaluate("a => a.duration")


def desktop(browser):
    page = browser.new_page(viewport={"width": 1440, "height": 960}, locale="zh-CN", accept_downloads=True)
    requests = []
    page.on("request", lambda r: requests.append(r.url) if ".mp3" in r.url else None)
    watch(page)
    ui = page.locator
    audio = ui(".shell > audio")
    capture(page, "discover")
    assert not requests, requests
    expect(ui(".featured-intro button").first).to_have_text("播放全曲")
    expect(ui("body")).not_to_contain_text("播放片段")
    for score in scores:
        card = ui(f'button[data-recording="{score}"]')
        card.press("Enter")
        length = playing(page, score)
        assert length > 90, (score, length)
        assert abs(float(ui(".sample-progress input").get_attribute("max")) - length) < .1
        src = audio.evaluate("a=>a.currentSrc")
        assert score in src and all(any(key in r for key in scores) for r in requests)
        if score == scores[0]:
            assert all(score in r for r in requests), requests
        size = int(page.request.head(src).headers["content-length"])
        tail = page.request.get(src, headers={"Range": f"bytes={size-1024}-"})
        assert tail.status == 206 and len(tail.body()) == 1024, tail.headers
        ui(".sample-title a").click()
        expect(ui(".follow-system").first).to_be_visible(timeout=30000)
        expect(ui(".stage-paper .playback-keyboard")).to_be_visible()
        if score == sonata:
            expect(ui(".listening-record .jacket")).to_have_attribute("data-sleeve", "mozart-730674284269")
            expect(ui(".record-info .kicker")).to_contain_text("K. 545 · I. Allegro")
            expect(ui(".record-credit")).to_contain_text("Alejandro Sierra")
            expect(ui(".record-credit a").filter(has_text="CC BY-SA")).to_have_attribute("href", "https://creativecommons.org/licenses/by-sa/3.0/")
            capture(page, "k545")
        if score == etude:
            expect(ui(".listening-record .jacket")).to_have_attribute("data-sleeve", "chopin-etudes-25")
            expect(ui(".record-info .kicker")).to_contain_text("Op. 25 No. 1")
            expect(ui(".record-credit")).to_contain_text("Knute Snortum")
            expect(ui(".record-credit a").filter(has_text="CC BY-SA")).to_have_attribute("href", "https://creativecommons.org/licenses/by-sa/4.0/")
            capture(page, "op25-no1")
        if args.through:
            audio.evaluate("a=>a.playbackRate=8")
        else:
            audio.evaluate("a=>a.currentTime = a.duration - 2")
        page.wait_for_function("document.querySelector('audio').ended", timeout=60000)
        audio.evaluate("a=>a.playbackRate=1")
        last_bar = int(ui(".follow-row[data-bar]").get_attribute("data-bar"))
        assert last_bar > 20, (score, last_bar)
        expect(ui(".record-bar .sample-play")).to_have_attribute("aria-label","播放")
        if args.compare_editor:
            with page.expect_download() as download:
                ui(".listen-nav a[download]").click()
            featured = out / (score + ".mid")
            download.value.save_as(featured)
            page.get_by_role("button", name="打开作品", exact=True).click()
            expect(ui("#presetSelect")).to_have_attribute("data-value", score, timeout=60000)
            expect(ui("#listeningVersion")).to_have_attribute("data-value", "virtuosonet", timeout=60000)
            expect(ui("#playBtn")).to_be_enabled(timeout=60000)
            with page.expect_download() as download:
                page.get_by_role("button", name="下载 MIDI", exact=True).click()
            editor = out / (score + "-editor.mid")
            download.value.save_as(editor)
            assert editor.read_bytes() == featured.read_bytes(), f"Different VirtuosoNet MIDI for {score}"
            checks.setdefault("matched_midi", {})[score] = hashlib.sha256(featured.read_bytes()).hexdigest()
            ui(".wordmark").click()
        else:
            ui(".sample-title a").click()
        card.press("Enter")
        playing(page, score)
        assert audio.evaluate("a=>a.currentTime < 10")
        checks[score] = dict(seconds=length, tail=tail.headers["content-range"], ended=True,
                             last_bar=last_bar, through=args.through)
        print(score, checks[score], flush=True)
    ui(".record-bar button[aria-label='下一首']").click()
    playing(page, sonata)
    ui(".record-bar button[aria-label='上一首']").click()
    playing(page, "bach_wtc1_prelude1")
    ui(".sample-title .favorite").click()
    ui('.record-header a[href="#records"]').click()
    expect(ui(".collection .favorite")).to_have_count(1)
    assert not audio.evaluate("a=>a.paused")
    ui('.record-header nav a[href="#library"]').click()
    ui(".sample-title a").click()
    expect(ui(".follow-system").first).to_be_visible(timeout=30000)
    expect(ui(".stage-paper .playback-keyboard")).to_be_visible()
    assert not audio.evaluate("a=>a.paused")
    ui(".record-bar .sample-play").click()
    ui(".sample-progress input").press("Home")
    audio.evaluate("a=>a.currentTime = a.duration * .66")
    page.wait_for_function("Number(document.querySelector('.follow-row[data-bar]')?.dataset.bar)>16")
    current = audio.evaluate("a=>a.currentTime")
    ui(".score-note-hit").first.press("Enter")
    page.wait_for_function("prev=>Math.abs(document.querySelector('audio').currentTime - prev) > .01", arg=current)
    checks["seek"] = [current, audio.evaluate("a=>a.currentTime")]
    capture(page, "listen")
    with page.expect_download() as dl:
        ui(".listen-nav a[download]").click()
    downloaded = out / dl.value.suggested_filename
    dl.value.save_as(downloaded)
    data = downloaded.read_bytes()
    assert data.startswith(b"MThd") and len(data) > 3500
    checks["export_sha256"] = hashlib.sha256(data).hexdigest()
    if args.featured_only:
        page.close()
        return
    ui(".record-info .album-actions button").last.click()
    expect(ui("#presetSelect")).to_have_attribute("data-value", "bach_wtc1_prelude1")
    expect(ui(".piece-name h1")).to_have_text("C 大调前奏曲", timeout=30000)
    expect(ui("textarea")).to_have_count(0)
    expect(ui(".follow-system").first).to_be_visible(timeout=120000)
    capture(page, "editor")
    ui(".wordmark").click()
    search = ui(".record-search input")
    with page.expect_response(lambda r: "/api/catalog/scores?q=" in r.url) as response:
        search.fill("巴赫")
    rows = response.value.json()
    assert rows["total"] >= 3
    assert all("Bach" in r["composer"] for r in rows["items"])
    expect(ui(".score-card")).to_have_count(len(rows["items"]))
    expect(ui(".album")).to_have_count(1)
    checks["search_total"] = rows["total"]
    opus = page.request.get(base + "/api/catalog/scores?q=BWV846").json()
    assert any(r["id"] == "bach_wtc1_prelude1" for r in opus["items"])
    first = page.request.get(base + "/api/catalog/scores?limit=1&q=" + quote("巴赫")).json()
    # A pagination cursor belongs to one query. "Bach" can also match other surnames.
    nxt = page.request.get(base + "/api/catalog/scores?limit=1&q=" + quote("巴赫") + "&after=" + str(first["next"])).json()
    assert [first["items"][0]["id"], nxt["items"][0]["id"]] == [r["id"] for r in rows["items"][:2]]
    assert first["total"] == nxt["total"] == rows["total"]
    english = page.request.get(base + "/api/catalog/scores?q=Bach").json()
    assert any(r["id"] == "bach_wtc1_prelude1" for r in english["items"])
    assert page.request.get(base + "/api/catalog/scores?q=" + "a" * 101).status == 400
    capture(page, "search")
    ui(".score-grid .favorite").first.click()
    ui('.record-header a[href="#records"]').click()
    page.reload()
    expect(ui(".collection .favorite")).to_have_count(2)
    ui(".collection .favorite").first.click()
    expect(ui(".collection .favorite")).to_have_count(1)
    with page.expect_file_chooser() as picker:
        ui(".record-import").click()
    picker.value.set_files(downloaded)
    expect(ui(".piece-name h1")).to_be_visible()
    ui('.piece-options a[href="#studio"]').click()
    expect(ui("#playBtn")).to_be_enabled(timeout=120000)
    ui("#playBtn").click()
    page.wait_for_function("Number(document.querySelector('#seekSlider').value) > .3")
    expect(ui(".follow-system").first).to_be_visible(timeout=90000)
    capture(page, "studio")
    ui(".save-disc").click()
    name = ui(".press-dialog input")
    expect(name).to_be_focused()
    name.fill("   ")
    expect(ui(".press-dialog button[type=submit]")).to_be_disabled()
    name.fill("巴赫 · 我的渐慢版")
    capture(page, "save")
    name.press("Enter")
    ui('.press-dialog a[href="#records"]').click()
    expect(ui(".disc-row")).to_contain_text("巴赫 · 我的渐慢版")
    expect(ui(".player")).to_have_attribute("data-playing", "true")
    ui('.record-header nav a[href="#library"]').click()
    if "前奏曲" in ui(".featured-intro h1").inner_text():
        ui(".featured-intro button").first.click()
    else:
        ui(".album").filter(has_text="前奏曲").first.click()
    playing(page, "bach_wtc1_prelude1")
    ui(".menu-trigger").click()
    ui('.record-menu a[href="#studio"]').click()
    expect(ui(".player")).to_have_attribute("data-playing", "false")
    assert audio.evaluate("a=>a.paused")
    ui('.record-header a[href="#records"]').click()
    page.reload()
    expect(ui(".disc-row")).to_have_count(1)
    capture(page, "records")
    if page.evaluate("!!navigator.serviceWorker?.controller"):
        page.context.set_offline(True)
        page.reload()
        expect(ui(".pwa-offline")).to_be_visible()
        expect(ui(".disc-row")).to_contain_text("巴赫 · 我的渐慢版")
        capture(page, "records-offline")
        checks["offline_shelf"] = True
        page.context.set_offline(False)
    ui(".disc-row button").first.click()
    expect(ui(".session-head h1")).to_have_text("巴赫 · 我的渐慢版")
    expect(ui("#playBtn")).to_be_enabled(timeout=90000)
    ui("#playBtn").click()
    page.wait_for_function("Number(document.querySelector('#seekSlider').value) > .2")
    ui('.record-header a[href="#records"]').click()
    ui(".disc-row button").last.click()
    ui(".disc-row div button").first.click()
    expect(ui(".disc-row")).to_have_count(1)
    ui(".disc-row button").last.click()
    ui(".disc-row div button").last.click()
    expect(ui(".disc-row")).to_have_count(0)
    page.reload()
    expect(ui(".my-performances .favorite-row")).to_be_visible()
    checks["saved_midi_replayed_and_removed"] = True
    ui('.record-header a[href="#transcribe"]').click()
    expect(ui(".tx-header")).to_be_visible()
    capture(page, "transcription")
    if args.transcribe:
        source = Path(__file__).resolve().parents[1] / "src/assets/records/bwv846-0.mp3"
        ui(".tx-dropzone input[type=file]").set_input_files(source)
        page.get_by_role("button", name="开始扒谱").click()
        save = ui(".tx-playback-actions .save-disc")
        expect(save).to_be_visible(timeout=180000)
        checks["transcription"] = ui(".tx-playback-controls .tn").inner_text()
        capture(page, "transcribed")
        ui(".proofread summary").click()
        expect(ui(".proofread .choice-trigger")).to_be_enabled(timeout=120000)
        def export_midi(label):
            with page.expect_download() as event:
                page.get_by_role("button", name="MIDI", exact=True).click()
            target=out/(label+".mid")
            event.value.save_as(target)
            return target.read_bytes()
        def export_xml(label):
            with page.expect_download() as event:
                page.get_by_role("button",name="MusicXML",exact=True).click()
            dest=out/(label+".musicxml")
            event.value.save_as(dest)
            return dest.read_text()
        original=export_midi("transcription-original")
        score_before=export_xml("transcription-original")
        ui(".beat-box button").first.click()
        page.get_by_role("button", name="原声", exact=True).click()
        page.wait_for_function("document.querySelector('.is-transcriber main audio').currentTime>.12")
        page.get_by_role("button", name="识别版",exact=True).click()
        page.get_by_role("button", name="升半音").click()
        expect(ui(".proofread")).to_contain_text("撤销修改",timeout=60000)
        changed=export_midi("transcription-edited")
        assert original!=changed and changed.startswith(b"MThd")
        score_after=export_xml("transcription-edited")
        assert score_after != score_before
        check = """const {Midi}=require('@tonejs/midi'), fs=require('fs');
const notes=process.argv.slice(1).map(f=>new Midi(fs.readFileSync(f)).tracks.flatMap(t=>
  t.notes.map(n=>[n.ticks,n.midi])).sort((a,b)=>a[0]-b[0]||a[1]-b[1]));
const difference=(a,b)=>{const rest=b.map(String);return a.filter(n=>{
  let index=rest.indexOf(String(n));if(index<0)return true;rest.splice(index,1);return false})};
console.log(JSON.stringify([difference(notes[0],notes[1]),difference(notes[1],notes[0])]))"""
        before,after=json.loads(subprocess.check_output(["node","-e",check,str(out/"transcription-original.mid"),
            str(out/"transcription-edited.mid")],cwd=Path(__file__).resolve().parents[1]))
        assert len(before)==len(after)==1 and before[0][0]==after[0][0] and after[0][1]==before[0][1]+1,(before,after)
        checks["correction_pitch"]=[before[0][1], after[0][1]]
        ui(".tx-sheet-viewport img").first.evaluate("e => e.decode()")
        ui(".proofread").evaluate("el=>el.scrollIntoView({block:'start'})")
        capture(page,"note-correction")
        page.get_by_role("button",name="撤销修改").click()
        expect(ui(".proofread")).not_to_contain_text("撤销修改",timeout=60000)
        assert original==export_midi("transcription-reverted")
        assert score_before==export_xml("transcription-reverted")
        checks["correction_undo"]=True
        ui(".proofread").get_by_role("button",name="下一小节").click()
        expect(ui(".proofread .page-turn")).to_contain_text("第 2 小节")
        page.get_by_role("button",name="添加音符").click()
        page.get_by_role("button",name="加入乐谱").click()
        expect(ui(".proofread")).to_contain_text("撤销修改",timeout=60000)
        assert len(export_midi("transcription-added"))>len(changed)
        page.get_by_role("button",name="删去此音").click()
        expect(ui(".proofread .choice-trigger")).to_be_enabled(timeout=60000)
        page.get_by_role("button",name="还原识别结果").click()
        expect(ui(".proofread")).not_to_contain_text("撤销修改",timeout=60000)
        assert original==export_midi("transcription-reset")
        checks["add_delete_reset"]=True
        save.click()
        ui(".press-dialog input").fill("从录音制谱 · Prelude")
        ui(".press-dialog button[type=submit]").click()
        ui(".press-dialog a").click()
        expect(ui(".disc-row")).to_contain_text("Prelude")
        ui(".disc-row button").first.click()
        expect(ui("#playBtn")).to_be_enabled(timeout=65000)
        ui("#playBtn").click()
        page.wait_for_function("Number(document.querySelector('#seekSlider').value)>.6")
        capture(page, "transcribed-studio")
    page.close()


def touch(browser):
    page = browser.new_page(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True)
    watch(page)
    ui = page.locator
    for width, height in [(1024, 768), (768, 960), (390, 844), (320, 720), (375, 812)]:
        page.set_viewport_size({"width": width, "height": height})
        capture(page, "discover-" + str(width))
    primary = ui(".featured-intro button").first
    score = primary.get_attribute("data-recording")
    primary.tap()
    playing(page, score)
    primary.tap()
    assert ui("audio").evaluate("a=>a.paused")
    primary.tap()
    playing(page, score)
    ui(".featured-intro button").last.tap()
    expect(ui(".follow-system").first).to_be_visible(timeout=30000)
    assert not ui("audio").evaluate("a=>a.paused")
    ui(".score-note-hit").last.tap()
    expect(ui(".stage-paper .playback-keyboard")).to_be_visible()
    capture(page, "listen-mobile")
    ui(".sample-title .favorite").tap()
    ui('.record-header a[href="#records"]').tap()
    expect(ui(".music-group")).to_have_count(1)
    expect(ui(".my-performances")).to_be_visible()
    capture(page, "records-mobile")
    ui('.record-header nav a[href="#library"]').tap()
    ui(".search-toggle").tap()
    ui(".record-search input").fill("K545")
    expect(ui(".album")).to_have_count(1)
    expect(ui(f'.album[data-recording="{sonata}"]')).to_be_visible()
    capture(page, "k545-search")
    ui(".record-search input").fill("Chopin")
    expect(ui(".album")).to_have_count(2)
    expect(ui(".score-card").first).to_contain_text(re.compile("Chopin|肖邦"))
    ui(".record-search input").fill("Op. 25 No. 1")
    expect(ui(".album")).to_have_count(1)
    card = ui(f'.album[data-recording="{etude}"]')
    if card.get_attribute("aria-pressed") != "true":
        card.tap()
    playing(page, etude)
    capture(page, "op25-no1-search")
    ui(".search-toggle").tap()
    choose_language(page, "en")
    expect(ui("html")).to_have_attribute("lang", "en")
    capture(page, "english-mobile")
    ui(".sample-title a").tap()
    expect(ui(".record-info .kicker")).to_contain_text("Op. 25 No. 1")
    expect(ui(".follow-system").first).to_be_visible(timeout=30000)
    capture(page, "english-listen-mobile")
    page.set_viewport_size({"width": 320, "height": 700})
    capture(page, "english-listen-320")
    page.close()


with sync_playwright() as pw:
    engine = os.environ.get("PIANORA_BROWSER", "chrome")
    browser = pw.webkit.launch() if engine == "webkit" else pw.chromium.launch(channel=engine)
    desktop(browser)
    touch(browser)
    assert not errors, errors
    (out / "checks.json").write_text(json.dumps({
        "engine": engine, "browser": browser.version, "url": base, "checks": checks, "screenshots": screens,
        "page_errors": errors,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    browser.close()
