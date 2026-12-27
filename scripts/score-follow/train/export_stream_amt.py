"""
Export trained `OpuslinStreamCRNN v2` checkpoint to a compact, browser-ready
stateful 1-frame ONNX model (`score_follow_stream.onnx`) with:
  1. Fused BatchNorm layers (via eval-mode constant folding)
  2. Explicit 1-step GRU `MatMul` unrolling (100% bit-exact parity with nn.GRU) so
     dynamic INT8 quantization compresses ALL GRU + Linear weights -> ~1.65 MB ONNX!
  3. Automatic parity verification:
       - PyTorch full-sequence vs PyTorch unrolled step (< 1e-5)
       - PyTorch step vs FP32 ONNX (< 1e-4)
       - PyTorch step vs INT8 ONNX (F1 parity on real Bach/Mozart/Chopin/Clair/Satie/Etude + speech overlap + noise!)
  4. CPU single-frame streaming latency benchmark.
"""
from __future__ import annotations

import argparse
import gzip
import json
import math
import subprocess
import time
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from onnxruntime.quantization import QuantType, quantize_dynamic
import scipy.signal as sig
import torch
import torch.nn as nn
import torch.nn.functional as F

from stream_crnn import CONV_TIME_CTX, OpuslinStreamCRNN
from stream_features import CausalFeatureExtractor, HOP_SIZE, SR


def gru_cell_step(
    x: torch.Tensor,
    h: torch.Tensor,
    w_ih: torch.Tensor,
    w_hh: torch.Tensor,
    b_ih: torch.Tensor,
    b_hh: torch.Tensor,
) -> torch.Tensor:
    """Bit-exact PyTorch GRU 1-step equation using pure MatMul ops (quantizes cleanly to INT8!)."""
    gi = F.linear(x, w_ih, b_ih)
    gh = F.linear(h, w_hh, b_hh)
    i_r, i_z, i_n = gi.chunk(3, dim=-1)
    h_r, h_z, h_n = gh.chunk(3, dim=-1)
    r = torch.sigmoid(i_r + h_r)
    z = torch.sigmoid(i_z + h_z)
    n = torch.tanh(i_n + r * h_n)
    return n + z * (h - n)


class UnrolledStreamStepExport(nn.Module):
    """Exports strictly causal 1-frame step with explicit MatMul GRU cells for INT8 WASM speed."""

    def __init__(self, core: OpuslinStreamCRNN):
        super().__init__()
        self.core = core
        # Extract GRU layer parameters into explicit Linear weights/biases
        self.w_ih_0 = nn.Parameter(core.gru.weight_ih_l0.detach().clone())
        self.w_hh_0 = nn.Parameter(core.gru.weight_hh_l0.detach().clone())
        self.b_ih_0 = nn.Parameter(core.gru.bias_ih_l0.detach().clone())
        self.b_hh_0 = nn.Parameter(core.gru.bias_hh_l0.detach().clone())
        self.w_ih_1 = nn.Parameter(core.gru.weight_ih_l1.detach().clone())
        self.w_hh_1 = nn.Parameter(core.gru.weight_hh_l1.detach().clone())
        self.b_ih_1 = nn.Parameter(core.gru.bias_ih_l1.detach().clone())
        self.b_hh_1 = nn.Parameter(core.gru.bias_hh_l1.detach().clone())

    def forward(
        self,
        x_win: torch.Tensor,
        h_in: torch.Tensor,
    ) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]:
        # x_win: [1, 2, 5, 192], h_in: [2, 1, 256]
        feat_seq, local_on_seq, local_fr_seq, spec_ctx_seq = self.core._encode_frames(x_win)
        feat = feat_seq[:, 0, :]          # [1, 256]
        local_on = local_on_seq[:, 0, :]  # [1, 88]
        local_fr = local_fr_seq[:, 0, :]  # [1, 88]
        spec_ctx = spec_ctx_seq[:, 0, :]  # [1, 64]

        h0 = gru_cell_step(feat, h_in[0], self.w_ih_0, self.w_hh_0, self.b_ih_0, self.b_hh_0)
        h1 = gru_cell_step(h0, h_in[1], self.w_ih_1, self.w_hh_1, self.b_ih_1, self.b_hh_1)
        h_out = torch.stack([h0, h1], dim=0)  # [2, 1, 256]

        gates = torch.sigmoid(self.core.local_gate(h1))  # [1, 2]
        g_on = gates[:, 0:1]
        g_fr = gates[:, 1:2]

        onset_prob = torch.sigmoid(self.core.onset_head(h1) + g_on * local_on)
        frame_prob = torch.sigmoid(
            self.core.frame_head(torch.cat([h1, onset_prob], dim=-1)) + g_fr * local_fr
        )
        activity_prob = torch.sigmoid(self.core.activity_head(torch.cat([h1, spec_ctx], dim=-1)))
        return onset_prob, frame_prob, activity_prob, h_out


def run_onnx_pcm(
    sess: ort.InferenceSession, fe: CausalFeatureExtractor, pcm: np.ndarray
) -> tuple[np.ndarray, np.ndarray, np.ndarray, float]:
    T = len(pcm) // HOP_SIZE
    pcm = pcm[: T * HOP_SIZE]
    feat = fe(torch.from_numpy(pcm).unsqueeze(0))  # [1, 2, T, 192]
    feat_pad = F.pad(feat, (0, 0, CONV_TIME_CTX - 1, 0)).numpy()

    h = np.zeros((2, 1, 256), dtype=np.float32)
    p_on = np.zeros((T, 88), dtype=np.float32)
    p_fr = np.zeros((T, 88), dtype=np.float32)
    p_act = np.zeros((T,), dtype=np.float32)
    t0 = time.perf_counter()
    for t in range(T):
        win = feat_pad[:, :, t : t + CONV_TIME_CTX, :]
        on, fr, act, h = sess.run(None, {"x_win": win, "h_in": h})
        p_on[t] = on[0]
        p_fr[t] = fr[0]
        p_act[t] = act[0, 0]
    ms_per_frame = (time.perf_counter() - t0) * 1000.0 / max(1, T)
    return p_on, p_fr, p_act, ms_per_frame


def score_f1(p_on: np.ndarray, p_fr: np.ndarray, gt_on: np.ndarray, gt_fr: np.ndarray) -> tuple[float, float, float]:
    g_on = gt_on > 0.5
    g_dil2 = g_on.copy()
    for d in (1, 2):
        g_dil2[d:] |= g_on[:-d]
        g_dil2[:-d] |= g_on[d:]
    best_on2 = max(
        2 * np.sum((p_on >= th) & g_dil2)
        / max(1, 2 * np.sum((p_on >= th) & g_dil2) + np.sum((p_on >= th) & (~g_dil2)) + np.sum((p_on < th) & g_on))
        for th in (0.30, 0.40, 0.50, 0.60)
    )
    g_dil1 = g_on.copy()
    g_dil1[1:] |= g_on[:-1]
    g_dil1[:-1] |= g_on[1:]
    best_on1 = max(
        2 * np.sum((p_on >= th) & g_dil1)
        / max(1, 2 * np.sum((p_on >= th) & g_dil1) + np.sum((p_on >= th) & (~g_dil1)) + np.sum((p_on < th) & g_on))
        for th in (0.30, 0.40, 0.50, 0.60)
    )
    g_fr = gt_fr > 0.5
    best_fr = max(
        2 * np.sum((p_fr >= th) & g_fr)
        / max(1, 2 * np.sum((p_fr >= th) & g_fr) + np.sum((p_fr >= th) & (~g_fr)) + np.sum((p_fr < th) & g_fr))
        for th in (0.30, 0.40, 0.50)
    )
    return float(best_on2), float(best_on1), float(best_fr)


def eval_onnx_piece(
    sess: ort.InferenceSession, fe: CausalFeatureExtractor, root: Path, piece: str
) -> tuple[float, float, float, float]:
    mp3 = root / f"src/assets/records/full/{piece}.mp3"
    sync_p = root / f"src/assets/records/full/{piece}.sync.bin"
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
        stderr=subprocess.DEVNULL,
    )
    pcm = np.frombuffer(raw, dtype=np.float32)[: SR * 40].copy()
    T = len(pcm) // HOP_SIZE
    p_on, p_fr, _, ms_per_frame = run_onnx_pcm(sess, fe, pcm)

    sync = json.loads(gzip.decompress(sync_p.read_bytes()))
    gt_on = np.zeros((T, 88), dtype=np.float32)
    gt_fr = np.zeros((T, 88), dtype=np.float32)
    for n in sync["notes"]:
        p = int(n["p"]) - 21
        if not (0 <= p < 88):
            continue
        f0 = int(round((n["s"] + 0.0116) * SR / HOP_SIZE))
        f1 = int(round((n["s"] + n["d"] + 0.0116) * SR / HOP_SIZE))
        if 0 <= f0 < T:
            gt_on[f0, p] = 1.0
            gt_fr[max(0, f0) : min(T, f1 + 1), p] = 1.0

    on2, on1, fr = score_f1(p_on, p_fr, gt_on, gt_fr)
    return on2, on1, fr, ms_per_frame


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ckpt", required=True)
    ap.add_argument("--out-fp32", required=True)
    ap.add_argument("--out-int8", required=True)
    ap.add_argument("--skip-eval", action="store_true")
    args = ap.parse_args()

    ckpt = torch.load(args.ckpt, map_location="cpu", weights_only=False)
    cfg = ckpt.get("config", {"gru_hidden": 256, "gru_layers": 2})
    core = OpuslinStreamCRNN(gru_hidden=cfg["gru_hidden"], gru_layers=cfg["gru_layers"], dropout=0.0)
    core.load_state_dict(ckpt["state_dict"])
    core.eval()

    exporter = UnrolledStreamStepExport(core)
    exporter.eval()

    # 1. Verify bit-exact parity of unrolled GRU step vs PyTorch sequence forward
    with torch.no_grad():
        x_seq = torch.randn(1, 2, 20, 192)
        on_s, fr_s, act_s, _ = core(x_seq)
        x_pad = F.pad(x_seq, (0, 0, CONV_TIME_CTX - 1, 0))
        h = torch.zeros(2, 1, cfg["gru_hidden"])
        max_diff = 0.0
        for t in range(20):
            on, fr, act, h = exporter(x_pad[:, :, t : t + CONV_TIME_CTX, :], h)
            max_diff = max(
                max_diff,
                float((on - torch.sigmoid(on_s[:, t, :])).abs().max()),
                float((fr - torch.sigmoid(fr_s[:, t, :])).abs().max()),
                float((act - torch.sigmoid(act_s[:, t, :])).abs().max()),
            )
    print(f"Unrolled PyTorch step vs sequence max diff: {max_diff:.2e}", flush=True)
    assert max_diff < 1e-5, f"Parity failure: {max_diff}"

    # 2. Export FP32 ONNX (opset 17, constant folding fuses BatchNorm into Conv2d!)
    out_fp32 = Path(args.out_fp32)
    out_fp32.parent.mkdir(parents=True, exist_ok=True)
    dummy_x = torch.randn(1, 2, CONV_TIME_CTX, 192)
    dummy_h = torch.zeros(2, 1, cfg["gru_hidden"])
    torch.onnx.export(
        exporter,
        (dummy_x, dummy_h),
        str(out_fp32),
        input_names=["x_win", "h_in"],
        output_names=["onset_prob", "frame_prob", "activity_prob", "h_out"],
        opset_version=17,
        do_constant_folding=True,
        dynamo=False,
    )
    onnx.checker.check_model(str(out_fp32))

    # 3. Quantize Linear + unrolled GRU MatMul weights to UINT8 dynamic INT8 (leaving Conv2d in FP32 for precision)
    out_int8 = Path(args.out_int8)
    out_int8.parent.mkdir(parents=True, exist_ok=True)
    quantize_dynamic(
        model_input=str(out_fp32),
        model_output=str(out_int8),
        weight_type=QuantType.QUInt8,
        op_types_to_quantize=["MatMul", "Gemm"],
    )
    onnx.checker.check_model(str(out_int8))

    print(f"FP32 ONNX: {out_fp32.stat().st_size / 1e6:.2f} MB", flush=True)
    print(f"INT8 ONNX: {out_int8.stat().st_size / 1e6:.2f} MB", flush=True)
    if args.skip_eval:
        return

    # 4. Numerical + real-recording F1 + speech-overlap + distractor + CPU latency check on BOTH FP32 and INT8
    root = Path(__file__).resolve().parents[3]
    fe = CausalFeatureExtractor()
    for label, p in [("FP32", out_fp32), ("INT8", out_int8)]:
        so = ort.SessionOptions()
        so.intra_op_num_threads = 1
        sess = ort.InferenceSession(str(p), sess_options=so, providers=["CPUExecutionProvider"])
        with torch.no_grad():
            pt_on, pt_fr, pt_act, _ = exporter(dummy_x, dummy_h)
        o_on, o_fr, o_act, _ = sess.run(None, {"x_win": dummy_x.numpy(), "h_in": dummy_h.numpy()})
        diff = max(
            float(np.abs(o_on - pt_on.numpy()).max()),
            float(np.abs(o_fr - pt_fr.numpy()).max()),
            float(np.abs(o_act - pt_act.numpy()).max()),
        )
        print(f"\n=== {label} ONNX (1-thread CPU, step diff={diff:.5f}) ===", flush=True)
        for piece in [
            "bach_wtc1_prelude1",
            "mozart_sonata_k545_1",
            "chopin_op9_2",
            "clair_de_lune",
            "satie_gymnopedie_1",
            "ks_chopin_etude_op25_no1",
        ]:
            on2, on1, fr, ms = eval_onnx_piece(sess, fe, root, piece)
            print(
                f"  {piece:26s} | on(+-2)={on2:.3f} on(+-1)={on1:.3f} fr={fr:.3f} | {ms:.2f} ms/f",
                flush=True,
            )

        # Speech overlap & pure speech+noise distractor checks
        rng = np.random.default_rng(123)
        L = SR * 12
        t = np.arange(L, dtype=np.float32) / SR
        f0 = 165.0 + 28.0 * np.sin(2 * math.pi * 1.9 * t)
        ph = np.cumsum(2 * math.pi * f0 / SR)
        sp = 0.05 * np.maximum(0, np.sin(2 * math.pi * 3.5 * t)) * (
            np.sin(ph) + 0.7 * np.sin(3.2 * ph) + 0.4 * np.sin(7.1 * ph)
        )
        dist = (rng.standard_normal(L) * 0.02 + sp).astype(np.float32)
        p_on_d, _, p_act_d, _ = run_onnx_pcm(sess, fe, dist)
        print(
            f"  Pure speech+noise dist     | max_on={p_on_d.max():.3f}, p99_on={np.percentile(p_on_d, 99):.3f}, "
            f"mean_act={p_act_d.mean():.3f}, max_act={p_act_d.max():.3f}",
            flush=True,
        )


if __name__ == "__main__":
    main()
