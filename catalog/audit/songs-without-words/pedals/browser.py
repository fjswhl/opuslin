"""Exercise the project's unmodified score importer, renderer, player and MIDI exporter."""
import base64
import json
import subprocess
import tempfile
from contextlib import contextmanager
from pathlib import Path

import mido
from playwright.sync_api import sync_playwright

from verify import digest


@contextmanager
def vite():
    # Avoid starting the application or touching its existing dev cache.
    js = """
    import {createServer} from 'vite'
    const server = await createServer({
      configFile:false, cacheDir:process.argv[1], logLevel:'error', appType:'custom',
      server:{host:'127.0.0.1', port:0, watch:null, hmr:false},
      optimizeDeps:{entries:[], include:['@tonejs/midi','zustand','midi-file','react']}
    })
    await server.listen()
    console.log('http://127.0.0.1:' + server.httpServer.address().port + '/')
    """
    with tempfile.TemporaryDirectory() as cache, subprocess.Popen(
        ["node", "--input-type=module", "-e", js, cache], stdout=subprocess.PIPE, text=True
    ) as proc:
        try:
            url = proc.stdout.readline().strip()
            assert url.startswith("http://127.0.0.1:"), url
            yield url
        finally:
            proc.terminate()


def read_midi(file):
    midi = mido.MidiFile(file)
    assert midi.ticks_per_beat == 480
    pedals, rest = [], []
    for number, track in enumerate(midi.tracks):
        tick = 0
        for message in track:
            tick += message.time
            if message.type == "control_change" and message.control == 64:
                pedals.append([tick, message.value])
            else:
                rest.append([number, tick, message.bytes()])
    return pedals, rest


def inspect(page, entry, route, versions, screens):
    script = Path(__file__).with_name("play.js").read_text()
    findings = {"route": digest(route)}
    runs = []
    for side, (data, expected) in zip(("before", "after"), versions):
        result = page.evaluate(script, [entry["score"], base64.b64encode(data).decode(), entry["testTicks"]])
        assert result["route"] == route and result["cc"] == expected
        assert len(result["peaks"]) == len(entry["testTicks"]) and min(result["peaks"]) > .001, "no signal from the piano"
        with page.expect_download() as download:
            page.evaluate("() => window.exportMidi()")
        cc, events = read_midi(download.value.path())
        assert cc == expected
        assert sum(msg[0] & 240 == 144 and msg[-1] > 0 for _, _, msg in events) == len(result["notes"])
        runs.append((result, events))
        findings[side] = {
            "cc64": [len(cc), digest(cc)],
            "audioPeaks": result["peaks"],
            "pedalGroups": result["marks"],
            "soundingNotes": digest(result["notes"]),
        }
        if screens:
            for i in {1: [2], 3: [1], 7: [1, 2, 3]}[entry["no"]]:
                page.evaluate("i => window.displayPage(i)", i - 1)
                page.locator("body > svg").screenshot(path=screens / f"{entry['no']}-{side}-{i}.png")
    (a, old), (b, new) = runs
    assert old == new and a["seconds"] == b["seconds"] and a["bars"] == b["bars"]
    assert [[bool(n) for n in row] for row in a["marks"]] == [[bool(n) for n in row] for row in b["marks"]]
    assert len(a["notes"]) == len(b["notes"])
    pairs = list(zip(a["notes"], b["notes"]))
    assert all(x[:3] == y[:3] and x[3] <= y[3] for x, y in pairs)
    findings.update(
        pages=[len(p) for p in b["bars"]],
        pagination=digest(b["bars"]),
        midiWithoutCC64=[len(new), digest(new)],
        attacks=len(pairs),
        lengthened=sum(x[3] < y[3] for x, y in pairs),
        seconds=b["seconds"],
    )
    return findings


def replay(pairs, screens=None):
    with vite() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--mute-audio", "--autoplay-policy=no-user-gesture-required"])
        try:
            page = browser.new_page(viewport={"width": 1340, "height": 2000}, accept_downloads=True)
            page.route(url, lambda r: r.fulfill(content_type="text/html", body='<body style="margin:0"></body>'))
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(url)
            for entry, route, versions in pairs:
                got = inspect(page, entry, route, versions, screens)
                assert not errors, errors
                # Compare measured event data exactly. Audio peaks only need to clear the signal threshold.
                def stable(check):
                    return {key: ({k: v for k, v in value.items() if k != "audioPeaks"}
                                  if isinstance(value, dict) else value) for key, value in check.items()}

                assert stable(got) == stable(entry["check"]), (entry["score"], got)
                print(f"Chrome {browser.version} | No. {entry['no']} | {got['attacks']} attacks | {got['lengthened']} longer releases")
        finally:
            browser.close()
