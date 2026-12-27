"""Restore just the selected editions into a scratch directory for browser and offline checks."""

import csv
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys


scope, out = map(Path, sys.argv[1:])
wanted = {
    r["score_id"]: r["sha256"]
    for r in csv.DictReader((scope / "catalogue.tsv").open(), delimiter="\t")
}
count = len(wanted)
groups = {"xml": [], "ly": []}
bundled = Path("catalog/works/editions/manifest.json")
for file in [Path("catalog/seed/manifest.json"), bundled, *sorted(Path("catalog/collections").glob("*.json"))]:
    for score in json.load(file.open())["scores"]:
        if score["id"] not in wanted:
            continue
        digest = wanted.pop(score["id"])
        assert score.get("sha256", digest) == digest
        source = Path("catalog/editions") / score["file"]
        if file == bundled:
            source = file.parent / score["file"]
            score = dict(score, file="editions/" + score["file"])
        path = out / "release" / score["file"]
        assert path.resolve().is_relative_to((out / "release").resolve())
        if not path.exists():
            if source.exists():
                content = source.read_bytes()
            elif file.name == "manifest.json":
                content = (file.parent / "files" / score["file"]).read_bytes()
            else:
                url = "https://opuslin.uk/api/catalog/files/" + digest + path.suffix
                content = subprocess.check_output(
                    [
                        "curl",
                        "--fail",
                        "--silent",
                        "--show-error",
                        "--compressed",
                        "--max-time",
                        "60",
                        "--retry",
                        "3",
                        url,
                    ]
                )
            assert sha256(content).hexdigest() == digest, path
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(content)
        assert sha256(path.read_bytes()).hexdigest() == digest, path
        groups["ly" if path.suffix == ".ly" else "xml"].append(dict(score, sha256=digest))
assert not wanted and count and sum(map(len, groups.values())) == count
for kind, group in groups.items():
    (out / (kind + "-all.json")).write_text(json.dumps(dict(scores=group), ensure_ascii=False))
print("Verified", count, "edition files")
