"""
Train `OpuslinStreamCRNN v2` on MAESTRO v3.0 real concert grand recordings with:
  1. Exact Transkun 2.0 Semi-CRF soft marginal Knowledge Distillation (onset + frame calibration)
  2. Multi-timbre diversity (real MAESTRO + parametric upright/mellow/bright/phone cabinet EQ +
     5% multi-timbre synthetic piano from MAESTRO MIDI for keyboard/digital/single-hand generalization)
  3. Hard real-room overlap augmentations:
       - Overlapping realistic 3-formant human speech/chatter & vibrato voices ON TOP OF active piano (SNR 5..22 dB)
       - Overlapping metronome clicks, page-turn rustles, knocks & colored room noise ON TOP OF active piano
       - Heavy real/synthetic room reverb (RT60 up to 1.35s) & far-field low-volume phone mic (-36 dB)
       - Unambiguous detuning covering post-auto-tune (±5c) AND cold-start (±48c) + ±2st transposition
       - 17% pure non-piano negative distractors (weighted extra strongly to eliminate false triggers!)
  4. Sharper onset supervision (`f0+1` tail 0.32 instead of 0.65) + Hard-Negative Focal BCE + EMA weights.

Evaluates on:
  1. Official MAESTRO validation split (strict ±1f onset F1, frame F1)
  2. Held-out Opuslin real recordings (Bach, Mozart, Chopin, Clair de Lune, Satie, Chopin Etude Op.25-1)
  3. Chopin + overlapping 8 dB speech chatter
  4. Pure speech + metronome + noise distractor (verifies near-zero false positives!)
"""
from __future__ import annotations

import argparse
import copy
import gzip
import json
import math
import os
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
            ir = np.frombuffer(raw, dtype=np.float32).copy()[: int(SR * 1.4)]
            pk = int(np.argmax(np.abs(ir)))
            ir = ir[pk:]
            norm = math.sqrt(float(np.sum(ir * ir)) + 1e-12)
            if norm > 1e-4 and len(ir) > 64:
                irs.append((ir / norm).astype(np.float32))
        except Exception:
            pass
    return irs


def make_synthetic_rir(rng: np.random.Generator) -> np.ndarray:
    rt60 = float(rng.uniform(0.14, 1.35))
    length = min(int(SR * 1.2), max(256, int(SR * rt60 * 0.85)))
    t = np.arange(length, dtype=np.float32) / SR
    decay = np.exp(-6.908 * t / rt60)
    ir = rng.standard_normal(length).astype(np.float32) * decay
    ir[0] = 1.0
    b, a = sig.butter(2, float(rng.uniform(2000, 6800)) / (SR * 0.5), btype="low")
    ir = sig.lfilter(b, a, ir).astype(np.float32)
    ir[0] += float(rng.uniform(0.35, 1.5))
    ir /= math.sqrt(float(np.sum(ir * ir)) + 1e-12)
    return ir


def make_peaking_biquad(fc: float, q: float, gain_db: float) -> np.ndarray:
    """Standard RBJ Audio EQ Cookbook peaking filter returned as a single SOS row [b0,b1,b2,1,a1,a2]."""
    w0 = 2.0 * math.pi * fc / SR
    a_lin = 10.0 ** (gain_db / 40.0)
    alpha = math.sin(w0) / (2.0 * max(0.25, q))
    cos_w0 = math.cos(w0)
    b0 = 1.0 + alpha * a_lin
    b1 = -2.0 * cos_w0
    b2 = 1.0 - alpha * a_lin
    a0 = 1.0 + alpha / a_lin
    a1 = -2.0 * cos_w0
    a2 = 1.0 - alpha / a_lin
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def apply_cabinet_eq(pcm: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Simulate upright wooden cabinet coloration, muffled lid, bright digital, or phone mic EQ."""
    sos_rows = []
    # 2 random peaking bands across midrange/treble
    for f_lo, f_hi in ((220.0, 1100.0), (1100.0, 4400.0)):
        fc = float(rng.uniform(f_lo, f_hi))
        q = float(rng.uniform(0.7, 2.4))
        gain_db = float(rng.uniform(-8.5, 8.5))
        sos_rows.append(make_peaking_biquad(fc, q, gain_db))
    sos = np.concatenate(sos_rows, axis=0)
    return sig.sosfilt(sos, pcm).astype(np.float32)


def synth_metronome(length: int, rng: np.random.Generator) -> np.ndarray:
    bpm = float(rng.uniform(46.0, 184.0))
    step = int(round(SR * 60.0 / bpm))
    phase = int(rng.integers(0, max(1, step)))
    out = np.zeros(length, dtype=np.float32)
    f_click = float(rng.uniform(850.0, 2800.0))
    click_len = int(SR * 0.018)
    tc = np.arange(click_len, dtype=np.float32) / SR
    click = np.sin(2.0 * math.pi * f_click * tc) * np.exp(-tc * float(rng.uniform(170.0, 390.0)))
    # Optional accent click at 1.5x freq on downbeat
    click_hi = np.sin(2.0 * math.pi * min(4500.0, f_click * 1.45) * tc) * np.exp(-tc * 300.0)
    beat = 0
    for pos in range(phase, length - click_len, step):
        out[pos : pos + click_len] += click_hi if (beat % 4 == 0) else click * 0.65
        beat += 1
    return out


def synth_speech_chatter(length: int, rng: np.random.Generator) -> np.ndarray:
    """
    Generate diverse speech/chatter/singing waveforms with realistic vocal tract formants,
    gliding pitch contours, syllabic gating, and consonant fricative noise bursts.
    """
    t = np.arange(length, dtype=np.float32) / SR
    style = int(rng.integers(0, 3))
    if style == 0:
        # 3-formant resonant vocal tract (male or female speaker with pitch glide + fricatives)
        f0_base = float(rng.uniform(95.0, 290.0))
        f0 = (
            f0_base
            + float(rng.uniform(15.0, 48.0)) * np.sin(2.0 * math.pi * float(rng.uniform(0.9, 3.8)) * t + float(rng.uniform(0, 6.28)))
            + float(rng.uniform(5.0, 18.0)) * np.sin(2.0 * math.pi * float(rng.uniform(4.2, 6.5)) * t)
        )
        phase = np.cumsum(2.0 * math.pi * np.maximum(65.0, f0) / SR, dtype=np.float64).astype(np.float32)
        # Sawtooth-like glottal pulse approximation (rich harmonic buzz)
        buzz = (
            np.sin(phase)
            + 0.72 * np.sin(2.0 * phase)
            + 0.54 * np.sin(3.0 * phase)
            + 0.40 * np.sin(4.0 * phase)
            + 0.28 * np.sin(5.0 * phase)
            + 0.18 * np.sin(6.0 * phase)
        )
        # Pass through 2-3 formant bandpass resonators (F1, F2, F3)
        f1 = float(rng.uniform(320.0, 820.0))
        f2 = float(rng.uniform(950.0, 2350.0))
        f3 = float(rng.uniform(2450.0, 3550.0))
        sos1 = sig.butter(2, [max(120.0, f1 - 120.0) / (SR * 0.5), min(SR * 0.45, f1 + 120.0) / (SR * 0.5)], btype="band", output="sos")
        sos2 = sig.butter(2, [max(400.0, f2 - 180.0) / (SR * 0.5), min(SR * 0.45, f2 + 180.0) / (SR * 0.5)], btype="band", output="sos")
        sos3 = sig.butter(2, [max(1500.0, f3 - 260.0) / (SR * 0.5), min(SR * 0.45, f3 + 260.0) / (SR * 0.5)], btype="band", output="sos")
        voiced = sig.sosfilt(sos1, buzz) + 0.75 * sig.sosfilt(sos2, buzz) + 0.35 * sig.sosfilt(sos3, buzz)
        # Syllabic envelope + intermittent talking pauses
        syll_rate = float(rng.uniform(2.4, 6.2))
        env = np.maximum(0.0, np.sin(2.0 * math.pi * syll_rate * t + float(rng.uniform(0, 6.28)))) ** 1.6
        phrase_gate = (np.sin(2.0 * math.pi * float(rng.uniform(0.25, 0.85)) * t + float(rng.uniform(0, 6.28))) > -0.35).astype(np.float32)
        # Consonant fricative bursts (high-pass sibilants)
        fric = rng.standard_normal(length).astype(np.float32)
        sos_f = sig.butter(2, 3200.0 / (SR * 0.5), btype="high", output="sos")
        fric = sig.sosfilt(sos_f, fric) * (np.maximum(0.0, -np.sin(2.0 * math.pi * syll_rate * t)) ** 4) * 0.25
        y = (voiced * env + fric) * phrase_gate
    elif style == 1:
        # Inharmonic vibrato formant burst (covers non-stationary voice/chatter distractors!)
        f0 = float(rng.uniform(115.0, 265.0)) + float(rng.uniform(16.0, 40.0)) * np.sin(2.0 * math.pi * float(rng.uniform(1.1, 3.2)) * t)
        phase = np.cumsum(2.0 * math.pi * f0 / SR, dtype=np.float64).astype(np.float32)
        h2 = float(rng.uniform(2.6, 3.8))
        h3 = float(rng.uniform(5.8, 8.2))
        syll = np.maximum(0.0, np.sin(2.0 * math.pi * float(rng.uniform(2.2, 5.2)) * t + float(rng.uniform(0, 6.28))))
        y = syll * (np.sin(phase) + 0.7 * np.sin(h2 * phase) + 0.42 * np.sin(h3 * phase))
    else:
        # Overlapping 2-speaker background chatter / room murmur
        y = np.zeros(length, dtype=np.float32)
        for _ in range(2):
            f0 = float(rng.uniform(100.0, 270.0)) + 28.0 * np.sin(2.0 * math.pi * float(rng.uniform(1.3, 4.0)) * t + float(rng.uniform(0, 6.28)))
            ph = np.cumsum(2.0 * math.pi * f0 / SR, dtype=np.float64).astype(np.float32)
            env = np.maximum(0.0, np.sin(2.0 * math.pi * float(rng.uniform(2.5, 5.8)) * t + float(rng.uniform(0, 6.28)))) ** 2
            sos_b = sig.butter(2, [float(rng.uniform(260, 520)) / (SR * 0.5), float(rng.uniform(1700, 3500)) / (SR * 0.5)], btype="band", output="sos")
            y += sig.sosfilt(sos_b, (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) * env).astype(np.float32)

    rms = float(np.sqrt(np.mean(y * y)) + 1e-6)
    return (y / rms).astype(np.float32)


def synth_percussive_events(length: int, rng: np.random.Generator) -> np.ndarray:
    """Page-turn paper rustles, knocks, claps, pedal thumps."""
    y = np.zeros(length, dtype=np.float32)
    for _ in range(int(rng.integers(3, 16))):
        pos = int(rng.integers(0, max(1, length - 4500)))
        dur = int(rng.integers(220, 4200))
        burst = rng.standard_normal(dur).astype(np.float32)
        if rng.random() < 0.5:
            # Sharp knock / clap
            tb = np.arange(dur, dtype=np.float32) / SR
            burst *= np.exp(-tb * float(rng.uniform(25.0, 140.0)))
        else:
            # Paper rustle
            burst *= np.hanning(dur).astype(np.float32)
        y[pos : pos + dur] += burst * float(rng.uniform(0.02, 0.20))
    rms = float(np.sqrt(np.mean(y * y)) + 1e-6)
    return (y / rms).astype(np.float32)


def synth_distractor(length: int, rng: np.random.Generator) -> np.ndarray:
    kind = int(rng.integers(0, 6))
    if kind == 0:
        # Silence or ultra-quiet mic floor
        return (rng.standard_normal(length) * float(rng.uniform(0.0, 0.0014))).astype(np.float32)
    if kind == 1:
        # Colored room hiss / HVAC fan / pink-brown noise
        n = rng.standard_normal(length).astype(np.float32)
        cutoff = float(rng.uniform(350.0, 6500.0))
        b, a = sig.butter(2, cutoff / (SR * 0.5), btype=str(rng.choice(["low", "high"])))
        y = sig.lfilter(b, a, n).astype(np.float32)
        y /= float(np.sqrt(np.mean(y * y)) + 1e-6)
        return y * float(10.0 ** (rng.uniform(-36.0, -10.0) / 20.0))
    if kind == 2:
        # Solo metronome clicks + ambient room noise
        y = synth_metronome(length, rng) * float(10.0 ** (rng.uniform(-24.0, -6.0) / 20.0))
        y += (rng.standard_normal(length) * float(rng.uniform(0.0005, 0.008))).astype(np.float32)
        return y.astype(np.float32)
    if kind == 3:
        # Solo speech / chatter / humming
        y = synth_speech_chatter(length, rng) * float(10.0 ** (rng.uniform(-28.0, -8.0) / 20.0))
        y += (rng.standard_normal(length) * float(rng.uniform(0.0004, 0.006))).astype(np.float32)
        return y.astype(np.float32)
    if kind == 4:
        # Combined room noise + metronome + speech chatter (hard DistractorGate scenario!)
        y = synth_speech_chatter(length, rng) * float(10.0 ** (rng.uniform(-26.0, -10.0) / 20.0))
        y += synth_metronome(length, rng) * float(10.0 ** (rng.uniform(-24.0, -8.0) / 20.0))
        y += (rng.standard_normal(length) * float(rng.uniform(0.002, 0.025))).astype(np.float32)
        return y.astype(np.float32)
    # Percussive page-turn rustle / knocks / claps + room noise
    y = synth_percussive_events(length, rng) * float(10.0 ** (rng.uniform(-26.0, -10.0) / 20.0))
    y += (rng.standard_normal(length) * float(rng.uniform(0.0004, 0.004))).astype(np.float32)
    return y.astype(np.float32)


def synth_multi_timbre_piano(
    notes: np.ndarray,
    t_start: float,
    t_end: float,
    n_samples: int,
    time_scale: float,
    pitch_shift: int,
    cents_off: float,
    rng: np.random.Generator,
) -> np.ndarray:
    """
    Fast vectorized multi-timbre piano synthesizer from exact MIDI notes.
    Randomizes harmonic brightness (mellow/upright/bright/simple-additive), decay rate,
    and mild inharmonicity so the student generalizes across digital keyboards, uprights,
    and synthetic single-hand benchmarks in addition to concert grands.
    """
    pcm = np.zeros(n_samples, dtype=np.float32)
    onsets = notes[:, 1]
    i0 = int(np.searchsorted(onsets, t_start - 1.5, side="left"))
    i1 = int(np.searchsorted(onsets, t_end + 0.02, side="right"))

    # Choose randomized timbre profile (mellow, upright, bright, additive-synth)
    n_harm = int(rng.integers(3, 7))
    rolloff = float(rng.uniform(1.15, 2.15))
    h_amps = np.array([1.0 / ((k + 1) ** rolloff) for k in range(n_harm)], dtype=np.float32)
    h_amps /= float(np.sum(h_amps))
    inharm_b = float(rng.uniform(0.0, 0.00035))
    decay_base = float(rng.uniform(1.8, 4.2))
    attack_rate = float(rng.uniform(110.0, 260.0))

    for idx in range(i0, i1):
        p = int(notes[idx, 0]) + pitch_shift
        if not (0 <= p < 88):
            continue
        s_rel = (float(notes[idx, 1]) - t_start) * time_scale
        e_rel = (float(notes[idx, 2]) - t_start) * time_scale
        if e_rel <= 0.0 or s_rel >= n_samples / SR:
            continue
        vel = max(0.18, float(notes[idx, 3]))
        midi = 21 + p
        f0 = 440.0 * (2.0 ** ((midi - 69.0 + cents_off / 100.0) / 12.0))

        s0 = int(round(s_rel * SR))
        note_dur = min(3.2, max(0.08, e_rel - s_rel) + 0.18)
        s1 = min(n_samples, s0 + int(round(note_dur * SR)))
        if s1 <= 0 or s0 >= n_samples:
            continue
        clip_start = max(0, s0)
        t_local = (np.arange(clip_start - s0, s1 - s0, dtype=np.float32)) / SR
        # Higher strings decay faster, bass strings ring longer
        reg_decay = decay_base * (0.55 + 1.15 * (p / 87.0))
        env = (1.0 - np.exp(-t_local * attack_rate)) * np.exp(-t_local * reg_decay)
        # Smooth release damping after note_end
        rel_t = max(0.05, e_rel - s_rel)
        after = np.maximum(0.0, t_local - rel_t)
        env *= np.exp(-after * 18.0)

        sig_note = np.zeros_like(t_local)
        for h_idx in range(n_harm):
            k = h_idx + 1
            fk = f0 * k * math.sqrt(1.0 + inharm_b * k * k)
            if fk >= SR * 0.47:
                break
            # Higher harmonics decay slightly faster than fundamental
            h_dec = np.exp(-t_local * (0.4 * h_idx))
            sig_note += h_amps[h_idx] * h_dec * np.sin(2.0 * math.pi * fk * t_local)

        pcm[clip_start:s1] += (0.16 * vel) * env * sig_note

    return pcm


class MaestroPracticeDataset(Dataset):
    """Random-crop MAESTRO v3.0 dataset with Transkun 2.0 soft distillation & hard real-room augmentations."""

    def __init__(
        self,
        cache_dir: Path,
        split: str,
        seg_frames: int,
        samples_per_epoch: int,
        irs: list[np.ndarray],
        teacher_dir: Path | None = None,
        augment: bool = True,
        neg_prob: float = 0.17,
        synth_prob: float = 0.05,
    ):
        self.cache_dir = cache_dir
        self.split = split
        self.seg_frames = seg_frames
        self.seg_samples = seg_frames * HOP_SIZE
        self.samples_per_epoch = samples_per_epoch
        self.irs = irs
        self.augment = augment
        self.neg_prob = neg_prob if augment else 0.0
        self.synth_prob = synth_prob if augment else 0.0

        manifest = json.loads((cache_dir / "manifest.json").read_text(encoding="utf-8"))
        entries = manifest[split]
        self.tracks = []
        weights = []
        tk_found = 0
        for e in entries:
            uid = e["uid"]
            pcm_p = cache_dir / split / f"{uid}.pcm16.npy"
            notes_p = cache_dir / split / f"{uid}.notes.npy"
            if pcm_p.exists() and notes_p.exists() and e["samples"] > self.seg_samples + SR * 2:
                notes = np.load(notes_p)
                tk_on_p = None
                tk_fr_p = None
                if teacher_dir is not None:
                    cand_on = teacher_dir / split / f"{uid}.tk_on.u8.npy"
                    cand_fr = teacher_dir / split / f"{uid}.tk_fr.u8.npy"
                    if cand_on.exists() and cand_fr.exists():
                        tk_on_p = cand_on
                        tk_fr_p = cand_fr
                        tk_found += 1
                self.tracks.append((pcm_p, e["samples"], notes, tk_on_p, tk_fr_p))
                weights.append(e["sec"])
        w = np.array(weights, dtype=np.float64)
        self.probs = w / np.sum(w)
        if split == "train":
            print(
                f"Dataset[{split}]: {len(self.tracks)} tracks ({sum(weights)/3600:.2f}h), "
                f"Transkun teacher matched={tk_found}/{len(self.tracks)}",
                flush=True,
            )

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
            # Sharper v2 onset tail (0.32 vs v1's 0.65) cuts double-frame smear on fast 16th-note runs!
            f0 = int(round((s_rel + 0.0116) * SR / HOP_SIZE))
            f1 = int(round((e_rel + 0.0116) * SR / HOP_SIZE))
            if 0 <= f0 < T:
                gt_on[f0, p] = 1.0
                if f0 + 1 < T:
                    gt_on[f0 + 1, p] = max(gt_on[f0 + 1, p], 0.32)
            fs = max(0, f0)
            fe = min(T - 1, max(fs, f1))
            if fs <= fe:
                gt_fr[fs : fe + 1, p] = 1.0

        gt_act = (gt_fr.max(axis=-1, keepdims=True) > 0.5).astype(np.float32)
        return gt_on, gt_fr, gt_act

    def _align_teacher(
        self,
        tk_on_p: Path,
        tk_fr_p: Path,
        s0: int,
        rate: float,
        pitch_shift: int,
    ) -> tuple[np.ndarray, np.ndarray]:
        """Align Transkun 2.0 uint8 teacher marginals to `(s0, rate, pitch_shift)` with peak preservation."""
        T = self.seg_frames
        mm_on = np.load(tk_on_p, mmap_mode="r")
        mm_fr = np.load(tk_fr_p, mmap_mode="r")
        n_tk = mm_on.shape[0]

        # Frame mapping: output frame `t_out` corresponds to source Transkun frame:
        #   f_src = s0 / HOP_SIZE + (t_out - 0.5) * rate
        f_start = s0 / float(HOP_SIZE)
        f_coords = f_start + (np.arange(T, dtype=np.float64) - 0.5) * rate
        f_coords = np.clip(f_coords, 0.0, max(0.0, n_tk - 1.001))

        # 1. Smooth linear interpolation for frame probabilities
        i0 = np.floor(f_coords).astype(np.int64)
        i1 = np.minimum(n_tk - 1, i0 + 1)
        frac = (f_coords - i0).astype(np.float32)[:, None]
        fr_lo = mm_fr[i0].astype(np.float32)
        fr_hi = mm_fr[i1].astype(np.float32)
        tk_fr_raw = ((1.0 - frac) * fr_lo + frac * fr_hi) * (1.0 / 255.0)

        # 2. Sparse peak-preserving forward mapping for sharp onset impulses
        tk_on_raw = np.zeros((T, 88), dtype=np.float32)
        src_lo = max(0, int(math.floor(f_start - 1.0)))
        src_hi = min(n_tk, int(math.ceil(f_start + T * rate + 2.0)))
        if src_hi > src_lo:
            sub_on = mm_on[src_lo:src_hi]
            nz_f, nz_p = np.nonzero(sub_on >= 10)  # >= 0.04 prob
            if len(nz_f) > 0:
                vals = sub_on[nz_f, nz_p].astype(np.float32) * (1.0 / 255.0)
                f_out = np.rint(((nz_f + src_lo) - f_start) / rate + 0.5).astype(np.int64)
                valid = (f_out >= 0) & (f_out < T)
                if np.any(valid):
                    np.maximum.at(tk_on_raw, (f_out[valid], nz_p[valid]), vals[valid])

        # 3. Apply integer pitch shift along key axis
        if pitch_shift == 0:
            return tk_on_raw, tk_fr_raw
        tk_on = np.zeros_like(tk_on_raw)
        tk_fr = np.zeros_like(tk_fr_raw)
        if pitch_shift > 0:
            tk_on[:, pitch_shift:] = tk_on_raw[:, :-pitch_shift]
            tk_fr[:, pitch_shift:] = tk_fr_raw[:, :-pitch_shift]
        else:
            tk_on[:, :pitch_shift] = tk_on_raw[:, -pitch_shift:]
            tk_fr[:, :pitch_shift] = tk_fr_raw[:, -pitch_shift:]
        return tk_on, tk_fr

    def __getitem__(self, index: int):
        rng = np.random.default_rng(
            (index + 1) * 1000003 + (os.getpid() * 9176) + (int(time.time_ns()) & 0xFFFFFFFF if self.augment else 42)
        )
        T = self.seg_frames
        N = self.seg_samples

        # 17% pure non-piano negative distractors (silence, hiss, metronome, speech, chatter, knocks)
        if self.augment and rng.random() < self.neg_prob:
            pcm = synth_distractor(N, rng)
            zeros88 = torch.zeros((T, 88), dtype=torch.float32)
            return (
                torch.from_numpy(pcm),
                zeros88,
                zeros88.clone(),
                torch.zeros((T, 1), dtype=torch.float32),
                zeros88.clone(),
                zeros88.clone(),
                torch.tensor(1.0, dtype=torch.float32),  # has_teacher (teacher is exact 0!)
                torch.tensor(1.0, dtype=torch.float32),  # is_neg
                torch.tensor(1.0, dtype=torch.float32),  # gain_jitter
            )

        tr_idx = int(rng.choice(len(self.tracks), p=self.probs)) if self.augment else (index % len(self.tracks))
        pcm_p, total_samp, notes, tk_on_p, tk_fr_p = self.tracks[tr_idx]

        # Detuning distribution: 30% tight (±5c, matching post-auto-tune!), 45% moderate (±28c),
        # 25% wide (±48c, unambiguous cold start before auto-tuner locks).
        pitch_shift = 0
        cents_off = 0.0
        if self.augment:
            u = float(rng.random())
            if u < 0.30:
                cents_off = float(rng.uniform(-5.0, 5.0))
            elif u < 0.75:
                cents_off = float(rng.uniform(-28.0, 28.0))
            else:
                cents_off = float(rng.uniform(-48.0, 48.0))
            if rng.random() < 0.48:
                pitch_shift = int(rng.choice([-2, -1, 1, 2]))

        total_semis = pitch_shift + cents_off / 100.0
        rate = 2.0 ** (total_semis / 12.0)
        src_need = int(math.ceil(N * rate)) + 8

        max_s0 = max(1, total_samp - src_need - 1)
        if self.augment:
            s0 = int(rng.integers(0, max_s0))
        else:
            s0 = int(((index // len(self.tracks)) * 17389) % max_s0)

        t_start = s0 / SR
        t_end = (s0 + N * rate) / SR
        gt_on, gt_fr, gt_act = self._build_targets(notes, t_start, t_end, time_scale=1.0 / rate, pitch_shift=pitch_shift)

        # 5% multi-timbre synthetic piano (upright/digital/additive) from exact MAESTRO MIDI notes
        use_synth = self.augment and rng.random() < self.synth_prob
        if use_synth:
            pcm = synth_multi_timbre_piano(notes, t_start, t_end, N, 1.0 / rate, pitch_shift, cents_off, rng)
            tk_on = np.zeros((T, 88), dtype=np.float32)
            tk_fr = np.zeros((T, 88), dtype=np.float32)
            has_tk = 0.0
        else:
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

            if tk_on_p is not None and tk_fr_p is not None:
                tk_on, tk_fr = self._align_teacher(tk_on_p, tk_fr_p, s0, rate, pitch_shift)
                has_tk = 1.0
            else:
                tk_on = np.zeros((T, 88), dtype=np.float32)
                tk_fr = np.zeros((T, 88), dtype=np.float32)
                has_tk = 0.0

        gain_jitter = 1.0
        if self.augment:
            # 1. Real/synthetic room reverb (including thick romantic hall/church sustain wash!)
            if rng.random() < 0.70:
                ir = self.irs[int(rng.integers(0, len(self.irs)))] if (self.irs and rng.random() < 0.55) else make_synthetic_rir(rng)
                wet = sig.fftconvolve(pcm, ir, mode="full")[:N].astype(np.float32)
                mix = float(rng.uniform(0.15, 0.78))
                pcm = (1.0 - mix) * pcm + mix * wet

            # 2. Upright cabinet coloration / bright digital / muffled lid parametric EQ
            if rng.random() < 0.50:
                pcm = apply_cabinet_eq(pcm, rng)

            # 3. Laptop speaker bass roll-off & muffled mic treble roll-off
            if rng.random() < 0.48:
                hp_hz = float(rng.uniform(100.0, 380.0))
                sos = sig.butter(2, hp_hz / (SR * 0.5), btype="high", output="sos")
                pcm = sig.sosfilt(sos, pcm).astype(np.float32)
            if rng.random() < 0.38:
                lp_hz = float(rng.uniform(2200.0, 8200.0))
                sos = sig.butter(2, lp_hz / (SR * 0.5), btype="low", output="sos")
                pcm = sig.sosfilt(sos, pcm).astype(np.float32)

            # 4. Dynamic loudness scaling (-36 dB .. -6 dB) + occasional phone mic soft clipping
            rms = float(np.sqrt(np.mean(pcm * pcm)) + 1e-6)
            target_db = float(rng.uniform(-36.0, -6.0))
            pcm = pcm * (10.0 ** (target_db / 20.0) / rms)
            if rng.random() < 0.15:
                drive = float(rng.uniform(1.4, 4.2))
                pcm = np.tanh(pcm * drive) / drive

            p_rms = float(np.sqrt(np.mean(pcm * pcm)) + 1e-6)

            # 5. Overlapping room noise (SNR 5..36 dB)
            if rng.random() < 0.75:
                noise = rng.standard_normal(N).astype(np.float32)
                if rng.random() < 0.65:
                    b, a = sig.butter(1, float(rng.uniform(350.0, 3600.0)) / (SR * 0.5), btype="low")
                    noise = sig.lfilter(b, a, noise).astype(np.float32)
                n_rms = float(np.sqrt(np.mean(noise * noise)) + 1e-6)
                snr_db = float(rng.uniform(5.0, 36.0))
                pcm = pcm + noise * (p_rms / (10.0 ** (snr_db / 20.0)) / n_rms)

            # 6. Overlapping human speech / chatter ON TOP OF active piano (SNR 3.5..22 dB, GT UNCHANGED!)
            if rng.random() < 0.35:
                sp = synth_speech_chatter(N, rng)
                snr_db = float(rng.uniform(3.5, 22.0))
                pcm = pcm + sp * (p_rms / (10.0 ** (snr_db / 20.0)))

            # 7. Overlapping metronome clicks ON TOP OF active piano (GT UNCHANGED!)
            if rng.random() < 0.22:
                met = synth_metronome(N, rng)
                m_rms = float(np.sqrt(np.mean(met * met)) + 1e-6)
                if m_rms > 1e-5:
                    pcm = pcm + met * (p_rms * float(rng.uniform(0.15, 0.80)) / m_rms)

            # 8. Overlapping percussive knocks / page-turn rustles ON TOP OF active piano (GT UNCHANGED!)
            if rng.random() < 0.15:
                perc = synth_percussive_events(N, rng)
                snr_db = float(rng.uniform(6.0, 22.0))
                pcm = pcm + perc * (p_rms / (10.0 ** (snr_db / 20.0)))

            gain_jitter = float(10.0 ** (rng.uniform(-4.5, 4.5) / 20.0))

        pcm = np.clip(pcm, -1.0, 1.0).astype(np.float32)
        return (
            torch.from_numpy(pcm),
            torch.from_numpy(gt_on),
            torch.from_numpy(gt_fr),
            torch.from_numpy(gt_act),
            torch.from_numpy(tk_on),
            torch.from_numpy(tk_fr),
            torch.tensor(has_tk, dtype=torch.float32),
            torch.tensor(0.0, dtype=torch.float32),  # is_neg
            torch.tensor(gain_jitter, dtype=torch.float32),
        )


def compute_f1_np(pred: np.ndarray, gt: np.ndarray, tol_frames: int = 0, thresholds=(0.3, 0.4, 0.5)) -> tuple[float, float]:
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


class ModelEMA:
    def __init__(self, model: nn.Module, decay: float = 0.996):
        self.ema = copy.deepcopy(model).eval()
        if hasattr(self.ema, "gru"):
            self.ema.gru.flatten_parameters()
        self.decay = decay
        self.updates = 0
        for p in self.ema.parameters():
            p.requires_grad_(False)

    @torch.no_grad()
    def update(self, model: nn.Module):
        self.updates += 1
        d = min(self.decay, (1.0 + self.updates) / (10.0 + self.updates))
        msd = model.state_dict()
        for k, v in self.ema.state_dict().items():
            mv = msd[k]
            if v.dtype.is_floating_point:
                v.mul_(d).add_(mv, alpha=1.0 - d)
            else:
                v.copy_(mv)


@torch.no_grad()
def eval_heldout_opuslin(
    model: OpuslinStreamCRNN,
    fe: CausalFeatureExtractor,
    device: torch.device,
    root: Path,
    cached_eval: dict,
) -> dict[str, float]:
    model.eval()
    results = {}
    pieces = [
        "bach_wtc1_prelude1",
        "mozart_sonata_k545_1",
        "chopin_op9_2",
        "clair_de_lune",
        "satie_gymnopedie_1",
        "ks_chopin_etude_op25_no1",
    ]
    for piece in pieces:
        if piece not in cached_eval:
            mp3 = root / f"src/assets/records/full/{piece}.mp3"
            sync_p = root / f"src/assets/records/full/{piece}.sync.bin"
            if not mp3.exists() or not sync_p.exists():
                continue
            raw = subprocess.check_output(
                ["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
                stderr=subprocess.DEVNULL,
            )
            pcm = np.frombuffer(raw, dtype=np.float32)[: SR * 40].copy()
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
            cached_eval[piece] = (pcm, gt_on, gt_fr)

        pcm, gt_on, gt_fr = cached_eval[piece]
        feat = fe(torch.from_numpy(pcm).unsqueeze(0).to(device))
        on_l, fr_l, _, _ = model(feat)
        p_on = torch.sigmoid(on_l)[0].cpu().numpy()
        p_fr = torch.sigmoid(fr_l)[0].cpu().numpy()

        on2, _ = compute_f1_np(p_on, gt_on, tol_frames=2, thresholds=(0.30, 0.40, 0.50, 0.60))
        on1, _ = compute_f1_np(p_on, gt_on, tol_frames=1, thresholds=(0.30, 0.40, 0.50, 0.60))
        fr, _ = compute_f1_np(p_fr, gt_fr, tol_frames=0, thresholds=(0.30, 0.40, 0.50))
        results[f"{piece}_on2"] = on2
        results[f"{piece}_on1"] = on1
        results[f"{piece}_fr"] = fr

        if piece == "chopin_op9_2":
            if "chopin_sp8" not in cached_eval:
                t = np.arange(len(pcm), dtype=np.float32) / SR
                f0 = 150.0 + 35.0 * np.sin(2.0 * math.pi * 2.7 * t)
                ph = np.cumsum(2.0 * math.pi * f0 / SR)
                sp = (np.sin(ph) + 0.65 * np.sin(2 * ph) + 0.45 * np.sin(3 * ph) + 0.3 * np.sin(4 * ph)) * (
                    np.maximum(0.0, np.sin(2.0 * math.pi * 4.1 * t)) ** 2
                )
                b, a = sig.butter(2, [300.0 / (SR * 0.5), 2800.0 / (SR * 0.5)], btype="band")
                sp = sig.lfilter(b, a, sp).astype(np.float32)
                sp *= math.sqrt(float(np.mean(pcm * pcm))) / (math.sqrt(float(np.mean(sp * sp))) + 1e-6) / (10.0 ** (8.0 / 20.0))
                cached_eval["chopin_sp8"] = np.clip(pcm + sp, -1.0, 1.0).astype(np.float32)
            feat_s = fe(torch.from_numpy(cached_eval["chopin_sp8"]).unsqueeze(0).to(device))
            on_s, fr_s, _, _ = model(feat_s)
            s_on2, _ = compute_f1_np(torch.sigmoid(on_s)[0].cpu().numpy(), gt_on, tol_frames=2, thresholds=(0.30, 0.40, 0.50, 0.60))
            s_fr, _ = compute_f1_np(torch.sigmoid(fr_s)[0].cpu().numpy(), gt_fr, tol_frames=0, thresholds=(0.30, 0.40, 0.50))
            results["chopin_sp8_on2"] = s_on2
            results["chopin_sp8_fr"] = s_fr

    # Pure speech + metronome + noise distractor check
    if "dist" not in cached_eval:
        rng = np.random.default_rng(123)
        L = SR * 12
        t = np.arange(L, dtype=np.float32) / SR
        f0 = 165.0 + 28.0 * np.sin(2.0 * math.pi * 1.9 * t)
        ph = np.cumsum(2.0 * math.pi * f0 / SR)
        sp = 0.05 * np.maximum(0.0, np.sin(2.0 * math.pi * 3.5 * t)) * (
            np.sin(ph) + 0.7 * np.sin(3.2 * ph) + 0.4 * np.sin(7.1 * ph)
        )
        cached_eval["dist"] = (rng.standard_normal(L) * 0.02 + synth_metronome(L, rng) * 0.06 + sp).astype(np.float32)

    feat_d = fe(torch.from_numpy(cached_eval["dist"]).unsqueeze(0).to(device))
    on_d, _, act_d, _ = model(feat_d)
    results["dist_max_on"] = float(torch.sigmoid(on_d).max().item())
    results["dist_mean_act"] = float(torch.sigmoid(act_d).mean().item())
    results["dist_max_act"] = float(torch.sigmoid(act_d).max().item())
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--teacher-dir", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--resume", default="")
    ap.add_argument("--epochs", type=int, default=28)
    ap.add_argument("--batch-size", type=int, default=64)
    ap.add_argument("--steps-per-epoch", type=int, default=260)
    ap.add_argument("--seg-frames", type=int, default=256)
    ap.add_argument("--lr", type=float, default=1.6e-3)
    ap.add_argument("--workers", type=int, default=8)
    args = ap.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if device.type == "cuda":
        torch.backends.cudnn.benchmark = True
        torch.set_float32_matmul_precision("high")
    print(f"Device: {device} ({torch.cuda.get_device_name(0) if device.type == 'cuda' else 'CPU'})", flush=True)

    root = Path(__file__).resolve().parents[3]
    irs = load_real_irs(root / "public/irs")
    print(f"Loaded {len(irs)} real room IRs from public/irs", flush=True)

    data_dir = Path(args.data)
    teacher_dir = Path(args.teacher_dir) if args.teacher_dir else None
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    train_ds = MaestroPracticeDataset(
        data_dir,
        "train",
        args.seg_frames,
        args.steps_per_epoch * args.batch_size,
        irs,
        teacher_dir=teacher_dir,
        augment=True,
        neg_prob=0.17,
        synth_prob=0.05,
    )
    val_ds = MaestroPracticeDataset(
        data_dir,
        "validation",
        args.seg_frames,
        256,
        irs,
        teacher_dir=None,
        augment=False,
    )
    train_loader = DataLoader(
        train_ds,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=args.workers,
        pin_memory=True,
        persistent_workers=args.workers > 0,
        prefetch_factor=2 if args.workers > 0 else None,
    )
    val_loader = DataLoader(val_ds, batch_size=32, shuffle=False, num_workers=2, pin_memory=True)

    fe = CausalFeatureExtractor().to(device)
    model = OpuslinStreamCRNN(gru_hidden=256, gru_layers=2, dropout=0.12).to(device)
    if args.resume:
        ckpt = torch.load(args.resume, map_location=device, weights_only=False)
        model.load_state_dict(ckpt["state_dict"])
        print(f"Resumed weights from {args.resume} (epoch={ckpt.get('epoch')})", flush=True)
    ema = ModelEMA(model, decay=0.996)
    print(f"OpuslinStreamCRNN v2 params: {count_parameters(model):,}", flush=True)

    # Boost rare extreme registers (A0..D#2 bass & F#6..C8 8va treble)
    key_weight = torch.ones(88, device=device)
    key_weight[:18] = 1.35
    key_weight[66:] = 1.65

    pos_w_on = torch.tensor(3.2, device=device)
    pos_w_fr = torch.tensor(1.8, device=device)

    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1.5e-4)
    total_steps = args.epochs * len(train_loader)
    warmup_steps = min(len(train_loader), total_steps // 16) if args.resume else min(len(train_loader) * 2, total_steps // 10)

    def lr_lambda(step: int) -> float:
        if step < warmup_steps:
            return float(step + 1) / float(max(1, warmup_steps))
        prog = (step - warmup_steps) / float(max(1, total_steps - warmup_steps))
        return 0.015 + 0.985 * 0.5 * (1.0 + math.cos(math.pi * prog))

    sched = torch.optim.lr_scheduler.LambdaLR(opt, lr_lambda)

    best_score = -1.0
    cached_eval: dict = {}
    t_all = time.perf_counter()

    for ep in range(1, args.epochs + 1):
        t0 = time.perf_counter()
        model.train()
        tr_loss = 0.0
        n_batches = 0

        for pcm, gt_on, gt_fr, gt_act, tk_on, tk_fr, has_tk, is_neg, gj in train_loader:
            pcm = pcm.to(device, non_blocking=True)
            gt_on = gt_on.to(device, non_blocking=True)
            gt_fr = gt_fr.to(device, non_blocking=True)
            gt_act = gt_act.to(device, non_blocking=True)
            tk_on = tk_on.to(device, non_blocking=True)
            tk_fr = tk_fr.to(device, non_blocking=True)
            has_tk = has_tk.to(device, non_blocking=True).view(-1, 1, 1)
            is_neg = is_neg.to(device, non_blocking=True).view(-1, 1, 1)
            gj = gj.to(device, non_blocking=True)

            # Extra weight on pure non-piano negative clips -> near-zero false positives on speech/noise/metronome!
            sample_w = 1.0 + 0.9 * is_neg

            feat = fe(pcm, gain_jitter=gj)
            opt.zero_grad(set_to_none=True)
            with torch.amp.autocast("cuda", dtype=torch.bfloat16, enabled=device.type == "cuda"):
                on_l, fr_l, act_l, _ = model(feat)

                # 1. Onset GT loss with hard-negative focal penalty (kills speech FPs, harmonic ghosts, double-frame smears)
                on_bce = F.binary_cross_entropy_with_logits(
                    on_l, gt_on, pos_weight=pos_w_on, reduction="none"
                )
                with torch.no_grad():
                    p_on = torch.sigmoid(on_l)
                    neg_mod_on = torch.where(gt_on < 0.05, 1.0 + 2.5 * (p_on ** 1.5), torch.ones_like(p_on))
                loss_on_gt = (on_bce * neg_mod_on * key_weight * sample_w).mean()

                # 2. Onset Transkun soft-marginal distillation loss (calibrated dark knowledge!)
                tk_denom = has_tk.sum() * gt_on.shape[1] * 88.0 + 1e-6
                loss_on_kd = (
                    F.binary_cross_entropy_with_logits(on_l, tk_on, reduction="none") * key_weight * has_tk
                ).sum() / tk_denom

                # 3. Frame loss: blend pedal-aware GT (0.65) + Transkun key-active marginal (0.35) where teacher exists!
                fr_target = torch.where(has_tk > 0.5, 0.65 * gt_fr + 0.35 * tk_fr, gt_fr)
                fr_bce = F.binary_cross_entropy_with_logits(
                    fr_l, fr_target, pos_weight=pos_w_fr, reduction="none"
                )
                with torch.no_grad():
                    p_fr = torch.sigmoid(fr_l)
                    neg_mod_fr = torch.where(fr_target < 0.05, 1.0 + 1.5 * (p_fr ** 1.5), torch.ones_like(p_fr))
                loss_fr = (fr_bce * neg_mod_fr * key_weight * sample_w).mean()

                # 4. Piano activity gate loss (heavily penalized on non-piano distractors!)
                loss_act = (F.binary_cross_entropy_with_logits(act_l, gt_act, reduction="none") * sample_w).mean()

                loss = 2.4 * loss_on_gt + 0.60 * loss_on_kd + 1.05 * loss_fr + 0.45 * loss_act

            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 2.0)
            opt.step()
            sched.step()
            ema.update(model)

            tr_loss += float(loss.item())
            n_batches += 1

        # Evaluate EMA model (always when resumed, or after warmup) on MAESTRO val
        eval_m = ema.ema if (ep >= 4 or args.resume) else model
        eval_m.eval()
        v_on_preds, v_on_gts, v_fr_preds, v_fr_gts = [], [], [], []
        with torch.no_grad():
            for pcm, gt_on, gt_fr, _, _, _, _, _, _ in val_loader:
                pcm = pcm.to(device, non_blocking=True)
                feat = fe(pcm)
                with torch.amp.autocast("cuda", dtype=torch.bfloat16, enabled=device.type == "cuda"):
                    on_l, fr_l, _, _ = eval_m(feat)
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
            ho = eval_heldout_opuslin(eval_m, fe, device, root, cached_eval)
            avg_on2 = float(np.mean([ho[k] for k in ho if k.endswith("_on2") and not k.startswith("chopin_sp8")]))
            avg_on1 = float(np.mean([ho[k] for k in ho if k.endswith("_on1")]))
            avg_fr = float(np.mean([ho[k] for k in ho if k.endswith("_fr") and not k.startswith("chopin_sp8")]))
            ho_str = (
                f" | HeldOut6 on2={avg_on2:.3f} on1={avg_on1:.3f} fr={avg_fr:.3f} "
                f"(Etude={ho.get('ks_chopin_etude_op25_no1_on1',0):.3f}, Satie={ho.get('satie_gymnopedie_1_fr',0):.3f}, "
                f"Chopin+Sp8={ho.get('chopin_sp8_on2',0):.3f}/{ho.get('chopin_sp8_fr',0):.3f}) "
                f"| DistMaxOn={ho['dist_max_on']:.3f} Act={ho['dist_mean_act']:.3f}/{ho['dist_max_act']:.3f}"
            )

        dt = time.perf_counter() - t0
        lr_cur = opt.param_groups[0]["lr"]
        print(
            f"Ep {ep:02d}/{args.epochs} ({dt:4.1f}s) lr={lr_cur:.1e} loss={tr_loss/max(1,n_batches):.4f} "
            f"| MAESTRO-Val on1={val_on_f1:.3f} fr={val_fr_f1:.3f}{ho_str}",
            flush=True,
        )

        if score > best_score:
            best_score = score
            torch.save(
                {
                    "epoch": ep,
                    "val_on_f1": val_on_f1,
                    "val_fr_f1": val_fr_f1,
                    "state_dict": eval_m.state_dict(),
                    "config": {"gru_hidden": 256, "gru_layers": 2, "arch": "v2"},
                },
                out_dir / "opuslin_stream_crnn_v2_best.pt",
            )

    # Always save final EMA checkpoint too
    torch.save(
        {
            "epoch": args.epochs,
            "state_dict": ema.ema.state_dict(),
            "config": {"gru_hidden": 256, "gru_layers": 2, "arch": "v2"},
        },
        out_dir / "opuslin_stream_crnn_v2_last.pt",
    )
    print(f"Training complete in {(time.perf_counter() - t_all)/60:.1f} min! Best score={best_score:.4f}", flush=True)


if __name__ == "__main__":
    main()
