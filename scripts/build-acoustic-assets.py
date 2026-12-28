#!/usr/bin/env python3
"""Reproducibly build Opuslin Acoustic Engine 3.0 auxiliary audio assets:
  1. public/irs/musikverein_hall.wav
       True-Stereo 4-channel Concert Hall IR (LL, LR, RL, RR; 44.1 kHz 16-bit PCM, 2.60 s, ~896 KB)
       derived from University of York OpenAIR Sir Jack Lyons Concert Hall B-format
       measurements lp4 (Stage Left) & lp3 (Stage Right), CC BY 4.0.
  2. public/audio/damper_releases.wav
       Real Key-Off Damper-Contact Micro-Sample Bank (30 minor-third zones A0..C8,
       32 kHz 16-bit mono PCM + self-describing OREL RIFF chunk, ~331 KB) harvested
       from Salamander Grand Piano v3 rel1..rel88.flac, CC BY 3.0.
"""
from __future__ import annotations

import argparse
import json
import os
import struct
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, resample_poly, sosfilt

REPO_ROOT = Path(__file__).resolve().parent.parent


def _download(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 1024:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "Opuslin-Assets/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        dest.write_bytes(resp.read())


def _shelf_sos(kind: str, fc: float, gain_db: float, slope: float, sr: int) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * np.pi * fc / sr
    cw, sw = np.cos(w0), np.sin(w0)
    alpha = (sw / 2.0) * np.sqrt((A + 1.0 / A) * (1.0 / slope - 1.0) + 2.0)
    sqA = 2.0 * np.sqrt(A) * alpha
    if kind == "high":
        b0 = A * ((A + 1.0) + (A - 1.0) * cw + sqA)
        b1 = -2.0 * A * ((A - 1.0) + (A + 1.0) * cw)
        b2 = A * ((A + 1.0) + (A - 1.0) * cw - sqA)
        a0 = (A + 1.0) - (A - 1.0) * cw + sqA
        a1 = 2.0 * ((A - 1.0) - (A + 1.0) * cw)
        a2 = (A + 1.0) - (A - 1.0) * cw - sqA
    else:
        b0 = A * ((A + 1.0) - (A - 1.0) * cw + sqA)
        b1 = 2.0 * A * ((A - 1.0) - (A + 1.0) * cw)
        b2 = A * ((A + 1.0) - (A - 1.0) * cw - sqA)
        a0 = (A + 1.0) + (A - 1.0) * cw + sqA
        a1 = -2.0 * ((A - 1.0) + (A + 1.0) * cw)
        a2 = (A + 1.0) + (A - 1.0) * cw - sqA
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]])


def build_concert_hall_ir(cache_dir: Path, out_wav: Path) -> None:
    ir_cache = cache_dir / "openair_jack_lyons"
    base = "https://webfiles.york.ac.uk/OPENAIR/IRs/jack-lyons-concert-hall-university-york/b-format/"
    lp3_path = ir_cache / "rir_jack_lyons_lp3_96k.wav"
    lp4_path = ir_cache / "rir_jack_lyons_lp4_96k.wav"
    _download(base + "rir_jack_lyons_lp3_96k.wav", lp3_path)
    _download(base + "rir_jack_lyons_lp4_96k.wav", lp4_path)

    def load_bf(p: Path) -> tuple[int, np.ndarray]:
        sr, d = wavfile.read(p)
        x = d.astype(np.float64) / 32768.0
        pk = int(np.argmax(np.sum(x**2, axis=1)))
        t0 = max(0, pk - int(0.001 * sr))
        return sr, x[t0:]

    sr3, bf3 = load_bf(lp3_path)
    sr4, bf4 = load_bf(lp4_path)
    assert sr3 == 96000 and sr4 == 96000

    def decode_hall_stereo(bf: np.ndarray, sr: int, side_sign: float) -> tuple[np.ndarray, np.ndarray]:
        s0, s1 = int(0.10 * sr), int(2.20 * sr)
        W, X, Y = bf[:, 0].copy(), bf[:, 1].copy(), bf[:, 2].copy()
        rmsW = np.sqrt(np.mean(W[s0:s1] ** 2) + 1e-30)
        rmsX = np.sqrt(np.mean(X[s0:s1] ** 2) + 1e-30)
        rmsY = np.sqrt(np.mean(Y[s0:s1] ** 2) + 1e-30)
        X *= rmsW / rmsX
        Y *= (rmsW / rmsY) * side_sign
        aW, aX, aY = 0.50, 0.45, 0.46
        return aW * W + aX * X + aY * Y, aW * W + aX * X - aY * Y

    LL, LR = decode_hall_stereo(bf4, sr4, side_sign=-1.0)
    RL, RR = decode_hall_stereo(bf3, sr3, side_sign=+1.0)

    skip = int(0.0065 * sr4)
    dur_src = int(2.65 * sr4)
    chans = [c[skip : skip + dur_src].copy() for c in (LL, LR, RL, RR)]
    fi = int(0.005 * sr4)
    win_in = 0.5 * (1.0 - np.cos(np.pi * np.arange(fi) / fi))
    for c in chans:
        c[:fi] *= win_in

    target_sr = 44100
    chans_44 = [resample_poly(c, 147, 320) for c in chans]

    hp = butter(2, 32.0 / (target_sr / 2), btype="high", output="sos")
    ls = _shelf_sos("low", 230.0, +1.0, 0.70, target_sr)
    hs = _shelf_sos("high", 4500.0, -1.2, 0.70, target_sr)
    chans_44 = [sosfilt(hs, sosfilt(ls, sosfilt(hp, c))) for c in chans_44]

    t0, t1 = int(0.10 * target_sr), int(1.90 * target_sr)
    rms_tail = [np.sqrt(np.mean(c[t0:t1] ** 2) + 1e-30) for c in chans_44]
    mean_rms = float(np.mean(rms_tail))
    chans_44 = [c * (mean_rms / r) for c, r in zip(chans_44, rms_tail)]

    # Tighter 7.0 ms ipsi / 10.5 ms contra concert-stage pre-delay + smooth +2.0 dB
    # early-reflection presence bloom (0-90 ms) keeps fast piano passages warmly enveloped
    # in the hall while preserving crisp note articulation and diffuse lateral envelopment.
    pre_ipsi = int(0.007 * target_sr)
    pre_contra = int(0.0105 * target_sr)
    total_frames = int(round(2.60 * target_sr))
    t_sec = np.arange(total_frames) / target_sr
    lat_env = np.exp(-np.maximum(0.0, t_sec - 0.007) / 0.055)
    pres_env = np.exp(-np.maximum(0.0, t_sec - 0.007) / 0.065)
    gain_ipsi = 10.0 ** ((2.0 * pres_env + 1.2 * lat_env) / 20.0)
    gain_contra = 10.0 ** ((2.0 * pres_env - 1.2 * lat_env) / 20.0)

    final = []
    for c, pre, env_g in [
        (chans_44[0], pre_ipsi, gain_ipsi),
        (chans_44[1], pre_contra, gain_contra),
        (chans_44[2], pre_contra, gain_contra),
        (chans_44[3], pre_ipsi, gain_ipsi),
    ]:
        buf = np.zeros(total_frames, dtype=np.float64)
        n_copy = min(len(c), total_frames - pre)
        buf[pre : pre + n_copy] = c[:n_copy]
        buf *= env_g
        fo = int(0.35 * target_sr)
        buf[-fo:] *= 0.5 * (1.0 + np.cos(np.pi * np.arange(1, fo + 1) / fo))
        final.append(buf)

    # Mirror-symmetric L/R balancing: match ipsilateral pair (LL, RR) and contralateral
    # pair (LR, RL) so both stereo input sends and L/R diffuse outputs are exact 0.00 dB.
    for i_a, i_b in [(0, 3), (1, 2)]:
        ra = np.sqrt(np.mean(final[i_a] ** 2) + 1e-30)
        rb = np.sqrt(np.mean(final[i_b] ** 2) + 1e-30)
        adj = np.sqrt(ra / rb)
        final[i_a] /= adj
        final[i_b] *= adj

    mat = np.stack(final, axis=1)
    mat *= 0.891 / (np.max(np.abs(mat)) + 1e-30)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(out_wav, target_sr, np.clip(np.round(mat * 32767.0), -32768, 32767).astype(np.int16))
    print(f"[ir] {out_wav} ({out_wav.stat().st_size:,} bytes, 4ch True-Stereo @ {target_sr} Hz)")


def build_damper_releases(cache_dir: Path, out_wav: Path) -> None:
    sal_dir = cache_dir / "salamander"
    sal_dir.mkdir(parents=True, exist_ok=True)
    raw_base = "https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/master/Samples/"
    sr = 32000
    hp = butter(2, 55.0 / (sr / 2), btype="high", output="sos")
    lp = butter(2, 9500.0 / (sr / 2), btype="low", output="sos")

    atlas_parts: list[np.ndarray] = []
    zones: list[dict[str, object]] = []
    cursor = 0
    for z in range(30):
        midi = 21 + 3 * z
        rel_num = midi - 20
        fn = sal_dir / f"rel{rel_num}.flac"
        _download(f"{raw_base}rel{rel_num}.flac", fn)
        proc = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(fn), "-ac", "1", "-ar", str(sr), "-f", "f32le", "pipe:1"],
            capture_output=True,
            check=True,
        )
        x = np.frombuffer(proc.stdout, dtype=np.float32).astype(np.float64)
        x = sosfilt(lp, sosfilt(hp, x))
        pk = float(np.max(np.abs(x)))
        thr = max(pk * 0.08, 0.0015)
        above = np.where(np.abs(x) > thr)[0]
        onset = max(0, int(above[0]) - int(0.0015 * sr)) if len(above) else 0
        u = (midi - 21) / 87.0
        n_len = min(len(x) - onset, int(round((0.22 - 0.09 * u) * sr)))
        seg = x[onset : onset + n_len].copy()
        fi = min(int(0.0015 * sr), len(seg) // 4)
        fo = min(int(0.035 * sr), len(seg) // 2)
        seg[:fi] *= 0.5 * (1.0 - np.cos(np.pi * np.arange(fi) / fi))
        seg[-fo:] *= 0.5 * (1.0 + np.cos(np.pi * np.arange(1, fo + 1) / fo))

        target_rms = 10.0 ** ((-21.0 - 3.5 * u) / 20.0)
        cur_rms = float(np.sqrt(np.mean(seg**2) + 1e-30))
        scale = min(target_rms / cur_rms, 0.85 / (float(np.max(np.abs(seg))) + 1e-30))
        seg_norm = seg * scale
        zone_gain = 0.35 if midi >= 89 else (1.0 - 0.15 * min(1.0, (midi - 21) / 67.0))
        zones.append({
            "midi": midi,
            "minKey": 0 if z == 0 else midi - 1,
            "maxKey": 127 if z == 29 else midi + 1,
            "offset": cursor,
            "length": len(seg_norm),
            "gain": round(zone_gain, 3),
        })
        atlas_parts.append(seg_norm)
        cursor += len(seg_norm)

    pcm = np.concatenate(atlas_parts)
    pcm_i16 = np.clip(np.round(pcm * 32767.0), -32768, 32767).astype("<i2").tobytes()
    meta_bytes = json.dumps({"version": 1, "sampleRate": sr, "gain": 1.0, "zones": zones}, separators=(",", ":")).encode("utf-8")
    if len(meta_bytes) % 2 == 1:
        meta_bytes += b" "
    fmt_chunk = struct.pack("<4sIHHIIHH", b"fmt ", 16, 1, 1, sr, sr * 2, 2, 16)
    orel_chunk = struct.pack("<4sI", b"OREL", len(meta_bytes)) + meta_bytes
    data_chunk = struct.pack("<4sI", b"data", len(pcm_i16)) + pcm_i16
    riff_body = b"WAVE" + fmt_chunk + orel_chunk + data_chunk
    wav_bytes = struct.pack("<4sI", b"RIFF", len(riff_body)) + riff_body
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    out_wav.write_bytes(wav_bytes)
    print(f"[rel] {out_wav} ({len(wav_bytes):,} bytes, {len(zones)} zones @ {sr} Hz)")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, default=Path(os.environ.get("TEMP", "/tmp")) / "opuslin-sfz-cache")
    parser.add_argument("--only", choices=("all", "ir", "releases"), default="all")
    args = parser.parse_args()
    if args.only in ("all", "ir"):
        build_concert_hall_ir(args.cache, REPO_ROOT / "public/irs/musikverein_hall.wav")
    if args.only in ("all", "releases"):
        build_damper_releases(args.cache, REPO_ROOT / "public/audio/damper_releases.wav")


if __name__ == "__main__":
    main()
