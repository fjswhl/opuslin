"""Compare real Chrome imports of a catalogue snapshot through two Vite builds."""
import base64
import csv
from collections import Counter
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
import sys

from playwright.sync_api import sync_playwright


def imported(page, file):
    return page.evaluate(
        """async ([name,bytes]) => {
          const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts')
          const {playOrnaments} = await import('/src/engine/ornaments.ts')
          const s = await parseDirectScoreFile(new File([Uint8Array.from(atob(bytes), c=>c.charCodeAt(0))],name))
          const notes = s.midi.tracks.flatMap(t => t.notes).sort((a,b) => a.ticks-b.ticks || a.midi-b.midi)
          const played = playOrnaments(notes.map(n => ({
              s:n.time, p:n.midi, d:n.duration, v:Math.round(n.velocity*127)
          })), s.ornaments || [])
          return {ppq:s.midi.header.ppq, ornaments:(s.ornaments||[]).length, attacks:played.length,
                  seconds:s.durationSec, events:notes.map(n=>[n.ticks,n.midi,n.ticks+n.durationTicks])}
        }""",
        [file.name, base64.b64encode(file.read_bytes()).decode()],
    )


def compare(a, b):
    for key in ["ornaments", "seconds", "ppq"]:
        assert a[key] == b[key]
    left, right = [Counter(map(tuple, x["events"])) for x in (a, b)]
    lost, new = left - right, right - left
    count = len(a["events"]) - len(b["events"])
    assert count == a["attacks"] - b["attacks"]
    for (t, p, z), qty in new.items():
        for _ in range(qty):
            for (x, key, y), n in list(lost.items()):
                if n > 0 and x == t and key == p and t < y < z and lost[y, key, z]:
                    lost[x, key, y] -= 1
                    lost[y, key, z] -= 1
                    break
            else:
                raise ValueError((t, p, z))
    assert not +lost and count == sum(new.values())
    return [len(a["events"]), count, len(b["events"]), b["ornaments"], b["seconds"]]


old, new, out = sys.argv[1:]
folder = Path(out)
folder.mkdir(exist_ok=True, parents=True)
here = Path(__file__).parent
with sync_playwright() as w, (here / "grace-ties.tsv").open() as source, (folder / "comparison.tsv").open("w") as target:
    browser = w.chromium.launch(channel="chrome")
    pages = [browser.new_page() for _ in range(2)]
    for page, url in zip(pages, [old, new]):
        page.goto(url, wait_until="domcontentloaded")
    rows = csv.reader(source, delimiter="\t")
    writer = csv.writer(target, delimiter="\t", lineterminator="\n")
    writer.writerow(next(rows))
    for key, digest, *values, ext in rows:
        f = folder / (digest + ext)
        if not f.exists():
            url = "https://opuslin.uk/api/catalog/files/" + f.name
            local = Path("catalog/editions/piano-editorial") / (key + ext)
            data = local.read_bytes() if local.exists() else check_output(
                ["curl", "--compressed", "--max-time", "45", "--retry", "3", "-fsS", url]
            )
            assert sha256(data).hexdigest() == digest
            f.write_bytes(data)
        assert sha256(f.read_bytes()).hexdigest() == digest
        result = compare(*(imported(page, f) for page in pages))
        assert list(map(float, values)) == result, key
        writer.writerow([key, digest, *result, ext])
    browser.close()
