"""Compare the separate bass staff in Debussy's La soirée dans Grenade to browser note events."""
from pathlib import Path
import base64
import hashlib
import json
import sys
import xml.etree.ElementTree as xml
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


origin, output = sys.argv[1:]
row, = [s for s in json.loads(Path("catalog/collections/debussy-dcml.json").read_text())["scores"]
        if s["id"] == "debussy_l100_02"]
path = Path("catalog/editions") / row["file"]
data = path.read_bytes()
assert hashlib.sha256(data).hexdigest() == row["sha256"]
root = xml.fromstring(ZipFile(path).read("score.musicxml"))
bass = root.findall("part")[1]
divisions = int(bass.findtext("measure/attributes/divisions"))
# Through the opening of m. 109 each preceding measure has two quarter notes.
events = []
heads = 0
for m in bass.findall("measure"):
    n = int(m.get("number"))
    offset = (n - 1) * 2 * divisions
    for elem in m:
        if elem.tag == "backup":
            offset -= int(elem.findtext("duration"))
        elif elem.tag in ("note", "forward"):
            length = int(elem.findtext("duration"))
            pitch = elem.find("pitch")
            if pitch is not None:
                assert 96 <= n <= 109 and elem.find("chord") is None
                heads += 1
                key = (int(pitch.findtext("octave")) + 1) * 12 + int(pitch.findtext("alter", "0"))
                key += "C D EF G A B".index(pitch.findtext("step"))
                if elem.find("tie[@type='stop']") is not None:
                    assert events[-1][1] == key and events[-1][0] + events[-1][2] == offset
                    events[-1][2] += length
                else:
                    events.append([offset, key, length])
            offset += length

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page()
    page.goto(origin)
    result = page.evaluate("""async ([name,b64,unit]) => {
      const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts');
      const f = new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],name);
      const {midi} = await parseDirectScoreFile(f);
      const toDivision = t => t * unit / midi.header.ppq;
      return midi.tracks.map(track => track.notes.map(n=>[toDivision(n.ticks),n.midi,toDivision(n.durationTicks)]));
    }""", [path.name, base64.b64encode(data).decode(), divisions])
    browser.close()
assert heads == 27 and len(events) == 26
assert any(sorted(track) == sorted(events) for track in result)
Path(output).write_text(json.dumps(dict(id=row["id"], heads=heads, divisions=divisions,
                                        onsetPitchDuration=sorted(events)), indent=2) + "\n")
