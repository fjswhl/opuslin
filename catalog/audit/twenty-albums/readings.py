"""Compare the performing order and written pitches of the actual release.
Run from the repository root. External MEI and fresh MuseScore MusicXML
exports are optional inputs. No MIDI files are needed to read a score.
"""

import argparse
from collections import Counter
from fractions import Fraction as F
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

base = Path(__file__).parent
reader = """
import { build } from 'esbuild';
import { DOMParser } from 'linkedom';
import fs from 'node:fs';
const {outputFiles} = await build({entryPoints: ['src/engine/musicXmlRepeats.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm'});
const {xmlMeasureOrder} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const folder = process.argv[1];
const results = {};
for (const name of fs.readdirSync(folder)) {
  const doc = new DOMParser().parseFromString(fs.readFileSync(folder+'/'+name,'utf8'),'text/xml');
  const parts = [...doc.querySelectorAll('part')].map(p => [...p.querySelectorAll('measure')]);
  results[name] = (xmlMeasureOrder(parts) ?? parts[0].map((_,i) => i)).map(i => i+1);
}
process.stdout.write(JSON.stringify(results));
"""

NS = "{http://www.w3.org/XML/1998/namespace}id"


def root_m(p):
    root = ET.fromstring(
        p.read_text().replace(' xmlns="http://www.music-encoding.org/ns/mei"', "")
    )
    for pa in root.iter():
        for c in pa.findall("choice"):
            orig = c.find("orig")
            assert orig is not None
            idx = list(pa).index(c)
            pa.remove(c)
            for i, n in enumerate(orig):
                pa.insert(idx + i, n)
    return root


def expand(root):
    order = []
    idx = {}
    for tag in ["section", "ending"]:
        for sec in root.iter(tag):
            if not sec.findall("measure"):
                continue
            name = sec.get(NS)
            idx[name] = [
                list(root.iter("measure")).index(m) + 1 for m in sec.findall("measure")
            ]
    for g in root.find(".//expansion").get("plist").split():
        order += idx[g[1:]]
    return order


def meibars(root):
    def pitch(n):
        acc = n.get("accid.ges") or n.get("accid")
        if (tag := n.find("accid")) is not None:
            acc = tag.get("accid.ges") or tag.get("accid") or acc
        return (
            n.get("pname").upper(),
            {None: 0, "s": 1, "f": -1, "ff": -2, "ss": 2, "n": 0, "x": 2}[acc],
            int(n.get("oct.ges", n.get("oct"))),
        )

    def walk(n, t, ratio=F(1)):
        if n.tag == "tuplet":
            ratio *= F(int(n.get("numbase")), int(n.get("num")))
        if n.tag in ("note", "rest", "space", "chord"):
            du = (
                ratio
                * F(4, int(n.get("dur")))
                * (2 - F(1, 2 ** int(n.get("dots", "0"))))
            )
            if n.get("grace"):
                du = F()
            for k in [n] if n.tag == "note" else n.findall("note"):
                heads[(t, *pitch(k), du)] += 1
            return t + du
        for el in n:
            t = walk(el, t, ratio)
        return t

    for m in root.iter("measure"):
        heads = Counter()
        for lay in m.findall("staff/layer"):
            walk(lay, F())
        yield heads


def xmlbars(doc):
    div = 1
    for m in doc.findall("part/measure"):
        div = int(m.findtext("attributes/divisions", div))
        items = Counter()
        t = F()
        for child in m:
            if child.tag not in ("note", "backup", "forward"):
                continue
            du = F(int(child.findtext("duration", 0)), div)
            if child.find("chord") is None:
                st = t
                t += -du if child.tag == "backup" else du
            if (p := child.find("pitch")) is not None:
                items[
                    (
                        st,
                        p.findtext("step"),
                        int(float(p.findtext("alter", "0"))),
                        int(p.findtext("octave")),
                        du,
                    )
                ] += 1
        yield items


def path(r):
    return (
        expand(r)
        if r.find(".//expansion") is not None
        else list(range(1, len(list(r.iter("measure"))) + 1))
    )


def heads(r):
    c = []
    for p in r.findall("part"):
        tmp = ET.Element("score-partwise")
        tmp.append(p)
        ls = list(xmlbars(tmp))
        if not c:
            c = ls
        else:
            c = [x + y for x, y in zip(c, ls)]
    return c


def compact(a):
    r = []
    for v in a:
        if not r or r[-1][-1] != v - 1:
            r.append([])
        r[-1].append(v)
    return ",".join(str(g[0]) + ("–" + str(g[-1]) if len(g) > 1 else "") for g in r)


def mei_comparison(src, k, score, bars, sequence):
    source = src / (k.removeprefix("trompa_") + ".mei")
    assert sha256(source.read_bytes()).hexdigest() == score["sourceSha256"]
    music = root_m(source).find("music")
    performed = path(music)
    # Section numbering counts each notated split bar. Follow the print
    # where the default MEI traversal misses a pickup or one Trio repeat.
    if k.endswith("119_5"):
        performed.insert(0, 1)
    if k.endswith("33_2"):
        i = performed.index(64) + 1
        performed[i:i] = range(52, 65)
    assert sequence == performed, (k, compact(sequence), compact(performed))
    reference = list(meibars(music))
    assert len(reference) == len(bars)
    if k.endswith("119_4"):
        reference[13][(2, "E", 0, 3, 2)] += 1
    if k.endswith("119_7"):
        reference[25][(3, "B", 0, 1, 0)] -= 1
        reference[26][(0, "B", 0, 1, 0)] += 1
    if k.endswith("126_1"):
        for step, alter, octave in [("G", 0, 3), ("B", -1, 3), ("C", 1, 4)]:
            reference[31][(F(51, 8), step, alter, octave, 1)] -= 1
            reference[31][(F(25, 4), step, alter, octave, 1)] += 1
    if k.endswith("126_4"):
        for i in [108, 221]:
            reference[i - 1][(0, "B", 1, 2, 3)] -= 1
            reference[i - 1][(0, "B", 0, 2, 3)] += 1
    for i, (a, b) in enumerate(zip(reference, bars), 1):
        assert a == b, (k, i, a - b, b - a)
    return compact(path(music))


def unpack(file):
    if file.suffix != ".mxl":
        return file.read_bytes()
    with ZipFile(file) as archive:
        container = ET.fromstring(archive.read("META-INF/container.xml"))
        return archive.read(container.find(".//{*}rootfile").get("full-path"))


def compare(args):
    wanted = {r["id"]: r for r in map(json.loads, (base / "checks.jsonl").open())}
    files = [
        Path("catalog/seed/manifest.json"),
        *sorted(Path("catalog/collections").glob("*.json")),
    ]
    scores = {
        r["id"]: r
        for f in files
        for r in json.loads(f.read_text())["scores"]
        if r["id"] in wanted and not r["file"].endswith(".ly")
    }
    assert len(scores) == 93
    results = {}
    with TemporaryDirectory() as temp:
        for k, score in scores.items():
            f = args.release / score["file"]
            assert sha256(f.read_bytes()).hexdigest() == wanted[k]["sha256"]
            (Path(temp) / (k + ".musicxml")).write_bytes(unpack(f))
        orders = json.loads(
            subprocess.check_output(["node", "--input-type=module", "-e", reader, temp])
        )
        for k, score in scores.items():
            name = k + ".musicxml"
            root = ET.parse(Path(temp) / name).getroot()
            bars = heads(root)
            seq = orders[name]
            assert seq and min(seq) == 1 and max(seq) <= len(bars)
            record = results[k] = dict(
                written=len(bars),
                performed=len(seq),
                route=compact(seq),
                writtenHeads=sum(b.total() for b in bars),
            )
            if args.mei and "trompamusic-encodings" in score.get("sourceUrl", ""):
                record["meiDefault"] = mei_comparison(args.mei, k, score, bars, seq)
            if args.engraved and score["file"].startswith("twenty-albums/"):
                exported = ET.parse(args.engraved / name).getroot()
                assert heads(exported) == bars, k
                record["musescoreRoundTrip"] = True
    returns = {
        "pdmx_1403641": "1–9,1–18,10–27,19–36,28–36,1–18,37–61",
        "imslp_clementi-op36-4-mvt3": "1–52,1–28",
        "imslp_clementi-op36-5-mvt3": "1–114,1–59",
        "imslp_clementi-op36-6-mvt2": "1–65,1–25",
    }
    assert all(results[k]["route"] == v for k, v in returns.items())
    if args.mei:
        assert sum("meiDefault" in r for r in results.values()) == 23
    if args.engraved:
        assert sum("musescoreRoundTrip" in r for r in results.values()) == 26
    return results


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("release", type=Path)
    cli.add_argument("--mei", type=Path)
    cli.add_argument("--engraved", type=Path)
    cli.add_argument("--output", type=Path)
    args = cli.parse_args()
    records = compare(args)
    if args.output:
        args.output.write_text(
            json.dumps(records, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        )
    else:
        saved = json.loads((base / "readings.json").read_text())
        assert records.keys() == saved.keys()
        for k, row in records.items():
            assert row.items() <= saved[k].items(), k
    print("Checked", len(records), "MusicXML paths")
