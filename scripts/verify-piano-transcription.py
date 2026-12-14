"""End-to-end verification of Pianora's in-browser solo-piano transcription (Transkun + M2ST).

Usage:
    uv run --with playwright python scripts/verify-piano-transcription.py http://127.0.0.1:4175 <audio_file> --output artifacts/piano-transcription
"""
import argparse
import json
import os
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("audio", type=Path)
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()

base = args.url.rstrip("/")
out = args.output
out.mkdir(parents=True, exist_ok=True)
errors = []
console_errors = []
checks = {}

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        channel=os.getenv("PIANORA_BROWSER", "chrome"),
        headless=True,
        args=["--enable-unsafe-webgpu", "--use-angle=d3d11"],
    )
    page = browser.new_page(viewport={"width": 1440, "height": 960}, locale="zh-CN", accept_downloads=True)
    page.set_default_timeout(30000)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

    page.goto(base + "/#transcribe")
    expect(page.get_by_role("heading", name="听音扒谱")).to_be_visible()

    # 1. Verify default solo-piano controls
    track_sel = page.locator("#transcribeTrackMode")
    model_sel = page.locator("#transcribeModel")
    expect(track_sel).to_have_attribute("data-value", "piano_only")
    expect(model_sel).to_have_attribute("data-value", "piano")
    expect(page.locator(".tx-engine-pill")).to_contain_text("Transkun + M2ST")
    checks["default_piano_variant"] = True

    # 2. Verify track mode switching + keyboard interaction on shared Select
    choose_option(track_sel, "multi_instrument")
    expect(track_sel).to_have_attribute("data-value", "multi_instrument")
    expect(model_sel).to_have_attribute("data-value", "small")
    checks["multi_instrument_switches_to_small"] = True

    # Keyboard reopen & navigate on Radix Select
    track_sel.focus()
    page.keyboard.press("Space")
    expect(page.get_by_role("listbox")).to_be_visible()
    expect(page.locator('[role="option"][data-value="multi_instrument"]')).to_be_focused()
    page.keyboard.press("ArrowUp")
    expect(page.locator('[role="option"][data-value="all_to_piano"]')).to_be_focused()
    page.keyboard.press("Enter")
    expect(track_sel).to_have_attribute("data-value", "all_to_piano")
    expect(model_sel).to_have_attribute("data-value", "small")
    checks["keyboard_select_works"] = True

    choose_option(track_sel, "piano_only")
    expect(track_sel).to_have_attribute("data-value", "piano_only")
    expect(model_sel).to_have_attribute("data-value", "piano")
    checks["piano_only_restores_transkun"] = True
    page.screenshot(path=out / "01-controls-default.png")

    # 3. Upload audio file & start transcription
    page.locator('.tx-dropzone input[type="file"]').set_input_files(str(args.audio))
    expect(page.get_by_role("button", name="开始扒谱")).to_be_visible()
    t0 = time.perf_counter()
    page.get_by_role("button", name="开始扒谱").click()

    # Wait until playback dock appears (transcription + M2ST + OSMD finished)
    dock = page.locator(".tx-playback-dock")
    expect(dock).to_be_visible(timeout=240000)
    # Wait for OSMD sheet image to finish rendering
    page.wait_for_function(
        "() => { const imgs = document.querySelectorAll('.tx-sheet-viewport img'); return imgs.length > 0 && imgs[0].naturalWidth > 0; }",
        timeout=60000,
    )
    elapsed = round(time.perf_counter() - t0, 2)
    checks["elapsed_sec"] = elapsed
    checks["dock_text"] = dock.inner_text()
    checks["engine_pill"] = page.locator(".tx-engine-pill").inner_text()
    checks["engine_title"] = page.locator(".tx-engine-pill").get_attribute("title")
    checks["sheet_page_count"] = page.locator(".tx-sheet-viewport img").count()
    checks["alert_count"] = page.locator('[role="alert"]').count()
    assert checks["alert_count"] == 0, f"Unexpected alert visible: {page.locator('[role=alert]').inner_text()}"
    page.screenshot(path=out / "02-transcribed-sheet-desktop.png", full_page=True)

    # 4. Verify MIDI & MusicXML downloads
    with page.expect_download() as dl_mid:
        page.get_by_role("button", name="MIDI", exact=True).click()
    mid_path = out / dl_mid.value.suggested_filename
    dl_mid.value.save_as(mid_path)
    mid_bytes = mid_path.read_bytes()
    assert mid_bytes.startswith(b"MThd"), "Invalid MIDI header"
    checks["midi_bytes"] = len(mid_bytes)

    with page.expect_download() as dl_xml:
        page.get_by_role("button", name="MusicXML", exact=True).click()
    xml_path = out / dl_xml.value.suggested_filename
    dl_xml.value.save_as(xml_path)
    xml_text = xml_path.read_text(encoding="utf-8")
    checks["musicxml_chars"] = len(xml_text)
    checks["musicxml_has_m2st_tag"] = "Transkun + MIDI2ScoreTransformer" in xml_text
    checks["musicxml_has_grand_staff"] = "<staves>2</staves>" in xml_text
    checks["musicxml_has_3_flats"] = "<fifths>-3</fifths>" in xml_text
    assert checks["musicxml_has_m2st_tag"], "MusicXML did not come from M2ST!"
    assert checks["musicxml_has_grand_staff"], "MusicXML missing 2-staff grand staff!"

    # 5. Check Piano Roll tab
    page.get_by_role("tab", name="钢琴卷帘").click()
    expect(page.locator('canvas[aria-label="实时扒谱钢琴卷帘预览"]')).to_be_visible()
    page.screenshot(path=out / "03-piano-roll.png")
    page.get_by_role("tab", name="五线谱").click()

    # 6. Check mobile touch viewport (390x844) overflow
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(300)
    scroll_w = page.evaluate("document.documentElement.scrollWidth")
    inner_w = page.evaluate("window.innerWidth")
    checks["mobile_scroll_width"] = scroll_w
    checks["mobile_inner_width"] = inner_w
    assert scroll_w <= inner_w + 1, f"Mobile horizontal overflow: {scroll_w} > {inner_w}"
    page.screenshot(path=out / "04-mobile-390.png")

    browser.close()

checks["page_errors"] = errors
checks["console_errors"] = console_errors
(out / "checks.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(checks, ensure_ascii=False, indent=2))
assert not errors, f"Page errors: {errors}"
