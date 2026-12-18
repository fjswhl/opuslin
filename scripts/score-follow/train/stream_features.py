"""
Bit-exact streaming acoustic feature extractor shared between PyTorch training
(`OpuslinStreamCRNN`) and browser TypeScript ONNX inference (`NeuralAcousticFrontend`).

Design:
  - Sample rate: 22,050 Hz, hop size: 512 samples (23.22 ms frame step)
  - Causal 2-channel STFT (N_FFT = 2048, right-aligned so frame `t` sees ONLY samples <= end of hop `t`):
      * Ch 0 (Long pitch channel): 2048-sample asymmetric right-skewed Hann window (peakFrac=0.72,
        group delay ~26 ms, full 10.77 Hz/bin bass resolution down to A0=27.5 Hz)
      * Ch 1 (Short transient channel): 512-sample right-aligned Hann window zero-padded to 2048
        (group delay ~11.6 ms, crisp percussive attack localization)
  - 192-bin L2-normalized log-frequency triangular filterbank:
      * Exact 2 bins/semitone across 96 semitones (MIDI 20.5 .. 116.0 -> 26.7 Hz .. 6,645 Hz)
      * Constant white-noise variance across all 192 bins & strong treble energy preservation (G6-C8)
      * Pitch-shift equivariant across octaves (1 octave = exactly 24 bins)
  - 1-variable causal online loudness normalization (`agc_ref`) + `log1p(60.0 * mag * scale)`
    providing ~60 dB invariance from far-field phone mic to direct studio audio without boosting silence.
"""
from __future__ import annotations

import math
import numpy as np
import torch

SR = 22050
HOP_SIZE = 512          # 23.22 ms @ 22,050 Hz
N_FFT = 2048
HALF_BINS = N_FFT // 2 + 1  # 1025
LONG_SAMPLES = 2048
SHORT_SAMPLES = 512
N_FREQ_BINS = 192       # 96 semitones * 2 bins/semitone
MIDI_START = 20.5       # Half-semitone below A0 (MIDI 21) -> covers +/-45c detuned A0..C8 + overtones
BINS_PER_SEMI = 2
LOG_C = 60.0
AGC_TARGET_RMS = 0.08
AGC_FLOOR_RMS = 0.0015
AGC_ALPHA_UP = 0.08
AGC_ALPHA_DOWN = 0.004


def make_asymmetric_hann(length: int, peak_frac: float) -> np.ndarray:
    win = np.zeros(length, dtype=np.float32)
    peak_idx = max(1, min(length - 2, round((length - 1) * peak_frac)))
    i_lo = np.arange(0, peak_idx + 1, dtype=np.float64)
    win[: peak_idx + 1] = 0.5 * (1.0 - np.cos(math.pi * i_lo / peak_idx))
    i_hi = np.arange(peak_idx + 1, length, dtype=np.float64)
    win[peak_idx + 1 :] = 0.5 * (1.0 + np.cos(math.pi * (i_hi - peak_idx) / (length - 1 - peak_idx)))
    return win


def make_windows() -> tuple[np.ndarray, np.ndarray]:
    """Return (win_long[2048], win_short_padded[2048]) aligned to the right edge of the 2048-sample frame."""
    win_long = make_asymmetric_hann(LONG_SAMPLES, peak_frac=0.72)
    win_short_active = make_asymmetric_hann(SHORT_SAMPLES, peak_frac=0.50)
    win_short = np.zeros(N_FFT, dtype=np.float32)
    win_short[N_FFT - SHORT_SAMPLES :] = win_short_active
    return win_long, win_short


def make_log_semitone_filterbank() -> np.ndarray:
    """
    Build L2-normalized triangular filterbank matrix `FB[HALF_BINS, N_FREQ_BINS]` (1025 x 192).
    Exact same formula implemented in TypeScript for bit-exact train/serve parity.
    """
    bin_hz = SR / N_FFT
    fb = np.zeros((HALF_BINS, N_FREQ_BINS), dtype=np.float32)
    freqs = np.arange(HALF_BINS, dtype=np.float64) * bin_hz

    for m in range(N_FREQ_BINS):
        midi_c = MIDI_START + m / BINS_PER_SEMI
        fc = 440.0 * (2.0 ** ((midi_c - 69.0) / 12.0))
        # Triangular support +/- 0.75 semitones (smooth overlap between 0.5-semitone centers)
        f_lo = 440.0 * (2.0 ** ((midi_c - 0.75 - 69.0) / 12.0))
        f_hi = 440.0 * (2.0 ** ((midi_c + 0.75 - 69.0) / 12.0))

        c_bin = fc / bin_hz
        lo = max(1, int(math.floor(f_lo / bin_hz)))
        hi = min(HALF_BINS - 1, int(math.ceil(f_hi / bin_hz)))

        if hi <= lo:
            lo = max(1, min(HALF_BINS - 2, int(math.floor(c_bin))))
            hi = min(HALF_BINS - 1, lo + 1)

        w = np.zeros(hi - lo + 1, dtype=np.float64)
        for j, b in enumerate(range(lo, hi + 1)):
            f = freqs[b]
            if f_hi - f_lo < bin_hz:
                w[j] = max(0.05, 1.0 - abs(b - c_bin))
            elif f <= fc:
                w[j] = max(0.0, (f - f_lo) / max(1e-6, fc - f_lo))
            else:
                w[j] = max(0.0, (f_hi - f) / max(1e-6, f_hi - fc))
        # L2 normalization -> constant white-noise variance & preserved high-treble partials
        norm = math.sqrt(float(np.sum(w * w)))
        if norm > 1e-8:
            fb[lo : hi + 1, m] = (w / norm).astype(np.float32)
    return fb


def compute_causal_agc_scales(hop_rms: np.ndarray, init_ref: float = 0.05) -> np.ndarray:
    """
    Causal 1-variable AGC scale per frame `scale[t]`.
    Matches browser streaming frame-by-frame update identically.
    """
    T = len(hop_rms)
    scales = np.empty(T, dtype=np.float32)
    ref = float(init_ref)
    for t in range(T):
        r = float(hop_rms[t])
        if r > ref:
            ref = ref * (1.0 - AGC_ALPHA_UP) + r * AGC_ALPHA_UP
        else:
            ref = max(AGC_FLOOR_RMS, ref * (1.0 - AGC_ALPHA_DOWN) + r * AGC_ALPHA_DOWN)
        scales[t] = min(50.0, max(0.25, AGC_TARGET_RMS / max(AGC_FLOOR_RMS, ref)))
    return scales


class CausalFeatureExtractor(torch.nn.Module):
    """
    GPU-accelerated exact PyTorch implementation of the streaming causal 2-channel
    192-bin log-semitone feature extractor.
    Frame `t` covers audio ending at sample `(t + 1) * HOP_SIZE` (strictly causal!).
    """

    def __init__(self):
        super().__init__()
        win_l, win_s = make_windows()
        fb = make_log_semitone_filterbank()
        self.register_buffer("win_long", torch.from_numpy(win_l))      # [2048]
        self.register_buffer("win_short", torch.from_numpy(win_s))     # [2048]
        self.register_buffer("fb", torch.from_numpy(fb))               # [1025, 192]

    @torch.no_grad()
    def forward(
        self,
        pcm: torch.Tensor,
        gain_jitter: torch.Tensor | None = None,
        init_agc_ref: float = 0.05,
    ) -> torch.Tensor:
        """
        pcm: [B, N] float32 @ 22,050 Hz (N multiple of HOP_SIZE, T = N // HOP_SIZE frames)
        Returns: [B, 2, T, 192] float32 features.
        """
        B, N = pcm.shape
        T = N // HOP_SIZE
        # Left-pad by (N_FFT - HOP_SIZE) = 1536 so frame t ends EXACTLY at sample (t+1)*HOP_SIZE!
        pad_left = N_FFT - HOP_SIZE
        padded = torch.nn.functional.pad(pcm[:, : T * HOP_SIZE], (pad_left, 0))
        # Unfold into causal windows [B, T, 2048]
        frames = padded.unfold(dimension=1, size=N_FFT, step=HOP_SIZE)  # [B, T, 2048]

        # Compute exact hop RMS from the newest 512 samples of each frame
        hops = frames[:, :, N_FFT - HOP_SIZE :]  # [B, T, 512]
        hop_rms = torch.sqrt(torch.mean(hops * hops, dim=-1) + 1e-12)  # [B, T]

        # Causal AGC scale per sample in batch
        scales_list = []
        rms_np = hop_rms.detach().cpu().numpy()
        for b in range(B):
            scales_list.append(compute_causal_agc_scales(rms_np[b], init_ref=init_agc_ref))
        scales = torch.from_numpy(np.stack(scales_list, axis=0)).to(pcm.device, dtype=pcm.dtype)  # [B, T]
        if gain_jitter is not None:
            scales = scales * gain_jitter.view(B, 1)

        # Channel 0: Long causal FFT magnitude normalized by 2 / LONG_SAMPLES
        spec_l = torch.fft.rfft(frames * self.win_long, n=N_FFT, dim=-1)
        mag_l = torch.abs(spec_l) * (2.0 / LONG_SAMPLES)  # [B, T, 1025]
        feat_l = torch.matmul(mag_l, self.fb)             # [B, T, 192]

        # Channel 1: Short right-aligned causal FFT magnitude normalized by 2 / SHORT_SAMPLES
        spec_s = torch.fft.rfft(frames * self.win_short, n=N_FFT, dim=-1)
        mag_s = torch.abs(spec_s) * (2.0 / SHORT_SAMPLES)  # [B, T, 1025]
        feat_s = torch.matmul(mag_s, self.fb)              # [B, T, 192]

        c_scale = (LOG_C * scales).unsqueeze(-1)  # [B, T, 1]
        ch0 = torch.log1p(feat_l * c_scale)
        ch1 = torch.log1p(feat_s * c_scale)
        return torch.stack([ch0, ch1], dim=1)  # [B, 2, T, 192]
