"""Cross-check the inventory, the live player, and the two exports of every score."""
import csv
from pathlib import Path
import json
import sys

scope = Path(sys.argv[1])
table = list(csv.DictReader((scope / "catalogue.tsv").open(), delimiter="\t"))
by_id = {r["score_id"]: r for r in table}
checks = {r["id"]: r for r in map(json.loads, (scope / "checks.jsonl").open())}
assert checks.keys() == by_id.keys() and len(checks) == len(table)
assert len({r["sha256"] for r in checks.values()}) == len(checks)
assert len({r["eventHash"] for r in checks.values()}) == len(checks)
for sid, r in checks.items():
    assert r["sha256"] == by_id[sid]["sha256"] and r["notes"] > 0 and r["pages"] > 0
    assert not r["ornamentCheck"]["issues"]
plans = {}
for r in table:
    if r["version"] == "1":
        plans.setdefault(r["album"], []).append(r["score_id"])
print(len(plans), "albums,", sum(map(len, plans.values())), "positions,", len(checks), "files,",
      sum(r["notes"] for r in checks.values()), "note onsets")

def read(path):
    return json.loads(path.read_bytes())


def store(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")


def confirm(playback, views):
    expected = {r["page"] for r in table}
    assert expected == views["pages"].keys()
    assert not views["errors"] and len(views["indexes"]) == 2
    assert sum(r["positions"] for r in views["pages"].values()) == sum(map(len, plans.values()))
    assert sum(r["playable"] for r in views["pages"].values()) == len(table)
    assert playback.keys() == plans.keys()
    for album, seq in plans.items():
        run = playback[album]
        assert run["ended"] and run["origin"] == views["origin"] and not run["errors"]
        assert [s["id"] for s in run["sequence"]] == seq
        for event in run["sequence"]:
            sid = event["id"]
            assert event.get("download", event.get("fileSha256")) == checks[sid]["sha256"]
            assert event["peak"] > 0.0001 and event["bar"] > 1 and event["attacks"] > 0
            assert 0.75 * event["duration"] < event["seek"] <= event["duration"]
    print(views["origin"], len(expected), "work pages and", len(playback), "playback sequences verified")


def confirm_through(runs):
    assert runs.keys() == checks.keys()
    for sid, run in runs.items():
        assert run["id"] == sid and run["sha256"] == checks[sid]["sha256"]
        assert run["origin"] == "https://opuslin.uk" and not run["errors"]
        assert run["attacks"] == run["expectedAttacks"] > 0
        assert run["peak"] > 0.0001 and run["distinctBars"] >= 4
        assert run["audibleWindows"] >= int(run["duration"] / 10)
        assert abs(run["elapsed"] - run["duration"]) < 5 and abs(run["seconds"] - run["duration"]) <= 1
    print(len(runs), "complete performances,", sum(v["attacks"] for v in runs.values()), "attacks")


if len(sys.argv) > 2:
    mode = sys.argv[2]
    if mode == "playback":
        runs, views, result = map(Path, sys.argv[3:])
        p = {s: read(runs / (s + ".json")) for s in plans}
        v = read(views / "views.json")
        confirm(p, v)
        store(result, dict(search=v, playback=p))
    elif mode == "exports":
        directory, result = map(Path, sys.argv[3:])
        store(result, {s: read(directory / (s + ".json")) for s in checks})
    elif mode == "through":
        directory, result = map(Path, sys.argv[3:])
        runs = {s: read(directory / (s + ".json")) for s in checks}
        confirm_through(runs)
        store(result, runs)
    elif mode == "library":
        directory, result = map(Path, sys.argv[3:])
        store(result, {s: read(directory / (s + ".json")) for s in plans})
    elif mode == "imports":
        strict, xml, ly = map(Path, sys.argv[3:])
        results = {r["sha256"]: r for r in map(json.loads, strict.open())}
        browsers = {**read(xml), **{r["id"]: r for r in map(json.loads, ly.open())}}
        assert len(browsers) == len(results) == len(checks)
        for sid, record in checks.items():
            b = browsers[sid]
            c = results[record["sha256"]]
            assert dict(id=sid, pages=b["pages"], **c) == record
            assert b["sha256"] == c["sha256"] and b["notes"] == c["notes"]
            assert b.get("pitchHash", c["pitchHash"]) == c["pitchHash"]
            assert abs(b["seconds"] - c["seconds"]) < 0.05
    else:
        raise ValueError(mode)
else:
    for name in ("local", "production"):
        p = read(scope / (name + ".json"))
        confirm(p["playback"], p["search"])
        if name == "production":
            assert p["search"]["origin"] == "https://opuslin.uk"
    exports = read(scope / "exports.json")
    if (scope / "through.json").exists():
        runs = read(scope / "through.json")
        confirm_through(runs)
        for sid, run in runs.items():
            for field in ("expectedAttacks", "pitchCountsSha256", "scoreAttacks", "scorePitchCountsSha256"):
                assert exports[sid][field] == run[field], (sid, field)
    library = read(scope / "library.json")
    bundled = {r["id"]: r["sha256"] for r in read(Path("catalog/works/editions/manifest.json"))["scores"]}
    assert exports.keys() == checks.keys() and library.keys() == plans.keys()
    for sid, check in checks.items():
        row = by_id[sid]
        recording = exports[sid]
        assert recording["scoreAttacks"] == check["notes"] + check["ornamentCheck"]["extraAttacks"]
        assert recording["origin"] == "https://opuslin.uk" and recording["sha256"] == check["sha256"]
        if sid in bundled:
            assert sid not in library[row["album"]]["numbers"] and check["sha256"] == bundled[sid]
        else:
            assert sid in library[row["album"]]["numbers"]
        track = row["album"]
        assert library[track]["origin"] == "https://opuslin.uk"
        assert library[track]["sha256"] == checks[library[track]["opened"]]["sha256"]
        if row["version"] == "1":
            run = p["playback"][track]
            event = next(e for e in run["sequence"] if e["id"] == sid)
            assert abs(event["duration"] - recording["duration"]) < 0.005, sid
    print("Score and performance exports, live queue durations and catalogue numbers verified.")
