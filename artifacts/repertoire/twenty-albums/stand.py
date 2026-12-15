"""Open each new or revised edition and the unbarred Gnossiennes from a touch album and inspect the first and final stand pages."""

from pathlib import Path
import csv
import json
import sys

from playwright.sync_api import expect, sync_playwright

origin, directory, *only = sys.argv[1:]
out = Path(directory)
out.mkdir(exist_ok=True, parents=True)
rows = {
    r["score_id"]: r
    for r in csv.DictReader((Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t")
    if r["edition"] != "retained" or r["page"] == "7506"
}
assert len(rows) == 35 and set(only) <= rows.keys()


def frame(page):
    page.locator(".stand-system image").first.wait_for(timeout=90000)
    page.evaluate("document.fonts.ready")
    if not page.locator(".stand-pick").count():
        page.locator(".stand-listen").tap()
    page.locator(".stand-pick").first.wait_for(state="attached")
    data = page.evaluate("""() => {
      const lines = [...document.querySelectorAll('.stand-system')];
      const bars = lines.flatMap(line => [...line.querySelectorAll('.stand-pick span')].map(n=>+n.textContent));
      return {row: +lines[0].dataset.row, systems: lines.length, lastRow: +lines.at(-1).dataset.row,
        firstBar: bars[0], lastBar: bars.at(-1), overflow: document.querySelector('.stand').scrollWidth-innerWidth,
        visible: lines.every(el => {
          const a=el.getBoundingClientRect(), b=el.parentElement.getBoundingClientRect();
          return a.width>0 && a.height>0 && a.top>=b.top-1 && a.bottom<=b.bottom+1 &&
            el.querySelector('image')?.getBoundingClientRect().height>0;
        })};
    }""")
    assert data["systems"] and data["visible"] and data["overflow"] <= 1, data
    assert data["lastBar"] >= data["firstBar"] and data["lastBar"] > 0, data
    return data


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    context = browser.new_context(
        locale="zh-CN", has_touch=True, reduced_motion="reduce", viewport={"width": 834, "height": 1112}
    )
    failed = []
    for sid in only or rows:
        row = rows[sid]
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)[:180]))
        try:
            page.goto(origin + "/#albums/" + row["album"], wait_until="domcontentloaded")
            link = page.locator(".set-tracks li").nth(int(row["position"]) - 1).locator(".stand-link")
            route = "#stand/score/" + sid
            expect(link).to_have_attribute("href", route, timeout=30000)
            link.tap()
            page.wait_for_url("**/" + route)
            first = frame(page)
            one = page.locator(".stand-next").is_disabled()
            page.keyboard.press("End")
            if not one:
                page.wait_for_function(
                    "i => +document.querySelector('.stand-system')?.dataset.row > i", arg=first["row"]
                )
            last = frame(page)
            expect(page.locator(".stand-next")).to_be_disabled()
            assert not errors
            if one:
                assert first == last and first["lastBar"] > first["firstBar"]
            else:
                assert last["lastRow"] > first["lastRow"] and last["lastBar"] > first["lastBar"]
            page.keyboard.press("Escape")
            expect(page.locator(".stand-pick")).to_have_count(0)
            page.screenshot(path=out / (sid + ".png"), animations="disabled")
            page.keyboard.press("Home")
            page.wait_for_function(
                "i => +document.querySelector('.stand-system')?.dataset.row === i", arg=first["row"]
            )
            assert frame(page) == first, sid
            record = dict(
                id=sid,
                browser=browser.version,
                origin=origin,
                route=route,
                first=first,
                last=last,
                returned=True,
                errors=errors,
            )
            (out / (sid + ".json")).write_text(json.dumps(record, indent=2) + "\n")
            print(sid, first, last, flush=True)
        except Exception as exc:
            failed.append(sid)
            print(sid, str(exc)[:350], errors, flush=True)
            page.screenshot(path=out / (sid + "-failure.png"))
        finally:
            page.close()
    browser.close()
    if failed:
        raise SystemExit("Failed: " + " ".join(failed))
