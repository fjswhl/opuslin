"""
Download a curated, multi-year diverse subset of MAESTRO v3.0 (FLAC + MIDI) from
HuggingFace (`DreamyWanderer/MAESTRO-v3.0-FLAC`), decode to 22,050 Hz mono int16
`.npy` + clean onset/frame `.npz` ground-truth metadata for ultra-fast RTX 5080 training.

Stores all cached data strictly in the scratch directory (never inside the git repo).
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import subprocess
import time
import urllib.request
from pathlib import Path

import numpy as np
import pretty_midi

HF_REPO = "DreamyWanderer/MAESTRO-v3.0-FLAC"
YEARS = ["2004", "2006", "2008", "2009", "2011", "2013", "2014", "2015", "2017", "2018"]
SR = 22050


def list_split_pairs(split: str) -> list[tuple[str, str, int]]:
    """Return list of (flac_rel_path, midi_rel_path, flac_bytes) across all years."""
    pairs: list[tuple[str, str, int]] = []
    for yr in YEARS:
        url = f"https://huggingface.co/api/datasets/{HF_REPO}/tree/main/data/{split}/{yr}"
        try:
            items = json.loads(urllib.request.urlopen(url, timeout=15).read())
        except Exception as e:
            print(f"  [warn] skip {split}/{yr}: {e}", flush=True)
            continue
        by_stem: dict[str, dict[str, tuple[str, int]]] = {}
        for it in items:
            p = it.get("path", "")
            sz = int(it.get("size") or 0)
            if p.endswith(".flac"):
                stem = p[:-5]
                by_stem.setdefault(stem, {})["flac"] = (p, sz)
            elif p.endswith(".midi") or p.endswith(".mid"):
                stem = p.rsplit(".", 1)[0]
                by_stem.setdefault(stem, {})["midi"] = (p, sz)
        for stem in sorted(by_stem.keys()):
            d = by_stem[stem]
            if "flac" in d and "midi" in d:
                pairs.append((d["flac"][0], d["midi"][0], d["flac"][1]))
    return pairs


def extract_pedal_aware_notes(midi_path: Path) -> np.ndarray:
    """
    Parse MAESTRO MIDI into float32 array [N, 4]: (pitch_idx 0..87, onset_sec, sustain_end_sec, vel_0_1).
    Extends note offset while damper pedal (CC64 >= 64) is held, matching real piano acoustics.
    """
    pm = pretty_midi.PrettyMIDI(str(midi_path))
    # Collect sustain pedal intervals from all non-drum instruments
    pedal_events: list[tuple[float, int]] = []
    raw_notes: list[tuple[int, float, float, float]] = []
    for inst in pm.instruments:
        if inst.is_drum:
            continue
        for cc in inst.control_changes:
            if cc.number == 64:
                pedal_events.append((cc.time, cc.value))
        for n in inst.notes:
            p = n.pitch - 21
            if 0 <= p < 88:
                raw_notes.append((p, n.start, n.end, n.velocity / 127.0))

    pedal_events.sort(key=lambda x: x[0])
    # Build pedal-down intervals [t_on, t_off]
    pedal_intervals: list[tuple[float, float]] = []
    down_t: float | None = None
    for t, val in pedal_events:
        if val >= 64 and down_t is None:
            down_t = t
        elif val < 64 and down_t is not None:
            if t > down_t:
                pedal_intervals.append((down_t, t))
            down_t = None

    # Sort notes by pitch then start to clamp sustained note before re-strike of same pitch
    raw_notes.sort(key=lambda x: (x[0], x[1]))
    out = np.zeros((len(raw_notes), 4), dtype=np.float32)

    # Pre-index pedal intervals for fast lookup
    p_starts = np.array([iv[0] for iv in pedal_intervals], dtype=np.float64)
    p_ends = np.array([iv[1] for iv in pedal_intervals], dtype=np.float64)

    for i, (p, s, e, v) in enumerate(raw_notes):
        sus_end = e
        if len(p_starts) > 0:
            # Find pedal interval containing `e`
            idx = int(np.searchsorted(p_starts, e, side="right")) - 1
            if idx >= 0 and p_ends[idx] > sus_end:
                sus_end = min(s + 8.0, float(p_ends[idx]))
        # Clamp before next onset of the same key
        if i + 1 < len(raw_notes) and raw_notes[i + 1][0] == p:
            next_s = raw_notes[i + 1][1]
            if sus_end > next_s - 0.015:
                sus_end = max(s + 0.03, next_s - 0.015)
        out[i] = (p, s, sus_end, v)

    # Sort chronologically by onset
    order = np.argsort(out[:, 1])
    return out[order]


def process_one(split: str, flac_rel: str, midi_rel: str, out_dir: Path) -> dict | None:
    stem = Path(flac_rel).stem
    yr = Path(flac_rel).parent.name
    uid = f"{yr}_{stem}"
    pcm_path = out_dir / split / f"{uid}.pcm16.npy"
    notes_path = out_dir / split / f"{uid}.notes.npy"
    if pcm_path.exists() and notes_path.exists():
        n_samp = int(np.load(pcm_path, mmap_mode="r").shape[0])
        return {"uid": uid, "split": split, "samples": n_samp, "sec": n_samp / SR}

    (out_dir / split).mkdir(parents=True, exist_ok=True)
    tmp_flac = out_dir / split / f".tmp_{uid}.flac"
    tmp_midi = out_dir / split / f".tmp_{uid}.midi"
    try:
        base_url = f"https://huggingface.co/datasets/{HF_REPO}/resolve/main/"
        urllib.request.urlretrieve(base_url + midi_rel, tmp_midi)
        urllib.request.urlretrieve(base_url + flac_rel, tmp_flac)

        raw = subprocess.check_output(
            [
                "ffmpeg", "-v", "error", "-i", str(tmp_flac),
                "-ac", "1", "-ar", str(SR), "-f", "s16le", "pipe:1",
            ],
            stderr=subprocess.DEVNULL,
        )
        pcm = np.frombuffer(raw, dtype=np.int16).copy()
        notes = extract_pedal_aware_notes(tmp_midi)
        if len(pcm) < SR * 10 or len(notes) < 20:
            return None

        np.save(pcm_path, pcm)
        np.save(notes_path, notes)
        return {"uid": uid, "split": split, "samples": int(len(pcm)), "sec": len(pcm) / SR}
    except Exception as e:
        print(f"  [err] {uid}: {e}", flush=True)
        return None
    finally:
        for p in (tmp_flac, tmp_midi):
            if p.exists():
                try:
                    p.unlink()
                except OSError:
                    pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--train-count", type=int, default=140)
    ap.add_argument("--val-count", type=int, default=24)
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    t0 = time.perf_counter()
    train_all = list_split_pairs("train")
    val_all = list_split_pairs("validation")
    print(f"Discovered MAESTRO FLAC pairs: train={len(train_all)}, val={len(val_all)}", flush=True)

    # Prefer compact/medium-length tracks (3..12 min, 8..45 MB) stratified evenly across all 10 years
    def pick_stratified(pairs: list[tuple[str, str, int]], target: int) -> list[tuple[str, str, int]]:
        # Filter reasonable sizes (4 MB .. 55 MB -> ~1.5 min .. 15 min)
        filt = [p for p in pairs if 4_000_000 <= p[2] <= 55_000_000]
        if len(filt) < target:
            filt = pairs
        step = max(1.0, len(filt) / max(1, target))
        picked = []
        idx = 0.0
        while len(picked) < target and int(idx) < len(filt):
            picked.append(filt[int(idx)])
            idx += step
        return picked

    train_sel = pick_stratified(train_all, args.train_count)
    val_sel = pick_stratified(val_all, args.val_count)
    print(
        f"Selected: train={len(train_sel)} ({sum(p[2] for p in train_sel)/1e9:.2f} GB FLAC), "
        f"val={len(val_sel)} ({sum(p[2] for p in val_sel)/1e9:.2f} GB FLAC)",
        flush=True,
    )

    jobs = [("train", f, m) for f, m, _ in train_sel] + [("validation", f, m) for f, m, _ in val_sel]
    manifest = {"train": [], "validation": []}
    done = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = [ex.submit(process_one, sp, f, m, out_dir) for sp, f, m in jobs]
        for fut in concurrent.futures.as_completed(futs):
            res = fut.result()
            done += 1
            if res:
                manifest[res["split"]].append(res)
            if done % 15 == 0 or done == len(jobs):
                tr_hr = sum(x["sec"] for x in manifest["train"]) / 3600
                va_hr = sum(x["sec"] for x in manifest["validation"]) / 3600
                print(
                    f"  Progress {done}/{len(jobs)} ({time.perf_counter()-t0:.0f}s) | "
                    f"train={len(manifest['train'])} ({tr_hr:.2f}h) val={len(manifest['validation'])} ({va_hr:.2f}h)",
                    flush=True,
                )

    for sp in manifest:
        manifest[sp].sort(key=lambda x: x["uid"])
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("DONE! Saved manifest to", out_dir / "manifest.json", flush=True)


if __name__ == "__main__":
    main()
