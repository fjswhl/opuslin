"""
Extract canonical note-event timelines for all classical piano scores in the Opuslin catalog
and compile the compact binary browser index (`public/models/score_id_index.bin`) for
on-device real-time classical piano identification ("听音识曲").

Supports incremental caching so restoring/compiling runs only once (~2-3 min total), and
rebuilding the binary index from cached parsed timelines takes < 3 seconds.

Usage:
    python scripts/score-identify/extract_catalog.py \
        --cache "<scratch>/catalog_id_cache" \
        --out "public/models/score_id_index.bin"
"""
from __future__ import annotations

import argparse
import concurrent.futures
import gzip
import hashlib
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET

import mido
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SKIP_COLLECTIONS = {"mandopop.json"}
SKIP_IDS = {"short_etude"}

STEP_TO_SEMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
MIN_MIDI = 21
MAX_MIDI = 108
CHECKPOINT_STRIDE = 8  # store 1 uint16 printed measure checkpoint every 8 events

MIDI_ONLY_ILY = r"""
\layout { \context { \Score skipTypesetting = ##t } }
\paper { page-breaking = #(lambda (book) '()) }
"""


def load_catalog_entries() -> list[dict]:
    """Load all unique classical piano score entries across seed, bundled editions, and collections."""
    titles_path = ROOT / "catalog/score-titles.json"
    score_titles: dict[str, dict] = json.loads(titles_path.read_text("utf-8")) if titles_path.exists() else {}

    manifests: list[tuple[str, Path, Path]] = [
        ("seed", ROOT / "catalog/seed/manifest.json", ROOT / "catalog/seed/files"),
        ("editions", ROOT / "catalog/works/editions/manifest.json", ROOT / "catalog/works/editions"),
    ]
    for f in sorted((ROOT / "catalog/collections").glob("*.json")):
        if f.name in SKIP_COLLECTIONS:
            continue
        manifests.append((f.stem, f, ROOT / "catalog/editions"))

    seen: dict[str, dict] = {}
    for label, mf_path, base_dir in manifests:
        data = json.loads(mf_path.read_text("utf-8"))
        for s in data.get("scores", []):
            sid = s.get("id")
            if not sid or sid in SKIP_IDS or sid in seen:
                continue
            composer = s.get("composer", "")
            if composer in ("周杰伦", "林俊杰", "Pianora"):
                continue
            override = score_titles.get(sid, {})
            title_zh = (
                override.get("displayName")
                or override.get("name")
                or s.get("displayName")
                or s.get("name")
                or s.get("title")
                or sid
            )
            title_en = (
                override.get("displayNameEn")
                or override.get("nameEn")
                or s.get("displayNameEn")
                or s.get("nameEn")
                or s.get("title")
                or title_zh
            )
            seen[sid] = {
                "id": sid,
                "composer": composer,
                "titleZh": str(title_zh),
                "titleEn": str(title_en),
                "bars": int(s.get("bars") or 0),
                "file": s.get("file", ""),
                "sha256": s.get("sha256", ""),
                "scoreType": s.get("scoreType", ""),
                "packaged": bool(s.get("packaged", False)),
                "packagedScore": bool(s.get("packagedScore", False)),
                "sourceArchive": s.get("sourceArchive", ""),
                "sourceEntry": s.get("sourceEntry", ""),
                "sourceSyntaxVersion": s.get("sourceSyntaxVersion", ""),
                "archiveMember": s.get("archiveMember", ""),
                "upstream": s.get("upstream", ""),
                "manifest": label,
                "localDir": str(base_dir),
            }
    return list(seen.values())


def resolve_local_file(entry: dict, raw_cache: Path) -> Path | None:
    rel = entry["file"]
    if not rel:
        return None
    candidates = [
        Path(entry["localDir"]) / rel,
        ROOT / "catalog/editions" / rel,
        ROOT / "catalog/seed/files" / rel,
        ROOT / "catalog/works/editions" / rel,
        raw_cache / rel,
    ]
    expected = entry.get("sha256", "")
    for p in candidates:
        if p.is_file():
            if not expected or hashlib.sha256(p.read_bytes()).hexdigest() == expected:
                return p
    return None


def download_url(url: str, dest: Path, timeout: int = 60) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "Opuslin-IndexBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        dest.write_bytes(resp.read())


def r2_fetch_one(entry: dict, raw_cache: Path) -> bool:
    sha = entry.get("sha256", "")
    rel = entry.get("file", "")
    if not sha or not rel:
        return False
    ext = Path(rel).suffix.lower()
    gz = ext in (".ly", ".xml", ".musicxml", ".txt", ".md")
    obj_name = f"{sha}{ext}"
    key = f"pianora-assets/catalog/v1/{obj_name}{'.gz' if gz else ''}"
    target = raw_cache / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = target.with_suffix(target.suffix + ".tmp" + (".gz" if gz else ""))
    try:
        wrangler_bin = str(ROOT / "node_modules/.bin/wrangler.cmd")
        res = subprocess.run(
            [wrangler_bin, "r2", "object", "get", key, "--remote", "--file", str(tmp_out)],
            capture_output=True,
            timeout=45,
        )
        if res.returncode != 0 or not tmp_out.is_file():
            return False
        raw_bytes = tmp_out.read_bytes()
        tmp_out.unlink(missing_ok=True)
        if gz:
            raw_bytes = gzip.decompress(raw_bytes)
        if hashlib.sha256(raw_bytes).hexdigest() != sha:
            return False
        target.write_bytes(raw_bytes)
        return True
    except Exception:
        tmp_out.unlink(missing_ok=True)
        return False


def restore_missing_files(entries: list[dict], raw_cache: Path) -> dict[str, Path]:
    """Ensure every catalog score file is available locally with verified SHA-256."""
    resolved: dict[str, Path] = {}
    missing: list[dict] = []
    for e in entries:
        # Precompiled seed MIDIs don't even need raw file download if MIDI already exists
        seed_mid = ROOT / f"src/assets/score-playback/{e['id']}.mid"
        if seed_mid.is_file():
            resolved[e["id"]] = seed_mid
            continue
        p = resolve_local_file(e, raw_cache)
        if p is not None:
            resolved[e["id"]] = p
        else:
            missing.append(e)

    print(f"Already local/cached: {len(resolved)}/{len(entries)}, need restore: {len(missing)}", flush=True)
    if not missing:
        return resolved

    # 1. Batch-extract from self-contained sourceArchives (MusicXML / packagedScore / fjswhl GitHub releases)
    by_archive: dict[str, list[dict]] = defaultdict(list)
    still_missing: list[dict] = []
    for e in missing:
        arc = e.get("sourceArchive", "")
        if arc and e.get("sourceEntry") and not e.get("sourceSyntaxVersion"):
            by_archive[arc].append(e)
        else:
            still_missing.append(e)

    def handle_archive(item: tuple[str, list[dict]]) -> tuple[int, list[dict]]:
        url, group = item
        wanted_by_entry = {e["sourceEntry"].lstrip("./"): e for e in group}
        wanted_by_sha = {e["sha256"]: e for e in group if e.get("sha256")}
        ok = 0
        with tempfile.TemporaryDirectory() as td:
            tar_path = Path(td) / "arc.tar.gz"
            try:
                if "github.com/fjswhl/" in url and "/releases/download/" in url:
                    # Use gh release download (authenticated & fast)
                    parts = url.split("/releases/download/")[1].split("/", 1)
                    tag, asset = parts[0], parts[1]
                    subprocess.run(
                        ["gh", "release", "download", tag, "--pattern", asset, "--dir", td],
                        check=True,
                        capture_output=True,
                        timeout=120,
                    )
                    tar_path = Path(td) / asset
                else:
                    download_url(url, tar_path, timeout=90)
                with tarfile.open(tar_path, "r:*") as tf:
                    for m in tf:
                        if not m.isfile():
                            continue
                        rel_name = m.name.lstrip("./")
                        stripped = rel_name.partition("/")[2]
                        hit = wanted_by_entry.get(stripped) or wanted_by_entry.get(rel_name)
                        if hit is None:
                            continue
                        data = tf.extractfile(m).read()
                        sha = hashlib.sha256(data).hexdigest()
                        if hit.get("sha256") and sha != hit["sha256"]:
                            continue
                        dest = raw_cache / hit["file"]
                        dest.parent.mkdir(parents=True, exist_ok=True)
                        dest.write_bytes(data)
                        wanted_by_entry.pop(stripped, None)
                        wanted_by_entry.pop(rel_name, None)
                        wanted_by_sha.pop(sha, None)
                        ok += 1
            except Exception as exc:
                print(f"  [archive warn] {url[:70]}: {exc}", flush=True)
        leftover = [e for e in group if resolve_local_file(e, raw_cache) is None]
        return ok, leftover

    if by_archive:
        print(f"Downloading {len(by_archive)} source archives for {sum(len(v) for v in by_archive.values())} scores...", flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            for ok, leftover in pool.map(handle_archive, by_archive.items()):
                still_missing.extend(leftover)

    # Re-scan resolved after archives
    final_missing: list[dict] = []
    for e in still_missing:
        p = resolve_local_file(e, raw_cache)
        if p is not None:
            resolved[e["id"]] = p
        else:
            final_missing.append(e)
    for e in missing:
        if e["id"] not in resolved:
            p = resolve_local_file(e, raw_cache)
            if p is not None:
                resolved[e["id"]] = p

    # Deduplicate final_missing
    final_missing = [e for e in missing if e["id"] not in resolved]
    print(f"After archives: {len(resolved)}/{len(entries)} local, {len(final_missing)} remaining for upstream/R2", flush=True)

    # 2. Direct upstream URLs (only where no syntax conversion needed)
    upstream_candidates = [e for e in final_missing if e.get("upstream") and not e.get("sourceSyntaxVersion")]
    if upstream_candidates:
        def fetch_upstream(e: dict) -> bool:
            try:
                req = urllib.request.Request(e["upstream"], headers={"User-Agent": "Opuslin-IndexBuilder/1.0"})
                with urllib.request.urlopen(req, timeout=25) as resp:
                    data = resp.read()
                if e.get("sha256") and hashlib.sha256(data).hexdigest() != e["sha256"]:
                    return False
                dest = raw_cache / e["file"]
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(data)
                return True
            except Exception:
                return False

        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
            list(pool.map(fetch_upstream, upstream_candidates))

    for e in final_missing:
        p = resolve_local_file(e, raw_cache)
        if p is not None:
            resolved[e["id"]] = p

    # 3. Remaining scores (PDMX 416 .mxl + converted LilyPond .ly) directly from R2 `pianora-assets`
    r2_needed = [e for e in entries if e["id"] not in resolved]
    if r2_needed:
        print(f"Fetching remaining {len(r2_needed)} verified editions directly from R2 pianora-assets...", flush=True)
        done_r2 = 0
        t0 = time.time()
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
            futs = {pool.submit(r2_fetch_one, e, raw_cache): e for e in r2_needed}
            for fut in concurrent.futures.as_completed(futs):
                e = futs[fut]
                ok = fut.result()
                done_r2 += 1
                if ok:
                    p = resolve_local_file(e, raw_cache)
                    if p is not None:
                        resolved[e["id"]] = p
                if done_r2 % 100 == 0 or done_r2 == len(r2_needed):
                    print(
                        f"  R2 progress: {done_r2}/{len(r2_needed)} ({len(resolved)}/{len(entries)} total, {time.time()-t0:.1f}s)",
                        flush=True,
                    )

    return resolved


# ---------------------------------------------------------------------------
# Fast canonical note-event extraction (MusicXML, MIDI, and native LilyPond)
# ---------------------------------------------------------------------------

def notes_to_canonical_events(notes: list[tuple[float, float, int, int]]) -> list[tuple[float, int, int, int, int]]:
    """
    Convert raw note tuples `(start_sec, end_sec, midi_pitch, bar_num)` into compact
    canonical attack events: `(t_sec, bar_num, top_midi, bass_midi, mask12)`.
    Groups simultaneous attacks within 48 ms and deduplicates rapid repeated trills.
    """
    notes = [
        (s, max(s + 0.05, e), p, max(1, b))
        for (s, e, p, b) in notes
        if MIN_MIDI <= p <= MAX_MIDI
    ]
    if not notes:
        return []
    notes.sort(key=lambda x: (x[0], -x[2]))

    # Group onsets within 48 ms window
    clusters: list[tuple[float, int, list[int]]] = []
    cur_t = notes[0][0]
    cur_bar = notes[0][3]
    cur_pitches = [notes[0][2]]
    for s, e, p, b in notes[1:]:
        if s - cur_t <= 0.048:
            cur_pitches.append(p)
        else:
            clusters.append((cur_t, cur_bar, cur_pitches))
            cur_t, cur_bar, cur_pitches = s, b, [p]
    clusters.append((cur_t, cur_bar, cur_pitches))

    # Track currently held notes via sorted pointer for harmonic mask + bass foundation
    active_end: list[tuple[float, int]] = []
    note_ptr = 0
    n_notes = len(notes)
    events: list[tuple[float, int, int, int, int]] = []

    for t, bar, onset_pitches in clusters:
        while note_ptr < n_notes and notes[note_ptr][0] <= t + 0.050:
            active_end.append((notes[note_ptr][1], notes[note_ptr][2]))
            note_ptr += 1
        active_end = [(end_t, p) for (end_t, p) in active_end if end_t > t + 0.015]

        top_midi = max(onset_pitches)
        all_pitches = onset_pitches + [p for (_, p) in active_end]
        bass_midi = min(all_pitches)
        mask12 = 0
        for p in all_pitches:
            mask12 |= 1 << (p % 12)

        # Deduplicate ultra-rapid identical repeats (e.g. written-out tremolos < 65ms)
        if events:
            pt, pbar, ptop, pbass, pmask = events[-1]
            if (t - pt) < 0.065 and top_midi == ptop and bass_midi == pbass and mask12 == pmask:
                continue
        events.append((t, bar, top_midi, bass_midi, mask12))

    return events


def parse_musicxml(path: Path) -> list[tuple[float, int, int, int, int]]:
    """Fast ElementTree MusicXML/MXL note & measure extractor."""
    if path.suffix.lower() == ".mxl":
        with zipfile.ZipFile(path) as zf:
            rootfile = None
            if "META-INF/container.xml" in zf.namelist():
                cont = ET.fromstring(zf.read("META-INF/container.xml"))
                rf = cont.find(".//{*}rootfile")
                if rf is not None:
                    rootfile = rf.attrib.get("full-path")
            if not rootfile:
                xmls = [n for n in zf.namelist() if n.endswith((".xml", ".musicxml")) and not n.startswith("META-INF/")]
                rootfile = xmls[0] if xmls else None
            if not rootfile:
                return []
            root = ET.fromstring(zf.read(rootfile))
    else:
        root = ET.parse(path).getroot()

    # Strip namespaces cleanly
    def local(tag: str) -> str:
        return tag.rsplit("}", 1)[-1] if "}" in tag else tag

    all_notes: list[tuple[float, float, int, int]] = []
    bpm = 110.0

    for part in root:
        if local(part.tag) != "part":
            continue
        divisions = 1.0
        transpose_semi = 0
        bar_start_sec = 0.0
        bar_idx = 0

        for m in part:
            if local(m.tag) != "measure":
                continue
            bar_idx += 1
            num_str = m.attrib.get("number", "")
            m_match = re.match(r"(\d+)", num_str)
            bar_num = int(m_match.group(1)) if m_match else bar_idx

            cursor_beats = 0.0
            last_note_beats = 0.0
            max_beats = 0.0

            for el in m:
                tag = local(el.tag)
                if tag == "attributes":
                    for ch in el:
                        ct = local(ch.tag)
                        if ct == "divisions" and ch.text:
                            try:
                                divisions = max(1.0, float(ch.text))
                            except ValueError:
                                pass
                        elif ct == "transpose":
                            chrom = 0
                            octc = 0
                            for tc in ch:
                                tct = local(tc.tag)
                                if tct == "chromatic" and tc.text:
                                    chrom = int(float(tc.text))
                                elif tct == "octave-change" and tc.text:
                                    octc = int(float(tc.text))
                            transpose_semi = chrom + 12 * octc
                elif tag == "sound":
                    t_attr = el.attrib.get("tempo")
                    if t_attr:
                        try:
                            val = float(t_attr)
                            if 20.0 <= val <= 320.0:
                                bpm = val
                        except ValueError:
                            pass
                elif tag == "direction":
                    for snd in el.iter():
                        if local(snd.tag) == "sound" and snd.attrib.get("tempo"):
                            try:
                                val = float(snd.attrib["tempo"])
                                if 20.0 <= val <= 320.0:
                                    bpm = val
                            except ValueError:
                                pass
                elif tag == "backup":
                    dur_txt = next((c.text for c in el if local(c.tag) == "duration"), None)
                    if dur_txt:
                        cursor_beats = max(0.0, cursor_beats - float(dur_txt) / divisions)
                elif tag == "forward":
                    dur_txt = next((c.text for c in el if local(c.tag) == "duration"), None)
                    if dur_txt:
                        cursor_beats += float(dur_txt) / divisions
                        if cursor_beats > max_beats:
                            max_beats = cursor_beats
                elif tag == "note":
                    is_grace = False
                    is_chord = False
                    is_rest = False
                    is_tie_stop = False
                    dur_val = 0.0
                    step = None
                    alter = 0
                    octave = 4

                    for ch in el:
                        ct = local(ch.tag)
                        if ct == "grace":
                            is_grace = True
                        elif ct == "chord":
                            is_chord = True
                        elif ct == "rest":
                            is_rest = True
                        elif ct == "duration" and ch.text:
                            dur_val = float(ch.text) / divisions
                        elif ct == "tie" and ch.attrib.get("type") == "stop":
                            is_tie_stop = True
                        elif ct == "pitch":
                            for pc in ch:
                                pct = local(pc.tag)
                                if pct == "step" and pc.text:
                                    step = pc.text.strip().upper()
                                elif pct == "alter" and pc.text:
                                    alter = int(round(float(pc.text)))
                                elif pct == "octave" and pc.text:
                                    octave = int(pc.text)

                    if is_grace:
                        continue
                    onset_beats = last_note_beats if is_chord else cursor_beats
                    if not is_chord:
                        last_note_beats = cursor_beats
                        cursor_beats += dur_val
                        if cursor_beats > max_beats:
                            max_beats = cursor_beats

                    if not is_rest and not is_tie_stop and step in STEP_TO_SEMI:
                        midi_p = (octave + 1) * 12 + STEP_TO_SEMI[step] + alter + transpose_semi
                        sec_per_beat = 60.0 / bpm
                        s_sec = bar_start_sec + onset_beats * sec_per_beat
                        e_sec = s_sec + max(0.05, dur_val * sec_per_beat)
                        all_notes.append((s_sec, e_sec, midi_p, bar_num))

            bar_start_sec += max_beats * (60.0 / bpm)

    return notes_to_canonical_events(all_notes)


def parse_midi(path: Path) -> list[tuple[float, int, int, int, int]]:
    """Extract canonical attack events + estimated bar numbers from a MIDI file."""
    mid = mido.MidiFile(str(path))
    ppq = mid.ticks_per_beat or 480
    # Merge tracks with absolute ticks & tempo/time_sig map
    merged = mido.merge_tracks(mid.tracks)
    tempo = 500000  # 120 BPM default
    num, den = 4, 4
    bar_ticks = ppq * 4
    cur_tick = 0
    cur_sec = 0.0
    bar_num = 1
    bar_start_tick = 0

    active: dict[tuple[int, int], tuple[float, int]] = {}
    notes: list[tuple[float, float, int, int]] = []

    for msg in merged:
        if msg.time > 0:
            cur_sec += mido.tick2second(msg.time, ppq, tempo)
            cur_tick += msg.time
            while cur_tick >= bar_start_tick + bar_ticks:
                bar_start_tick += bar_ticks
                bar_num += 1
        if msg.type == "set_tempo":
            tempo = msg.tempo
        elif msg.type == "time_signature":
            num, den = msg.numerator, msg.denominator
            bar_ticks = max(1, int(round(ppq * num * 4 / den)))
            bar_start_tick = cur_tick
        elif msg.type == "note_on" and msg.velocity > 0:
            key = (getattr(msg, "channel", 0), msg.note)
            if key in active:
                s0, b0 = active.pop(key)
                notes.append((s0, cur_sec, msg.note, b0))
            active[key] = (cur_sec, bar_num)
        elif msg.type == "note_off" or (msg.type == "note_on" and msg.velocity == 0):
            key = (getattr(msg, "channel", 0), msg.note)
            if key in active:
                s0, b0 = active.pop(key)
                notes.append((s0, cur_sec, msg.note, b0))

    for (_, p), (s0, b0) in active.items():
        notes.append((s0, cur_sec + 0.2, p, b0))

    return notes_to_canonical_events(notes)


def compile_lilypond_to_events(ly_path: Path, ly_bin: str) -> list[tuple[float, int, int, int, int]]:
    """Compile a LilyPond score to MIDI-only with native lilypond.exe and parse events."""
    src = ly_path.read_text("utf-8", errors="replace")
    # Adjust version pragma for installed LilyPond 2.24.4 without changing musical content
    src_patched = re.sub(r'\\version\s+"2\.2[5-9]\.\d+"', '\\version "2.24.0"', src)
    with tempfile.TemporaryDirectory() as td:
        tdp = Path(td)
        ily = tdp / "midi_only.ily"
        ily.write_text(MIDI_ONLY_ILY, encoding="utf-8")
        in_ly = tdp / "score.ly"
        in_ly.write_text(src_patched, encoding="utf-8")
        # Run LilyPond with midi_only include (skipTypesetting = ##t -> fast MIDI-only pass!)
        subprocess.run(
            [ly_bin, "--silent", f"-dinclude-settings={ily}", "-o", str(tdp / "out"), str(in_ly)],
            capture_output=True,
            timeout=35,
            cwd=td,
        )
        mids = sorted(tdp.glob("*.mid")) + sorted(tdp.glob("*.midi"))
        if not mids:
            # Retry injecting \midi {} inside \score block if file omitted \midi
            if "\\midi" not in src_patched:
                src_midi = re.sub(r"\\layout\s*\{", r"\\midi {} \\layout {", src_patched, count=1)
                in_ly.write_text(src_midi, encoding="utf-8")
                subprocess.run(
                    [ly_bin, "--silent", f"-dinclude-settings={ily}", "-o", str(tdp / "out"), str(in_ly)],
                    capture_output=True,
                    timeout=35,
                    cwd=td,
                )
                mids = sorted(tdp.glob("*.mid")) + sorted(tdp.glob("*.midi"))
        if not mids:
            return []
        # Pick the largest MIDI if multiple book/score outputs were emitted
        best_mid = max(mids, key=lambda p: p.stat().st_size)
        return parse_midi(best_mid)


def parse_one_score(entry: dict, file_path: Path, parsed_dir: Path, ly_bin: str) -> tuple[str, int, str]:
    sid = entry["id"]
    out_p = parsed_dir / f"{sid}.json"
    if out_p.is_file():
        try:
            d = json.loads(out_p.read_text("utf-8"))
            if isinstance(d, list) and len(d) >= 8:
                return sid, len(d), "cached"
        except Exception:
            pass

    ext = file_path.suffix.lower()
    try:
        if ext in (".mid", ".midi"):
            events = parse_midi(file_path)
        elif ext in (".mxl", ".musicxml", ".xml"):
            events = parse_musicxml(file_path)
        elif ext == ".ly":
            events = compile_lilypond_to_events(file_path, ly_bin)
        else:
            return sid, 0, f"skip_ext:{ext}"
    except Exception as exc:
        return sid, 0, f"err:{str(exc)[:80]}"

    if len(events) < 8:
        return sid, len(events), "too_short"

    # Compact round to save disk space
    compact = [[round(t, 3), b, top, bass, mask] for (t, b, top, bass, mask) in events]
    out_p.write_text(json.dumps(compact, separators=(",", ":")), encoding="utf-8")
    return sid, len(compact), "ok"


def quantize_log_ioi(dt: float) -> int:
    """Quantize inter-onset interval (seconds) into 4-bit log bucket [0..15]."""
    clamped = max(0.04, min(3.0, dt))
    # Map log2(0.04..3.0) -> 0..15
    v = (math.log2(clamped) - math.log2(0.04)) / (math.log2(3.0) - math.log2(0.04))
    return max(0, min(15, int(round(v * 15))))


def build_binary_index(entries: list[dict], parsed_dir: Path, out_bin: Path) -> None:
    """
    Pack all parsed classical piano scores into a single zero-copy columnar binary index:
      Header (20 bytes):
        magic[4] = b'OPID'
        version (uint32) = 1
        numScores (uint32)
        totalEvents (uint32)
        metaJsonByteLen (uint32)
      Payload (4-byte aligned):
        metaJson (UTF-8 JSON array of [id, titleZh, titleEn, composer, bars, eventOffset, eventCount, cpOffset])
        padding to 4-byte boundary
        topMidi: Uint8Array[totalEvents]
        bassMidi: Uint8Array[totalEvents]
        padding to 2-byte boundary
        chordIoi: Uint16Array[totalEvents]  (bits 0..11 = mask12, bits 12..15 = 4-bit log-IOI)
        barCheckpoints: Uint16Array[totalCheckpoints] (1 printed bar number every CHECKPOINT_STRIDE=8 events)
    """
    meta_rows = []
    top_chunks: list[np.ndarray] = []
    bass_chunks: list[np.ndarray] = []
    chord_chunks: list[np.ndarray] = []
    cp_chunks: list[np.ndarray] = []

    total_events = 0
    total_cps = 0

    for e in entries:
        p = parsed_dir / f"{e['id']}.json"
        if not p.is_file():
            continue
        raw = json.loads(p.read_text("utf-8"))
        if len(raw) < 8:
            continue
        # Cap ultra-long multi-movement scores at 4000 events (~15-20 min) so single outliers never bloat index
        if len(raw) > 4000:
            raw = raw[:4000]
        n = len(raw)
        tops = np.empty(n, dtype=np.uint8)
        basses = np.empty(n, dtype=np.uint8)
        chords = np.empty(n, dtype=np.uint16)
        n_cp = (n + CHECKPOINT_STRIDE - 1) // CHECKPOINT_STRIDE
        cps = np.empty(n_cp, dtype=np.uint16)

        for i in range(n):
            t, bar, top, bass, mask = raw[i]
            dt = (raw[i + 1][0] - t) if i + 1 < n else 0.5
            ioi_q = quantize_log_ioi(dt)
            tops[i] = max(MIN_MIDI, min(MAX_MIDI, int(top)))
            basses[i] = max(MIN_MIDI, min(MAX_MIDI, int(bass)))
            chords[i] = (int(mask) & 0x0FFF) | ((ioi_q & 0x0F) << 12)
            if i % CHECKPOINT_STRIDE == 0:
                cps[i // CHECKPOINT_STRIDE] = max(1, min(65535, int(bar)))

        bars_est = e["bars"] if e["bars"] > 0 else int(raw[-1][1])
        meta_rows.append([
            e["id"],
            e["titleZh"],
            e["titleEn"] if e["titleEn"] != e["titleZh"] else "",
            e["composer"],
            bars_est,
            total_events,
            n,
            total_cps,
        ])
        top_chunks.append(tops)
        bass_chunks.append(basses)
        chord_chunks.append(chords)
        cp_chunks.append(cps)
        total_events += n
        total_cps += n_cp

    meta_bytes = json.dumps(meta_rows, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    pad_meta = (-len(meta_bytes)) % 4

    top_all = np.concatenate(top_chunks) if top_chunks else np.zeros(0, dtype=np.uint8)
    bass_all = np.concatenate(bass_chunks) if bass_chunks else np.zeros(0, dtype=np.uint8)
    chord_all = np.concatenate(chord_chunks) if chord_chunks else np.zeros(0, dtype=np.uint16)
    cp_all = np.concatenate(cp_chunks) if cp_chunks else np.zeros(0, dtype=np.uint16)

    pad_u16 = (len(top_all) + len(bass_all)) % 2

    out_bin.parent.mkdir(parents=True, exist_ok=True)
    with open(out_bin, "wb") as f:
        f.write(struct.pack("<4sIIII", b"OPID", 1, len(meta_rows), total_events, len(meta_bytes)))
        f.write(meta_bytes)
        if pad_meta:
            f.write(b"\x00" * pad_meta)
        f.write(top_all.tobytes())
        f.write(bass_all.tobytes())
        if pad_u16:
            f.write(b"\x00" * pad_u16)
        f.write(chord_all.astype("<u2").tobytes())
        f.write(cp_all.astype("<u2").tobytes())

    raw_size = out_bin.stat().st_size
    gz_size = len(gzip.compress(out_bin.read_bytes(), compresslevel=6))
    md5_hex = hashlib.md5(out_bin.read_bytes()).hexdigest()
    print(
        f"\nBuilt {out_bin}: {len(meta_rows)} classical scores, {total_events:,} events, {total_cps:,} bar checkpoints\n"
        f"  Meta JSON: {len(meta_bytes)/1e3:.1f} KB\n"
        f"  Raw size:  {raw_size/1e6:.2f} MB ({raw_size:,} B)\n"
        f"  Gzip size: {gz_size/1e6:.2f} MB ({gz_size:,} B)  |  MD5: {md5_hex}",
        flush=True,
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=Path, required=True)
    ap.add_argument("--out", type=Path, default=ROOT / "public/models/score_id_index.bin")
    ap.add_argument("--workers", type=int, default=10)
    ap.add_argument("--index-only", action="store_true", help="Skip download/parse and rebuild binary index from cache")
    args = ap.parse_args()

    raw_cache = args.cache / "raw"
    parsed_dir = args.cache / "parsed"
    raw_cache.mkdir(parents=True, exist_ok=True)
    parsed_dir.mkdir(parents=True, exist_ok=True)

    entries = load_catalog_entries()
    print(f"Catalog classical piano entries: {len(entries)}", flush=True)

    if not args.index_only:
        resolved = restore_missing_files(entries, raw_cache)
        ly_bin = shutil.which("lilypond") or "lilypond"
        print(f"Parsing {len(resolved)} scores with {args.workers} workers (lilypond={ly_bin})...", flush=True)
        t0 = time.time()
        stats: dict[str, int] = defaultdict(int)
        done = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            futs = [
                pool.submit(parse_one_score, e, resolved[e["id"]], parsed_dir, ly_bin)
                for e in entries
                if e["id"] in resolved
            ]
            for fut in concurrent.futures.as_completed(futs):
                sid, n_ev, status = fut.result()
                done += 1
                stats[status.split(":")[0]] += 1
                if done % 250 == 0 or done == len(futs):
                    print(
                        f"  Parse progress: {done}/{len(futs)} ({time.time()-t0:.1f}s) | {dict(stats)}",
                        flush=True,
                    )
        print(f"Final parse stats: {dict(stats)}", flush=True)

    build_binary_index(entries, parsed_dir, args.out)


if __name__ == "__main__":
    main()
