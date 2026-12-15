"""Exercise the playback controls in Chrome. Pass the site origin and an output directory.

Watch for jumping controls when play state changes, clipped labels in English,
hidden album choices, accidental seeks, lost keyboard focus and inactive exports.
"""
import json
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from control_actions import midi_download, choose_language, upload_score

origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(exist_ok=True, parents=True)
report = {"origin": origin, "frames": {}, "errors": []}

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--mute-audio"])
    page = browser.new_page(locale="zh-CN", viewport={"width":1420, "height":950}, has_touch=True)
    page.set_default_timeout(20000)
    page.on("pageerror", lambda error: report["errors"].append(str(error)))
    page.add_init_script("""localStorage.setItem('pianora.lastPiece',JSON.stringify({id:'satie_gymnopedie_1'}))""")
    transport = page.locator(".piece-play")
    tools = page.locator(".piece-options")
    picker = page.locator("#albumTrack")
    star = transport.locator(".favorite")
    restart = transport.get_by_role("button", name="从头听", exact=True)
    player = page.locator(".player")

    def frame(name, album=True):
        width = page.viewport_size["width"]
        if album:
            expect(page.locator(".follow-score")).to_have_attribute(
                "data-compact", "true" if width <= 560 else "false", timeout=60000)
        page.mouse.move(0,0)
        page.evaluate("""async () => {
            scrollTo({top:0,behavior:'instant'});
            await document.fonts.ready;
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        }""")
        page.screenshot(path=out/(name+".png"), animations="disabled")
        metrics = page.evaluate("""() => {
            const row = s => [...document.querySelectorAll(s)].filter(el=>el.getClientRects().length).map(el=>{
                const {x,y,width:w,height:h} = el.getBoundingClientRect();
                return [x+w/2, y+h/2, w, h, el.scrollWidth-el.clientWidth];
            });
            return {overflow:document.documentElement.scrollWidth-innerWidth,
                space:document.querySelector('.player').getBoundingClientRect().top
                    - document.querySelector('.piece-options').getBoundingClientRect().bottom,
                transport:row('.piece-play button'), tools:row('.piece-options :is(button,a)'),
                album:row('.piece-album :is(button,a)')};
        }""")
        report["frames"][name] = metrics
        print(name, metrics["overflow"], len(metrics["transport"]), flush=True)
        assert metrics["overflow"] <= 1
        assert len(metrics["tools"]) == (5 if width >= 881 else 4)
        expect(tools.locator(".stand-link")).to_be_visible()
        if album:
            assert len(metrics["transport"]) == 5 and len(metrics["album"]) == 2
            if width >= 881:
                assert metrics["space"] >= -1, metrics
            xs = [b[0] for b in metrics["transport"]]
            assert abs(xs[2] - (xs[0]+xs[4])/2) <= 1 and abs(xs[2] - (xs[1]+xs[3])/2) <= 1
        for row in ("transport","tools","album"):
            buttons = metrics[row]
            for x,y,w,h,overflow in buttons:
                assert min(w,h) >= 44 and overflow <= 1, (name,row,buttons)
                assert abs(y-buttons[0][1]) <= 1, (name,row,buttons)
        return metrics["transport"]

    try:
        page.goto(origin.rstrip("/")+"/#editor", wait_until="domcontentloaded")
        expect(picker).to_have_attribute("data-value","satie_gymnopedie_1",timeout=120000)
        expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
        play = transport.get_by_role("button",name="播放全曲",exact=True)
        expect(play).to_be_enabled(timeout=90000)
        idle = frame("desktop")
        expect(restart).to_be_disabled()
        expect(page.locator("#albumPrevious")).to_be_disabled()
        expect(page.locator("#albumNext")).to_be_enabled()
        play.press("Space")
        page.wait_for_function("Number(document.querySelector('#seekSlider').value)>.5")
        expect(restart).to_be_enabled()
        assert frame("playing") == idle
        transport.get_by_role("button",name="暂停",exact=True).click()
        expect(transport.get_by_role("button",name="继续听",exact=True)).to_be_enabled()
        star.tap()
        expect(star).to_have_attribute("aria-pressed","true")
        assert frame("paused") == idle
        star.tap()
        expect(star).to_have_attribute("aria-pressed","false")
        picker.press("Enter")
        expect(page.get_by_role("option")).to_have_count(3)
        page.screenshot(path=out/"album.png")
        page.keyboard.press("Escape")
        expect(picker).to_be_focused()
        page.locator('[data-seek-bar="5"]').first.tap()
        expect(page.locator(".follow-highlight")).to_have_attribute("data-bar","5")
        restart.tap()
        expect(player).to_have_attribute("data-playing","true")
        expect(page.locator(".follow-highlight")).to_have_attribute("data-bar","1")
        page.locator("#stopBtn").click()
        expect(restart).to_be_disabled()
        with page.expect_download() as download:
            midi_download(page).click()
        assert Path(download.value.path()).read_bytes().startswith(b"MThd")
        expect(tools.locator("#renderBtn")).to_be_enabled()
        for w,h in [(1280,720),(1024,768),(820,1180),(390,844),(320,700),(844,390)]:
            page.set_viewport_size({"width":w,"height":h})
            frame("zh-"+str(w))
        choose_language(page,"en")
        expect(page.locator("html")).to_have_attribute("lang","en")
        for w,h in [(844,390),(320,700),(390,844),(960,740),(1420,950)]:
            page.set_viewport_size({"width":w,"height":h})
            frame("en-"+str(w))
        upload_score(page, r'''\version "2.24.3"
\header { title = "Andante" }
\score { \new PianoStaff << \new Staff { c'4 d' e' f' | g'1 } \new Staff { \clef bass c2 g | c1 } >> \layout {} \midi {} }
''')
        expect(picker).to_have_count(0)
        expect(transport.locator(".album-skip,.favorite")).to_have_count(0)
        frame("imported",album=False)
        tools.locator(".stand-link").tap()
        expect(page).to_have_url(origin.rstrip('/')+'/#stand/track/')
        expect(page.locator(".stand-system image").first).to_be_visible(timeout=60000)
        page.screenshot(path=out/"imported-stand.png", animations="disabled")
        page.locator(".stand-page header > button").tap()
        expect(page).to_have_url(origin.rstrip('/')+'/#editor')
        expect(picker).to_have_count(0)
        tools.locator('a[href="#studio"]').click()
        expect(page.locator('.studio-session')).to_be_visible()
        assert not report["errors"],report["errors"]
        report["passed"] = True
    finally:
        if not report.get("passed"):
            page.screenshot(path=out/"failure.png")
        (out/"controls.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
        browser.close()
