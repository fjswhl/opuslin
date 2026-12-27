"""Audit the MusicXML data of a complete release, including each voice and partial measure."""
import json
import hashlib
import sys
import zipfile
from collections import defaultdict
from fractions import Fraction
from pathlib import Path
from xml.etree import ElementTree as ET


def score(file):
    if file.suffix != ".mxl":
        return file.read_bytes()
    with zipfile.ZipFile(file) as z:
        path = ET.fromstring(z.read("META-INF/container.xml")).find(".//{*}rootfile").get("full-path")
        return z.read(path)


def audit(file):
    xml = score(file)
    root = ET.fromstring(xml)
    assert len(root.findall("part")) == 1
    bars = root.findall("part/measure")
    spans, partial, gaps = [], [], defaultdict(list)
    divisions = 1
    total = 0
    for ix, bar in enumerate(bars, 1):
        now = end = Fraction(0)
        intervals = defaultdict(list)
        for node in bar:
            duration = Fraction(node.findtext("duration", "0")) / divisions
            if node.tag == "attributes":
                divisions = int(node.findtext("divisions", str(divisions)))
                if node.find("time/beats") is not None:
                    meter = 4 * Fraction(node.findtext("time/beats")) / int(node.findtext("time/beat-type"))
            elif node.tag == "backup":
                now -= duration
                assert now >= 0, (file, ix, now)
            elif node.tag in ("forward", "note") and node.find("chord") is None:
                voice = node.findtext("voice", "1")
                if duration and node.tag == "note":
                    intervals[voice].append((now, now + duration))
                now += duration
                end = max(end, now)
        if end != meter:
            partial.append([ix, str(end), str(meter)])
        for v, parts in intervals.items():
            last = 0
            for onset, stop in sorted(parts):
                assert onset >= last and stop > onset, (file, ix, v, last, onset, stop)
                if onset > last:
                    gaps[str(ix)].append([v, str(last), str(onset)])
                last = stop
            if last < end:
                gaps[str(ix)].append([v, str(last), str(end)])
        total += len(intervals)
        spans.append(end)
    return dict(xmlSha256=hashlib.sha256(xml).hexdigest(), measures=len(bars), quarters=str(sum(spans)),
                heads=len(root.findall(".//note/pitch")), voicesByBar=total, partialBars=partial, restsByOffset=gaps)


if __name__ == "__main__":
    base = Path(sys.argv[1])
    reports = {}
    for item in json.loads((base / "xml-all.json").read_text())["scores"]:
        f = base / "release" / item["file"]
        assert hashlib.sha256(f.read_bytes()).hexdigest() == item["sha256"]
        r = reports[item["id"]] = audit(f)
        assert not item.get("bars") or item["bars"] == r["measures"]
        print(item["id"], r["measures"], r["partialBars"], len(r["restsByOffset"]))
    Path(sys.argv[2]).write_text(json.dumps(reports, indent=2) + "\n")
