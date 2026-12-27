"""Compare the notated attacks from the Institute's original Humdrum files with shipped MusicXML.

Use a local checkout of the revision in the manifest. Humdrum supplies spine timing.
Pitch spelling, ties and the MusicXML cursor are decoded separately for this audit.
"""

from pathlib import Path
from fractions import Fraction as F
import collections
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as E
import zipfile

from converter21.humdrum import HumdrumFile


def get(path):
    with zipfile.ZipFile(path) as archive:
        return E.fromstring(archive.read("score.musicxml"))


def parsekrn(f):
    h = HumdrumFile()
    assert h.read(f)
    bars = []
    ks = []
    staff = {}
    for row in range(h.lineCount):
        l = h[row]
        if l.isBarline:
            if ks:
                bars.append(ks)
                ks = []
            continue
        if not l.isData:
            for t in l.tokens():
                if t.isKern and t.text.startswith("*staff"):
                    staff[t.track] = int(t.text[6:])
            continue
        for t in l.tokens():
            if not t.isKern or t.text == ".":
                continue
            dur = F(t.duration).limit_denominator(200000)
            when = F(t.durationFromBarline).limit_denominator(200000)
            for sym in t.text.split(" "):
                if not sym or "r" in sym:
                    continue
                if not re.search("[a-gA-G]", sym):
                    raise ValueError(sym)
                letter = "".join(re.findall("[a-gA-G]", sym))
                alter = sym.count("#") - sym.count("-")
                octv = 3 + len(letter) if letter.islower() else 4 - len(letter)
                v = 12 * (octv + 1) + "C D EF G A B".index(letter[0].upper()) + alter
                ks.append(
                    (
                        when,
                        dur,
                        v,
                        staff[t.track],
                        ("_" in sym or "]" in sym),
                        ("_" in sym or "[" in sym),
                    )
                )
        if not ks:
            ks.append(None)  # keep rest-only bars in the sequence
    if ks:
        bars.append(ks)
    return [[v for v in b if v] for b in bars]


def parsexml(p):
    root = get(p)
    bars = []
    div = 1
    for m in root.findall("part/measure"):
        pos = F(0)
        notes = []
        prev = 0
        for n in m:
            div = int(n.findtext("divisions", str(div)))
            length = F(int(n.findtext("duration", "0")), div)
            if n.tag == "backup":
                pos -= length
            if n.tag == "forward":
                pos += length
            if n.tag != "note":
                continue
            if n.find("chord") == None:
                prev = pos
                pos += length
            if n.find("pitch") != None:
                v = (
                    12 * (1 + int(n.findtext("pitch/octave")))
                    + "C D EF G A B".index(n.findtext("pitch/step"))
                    + int(float(n.findtext("pitch/alter", "0")))
                )
                ties = [e.get("type") for e in n.findall("tie")]
                notes.append(
                    (
                        prev,
                        length,
                        v,
                        int(n.findtext("staff", "1")),
                        "stop" in ties,
                        "start" in ties,
                    )
                )
        bars.append(notes)
    return bars


def diff(a, b):
    A, B = [
        collections.Counter((i,) + x for i, y in enumerate(arr, 1) for x in y)
        for arr in (a, b)
    ]
    return list((A - B).elements()), list((B - A).elements())


def main():
    scores = json.loads(Path("catalog/collections/chopin-solo.json").read_text())[
        "scores"
    ]
    result = {}
    for row in scores:
        if "/humdrum-chopin-first-editions/" not in row["sourceUrl"]:
            continue
        source = Path(sys.argv[1]) / row["sourceUrl"].split("/")[-1]
        score = Path("catalog/editions") / row["file"]
        for path, field in [(source, "sourceSha256"), (score, "sha256")]:
            if hashlib.sha256(path.read_bytes()).hexdigest() != row[field]:
                raise ValueError("Wrong edition: " + str(path))
        a, b = parsekrn(source), parsexml(score)
        x, y = diff(a, b)
        if x or y or len(a) != len(b) or len(b) != row["bars"]:
            raise ValueError((row["id"], len(a), len(b), x[:3], y[:3]))
        result[row["id"]] = dict(
            bars=len(a), heads=sum(map(len, a)), sourceOnly=len(x), exportOnly=len(y)
        )
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
