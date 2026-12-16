"""Reconstruct each pedal route directly from both editions, optionally replay it in Chrome."""
import argparse
import hashlib
import io
import json
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from collections import defaultdict
from fractions import Fraction
from pathlib import Path

HERE = Path(__file__).resolve().parent


def digest(events):
    return hashlib.sha256(json.dumps(events, separators=(",", ":")).encode()).hexdigest()


def unfold(data, route):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        name = ET.fromstring(archive.read("META-INF/container.xml")).find(".//{*}rootfile").get("full-path")
        root = ET.fromstring(archive.read(name))
    assert len(root.findall("part")) == 1
    bars = {}
    divisions = 1
    for index, measure in enumerate(root.findall("part/measure"), 1):
        cursor = end = 0
        marks = []
        for e in list(measure):
            if e.tag == "attributes":
                divisions = int(e.findtext("divisions", divisions))
            elif e.tag in ("note", "backup", "forward") and e.find("chord") is None:
                delta = Fraction(int(e.findtext("duration", 0)) * 480, divisions)
                assert delta.denominator == 1
                cursor += int(delta) * (-1 if e.tag == "backup" else 1)
                end = max(end, cursor)
            elif e.tag == "direction" and (pedal := e.find("direction-type/pedal")) is not None:
                assert e.findtext("staff") == "2" and pedal.get("line") == "yes" and e.find("offset") is None
                mark = pedal.get("type")
                if mark == "continue":
                    assert e.find("sound").get("damper-pedal") == "yes"
                marks.append((cursor, mark))
                measure.remove(e)
            elif e.tag == "sound" and e.get("damper-pedal"):
                assert index in (11, 13) and cursor == 1920 and e.get("damper-pedal") == "yes"
                assert Fraction(e.findtext("offset")) * 480 / divisions == 20
                marks.append((cursor + 20, "start"))
                measure.remove(e)
        bars[index] = (end, marks)
    # Compare the entire score except the pedal directions and their two playback offsets.
    intact = ET.canonicalize(ET.tostring(root, encoding="unicode"), strip_text=True)
    start = 0
    groups = defaultdict(list)
    for index in route:
        width, marks = bars[index]
        for offset, kind in marks:
            groups[start + offset].append(kind)
        start += width
    return intact, groups


def editions(release):
    evidence = json.loads((HERE / "evidence.json").read_bytes())
    routes = json.loads((release / "artifacts/repertoire/songs-without-words/routes.json").read_bytes())
    scores = json.loads((release / "catalog/collections/songs-without-words.json").read_bytes())["scores"]
    for entry in evidence["scores"]:
        sid = "pdmx_" + entry["score"]
        file = "pdmx/" + entry["score"] + ".mxl"
        path = "catalog/editions/" + file
        info = scores[entry["no"] - 1]
        assert (info["id"], info["file"], info["sha256"]) == (sid, file, entry["after"])
        before = subprocess.check_output(["git", "show", evidence["revision"] + ":" + path])
        after = (release / path).read_bytes()
        assert hashlib.sha256(before).hexdigest() == entry["before"], path
        assert hashlib.sha256(after).hexdigest() == entry["after"], path
        route = routes[sid]["route"]
        old, written = unfold(before, route)
        new, revised = unfold(after, route)
        assert old == new, f"{sid} changed outside the pedal directions"
        # Originally the first command won. Each real stop(s) + start needs one later press.
        initial, extra = [], []
        for t, group in sorted(written.items()):
            initial.append([t, 127 if group[0] == "start" else 0])
            if len(group) > 1:
                assert group == ["stop"] * (len(group) - 1) + ["start"]
                extra.append([t + 20, 127])
        expected = sorted(initial + extra)
        actual = []
        for t, group in sorted(revised.items()):
            assert group in (["stop"], ["start"], ["stop", "start"], ["continue"], ["change"])
            actual.append([t, 0 if group[0] in ("stop", "change") else 127])
            if group[0] == "change":
                actual.append([t + 20, 127])
        assert actual == expected and expected[-1][1] == 0
        yield entry, route, [(before, initial), (after, expected)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", type=Path, default=Path.cwd(), help="tree with the release files and routes")
    parser.add_argument("--chrome", action="store_true", help="also render, play and download both editions")
    parser.add_argument("--screens", type=Path, help="save fresh full-width page screenshots during the Chrome run")
    args = parser.parse_args()
    if not __debug__:
        parser.error("Run without -O so that the comparisons are enabled")
    pairs = list(editions(args.release))
    for entry, route, versions in pairs:
        result = entry["check"]
        for key, (_, cc) in zip(("before", "after"), versions):
            assert result[key]["cc64"] == [len(cc), digest(cc)]
            assert len(result[key]["audioPeaks"]) == len(entry["testTicks"])
            assert min(result[key]["audioPeaks"]) > .001
        assert result["route"] == digest(route)
        before, after = (len(cc) for _, cc in versions)
        print(f"No. {entry['no']} | {len(route)} visits | CC64 {before} -> {after} | {after - before} retakes")
    if args.chrome or args.screens:
        from browser import replay
        replay(pairs, args.screens)


if __name__ == "__main__":
    main()
