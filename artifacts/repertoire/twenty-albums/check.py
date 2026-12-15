"""Reconcile the edition inventory, album order, related work pages and Chrome evidence."""

from collections import Counter, defaultdict
import csv
import gzip
from hashlib import sha256
import json
from pathlib import Path
import sys

base = Path(__file__).parent
catalog = Path("catalog")
works = catalog / "works"


def read(path):
    return json.loads(path.read_bytes())


def lines(path):
    return list(map(json.loads, path.read_text().splitlines()))


def table(path):
    return list(
        csv.DictReader(path.open(encoding="utf-8-sig"), delimiter="\t" if path.suffix == ".tsv" else ",")
    )


rows = table(base / "catalogue.tsv")
digests = {r["score_id"]: r["sha256"] for r in rows}
assert len(digests) == len(set(digests.values())) == len(rows) == 200
assert Counter(r["edition"] for r in rows) == dict(new=14, revised=18, retained=168)
albums = {a["id"]: a for a in read(works / "albums.json")}
pages = {r["page"] for r in rows}
positions = {r["score_id"]: r["position"] for r in table(works / "positions.tsv")}
matches = {r["score_id"]: r["page_id"] for r in table(works / "pianora.csv")}
coverage = {
    (r["page_id"], r["position"]): r["score_ids"]
    for r in table(works / "coverage.csv")
    if r["page_id"] in pages
}
assert len(pages) == 20 and len(coverage) == 200
assert coverage == {(r["page"], r["position"]): r["score_id"] for r in rows}
wanted = pages | {matches[k] for k in digests} | {"738107"}
index = {str(w["id"]): w for w in json.load(gzip.open(works / "index.json.gz")) if str(w["id"]) in wanted}
assert len(index) == len(wanted) == 57
expected = defaultdict(list)
links = defaultdict(list)
for r in rows:
    sid, pos, slug, page = (r[k] for k in ("score_id", "position", "album", "page"))
    assert positions[sid] == pos and int(pos) == len(expected[slug]) + 1
    if page in {"3267", "3268", "180600"}:
        # These scores keep their individual BWV pages as well as the complete set.
        assert matches[sid] != page and sid in {s[0] for s in index[matches[sid]]["scores"]}
    else:
        assert matches[sid] == page, sid
    expected[slug].append(sid)
    links[page].append([sid])
for slug, ids in expected.items():
    album = albums[slug]
    assert album["tracked"] and bool(album.get("daCapo")) == (slug == "bach-goldberg")
    assert [[s[0] for s in t["scores"]] for t in album["tracks"]] == [[sid] for sid in ids], slug
for page, ids in links.items():
    prefix = [[]] * 6 if page == "2592" else []
    suffix = [[]] * 3 if page == "7506" else []
    assert index[page]["links"] == prefix + ids + suffix, page
    assert {s[0] for s in index[page]["scores"]} == {s[0] for s in ids}, page
assert index["738107"]["links"] == links["3267"] + links["3268"]
assert "1931" in albums[next(r["album"] for r in rows if r["page"] == "5510")]["en"]

changed = {r["id"]: r for r in read(catalog / "collections/twenty-albums.json")["scores"]}
all_editions = [
    r
    for f in [*sorted((catalog / "collections").glob("*.json")), catalog / "seed/manifest.json"]
    for r in read(f)["scores"]
    if r["id"] in digests
]
assert len(all_editions) == 200 and {r["id"] for r in all_editions} == set(digests)
assert all(r.get("sha256", digests[r["id"]]) == digests[r["id"]] for r in all_editions)
assert set(changed) == {r["score_id"] for r in rows if r["edition"] != "retained"}
assert Counter(s["license"] for s in changed.values()) == {
    "CC BY 4.0": 20,
    "CC0 1.0": 6,
    "CC BY-SA 4.0": 3,
    "CC BY-SA 3.0": 1,
    "Public Domain": 2,
}
for sid, score in changed.items():
    assert all(
        score[k]
        for k in ("license", "licenseUrl", "sourceUrl", "transcriber", "edition", "changes", "sourceSha256")
    )
    assert (
        score["sha256"]
        == digests[sid]
        == sha256((catalog / "editions" / score["file"]).read_bytes()).hexdigest()
    )


def import_checks(folder):
    offline = {r["sha256"]: r for r in lines(folder / "strict.jsonl")}
    engraved = read(folder / "xml.json")
    assert len(engraved) == 93
    engraved.update({r["id"]: r for r in lines(folder / "ly.jsonl")})
    assert len(offline) == 200 and engraved.keys() == digests.keys()
    results = []
    for sid, digest in digests.items():
        parsed, chrome = offline[digest], engraved[sid]
        assert parsed["notes"] == chrome["notes"] > 0 and chrome["sha256"] == digest, sid
        assert not parsed["ornamentCheck"]["issues"] and chrome["pages"] > 0, sid
        assert abs(chrome["seconds"] - parsed["seconds"]) < 0.05, sid
        if not parsed["file"].endswith(".ly"):
            assert parsed["pitchHash"] == chrome["pitchHash"], sid
        results.append(dict(id=sid, pages=chrome["pages"], **parsed))
    return results


if sys.argv[1:2] == ["imports"]:
    fresh = import_checks(Path(sys.argv[2]))
    Path(sys.argv[3]).write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in fresh))
    assert fresh == lines(base / "checks.jsonl")
    print("All 200 browser and offline imports match.")
    sys.exit()

checks = {r["id"]: r for r in lines(base / "checks.jsonl")}
assert {k: r["sha256"] for k, r in checks.items()} == digests
assert all(len({r[key] for r in checks.values()}) == 200 for key in ("eventHash", "pitchHash"))
assert all(r["pages"] > 0 and r["notes"] > 0 and not r["ornamentCheck"]["issues"] for r in checks.values())
assert sum(r["pages"] for r in checks.values()) == 566
assert sum(r["notes"] for r in checks.values()) == 220013
xml = read(base / "readings.json")
assert len(xml) == 93 and sum("meiDefault" in r for r in xml.values()) == 23
assert {k for k, v in xml.items() if v.get("musescoreRoundTrip")} == {
    k for k, s in changed.items() if s["file"].endswith(".mxl")
}
ly = read(base / "lilypond.json")
assert set(ly) == set(changed) - set(xml)
assert sum(r.get("pitches", 0) for r in ly.values()) == 2897
for sid, r in ly.items():
    if sid == "mutopia_1446":
        assert r["attacksByPass"] == [395, 395, 443, 443] and sum(r["attacksByPass"]) == checks[sid]["notes"]
        assert r["followBars"] == list(range(1, 17)) * 2 + list(range(17, 33)) * 2
        first, again, second, back = r["sectionHashes"]
        assert first == again and second == back and first != second
    else:
        assert r["pitchHash"] == checks[sid]["pitchHash"] and r["pitches"] == checks[sid]["notes"]
        assert (not r["changes"]) == (r["midiEditionHash"] == checks[sid]["eventHash"])
print("20 albums, 200 unique scores, 14 additions, 18 revisions and 168 retained editions.")


def check_exports(exports):
    assert exports.keys() == digests.keys()
    for sid, run in exports.items():
        r = checks[sid]
        assert run["id"] == sid and run["sha256"] == digests[sid] and not run["errors"], sid
        assert run["duration"] > 0 and run["expectedAttacks"] > 0
        assert run["scoreAttacks"] == r["notes"] + r["ornamentCheck"]["extraAttacks"], sid
        delta = run.get("pitchDeltas", {})
        assert sum(delta.values()) == run["expectedAttacks"] - run["scoreAttacks"], sid
        assert bool(delta) == (run["scorePitchCountsSha256"] != run["pitchCountsSha256"]), sid
        if delta:
            assert r["ornaments"] and r["ornamentCheck"]["extraAttacks"], sid
    print("Checked both MIDI exports for", len(exports), "scores.")


if sys.argv[1:2] == ["exports"]:
    folder, output = map(Path, sys.argv[2:])
    exports = {sid: read(folder / (sid + ".json")) for sid in digests}
    check_exports(exports)
    output.write_text(json.dumps(exports, ensure_ascii=False, indent=2) + "\n")
    sys.exit()

exports = read(base / "exports.json")
check_exports(exports)
timing = read(base / "timing.json")
assert len(timing) == 8 and timing.keys() <= digests.keys()
assert all(r["displacedNotesBefore"] or r["displacedBeatsBefore"] for r in timing.values())
variation = timing["mutopia_1413"]
assert len(variation["before"]["unplayed"]) == 10 and not variation["after"]["unplayed"]
assert variation["after"]["attacks"] == exports["mutopia_1413"]["expectedAttacks"]


def playback(data, *, before_fix=False):
    browser, runs, origin = data["search"], data["playback"], data["origin"]
    assert browser["origin"] == origin and browser["passed"] and not browser["errors"]
    assert browser["englishTouch"] and browser["returnByKeyboard"]
    if not before_fix:
        assert browser["mobilePlayable"] == {"7506": [1, 2, 3], "2592": list(range(7, 13))}
    assert browser["composerAlbums"] == 20 and [a["position"] for a in browser["keyboard"]] == [2, 3, 4, 3]
    assert set(browser["pages"]) == pages and runs.keys() == expected.keys()
    assert browser["related"] == {"738107": 30, "738208": 1, "808961": 1, "1045426": 1}
    for pid, item in browser["pages"].items():
        gaps = {"2592": 6, "7506": 3}.get(pid, 0)
        assert item["gaps"] == gaps and item["playable"] == len(links[pid])
        assert item["state"] == ("partial" if gaps else "complete")
        assert item["albums"] and item["works"]
    for slug, ids in expected.items():
        run = runs[slug]
        assert run["origin"] == origin and run["ended"] and not run["errors"] and "failure" not in run, slug
        assert run["trackCount"] == len(ids)
        order = ids + (["bach_goldberg_aria"] if slug == "bach-goldberg" else [])
        assert [r["id"] for r in run["sequence"]] == order, slug
        for r in run["sequence"]:
            sid = r["id"]
            assert (
                r["peak"] > 0.0001 and r["attacks"] > 0 and r["bar"] > 1 and r["seek"] >= 0.77 * r["duration"]
            ), r
            assert r.get("download", r.get("fileSha256")) == digests[sid], sid
            profile = exports[sid]["duration"]
            if before_fix and sid in timing:
                # The local album run was archived before the beat alignment correction.
                profile = timing[sid]["secondsBefore"]
            assert abs(r["duration"] - profile) < 0.002, sid
            if sid in changed:
                assert (
                    r["license"] == changed[sid]["license"] and r["credit"] == changed[sid]["sourceName"]
                ), sid
    stands = data["stand"]
    assert len(stands) == 35 and {s["id"] for s in stands} == set(changed) | {s[0] for s in links["7506"]}
    for r in stands:
        assert r["origin"] == origin and r["returned"] and not r["errors"]
        assert r["route"] == "#stand/score/" + r["id"]
        first, last = r["first"], r["last"]
        assert first["row"] == 0 and first["firstBar"] == 1 and last["lastBar"] >= first["lastBar"]
        for frame in [first, last]:
            assert frame["visible"] and frame["systems"] > 0 and not frame["overflow"]
    print(origin, "20 album queues, 201 playback visits including the closing Aria and 35 stand checks.")


def through(folder, targets):
    for sid in targets:
        run = read(folder / (sid + ".json"))
        assert run["origin"] == "https://opuslin.uk" and run["id"] == sid and run["sha256"] == digests[sid]
        assert run["attacks"] == run["expectedAttacks"] > 0 and run["peak"] > 0.0001 and not run["errors"], (
            sid
        )
        assert run["audibleWindows"] >= int(run["duration"] / 10) and run["distinctBars"] >= 4
        assert abs(run["seconds"] - run["duration"]) < 1 and abs(run["elapsed"] - run["duration"]) < 5
        reference = exports[sid]
        assert abs(run["duration"] - reference["duration"]) < 0.002, sid
        for key in (
            "expectedAttacks",
            "scoreAttacks",
            "pitchCountsSha256",
            "scorePitchCountsSha256",
            "pitchDeltas",
        ):
            assert run.get(key) == reference.get(key), (sid, key)
    print("Verified", len(targets), "full performances.")


if sys.argv[1:2] == ["playback"]:
    player, views, stand, output = map(Path, sys.argv[2:])
    report = read(views / "browse.json")
    result = dict(
        origin=report["origin"],
        search=report,
        playback={slug: read(player / (slug + ".json")) for slug in expected},
        stand=[read(f) for f in sorted(stand.glob("*.json"))],
    )
    playback(result)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    sys.exit()

playback(read(base / "local.json"), before_fix=True)
live = read(base / "production.json")
assert live["origin"] == "https://opuslin.uk"
playback(live)
published = read(base / "publication.json")
assert published["matchedLiveFiles"] == 200
assert published["indexes"] == {k: v["uncompressedSha256"] for k, v in live["search"]["indexes"].items()}
filters = {v["album"]: v for v in published["collections"].values()}
assert len(published["collections"]) == 20 and filters.keys() == expected.keys()
for slug, ids in expected.items():
    assert filters[slug]["pieces"] == len(ids) and filters[slug]["filterSample"] in ids
assert set(published["retestedAfterTimingFix"]) == timing.keys()
assert set(published["albumsRetestedAfterTimingFix"]) == {
    slug for slug, ids in expected.items() if not timing.keys().isdisjoint(ids)
}
targets = {p.stem for p in (base / "through").glob("*.json")}
assert len(targets) == 56 and (changed.keys() | timing.keys()) <= targets
through(Path(sys.argv[2]) if sys.argv[1:2] == ["through"] else base / "through", targets)
