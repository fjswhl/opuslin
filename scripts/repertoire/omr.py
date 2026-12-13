"""Create a local Audiveris draft for proofreading. Never publish it or add it to the player."""
import argparse
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import shutil
import subprocess
from xml.etree import ElementTree as ET
import zipfile


def prepare_draft(path, out, number, source):
    # Write only the two MusicXML members. Never extract filenames from the input,
    # and remove the local PDF path Audiveris writes in the score metadata.
    with zipfile.ZipFile(path) as archive:
        container = "META-INF/container.xml"
        if archive.getinfo(container).file_size > 65536:
            raise ValueError("Oversize MXL container")
        metadata = archive.read(container)
        member = ET.fromstring(metadata).find(".//{*}rootfile").attrib["full-path"]
        if PurePosixPath(member).name != member or "\\" in member or not member.endswith((".xml", ".musicxml")):
            raise ValueError("Unexpected Audiveris member path")
        if archive.getinfo(member).file_size > 64 * 1024**2:
            raise ValueError("Oversize MusicXML member")
        score = ET.fromstring(archive.read(member))
    for field in score.iter():
        if field.tag == "source" or field.attrib.get("name") == "source-file":
            field.text = source["sourceUrl"]
    counts = [len(p.findall("measure")) for p in score.findall("part")]
    pitches = len(score.findall(".//note/pitch"))
    if not pitches or not counts or not min(counts):
        raise ValueError(f"No playable notes or measures in {path}")
    sid = f"draft-{source['page_id']}-{number}"
    target = out / (sid + ".mxl")
    with zipfile.ZipFile(target, "x") as copy:
        for name, data in [(container, metadata), (member, ET.tostring(score, encoding="utf-8", xml_declaration=True))]:
            copy.writestr(zipfile.ZipInfo(name), data, compress_type=zipfile.ZIP_DEFLATED)
    return dict(id=sid, file=target.name, sha256=sha256(target.read_bytes()).hexdigest(),
                measuresPerPart=counts, writtenPitches=pitches, unevenMeasures=len(set(counts)) != 1)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("pdf", type=Path)
parser.add_argument("source", type=Path, help="Provenance JSON for this exact PDF")
parser.add_argument("out", type=Path, help="New local draft directory outside published assets")
mode = parser.add_mutually_exclusive_group()
mode.add_argument("--audiveris", default="audiveris")
mode.add_argument("--from-export", type=Path, help="Recheck the MXL exports of an existing local recognition run")
args = parser.parse_args()
source = json.loads(args.source.read_text())
required = ("page_id", "title", "composer", "sourceUrl", "credit", "license", "licenseUrl", "pdfSha256")
if not all(source.get(k) for k in required) or not str(source["page_id"]).isdecimal():
    parser.error("Missing work, edition, license or file metadata")
if source["license"] not in {"Public Domain", "CC0", "CC BY", "CC BY-SA"}:
    parser.error("Check redistribution and adaptation rights before making a draft")
if sha256(args.pdf.read_bytes()).hexdigest() != source["pdfSha256"]:
    parser.error("The source declaration does not match this PDF")
out = args.out.resolve()
root = Path(__file__).resolve().parents[2]
for folder in ("public", "dist", "catalog", "src"):
    if out == root / folder or root / folder in out.parents:
        parser.error("Use a private working directory outside application assets")
if args.from_export:
    raw = args.from_export.resolve(strict=True)
    if not raw.is_dir():
        parser.error("Expected an Audiveris export directory")
    out.mkdir(parents=True, exist_ok=False)
else:
    cli = shutil.which(args.audiveris)
    if not cli:
        parser.error("Install Audiveris or specify --audiveris PATH")
    out.mkdir(parents=True, exist_ok=False)
    raw = out / "raw"
    raw.mkdir()
    with (out / "recognition.log").open("wb") as log:
        subprocess.run([cli, "-batch", "-transcribe", "-export", "-save", "-output", str(raw),
                        "--", str(args.pdf.resolve())], stdout=log, stderr=subprocess.STDOUT,
                       check=True, timeout=1200)
scores = [prepare_draft(p, out, i, source) for i, p in enumerate(sorted(raw.rglob("*.mxl")), 1)]
if not scores:
    raise SystemExit("No MXL exported. Inspect recognition.log and open the .omr project in Audiveris.")
report = dict(source=source, status="needs-proofreading", scores=scores,
              pending=["instrumentation", "voices", "pitches", "rhythm", "ties", "repeats",
                       "pedal", "engraving", "playback", "license"])
(out / "draft.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
print("Draft only:", out / "draft.json")
