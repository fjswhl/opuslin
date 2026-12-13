"""Compare browser playback against the matching Mutopia MIDI, without publishing MIDI."""
import argparse
import base64
from collections import defaultdict
from hashlib import sha256
import json
import os
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

REFERENCES = {
    "chopin_op9_1": ("nocturne_in_b-flat_minor.mid", "97194fec7586ca37280a3a5641db96f09f515c8358ccba9a9dd6a0f427ff9330"),
    "chopin_op9_2": ("chopin_nocturne_op9_n2.mid", "e202d3941ce5f26397f57f59f0e2e4e3ad9e19061fa3c4dc596c5ee6a6a2548e"),
    "joplin_bethena": ("bethena.mid", "7e4c0b5a9402f112b90a8bf39558bc781f1909e9a023878f850456b9eda3390f"),
}
TOLERANCE = 0.3
ROOT = Path("catalog/works/editions")
COMPILE = """async ([ly, midi]) => {
    const {BrowserLilyPondEngine} = await import('/src/engine/lilypond.ts');
    const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts');
    const {scoreMidi} = await (window.engine ??= new BrowserLilyPondEngine()).compile(ly);
    const bytes = Uint8Array.from(atob(midi), c => c.charCodeAt(0));
    const ref = (await parseDirectScoreFile(new File([bytes], 'reference.mid'))).midi;
    return [ref, scoreMidi].map(m => m.tracks.flatMap(t => t.notes)
      .sort((a,b) => a.ticks-b.ticks || a.midi-b.midi)
      .map(v => [v.midi,v.ticks/m.header.ppq,v.durationTicks/m.header.ppq]));
}"""


def compare(published, compiled):
    # Concurrent voices can arrive in different orders. Each attack gets at most one match.
    remaining, missing, distances = defaultdict(list), [], []
    for pitch, beat, length in compiled:
        remaining[pitch].append((beat, length))
    for pitch, beat, length in published:
        pool = remaining[pitch]
        closest = min(pool, key=lambda v: abs(v[0] - beat), default=None)
        if closest and abs(closest[0] - beat) <= TOLERANCE:
            distances.append(abs(closest[0] - beat))
            pool.remove(closest)
        else:
            missing.append([pitch, round(beat, 4), round(length, 4)])
    extra = [[p, round(t, 4), round(d, 4)] for p in remaining for t, d in remaining[p]]
    return dict(referenceNotes=len(published), compiledNotes=len(compiled), matched=len(distances),
                maxOnsetDifference=round(max(distances, default=0), 5), missing=missing, extra=extra)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("origin", help="Vite development server URL")
parser.add_argument("output", type=Path)
parser.add_argument("--references", type=Path, help="Directory with the original .mid files for an offline run")
args = parser.parse_args()
report = dict(toleranceQuarterNotes=TOLERANCE, columns=["pitch", "quarterNote", "length"],
              check="Same pitch, nearest unused onset. Durations, articulation and dynamics are not scored.", scores={})
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page()
    page.goto(args.origin, wait_until="domcontentloaded")
    for row in json.loads((ROOT / "manifest.json").read_text())["scores"]:
        if row["id"] not in REFERENCES:
            continue
        name, digest = REFERENCES[row["id"]]
        url = row["upstream"].rsplit("/", 1)[0] + "/" + name
        if args.references:
            data = (args.references / name).read_bytes()
        else:
            with urlopen(url, timeout=45) as response:
                data = response.read()
        source = (ROOT / row["file"]).read_bytes()
        if sha256(data).hexdigest() != digest or sha256(source).hexdigest() != row["sha256"]:
            raise ValueError(f"Check source and MIDI hashes for {name}")
        result = compare(*page.evaluate(COMPILE, [source.decode(), base64.b64encode(data).decode()]))
        print(name, result["matched"], "matched,", len(result["missing"]), "missing,", len(result["extra"]), "extra", flush=True)
        report["scores"][row["id"]] = dict(url=url, midiSha256=digest, scoreSha256=row["sha256"], **result)
    browser.close()
if set(report["scores"]) != set(REFERENCES):
    raise ValueError("Not all pinned editions were compared")
args.output.parent.mkdir(exist_ok=True, parents=True)
args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
