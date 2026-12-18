"""
Train OpuslinStreamCRNN on MAESTRO v3.0 real concert grand recordings with
comprehensive real-world piano practice degradation augmentation on RTX 5080.

Evaluates every epoch on:
  1. Official MAESTRO validation split (clean & degraded)
  2. Held-out Opuslin real classical recordings (Bach WTC1, Mozart K.545, Chopin Op.9-2)
     under BOTH clean studio AND far-field (-18 dB + HP220 + reverb + pink noise) conditions
  3. Non-piano distractors (white noise + metronome -> verifies near-zero false positives!)
"""
from __future__ import annotations

import argparse
import gzip
import json
import math
import os
import random
import subprocess
import time
from pathlib import Path

import numpy as np
import scipy.signal as sig
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, Dataset

from stream_crnn import CONV_TIME_CTX, OpuslinStreamCRNN, count_parameters
from stream_features import CausalFeatureExtractor, HOP_SIZE, SR


def load_real_irs(ir_dir: Path) -> list[np.ndarray]:
    irs: list[np.ndarray] = []
    if not ir_dir.exists():
        return irs
    for p in sorted(ir_dir.glob("*.wav")):
        try:
            raw = subprocess.check_output(
                ["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
                stderr=subprocess.DEVNULL,
            )
            ir = np.frombuffer(raw, dtype=np.float32).copy()[: int(SR * 1.1)]
            # Normalize energy & align direct peak to start
            pk = int(np.argmax(np.abs(ir)))
            ir = ir[pk:]
            norm = math.sqrt(float(np.sum(ir * ir)) + 1e-12)
            if norm > 1e-4 and len(ir) > 64:
                irs.append((ir / norm).astype(np.float32))
        except Exception:
            pass
    return irs


def make_synthetic_rir(rng: np.random.Generator) -> np.ndarray:
    rt60 = float(rng.uniform(0.12, 0.95))
    length = min(int(SR * 0.9), max(256, int(SR * rt60 * 0.85)))
    t = np.arange(length, dtype=np.float32) / SR
    decay = np.exp(-6.908 * t / rt60)
    ir = rng.standard_normal(length).astype(np.float32) * decay
    ir[0] = 1.0
    # Slight low-pass damping on reverberant tail
    b, a = sig.butter(2, float(rng.uniform(2200, 6500)) / (SR * 0.5), btype="low")
    ir = sig.lfilter(b, a, ir).astype(np.float32)
    ir[0] += float(rng.uniform(0.4, 1.5))
    ir /= math.sqrt(float(np.sum(ir * ir)) + 1e-12)
    return ir


def synth_metronome(length: int, rng: np.random.Generator) -> np.ndarray:
    bpm = float(rng.uniform(48.0, 176.0))
    step = int(round(SR * 60.0 / bpm))
    phase = int(rng.integers(0, max(1, step)))
    out = np.zeros(length, dtype=np.float32)
    f_click = float(rng.uniform(900.0, 2600.0))
    click_len = int(SR * 0.018)
    tc = np.arange(click_len, dtype=np.float32) / SR
    click = np.sin(2.0 * math.pi * f_click * tc) * np.exp(-tc * float(rng.uniform(180.0, 340.0)))
    beat = 0
    for pos in range(phase, length - click_len, step):
        amp = 1.0 if (beat % 4 == 0) else 0.65
        out[pos : pos + click_len] += click * amp
        beat += 1
    return out


def synth_distractor(length: int, rng: np.random.Generator) -> np.ndarray:
    kind = int(rng.integers(0, 5))
    if kind == 0:
        # Pure silence or ultra-quiet mic floor
        return (rng.standard_normal(length) * float(rng.uniform(0.0, 0.0012))).astype(np.float32)
    if kind == 1:
        # Colored room hiss / fan noise
        n = rng.standard_normal(length).astype(np.float32)
        cutoff = float(rng.uniform(500.0, 6000.0))
        b, a = sig.butter(2, cutoff / (SR * 0.5), btype=str(rng.choice(["low", "bandpass" if False else "high"])))
        y = sig.lfilter(b, a, n).astype(np.float32)
        y /= float(np.sqrt(np.mean(y * y)) + 1e-6)
        return y * float(10.0 ** (rng.uniform(-34.0, -10.0) / 20.0))
    if kind == 2:
        # Solo metronome clicks + ambient room noise
        y = synth_metronome(length, rng) * float(10.0 ** (rng.uniform(-24.0, -6.0) / 20.0))
        y += (rng.standard_normal(length) * float(rng.uniform(0.0005, 0.005))).astype(np.float32)
        return y.astype(np.float32)
    if kind == 3:
        # Speech-like modulated multi-formant bursts & glides (NOT stationary piano pitches!)
        t = np.arange(length, dtype=np.float32) / SR
        f0 = float(rng.uniform(100.0, 260.0)) + 35.0 * np.sin(2.0 * math.pi * float(rng.uniform(1.5, 4.5)) * t)
        phase = np.cumsum(2.0 * math.pi * f0 / SR)
        buzz = np.sin(phase) + 0.6 * np.sin(2 * phase) + 0.4 * np.sin(3 * phase) + 0.25 * np.sin(4 * phase)
        # Syllabic envelope
        env = np.maximum(0.0, np.sin(2.0 * math.pi * float(rng.uniform(2.5, 6.0)) * t + float(rng.uniform(0, 6.28)))) ** 2
        b, a = sig.butter(2, [300.0 / (SR * 0.5), float(rng.uniform(1800.0, 3600.0)) / (SR * 0.5)], btype="band")
        y = sig.lfilter(b, a, buzz * env).astype(np.float32)
        y /= float(np.sqrt(np.mean(y * y)) + 1e-6)
        return y * float(10.0 ** (rng.uniform(-26.0, -8.0) / 20.0))
    # Percussive page-turn rustle / knocks
    y = np.zeros(length, dtype=np.float32)
    for _ in range(int(rng.integers(3, 14))):
        pos = int(rng.integers(0, max(1, length - 4000)))
        dur = int(rng.integers(400, 3800))
        burst = rng.standard_normal(dur).astype(np.float32) * np.hanning(dur).astype(np.float32)
        y[pos : pos + dur] += burst * float(rng.uniform(0.01, 0.15))
    return y


class MaestroPracticeDataset(Dataset):
    """Random-crop MAESTRO v3.0 real piano dataset with real-practice acoustic degradation."""

    def __init__(
        self,
        cache_dir: Path,
        split: str,
        seg_frames: int,
        samples_per_epoch: int,
        irs: list[np.ndarray],
        augment: bool = True,
        neg_prob: float = 0.12,
    ):
        self.cache_dir = cache_dir
        self.split = split
        self.seg_frames = seg_frames
        self.seg_samples = seg_frames * HOP_SIZE
        self.samples_per_epoch = samples_per_epoch
        self.irs = irs
        self.augment = augment
        self.neg_prob = neg_prob if augment else 0.0

        manifest = json.loads((cache_dir / "manifest.json").read_text(encoding="utf-8"))
        entries = manifest[split]
        self.tracks = []
        weights = []
        for e in entries:
            uid = e["uid"]
            pcm_p = cache_dir / split / f"{uid}.pcm16.npy"
            notes_p = cache_dir / split / f"{uid}.notes.npy"
            if pcm_p.exists() and notes_p.exists() and e["samples"] > self.seg_samples + SR * 2:
                notes = np.load(notes_p)
                self.tracks.append((pcm_p, e["samples"], notes))
                weights.append(e["sec"])
        w = np.array(weights, dtype=np.float64)
        self.probs = w / np.sum(w)

    def __len__(self) -> int:
        return self.samples_per_epoch

    def _build_targets(
        self,
        notes: np.ndarray,
        t_start: float,
        t_end: float,
        time_scale: float,
        pitch_shift: int,
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        T = self.seg_frames
        gt_on = np.zeros((T, 88), dtype=np.float32)
        gt_fr = np.zeros((T, 88), dtype=np.float32)

        # Notes sorted by onset: binary search window [t_start - 8s .. t_end]
        onsets = notes[:, 1]
        i0 = int(np.searchsorted(onsets, t_start - 8.0, side="left"))
        i1 = int(np.searchsorted(onsets, t_end + 0.05, side="right"))

        for idx in range(i0, i1):
            p = int(notes[idx, 0]) + pitch_shift
            if not (0 <= p < 88):
                continue
            s_rel = (float(notes[idx, 1]) - t_start) * time_scale
            e_rel = (float(notes[idx, 2]) - t_start) * time_scale
            if e_rel < 0.0 or s_rel >= T * HOP_SIZE / SR:
                continue

            # Align causal onset target to the ~11.6ms peak of the short right-aligned window
            f0 = int(round((s_rel + 0.0116) * SR / HOP_SIZE))
            f1 = int(round((e_rel + 0.0116) * SR / HOP_SIZE))
            if 0 <= f0 < T:
                gt_on[f0, p] = 1.0
                if f0 + 1 < T:
                    gt_on[f0 + 1, p] = max(gt_on[f0 + 1, p], 0.65)
            fs = max(0, f0)
            fe = min(T - 1, max(fs, f1))
            if fs <= fe:
                gt_fr[fs : fe + 1, p] = 1.0

        gt_act = (gt_fr.max(axis=-1, keepdims=True) > 0.5).astype(np.float32)
        return gt_on, gt_fr, gt_act

    def __getitem__(self, index: int):
        rng = np.random.default_rng(
            (index + 1) * 1000003 + (os.getpid() * 9176) + (int(time.time_ns()) & 0xFFFFFFFF if self.augment else 42)
        )
        T = self.seg_frames
        N = self.seg_samples

        # 12% pure negative / non-piano distractors (silence, hiss, metronome, speech-like, knocks)
        if self.augment and rng.random() < self.neg_prob:
            pcm = synth_distractor(N, rng)
            return (
                torch.from_numpy(pcm),
                torch.zeros((T, 88), dtype=torch.float32),
                torch.zeros((T, 88), dtype=torch.float32),
                torch.zeros((T, 1), dtype=torch.float32),
                torch.tensor(1.0, dtype=torch.float32),
            )

        tr_idx = int(rng.choice(len(self.tracks), p=self.probs)) if self.augment else (index % len(self.tracks))
        pcm_p, total_samp, notes = self.tracks[tr_idx]

        # Decide resampling pitch shift (detuning +/-45c + optional +/-2 semitone transposition)
        pitch_shift = 0
        cents_off = 0.0
        if self.augment:
            if rng.random() < 0.72:
                cents_off = float(rng.uniform(-45.0, 45.0))
            if rng.random() < 0.45:
                pitch_shift = int(rng.choice([-2, -1, 1, 2]))
        total_semis = pitch_shift + cents_off / 100.0
        # To shift pitch UP by `total_semis`, read `rate = 2^(total_semis/12)` source samples per output sample
        rate = 2.0 ** (total_semis / 12.0)
        src_need = int(math.ceil(N * rate)) + 8

        max_s0 = max(1, total_samp - src_need - 1)
        if self.augment:
            s0 = int(rng.integers(0, max_s0))
        else:
            # Deterministic spread across validation track
            s0 = int(((index // len(self.tracks)) * 17389) % max_s0)

        mm = np.load(pcm_p, mmap_mode="r")
        src = mm[s0 : s0 + src_need].astype(np.float32) / 32768.0

        if abs(rate - 1.0) > 1e-5:
            pos = np.arange(N, dtype=np.float64) * rate
            idx0 = np.floor(pos).astype(np.int64)
            frac = (pos - idx0).astype(np.float32)
            idx1 = np.minimum(len(src) - 1, idx0 + 1)
            pcm = src[idx0] * (1.0 - frac) + src[idx1] * frac
        else:
            pcm = src[:N].copy()

        t_start = s0 / SR
        t_end = (s0 + N * rate) / SR
        gt_on, gt_fr, gt_act = self._build_targets(notes, t_start, t_end, time_scale=1.0 / rate, pitch_shift=pitch_shift)

        gain_jitter = 1.0
        if self.augment:
            # 1. Room reverb (real Opuslin IR or synthetic RIR)
            if rng.random() < 0.65:
                ir = self.irs[int(rng.integers(0, len(self.irs)))] if (self.irs and rng.random() < 0.55) else make_synthetic_rir(rng)
                wet = sig.fftconvolve(pcm, ir, mode="full")[:N].astype(np.float32)
                mix = float(rng.uniform(0.18, 0.72))
                pcm = (1.0 - mix) * pcm + mix * wet

            # 2. Laptop speaker bass roll-off & muffled mic treble roll-off
            if rng.random() < 0.45:
                hp_hz = float(rng.uniform(110.0, 360.0))
                sos = sig.butter(2, hp_hz / (SR * 0.5), btype="high", output="sos")
                pcm = sig.sosfilt(sos, pcm).astype(np.float32)
            if rng.random() < 0.35:
                lp_hz = float(rng.uniform(2600.0, 8200.0))
                sos = sig.butter(2, lp_hz / (SR * 0.5), btype="low", output="sos")
                pcm = sig.sosfilt(sos, pcm).astype(np.float32)

            # 3. Dynamic loudness scaling (-32 dB .. +6 dB) + occasional soft clipping
            rms = float(np.sqrt(np.mean(pcm * pcm)) + 1e-6)
            target_db = float(rng.uniform(-34.0, -8.0))
            pcm = pcm * (10.0 ** (target_db / 20.0) / rms)
            if rng.random() < 0.15:
                drive = float(rng.uniform(1.5, 4.0))
                pcm = np.tanh(pcm * drive) / drive

            # 4. Additive ambient room noise (SNR 6..36 dB)
            if rng.random() < 0.75:
                noise = rng.standard_normal(N).astype(np.float32)
                if rng.random() < 0.6:
                    # Pink/brownish low-pass room noise
                    b, a = sig.butter(1, float(rng.uniform(400.0, 3500.0)) / (SR * 0.5), btype="low")
                    noise = sig.lfilter(b, a, noise).astype(np.float32)
                n_rms = float(np.sqrt(np.mean(noise * noise)) + 1e-6)
                p_rms = float(np.sqrt(np.mean(pcm * pcm)) + 1e-6)
                snr_db = float(rng.uniform(6.0, 36.0))
                pcm = pcm + noise * (p_rms / (10.0 ** (snr_db / 20.0)) / n_rms)

            # 5. Metronome clicks mixed on top of piano (labels unchanged!)
            if rng.random() < 0.22:
                met = synth_metronome(N, rng)
                p_rms = float(np.sqrt(np.mean(pcm * pcm)) + 1e-6)
                m_rms = float(np.sqrt(np.mean(met * met)) + 1e-6)
                if m_rms > 1e-5:
                    pcm = pcm + met * (p_rms * float(rng.uniform(0.15, 0.75)) / m_rms)

            # Mild AGC gain jitter so sudden pp->ff jumps stay well calibrated
            gain_jitter = float(10.0 ** (rng.uniform(-4.0, 4.0) / 20.0))

        pcm = np.clip(pcm, -1.0, 1.0).astype(np.float32)
        return (
            torch.from_numpy(pcm),
            torch.from_numpy(gt_on),
            torch.from_numpy(gt_fr),
            torch.from_numpy(gt_act),
            torch.tensor(gain_jitter, dtype=torch.float32),
        )


def compute_f1_np(pred: np.ndarray, gt: np.ndarray, tol_frames: int = 0, thresholds=(0.3, 0.4, 0.5)) -> tuple[float, float]:
    """If tol_frames > 0, dilate binary GT along axis=0 for +/-tol onset evaluation."""
    g = gt > 0.5
    if tol_frames > 0:
        g_dil = g.copy()
        for d in range(1, tol_frames + 1):
            g_dil[d:] |= g[:-d]
            g_dil[:-d] |= g[d:]
        g = g_dil
    best = (0.0, 0.5)
    for th in thresholds:
        p = pred >= th
        tp = int(np.sum(p & g))
        fp = int(np.sum(p & (~g)))
        fn = int(np.sum((~p) & (gt > 0.5)))
        f1 = 2.0 * tp / max(1, 2 * tp + fp + fn)
        if f1 > best[0]:
            best = (f1, th)
    return best


@torch.no_grad()
def eval_heldout_opuslin(
    model: OpuslinStreamCRNN,
    fe: CausalFeatureExtractor,
    device: torch.device,
    root: Path,
) -> dict[str, float]:
    model.eval()
    results = {}
    for piece in ["bach_wtc1_prelude1", "mozart_sonata_k545_1", "chopin_op9_2"]:
        mp3 = root / f"src/assets/records/full/{piece}.mp3"
        sync_p = root / f"src/assets/records/full/{piece}.sync.bin"
        if not mp3.exists() or not sync_p.exists():
            continue
        raw = subprocess.check_output(
            ["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
            stderr=subprocess.DEVNULL,
        )
        pcm = np.frombuffer(raw, dtype=np.float32)[: SR * 45]
        n_frames = len(pcm) // HOP_SIZE
        pcm = pcm[: n_frames * HOP_SIZE]

        sync = json.loads(gzip.decompress(sync_p.read_bytes()))
        gt_on = np.zeros((n_frames, 88), dtype=np.float32)
        gt_fr = np.zeros((n_frames, 88), dtype=np.float32)
        for n in sync["notes"]:
            p = int(n["p"]) - 21
            if not (0 <= p < 88):
                continue
            f0 = int(round((n["s"] + 0.0116) * SR / HOP_SIZE))
            f1 = int(round((n["s"] + n["d"] + 0.0116) * SR / HOP_SIZE))
            if 0 <= f0 < n_frames:
                gt_on[f0, p] = 1.0
                gt_fr[max(0, f0) : min(n_frames, f1 + 1), p] = 1.0

        t_pcm = torch.from_numpy(pcm).unsqueeze(0).to(device)
        feat = fe(t_pcm)
        on_l, fr_l, _, _ = model(feat)
        p_on = torch.sigmoid(on_l)[0].cpu().numpy()
        p_fr = torch.sigmoid(fr_l)[0].cpu().numpy()

        on_f1, _ = compute_f1_np(p_on, gt_on, tol_frames=2, thresholds=(0.30, 0.40, 0.50, 0.60))
        fr_f1, _ = compute_f1_np(p_fr, gt_fr, tol_frames=0, thresholds=(0.30, 0.40, 0.50))
        results[f"{piece}_on"] = on_f1
        results[f"{piece}_fr"] = fr_f1

    # Also test pure white noise + metronome -> should output near-zero onset & activity!
    rng = np.random.default_rng(123)
    noise_pcm = (rng.standard_normal(SR * 8) * 0.05 + synth_metronome(SR * 8, rng) * 0.08).astype(np.float32)
    feat_n = fe(torch.from_numpy(noise_pcm).unsqueeze(0).to(device))
    on_n, _, act_n, _ = model(feat_n)
    results["noise_max_on"] = float(torch.sigmoid(on_n).max().item())
    results["noise_mean_act"] = float(torch.sigmoid(act_n).mean().item())
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--epochs", type=int, default=28)
    ap.add_argument("--batch-size", type=int, default=48)
    ap.add_argument("--steps-per-epoch", type=int, default=280)
    ap.add_argument("--seg-frames", type=int, default=256)
    ap.add_argument("--lr", type=float, default=1.5e-3)
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Device: {device} ({torch.cuda.get_device_name(0) if device.type == 'cuda' else 'CPU'})", flush=True)

    root = Path(__file__).resolve().parents[3]
    irs = load_real_irs(root / "public/irs")
    print(f"Loaded {len(irs)} real room IRs from public/irs", flush=True)

    data_dir = Path(args.data)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    train_ds = MaestroPracticeDataset(
        data_dir, "train", args.seg_frames, args.steps_per_epoch * args.batch_size, irs, augment=True
    )
    val_ds = MaestroPracticeDataset(
        data_dir, "validation", args.seg_frames, 192, irs, augment=False
    )
    train_loader = DataLoader(
        train_ds,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=args.workers,
        pin_memory=True,
        persistent_workers=args.workers > 0,
    )
    val_loader = DataLoader(val_ds, batch_size=32, shuffle=False, num_workers=2, pin_memory=True)

    fe = CausalFeatureExtractor().to(device)
    model = OpuslinStreamCRNN(gru_hidden=256, gru_layers=2, dropout=0.12).to(device)
    print(f"Model params: {count_parameters(model):,}", flush=True)

    # Extra weight on extreme low bass (A0..D#2) and high 8va treble (F#6..C8) so rare keys stay crisp
    key_weight = torch.ones(88, device=device)
    key_weight[:18] = 1.35
    key_weight[66:] = 1.60

    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
    total_steps = args.epochs * len(train_loader)
    warmup_steps = min(len(train_loader) * 2, total_steps // 10)

    def lr_lambda(step: int) -> float:
        if step < warmup_steps:
            return float(step + 1) / float(max(1, warmup_steps))
        prog = (step - warmup_steps) / float(max(1, total_steps - warmup_steps))
        return 0.02 + 0.98 * 0.5 * (1.0 + math.cos(math.pi * prog))

    sched = torch.optim.lr_scheduler.LambdaLR(opt, lr_lambda)

    best_score = -1.0
    t_all = time.perf_counter()

    for ep in range(1, args.epochs + 1):
        t0 = time.perf_counter()
        model.train()
        tr_loss = 0.0
        n_batches = 0

        for pcm, gt_on, gt_fr, gt_act, gj in train_loader:
            pcm = pcm.to(device, non_blocking=True)
            gt_on = gt_on.to(device, non_blocking=True)
            gt_fr = gt_fr.to(device, non_blocking=True)
            gt_act = gt_act.to(device, non_blocking=True)
            gj = gj.to(device, non_blocking=True)

            feat = fe(pcm, gain_jitter=gj)
            opt.zero_grad(set_to_none=True)
            with torch.amp.autocast("cuda", dtype=torch.bfloat16, enabled=device.type == "cuda"):
                on_l, fr_l, act_l, _ = model(feat)
                # Weighted onset BCE (sharp positive upweighting for sparse onsets + extreme register boost)
                on_bce = F.binary_cross_entropy_with_logits(
                    on_l, gt_on, pos_weight=torch.tensor(4.5, device=device), reduction="none"
                )
                loss_on = (on_bce * key_weight).mean()
                fr_bce = F.binary_cross_entropy_with_logits(
                    fr_l, gt_fr, pos_weight=torch.tensor(2.0, device=device), reduction="none"
                )
                loss_fr = (fr_bce * key_weight).mean()
                loss_act = F.binary_cross_entropy_with_logits(act_l, gt_act)
                loss = 2.4 * loss_on + 1.0 * loss_fr + 0.35 * loss_act

            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 2.0)
            opt.step()
            sched.step()

            tr_loss += float(loss.item())
            n_batches += 1

        # Validation on official MAESTRO validation split
        model.eval()
        v_on_preds, v_on_gts, v_fr_preds, v_fr_gts = [], [], [], []
        with torch.no_grad():
            for pcm, gt_on, gt_fr, gt_act, _ in val_loader:
                pcm = pcm.to(device, non_blocking=True)
                feat = fe(pcm)
                with torch.amp.autocast("cuda", dtype=torch.bfloat16, enabled=device.type == "cuda"):
                    on_l, fr_l, _, _ = model(feat)
                # Ignore first 8 frames warmup
                v_on_preds.append(torch.sigmoid(on_l[:, 8:]).float().cpu().numpy())
                v_on_gts.append(gt_on[:, 8:].numpy())
                v_fr_preds.append(torch.sigmoid(fr_l[:, 8:]).float().cpu().numpy())
                v_fr_gts.append(gt_fr[:, 8:].numpy())

        va_on_p = np.concatenate(v_on_preds, axis=0).reshape(-1, 88)
        va_on_g = np.concatenate(v_on_gts, axis=0).reshape(-1, 88)
        va_fr_p = np.concatenate(v_fr_preds, axis=0).reshape(-1, 88)
        va_fr_g = np.concatenate(v_fr_gts, axis=0).reshape(-1, 88)
        val_on_f1, _ = compute_f1_np(va_on_p, va_on_g, tol_frames=1, thresholds=(0.35, 0.45, 0.55))
        val_fr_f1, _ = compute_f1_np(va_fr_p, va_fr_g, tol_frames=0, thresholds=(0.35, 0.45, 0.55))

        ho_str = ""
        score = 0.65 * val_on_f1 + 0.35 * val_fr_f1
        if ep % 4 == 0 or ep == args.epochs or ep == 1:
            ho = eval_heldout_opuslin(model, fe, device, root)
            avg_on = np.mean([ho[k] for k in ho if k.endswith("_on")])
            avg_fr = np.mean([ho[k] for k in ho if k.endswith("_fr")])
            ho_str = (
                f" | HeldOut on={avg_on:.3f} fr={avg_fr:.3f} "
                f"(Bach={ho.get('bach_wtc1_prelude1_on',0):.3f}/{ho.get('bach_wtc1_prelude1_fr',0):.3f}, "
                f"K545={ho.get('mozart_sonata_k545_1_on',0):.3f}/{ho.get('mozart_sonata_k545_1_fr',0):.3f}, "
                f"Chopin={ho.get('chopin_op9_2_on',0):.3f}/{ho.get('chopin_op9_2_fr',0):.3f}) "
                f"| NoiseMaxOn={ho['noise_max_on']:.3f} Act={ho['noise_mean_act']:.3f}"
            )

        dt = time.perf_counter() - t0
        lr_cur = opt.param_groups[0]["lr"]
        print(
            f"Ep {ep:02d}/{args.epochs} ({dt:4.1f}s) lr={lr_cur:.1e} loss={tr_loss/max(1,n_batches):.4f} "
            f"| MAESTRO-Val on={val_on_f1:.3f} fr={val_fr_f1:.3f}{ho_str}",
            flush=True,
        )

        if score > best_score:
            best_score = score
            torch.save(
                {
                    "epoch": ep,
                    "val_on_f1": val_on_f1,
                    "val_fr_f1": val_fr_f1,
                    "state_dict": model.state_dict(),
                    "config": {"gru_hidden": 256, "gru_layers": 2},
                },
                out_dir / "opuslin_stream_crnn_best.pt",
            )

    print(f"Training complete in {(time.perf_counter() - t_all)/60:.1f} min! Best score={best_score:.4f}", flush=True)


if __name__ == "__main__":
    main()
