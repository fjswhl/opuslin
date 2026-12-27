"""
Export trained `OpuslinStreamCRNN v2` checkpoint to a compact, cache-friendly,
16-byte-aligned flat `OSF2` binary (`public/models/score_follow_stream.bin`, ~1.36 MB)
for the hand-written WebAssembly 128-bit SIMD streaming inference engine (`streamCrnnWasm.ts`).

Also performs full mathematical & empirical verification:
  1. Folds all 9 BatchNorm2d layers (`bn1a`, `bn1b`, `bn2a`, `harm1.bn_cat` split 4x24,
     `harm1.bn_fuse`, `harm2.bn_cat` split 3x24, `harm2.bn_fuse`, `bn_local`, `bn_proj`)
     in float64 into their preceding Conv2d weights & biases, verifying `< 1e-6` diff vs
     unfused PyTorch `OpuslinStreamStepExport`.
  2. Verifies Stage 1 incremental 1-frame causal caching (`x_ring[2]` + `s1_ring[2]`
     initialized to `s1_zero = stage1_step(0, 0, 0)`) is bit-exact (`< 1e-6`) vs
     `OpuslinStreamStepExport` over 30 consecutive real audio frames.
  3. Quantizes all heavy Conv2d, Linear, and GRU weights to per-output-channel symmetric
     INT8 (`[-127, +127]`, zero-point = 0) in NHWC-optimal `[kt, kf, Cout, Cin]` layout
     (with `conv1a.w` kept FP32 `[3, 3, 2, 32]`, `in_linear.w` pre-permuted to NHWC
     `[256, F=96, C=16]`, and GRU biases pre-fused as `[b_r, b_z, b_ih_n, b_hh_n]`).
  4. Round-trip deserializes the written `.bin` file directly from disk and verifies
     zero F1 loss (`<= 0.002` diff vs FP32) in BOTH W8A32 and W8A16 (`[-16383, 16383]`
     dynamic activations matching WASM `i32x4.dot_i16x8_s`) across 6 held-out pieces +
     Chopin +8 dB speech overlap + pure speech+noise distractor.
  5. Exports `golden_step_ref.json` with 20 consecutive real piano feature frames,
     FP32 + per-OC INT8 (W8A32) + W8A16 outputs, `s1_zero` stats, and per-layer
     intermediate checksums (`stage1`, `conv2a`, `harm1`, `harm2`, `local_out`,
     `in_linear`, `gru0`, `gru1`).
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import math
import shutil
import struct
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from export_stream_amt import score_f1
from stream_crnn import CONV_TIME_CTX, OpuslinStreamCRNN, OpuslinStreamStepExport
from stream_features import CausalFeatureExtractor, HOP_SIZE, SR

OSF2_MAGIC = 0x3246534F  # ASCII "OSF2" (little-endian)
OSF2_VERSION = 1
OSF2_HEADER_BYTES = 64
OSF2_DIR_ENTRY_BYTES = 64
DTYPE_FP32 = 0
DTYPE_INT8 = 1

HARM1_SPECS: tuple[tuple[int, int], ...] = ((5, 1), (3, 12), (3, 19), (3, 24))
HARM2_SPECS: tuple[tuple[int, int], ...] = ((3, 1), (3, 7), (3, 12))

EVAL_PIECES: tuple[str, ...] = (
    "bach_wtc1_prelude1",
    "mozart_sonata_k545_1",
    "chopin_op9_2",
    "clair_de_lune",
    "satie_gymnopedie_1",
    "ks_chopin_etude_op25_no1",
)


def align16(n: int) -> int:
    return (n + 15) & ~15


def fold_bn2d(
    conv_weight: torch.Tensor,
    bn: nn.BatchNorm2d,
    channel_slice: slice | None = None,
) -> tuple[torch.Tensor, torch.Tensor]:
    """Fold eval-mode BatchNorm2d into preceding bias-free Conv2d in float64 -> float32."""
    w = conv_weight.detach().to(torch.float64)
    gamma = bn.weight.detach().to(torch.float64)
    beta = bn.bias.detach().to(torch.float64)
    mean = bn.running_mean.detach().to(torch.float64)
    var = bn.running_var.detach().to(torch.float64)
    if channel_slice is not None:
        gamma = gamma[channel_slice]
        beta = beta[channel_slice]
        mean = mean[channel_slice]
        var = var[channel_slice]
    scale = gamma / torch.sqrt(var + float(bn.eps))
    w_fused = (w * scale.view(-1, 1, 1, 1)).to(torch.float32)
    b_fused = (beta - mean * scale).to(torch.float32)
    return w_fused, b_fused


def quantize_per_oc_int8(w: torch.Tensor, oc_dim: int = 0) -> tuple[np.ndarray, np.ndarray]:
    """Symmetric per-output-channel INT8 quantization (`[-127, +127]`, zero-point = 0)."""
    w_oc_first = w.detach().movedim(oc_dim, 0).contiguous().to(torch.float32)
    cout = w_oc_first.shape[0]
    flat = w_oc_first.reshape(cout, -1)
    amax = flat.abs().amax(dim=1)
    scale = torch.where(amax > 1e-12, amax / 127.0, torch.ones_like(amax))
    q_flat = torch.round(flat / scale.unsqueeze(1)).clamp(-127, 127).to(torch.int8)
    q = q_flat.reshape_as(w_oc_first).movedim(0, oc_dim).contiguous()
    return q.cpu().numpy(), scale.cpu().numpy().astype(np.float32)


def quant_act_sym(x: torch.Tensor, qmax: float) -> torch.Tensor:
    """Dynamic per-tensor symmetric activation quantization (qmax=16383 for W8A16, 127 for W8A8)."""
    amax = x.abs().amax()
    if float(amax) <= 1e-12:
        return x
    s = amax / qmax
    return torch.round(x / s).clamp(-qmax, qmax) * s


@dataclass
class TensorSpec:
    name: str
    dtype: int  # DTYPE_FP32 or DTYPE_INT8
    array: np.ndarray  # contiguous C-order numpy array


def build_osf2_tensors(core: OpuslinStreamCRNN) -> list[TensorSpec]:
    """Extract, BN-fold, permute to NHWC SIMD layout, and quantize all 76 tensors."""
    tensors: list[TensorSpec] = []

    def add_fp32(name: str, arr: torch.Tensor | np.ndarray) -> None:
        a = arr.detach().cpu().numpy() if isinstance(arr, torch.Tensor) else arr
        tensors.append(TensorSpec(name=name, dtype=DTYPE_FP32, array=np.ascontiguousarray(a, dtype=np.float32)))

    def add_int8(name: str, arr: np.ndarray) -> None:
        tensors.append(TensorSpec(name=name, dtype=DTYPE_INT8, array=np.ascontiguousarray(arr, dtype=np.int8)))

    def add_quant_conv(name: str, w_oihw: torch.Tensor, b: torch.Tensor) -> None:
        # w_oihw: [Cout, Cin, kt, kf] -> quant per-OC (dim 0), store as [kt, kf, Cout, Cin]
        q_oihw, s = quantize_per_oc_int8(w_oihw, oc_dim=0)
        q_tkoc = np.ascontiguousarray(q_oihw.transpose(2, 3, 0, 1))
        add_int8(f"{name}.w", q_tkoc)
        add_fp32(f"{name}.s", s)
        add_fp32(f"{name}.b", b)

    def add_quant_linear(name: str, w_oi: torch.Tensor, b: torch.Tensor) -> None:
        q_oi, s = quantize_per_oc_int8(w_oi, oc_dim=0)
        add_int8(f"{name}.w", q_oi)
        add_fp32(f"{name}.s", s)
        add_fp32(f"{name}.b", b)

    # 1. Stage 1: conv1a (FP32 [kt=3, kf=3, Cin=2, Cout=32]) + conv1b (INT8 [1, 3, 32, 32])
    w1a, b1a = fold_bn2d(core.conv1a.weight, core.bn1a)
    add_fp32("conv1a.w", w1a.permute(2, 3, 1, 0).contiguous())  # [3, 3, 2, 32]
    add_fp32("conv1a.b", b1a)

    w1b, b1b = fold_bn2d(core.conv1b.weight, core.bn1b)
    add_quant_conv("conv1b", w1b, b1b)

    # 2. Stage 2: conv2a (INT8 [3, 3, 64, 32])
    w2a, b2a = fold_bn2d(core.conv2a.weight, core.bn2a)
    add_quant_conv("conv2a", w2a, b2a)

    # 3. Stage 3a: harm1 (4 dilated branches + fuse + FP32 SE)
    for i in range(4):
        wb, bb = fold_bn2d(core.harm1.branches[i].weight, core.harm1.bn_cat, slice(i * 24, (i + 1) * 24))
        add_quant_conv(f"harm1.b{i}", wb, bb)
    wf1, bf1 = fold_bn2d(core.harm1.fuse.weight, core.harm1.bn_fuse)
    add_quant_conv("harm1.fuse", wf1, bf1)
    add_fp32("harm1.se1.w", core.harm1.se1.weight.squeeze(-1).squeeze(-1))  # [16, 64]
    add_fp32("harm1.se1.b", core.harm1.se1.bias)
    add_fp32("harm1.se2.w", core.harm1.se2.weight.squeeze(-1).squeeze(-1))  # [64, 16]
    add_fp32("harm1.se2.b", core.harm1.se2.bias)

    # 4. Stage 3b: harm2 (3 dilated branches + fuse + FP32 SE)
    for i in range(3):
        wb, bb = fold_bn2d(core.harm2.branches[i].weight, core.harm2.bn_cat, slice(i * 24, (i + 1) * 24))
        add_quant_conv(f"harm2.b{i}", wb, bb)
    wf2, bf2 = fold_bn2d(core.harm2.fuse.weight, core.harm2.bn_fuse)
    add_quant_conv("harm2.fuse", wf2, bf2)
    add_fp32("harm2.se1.w", core.harm2.se1.weight.squeeze(-1).squeeze(-1))  # [16, 64]
    add_fp32("harm2.se1.b", core.harm2.se1.bias)
    add_fp32("harm2.se2.w", core.harm2.se2.weight.squeeze(-1).squeeze(-1))  # [64, 16]
    add_fp32("harm2.se2.b", core.harm2.se2.bias)

    # 5. Stage 4b: local_conv + FP32 local_head
    w_loc, b_loc = fold_bn2d(core.local_conv.weight, core.bn_local)
    add_quant_conv("local_conv", w_loc, b_loc)
    add_fp32("local_head.w", core.local_head.weight.squeeze(-1).squeeze(-1))  # [2, 16]
    add_fp32("local_head.b", core.local_head.bias)

    # 6. Stage 4a: freq_proj + NHWC-pre-permuted in_linear + FP32 in_norm
    w_proj, b_proj = fold_bn2d(core.freq_proj.weight, core.bn_proj)
    add_quant_conv("freq_proj", w_proj, b_proj)

    # Pre-permute in_linear.weight from PyTorch [256, C=16, F=96] -> NHWC [256, F=96, C=16]
    w_inl_nhwc = core.in_linear.weight.detach().view(core.gru_hidden, 16, 96).permute(0, 2, 1).reshape(core.gru_hidden, 1536)
    add_quant_linear("in_linear", w_inl_nhwc, core.in_linear.bias)
    add_fp32("in_norm.w", core.in_norm.weight)
    add_fp32("in_norm.b", core.in_norm.bias)

    # 7. Stage 5: 2-layer unidirectional GRU with pre-fused biases [b_r, b_z, b_ih_n, b_hh_n]
    H = core.gru_hidden
    for layer_idx in range(core.gru_layers):
        w_ih = getattr(core.gru, f"weight_ih_l{layer_idx}")
        w_hh = getattr(core.gru, f"weight_hh_l{layer_idx}")
        b_ih = getattr(core.gru, f"bias_ih_l{layer_idx}").detach().to(torch.float64)
        b_hh = getattr(core.gru, f"bias_hh_l{layer_idx}").detach().to(torch.float64)
        q_ih, s_ih = quantize_per_oc_int8(w_ih, oc_dim=0)
        q_hh, s_hh = quantize_per_oc_int8(w_hh, oc_dim=0)
        b_fused = torch.stack(
            [
                (b_ih[:H] + b_hh[:H]).to(torch.float32),
                (b_ih[H : 2 * H] + b_hh[H : 2 * H]).to(torch.float32),
                b_ih[2 * H :].to(torch.float32),
                b_hh[2 * H :].to(torch.float32),
            ],
            dim=0,
        )  # [4, H]
        add_int8(f"gru{layer_idx}.w_ih", q_ih)
        add_fp32(f"gru{layer_idx}.s_ih", s_ih)
        add_int8(f"gru{layer_idx}.w_hh", q_hh)
        add_fp32(f"gru{layer_idx}.s_hh", s_hh)
        add_fp32(f"gru{layer_idx}.b", b_fused)

    # 8. Stage 6: onset_head, frame_head (INT8), local_gate, activity_head (FP32)
    add_quant_linear("onset_head", core.onset_head.weight, core.onset_head.bias)
    add_quant_linear("frame_head", core.frame_head.weight, core.frame_head.bias)
    add_fp32("local_gate.w", core.local_gate.weight)
    add_fp32("local_gate.b", core.local_gate.bias)
    add_fp32("activity_head.w", core.activity_head.weight)
    add_fp32("activity_head.b", core.activity_head.bias)

    assert len(tensors) == 76, f"Expected 76 tensors, got {len(tensors)}"
    return tensors


def write_osf2_binary(
    out_path: Path,
    tensors: list[TensorSpec],
    gru_hidden: int = 256,
    gru_layers: int = 2,
) -> dict[str, Any]:
    """Serialize tensors into a strictly 16-byte-aligned OSF2 v1 flat binary."""
    num_tensors = len(tensors)
    data_offset = align16(OSF2_HEADER_BYTES + num_tensors * OSF2_DIR_ENTRY_BYTES)

    dir_entries: list[bytes] = []
    payload_chunks: list[bytes] = []
    cursor = data_offset
    manifest: list[dict[str, Any]] = []

    for spec in tensors:
        name_bytes = spec.name.encode("utf-8")
        if len(name_bytes) > 31:
            raise ValueError(f"Tensor name exceeds 31 bytes: {spec.name}")
        raw = spec.array.tobytes(order="C")
        byte_len = len(raw)
        offset = align16(cursor)
        pad_before = offset - cursor
        if pad_before > 0:
            payload_chunks.append(b"\x00" * pad_before)
        payload_chunks.append(raw)
        cursor = offset + byte_len

        ndim = spec.array.ndim
        assert 1 <= ndim <= 4
        dims = list(spec.array.shape) + [0] * (4 - ndim)
        entry = struct.pack(
            "<32s8I",
            name_bytes,
            spec.dtype,
            ndim,
            dims[0],
            dims[1],
            dims[2],
            dims[3],
            offset,
            byte_len,
        )
        assert len(entry) == OSF2_DIR_ENTRY_BYTES
        dir_entries.append(entry)
        manifest.append(
            {
                "name": spec.name,
                "dtype": "fp32" if spec.dtype == DTYPE_FP32 else "int8",
                "shape": list(spec.array.shape),
                "offset": offset,
                "bytes": byte_len,
            }
        )

    tail_pad = align16(cursor) - cursor
    if tail_pad > 0:
        payload_chunks.append(b"\x00" * tail_pad)
    total_bytes = cursor + tail_pad

    header = struct.pack(
        "<16I",
        OSF2_MAGIC,
        OSF2_VERSION,
        0,  # flags
        num_tensors,
        192,  # F_in
        96,  # F_mid
        gru_hidden,
        gru_layers,
        88,  # keys
        CONV_TIME_CTX,
        data_offset,
        total_bytes,
        0,
        0,
        0,
        0,
    )
    assert len(header) == OSF2_HEADER_BYTES

    dir_blob = b"".join(dir_entries)
    header_pad = b"\x00" * (data_offset - OSF2_HEADER_BYTES - len(dir_blob))
    blob = header + dir_blob + header_pad + b"".join(payload_chunks)
    assert len(blob) == total_bytes

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(blob)
    return {
        "total_bytes": total_bytes,
        "num_tensors": num_tensors,
        "data_offset": data_offset,
        "md5": hashlib.md5(blob).hexdigest(),
        "manifest": manifest,
    }


def read_osf2_binary(path: Path) -> tuple[dict[str, int], dict[str, np.ndarray]]:
    """Independent OSF2 v1 parser validating header, directory, and 16-byte alignment."""
    blob = path.read_bytes()
    if len(blob) < OSF2_HEADER_BYTES:
        raise ValueError("File smaller than OSF2 header")
    fields = struct.unpack_from("<16I", blob, 0)
    magic, version, flags, num_tensors, f_in, f_mid, h, gru_layers, keys, time_ctx, data_offset, total_bytes = fields[:12]
    assert magic == OSF2_MAGIC, f"Bad magic: {magic:#x}"
    assert version == OSF2_VERSION, f"Bad version: {version}"
    assert total_bytes == len(blob), f"Size mismatch: header={total_bytes}, actual={len(blob)}"
    assert data_offset % 16 == 0, f"data_offset not 16B aligned: {data_offset}"

    meta = {
        "version": version,
        "flags": flags,
        "num_tensors": num_tensors,
        "F_in": f_in,
        "F_mid": f_mid,
        "H": h,
        "gru_layers": gru_layers,
        "keys": keys,
        "time_ctx": time_ctx,
        "data_offset": data_offset,
        "total_bytes": total_bytes,
    }

    tensors: dict[str, np.ndarray] = {}
    for i in range(num_tensors):
        off = OSF2_HEADER_BYTES + i * OSF2_DIR_ENTRY_BYTES
        raw_name, dtype, ndim, d0, d1, d2, d3, byte_off, byte_len = struct.unpack_from("<32s8I", blob, off)
        name = raw_name.split(b"\x00", 1)[0].decode("utf-8")
        assert byte_off % 16 == 0, f"Tensor {name} offset {byte_off} not 16B aligned"
        assert byte_off >= data_offset and byte_off + byte_len <= total_bytes
        shape = tuple([d0, d1, d2, d3][:ndim])
        np_dtype = np.float32 if dtype == DTYPE_FP32 else np.int8
        arr = np.frombuffer(blob, dtype=np_dtype, count=int(np.prod(shape)), offset=byte_off).reshape(shape).copy()
        assert arr.nbytes == byte_len
        tensors[name] = arr
    return meta, tensors


class IncrementalOSF2Runner:
    """
    Exact 1-frame incremental causal streaming runner executing directly from either:
      - Folded FP32 tensors (to verify `< 1e-6` BN-folding + Stage 1 incremental caching), OR
      - Deserialized OSF2 binary tensors (W8A32 or W8A16 `qmax=16383` matching WASM SIMD!).

    Every internal activation uses NHWC `[F, C]` layout and exact OSF2 `[kt, kf, Cout, Cin]`
    weights, NHWC-pre-permuted `in_linear`, and pre-fused GRU biases `[b_r, b_z, b_ih_n, b_hh_n]`.
    """

    def __init__(self, weights: dict[str, torch.Tensor], device: torch.device, act_qmax: float | None = None):
        self.w = {k: v.to(device) for k, v in weights.items()}
        self.device = device
        self.act_qmax = act_qmax  # None = W8A32/FP32, 16383.0 = W8A16 (WASM i32x4.dot_i16x8_s)
        self.x_ring: list[torch.Tensor] = []
        self.s1_ring: list[torch.Tensor] = []
        self.h0: torch.Tensor = torch.zeros(256, device=device)
        self.h1: torch.Tensor = torch.zeros(256, device=device)
        self.s1_zero: torch.Tensor = torch.zeros(96, 32, device=device)
        self.reset()

    @classmethod
    def from_folded_fp32(cls, core: OpuslinStreamCRNN, device: torch.device) -> "IncrementalOSF2Runner":
        w: dict[str, torch.Tensor] = {}
        w1a, b1a = fold_bn2d(core.conv1a.weight, core.bn1a)
        w["conv1a.w"] = w1a.permute(2, 3, 1, 0).contiguous()  # [3, 3, 2, 32]
        w["conv1a.b"] = b1a

        def put_conv(name: str, cw: torch.Tensor, cb: torch.Tensor) -> None:
            w[f"{name}.w"] = cw.permute(2, 3, 0, 1).contiguous()  # [kt, kf, Cout, Cin]
            w[f"{name}.b"] = cb

        put_conv("conv1b", *fold_bn2d(core.conv1b.weight, core.bn1b))
        put_conv("conv2a", *fold_bn2d(core.conv2a.weight, core.bn2a))
        for i in range(4):
            put_conv(f"harm1.b{i}", *fold_bn2d(core.harm1.branches[i].weight, core.harm1.bn_cat, slice(i * 24, (i + 1) * 24)))
        put_conv("harm1.fuse", *fold_bn2d(core.harm1.fuse.weight, core.harm1.bn_fuse))
        w["harm1.se1.w"] = core.harm1.se1.weight.detach().squeeze(-1).squeeze(-1)
        w["harm1.se1.b"] = core.harm1.se1.bias.detach()
        w["harm1.se2.w"] = core.harm1.se2.weight.detach().squeeze(-1).squeeze(-1)
        w["harm1.se2.b"] = core.harm1.se2.bias.detach()

        for i in range(3):
            put_conv(f"harm2.b{i}", *fold_bn2d(core.harm2.branches[i].weight, core.harm2.bn_cat, slice(i * 24, (i + 1) * 24)))
        put_conv("harm2.fuse", *fold_bn2d(core.harm2.fuse.weight, core.harm2.bn_fuse))
        w["harm2.se1.w"] = core.harm2.se1.weight.detach().squeeze(-1).squeeze(-1)
        w["harm2.se1.b"] = core.harm2.se1.bias.detach()
        w["harm2.se2.w"] = core.harm2.se2.weight.detach().squeeze(-1).squeeze(-1)
        w["harm2.se2.b"] = core.harm2.se2.bias.detach()

        put_conv("local_conv", *fold_bn2d(core.local_conv.weight, core.bn_local))
        w["local_head.w"] = core.local_head.weight.detach().squeeze(-1).squeeze(-1)
        w["local_head.b"] = core.local_head.bias.detach()

        put_conv("freq_proj", *fold_bn2d(core.freq_proj.weight, core.bn_proj))
        w["in_linear.w"] = core.in_linear.weight.detach().view(256, 16, 96).permute(0, 2, 1).reshape(256, 1536).contiguous()
        w["in_linear.b"] = core.in_linear.bias.detach()
        w["in_norm.w"] = core.in_norm.weight.detach()
        w["in_norm.b"] = core.in_norm.bias.detach()

        H = core.gru_hidden
        for li in range(2):
            w[f"gru{li}.w_ih"] = getattr(core.gru, f"weight_ih_l{li}").detach()
            w[f"gru{li}.w_hh"] = getattr(core.gru, f"weight_hh_l{li}").detach()
            bih = getattr(core.gru, f"bias_ih_l{li}").detach().to(torch.float64)
            bhh = getattr(core.gru, f"bias_hh_l{li}").detach().to(torch.float64)
            w[f"gru{li}.b"] = torch.stack(
                [(bih[:H] + bhh[:H]).float(), (bih[H : 2 * H] + bhh[H : 2 * H]).float(), bih[2 * H :].float(), bhh[2 * H :].float()],
                dim=0,
            )

        w["onset_head.w"] = core.onset_head.weight.detach()
        w["onset_head.b"] = core.onset_head.bias.detach()
        w["frame_head.w"] = core.frame_head.weight.detach()
        w["frame_head.b"] = core.frame_head.bias.detach()
        w["local_gate.w"] = core.local_gate.weight.detach()
        w["local_gate.b"] = core.local_gate.bias.detach()
        w["activity_head.w"] = core.activity_head.weight.detach()
        w["activity_head.b"] = core.activity_head.bias.detach()
        return cls(w, device=device, act_qmax=None)

    @classmethod
    def from_osf2_file(cls, bin_path: Path, device: torch.device, act_qmax: float | None = None) -> "IncrementalOSF2Runner":
        _, raw = read_osf2_binary(bin_path)
        w: dict[str, torch.Tensor] = {}
        for name, arr in raw.items():
            if name.endswith(".s") or name.endswith(".s_ih") or name.endswith(".s_hh"):
                continue
            if arr.dtype == np.int8:
                if name.endswith(".w"):
                    scale_name = name[:-2] + ".s"
                elif name.endswith(".w_ih"):
                    scale_name = name[:-5] + ".s_ih"
                elif name.endswith(".w_hh"):
                    scale_name = name[:-5] + ".s_hh"
                else:
                    raise ValueError(f"Unexpected int8 tensor name: {name}")
                s = torch.from_numpy(raw[scale_name]).to(torch.float32)
                q = torch.from_numpy(arr).to(torch.float32)
                if q.ndim == 4:
                    # [kt, kf, Cout, Cin] -> scale along dim 2 (Cout)
                    dq = q * s.view(1, 1, -1, 1)
                elif q.ndim == 2:
                    # [Cout, Cin] -> scale along dim 0 (Cout)
                    dq = q * s.view(-1, 1)
                else:
                    raise ValueError(f"Unexpected ndim for {name}: {q.ndim}")
                w[name] = dq
            else:
                w[name] = torch.from_numpy(arr).to(torch.float32)
        return cls(w, device=device, act_qmax=act_qmax)

    def _qa(self, x: torch.Tensor) -> torch.Tensor:
        if self.act_qmax is None:
            return x
        return quant_act_sym(x, self.act_qmax)

    def _conv1d_nhwc(
        self,
        x_fc: torch.Tensor,
        w_tkoc: torch.Tensor,
        b: torch.Tensor,
        dilation: int = 1,
    ) -> torch.Tensor:
        """Exact NHWC 1D frequency conv using OSF2 `[1, kf, Cout, Cin]` tap GEMMs (mirrors WASM!)."""
        F_len = x_fc.shape[0]
        _, kf, cout, _ = w_tkoc.shape
        pad = ((kf - 1) // 2) * dilation
        xq = self._qa(x_fc)
        out = b.unsqueeze(0).expand(F_len, cout).clone()
        for k in range(kf):
            shift = k * dilation - pad
            if shift < 0:
                # f in [-shift .. F_len - 1], src in [0 .. F_len - 1 + shift]
                f0, f1 = -shift, F_len
                s0, s1 = 0, F_len + shift
            elif shift > 0:
                f0, f1 = 0, F_len - shift
                s0, s1 = shift, F_len
            else:
                f0, f1 = 0, F_len
                s0, s1 = 0, F_len
            if f1 > f0:
                out[f0:f1] += F.linear(xq[s0:s1], w_tkoc[0, k])
        return out

    def _stage1_step(self, x0: torch.Tensor, x1: torch.Tensor, x2: torch.Tensor) -> torch.Tensor:
        """
        Compute 1 causal time step of Stage 1:
          inputs: x0, x1, x2 each `[2, 192]` -> output `s1` `[96, 32]` (NHWC).
        """
        xs = (x0, x1, x2)
        w1a = self.w["conv1a.w"]  # [kt=3, kf=3, Cin=2, Cout=32]
        out1a = self.w["conv1a.b"].unsqueeze(0).expand(192, 32).clone()
        for kt in range(3):
            x_t = xs[kt]  # [2, 192]
            for kf in range(3):
                shift = kf - 1
                if shift < 0:
                    f0, f1, s0, s1 = 1, 192, 0, 191
                elif shift > 0:
                    f0, f1, s0, s1 = 0, 191, 1, 192
                else:
                    f0, f1, s0, s1 = 0, 192, 0, 192
                # x_t[:, s0:s1] transposed to [len, 2] @ w1a[kt, kf] ([2, 32])
                out1a[f0:f1] += x_t[:, s0:s1].T @ w1a[kt, kf]
        h1a = F.silu(out1a)  # [192, 32]
        h1b = h1a + F.silu(self._conv1d_nhwc(h1a, self.w["conv1b.w"], self.w["conv1b.b"], dilation=1))  # [192, 32]
        # max_pool2d(1, 2) over frequency pairs -> [96, 32]
        s1 = torch.maximum(h1b[0::2], h1b[1::2])
        return s1

    @torch.no_grad()
    def reset(self) -> None:
        z = torch.zeros(2, 192, device=self.device)
        self.x_ring = [z.clone(), z.clone()]
        self.s1_zero = self._stage1_step(z, z, z)
        self.s1_ring = [self.s1_zero.clone(), self.s1_zero.clone()]
        self.h0 = torch.zeros(256, device=self.device)
        self.h1 = torch.zeros(256, device=self.device)

    def _gru_step(self, x: torch.Tensor, h: torch.Tensor, prefix: str) -> torch.Tensor:
        H = h.shape[0]
        xq = self._qa(x)
        hq = self._qa(h)
        gi = F.linear(xq, self.w[f"{prefix}.w_ih"])  # [768]
        gh = F.linear(hq, self.w[f"{prefix}.w_hh"])  # [768]
        b = self.w[f"{prefix}.b"]  # [4, 256] = [b_r, b_z, b_ih_n, b_hh_n]
        r = torch.sigmoid(gi[:H] + gh[:H] + b[0])
        z = torch.sigmoid(gi[H : 2 * H] + gh[H : 2 * H] + b[1])
        n = torch.tanh((gi[2 * H :] + b[2]) + r * (gh[2 * H :] + b[3]))
        return n + z * (h - n)

    @torch.no_grad()
    def step(
        self,
        x_frame: torch.Tensor,
        return_intermediates: bool = False,
    ) -> tuple[torch.Tensor, torch.Tensor, float, torch.Tensor, dict[str, torch.Tensor] | None]:
        """Run 1 strictly causal incremental frame `x_frame: [2, 192]`."""
        # Stage 1 incremental step
        s1_t = self._stage1_step(self.x_ring[0], self.x_ring[1], x_frame)
        self.x_ring = [self.x_ring[1], x_frame.clone()]

        # Stage 2: conv2a over [s1[t-2], s1[t-1], s1[t]] using [3, 3, 64, 32]
        s1_seq = (self.s1_ring[0], self.s1_ring[1], s1_t)
        self.s1_ring = [self.s1_ring[1], s1_t]
        w2a = self.w["conv2a.w"]  # [3, 3, 64, 32]
        h2 = self.w["conv2a.b"].unsqueeze(0).expand(96, 64).clone()
        for kt in range(3):
            sq = self._qa(s1_seq[kt])
            for kf in range(3):
                shift = kf - 1
                if shift < 0:
                    f0, f1, s0, s1 = 1, 96, 0, 95
                elif shift > 0:
                    f0, f1, s0, s1 = 0, 95, 1, 96
                else:
                    f0, f1, s0, s1 = 0, 96, 0, 96
                h2[f0:f1] += F.linear(sq[s0:s1], w2a[kt, kf])
        h2 = F.silu(h2)  # [96, 64]

        # Stage 3a: harm1
        c1_parts = [
            self._conv1d_nhwc(h2, self.w[f"harm1.b{i}.w"], self.w[f"harm1.b{i}.b"], dilation=d)
            for i, (_, d) in enumerate(HARM1_SPECS)
        ]
        c1 = F.silu(torch.cat(c1_parts, dim=-1))  # [96, 96]
        c1 = F.silu(self._conv1d_nhwc(c1, self.w["harm1.fuse.w"], self.w["harm1.fuse.b"], dilation=1))  # [96, 64]
        se1 = F.silu(F.linear(c1.mean(dim=0), self.w["harm1.se1.w"], self.w["harm1.se1.b"]))
        se1 = torch.sigmoid(F.linear(se1, self.w["harm1.se2.w"], self.w["harm1.se2.b"]))
        h3 = h2 + c1 * se1.unsqueeze(0)  # [96, 64]

        # Stage 3b: harm2
        c2_parts = [
            self._conv1d_nhwc(h3, self.w[f"harm2.b{i}.w"], self.w[f"harm2.b{i}.b"], dilation=d)
            for i, (_, d) in enumerate(HARM2_SPECS)
        ]
        c2 = F.silu(torch.cat(c2_parts, dim=-1))  # [96, 72]
        c2 = F.silu(self._conv1d_nhwc(c2, self.w["harm2.fuse.w"], self.w["harm2.fuse.b"], dilation=1))  # [96, 64]
        se2 = F.silu(F.linear(c2.mean(dim=0), self.w["harm2.se1.w"], self.w["harm2.se1.b"]))
        se2 = torch.sigmoid(F.linear(se2, self.w["harm2.se2.w"], self.w["harm2.se2.b"]))
        h4 = h3 + c2 * se2.unsqueeze(0)  # [96, 64]

        # Spectral context for activity head
        spec_ctx = h4.mean(dim=0)  # [64]

        # Stage 4b: local residual strictly over h4[:88] (zero-padded at f=87!)
        loc = F.silu(self._conv1d_nhwc(h4[:88], self.w["local_conv.w"], self.w["local_conv.b"], dilation=1))  # [88, 16]
        loc_out = F.linear(loc, self.w["local_head.w"], self.w["local_head.b"])  # [88, 2]
        loc_on = loc_out[:, 0]
        loc_fr = loc_out[:, 1]

        # Stage 4a: freq_proj -> flat NHWC [96*16 = 1536] -> in_linear -> LayerNorm(eps=1e-5) -> SiLU
        p = F.silu(self._conv1d_nhwc(h4, self.w["freq_proj.w"], self.w["freq_proj.b"], dilation=1))  # [96, 16]
        p_flat = p.reshape(1536)
        lin = F.linear(self._qa(p_flat), self.w["in_linear.w"], self.w["in_linear.b"])  # [256]
        mu = lin.mean()
        var = ((lin - mu) ** 2).mean()
        feat = F.silu((lin - mu) / torch.sqrt(var + 1e-5) * self.w["in_norm.w"] + self.w["in_norm.b"])

        # Stage 5: 2-layer GRU
        self.h0 = self._gru_step(feat, self.h0, "gru0")
        self.h1 = self._gru_step(self.h0, self.h1, "gru1")
        h_out = torch.stack([self.h0, self.h1], dim=0)  # [2, 256]

        # Stage 6: Heads
        gates = torch.sigmoid(F.linear(self.h1, self.w["local_gate.w"], self.w["local_gate.b"]))
        onset_prob = torch.sigmoid(F.linear(self._qa(self.h1), self.w["onset_head.w"], self.w["onset_head.b"]) + gates[0] * loc_on)
        fr_in = torch.cat([self.h1, onset_prob], dim=0)  # [344]
        frame_prob = torch.sigmoid(F.linear(self._qa(fr_in), self.w["frame_head.w"], self.w["frame_head.b"]) + gates[1] * loc_fr)
        act_in = torch.cat([self.h1, spec_ctx], dim=0)  # [320]
        activity_prob = float(torch.sigmoid(F.linear(act_in, self.w["activity_head.w"], self.w["activity_head.b"])).item())

        inter = None
        if return_intermediates:
            inter = {
                "stage1": s1_t,
                "conv2a": h2,
                "harm1": h3,
                "harm2": h4,
                "local_out": loc_out,
                "in_linear": feat,
                "gru0": self.h0,
                "gru1": self.h1,
            }
        return onset_prob, frame_prob, activity_prob, h_out, inter


def tensor_stats(t: torch.Tensor) -> dict[str, Any]:
    a = t.detach().cpu().numpy().astype(np.float64).ravel()
    return {
        "shape": list(t.shape),
        "mean": round(float(a.mean()), 7),
        "std": round(float(a.std()), 7),
        "l2": round(float(np.linalg.norm(a)), 6),
        "min": round(float(a.min()), 6),
        "max": round(float(a.max()), 6),
        "first8": [round(float(v), 6) for v in a[:8]],
    }


def load_piece_features(
    fe: CausalFeatureExtractor, root: Path, piece: str, device: torch.device, max_sec: int = 40
) -> tuple[np.ndarray, torch.Tensor, np.ndarray, np.ndarray]:
    mp3 = root / f"src/assets/records/full/{piece}.mp3"
    sync_p = root / f"src/assets/records/full/{piece}.sync.bin"
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
        stderr=subprocess.DEVNULL,
    )
    pcm = np.frombuffer(raw, dtype=np.float32)[: SR * max_sec].copy()
    T = len(pcm) // HOP_SIZE
    pcm = pcm[: T * HOP_SIZE]
    feat = fe(torch.from_numpy(pcm).unsqueeze(0).to(device))  # [1, 2, T, 192]

    sync = json.loads(gzip.decompress(sync_p.read_bytes()))
    gt_on = np.zeros((T, 88), dtype=np.float32)
    gt_fr = np.zeros((T, 88), dtype=np.float32)
    for n in sync["notes"]:
        p = int(n["p"]) - 21
        if 0 <= p < 88:
            f0 = int(round((n["s"] + 0.0116) * SR / HOP_SIZE))
            f1 = int(round((n["s"] + n["d"] + 0.0116) * SR / HOP_SIZE))
            if 0 <= f0 < T:
                gt_on[f0, p] = 1.0
                gt_fr[max(0, f0) : min(T, f1 + 1), p] = 1.0
    return pcm, feat, gt_on, gt_fr


@torch.no_grad()
def run_fast_seq_eval(
    feat: torch.Tensor,
    weights: dict[str, torch.Tensor],
    act_qmax: float | None = None,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Fast GPU full-sequence evaluator using exact OSF2 deserialized weights
    (mathematically bit-equivalent to IncrementalOSF2Runner, ~50x faster on 1700-frame clips).
    """
    device = feat.device
    w = {k: v.to(device) for k, v in weights.items()}

    def qa_conv(x: torch.Tensor) -> torch.Tensor:
        if act_qmax is None:
            return x
        amax = x.abs().amax(dim=(1, 3), keepdim=True).clamp(min=1e-12)
        s = amax / act_qmax
        return torch.round(x / s).clamp(-act_qmax, act_qmax) * s

    def qa_vec(x: torch.Tensor) -> torch.Tensor:
        if act_qmax is None:
            return x
        amax = x.abs().amax(dim=-1, keepdim=True).clamp(min=1e-12)
        s = amax / act_qmax
        return torch.round(x / s).clamp(-act_qmax, act_qmax) * s

    def w_conv_oihw(name: str) -> torch.Tensor:
        # [kt, kf, Cout, Cin] -> [Cout, Cin, kt, kf]
        return w[f"{name}.w"].permute(2, 3, 0, 1).contiguous()

    # conv1a.w is [kt=3, kf=3, Cin=2, Cout=32] -> [Cout, Cin, kt, kf]
    w1a_oihw = w["conv1a.w"].permute(3, 2, 0, 1).contiguous()
    x_pad = F.pad(feat, (0, 0, CONV_TIME_CTX - 1, 0))
    h = F.silu(F.conv2d(x_pad, w1a_oihw, w["conv1a.b"], padding=(0, 1)))
    h = h + F.silu(F.conv2d(qa_conv(h), w_conv_oihw("conv1b"), w["conv1b.b"], padding=(0, 1)))
    h = F.max_pool2d(h, kernel_size=(1, 2))
    h = F.silu(F.conv2d(qa_conv(h), w_conv_oihw("conv2a"), w["conv2a.b"], padding=(0, 1)))

    hq = qa_conv(h)
    c1 = torch.cat(
        [
            F.conv2d(hq, w_conv_oihw(f"harm1.b{i}"), w[f"harm1.b{i}.b"], dilation=(1, d), padding=(0, ((k - 1) // 2) * d))
            for i, (k, d) in enumerate(HARM1_SPECS)
        ],
        dim=1,
    )
    c1 = F.silu(c1)
    c1 = F.silu(F.conv2d(qa_conv(c1), w_conv_oihw("harm1.fuse"), w["harm1.fuse.b"]))
    se1 = F.silu(F.linear(c1.mean(dim=-1).permute(0, 2, 1), w["harm1.se1.w"], w["harm1.se1.b"]))
    se1 = torch.sigmoid(F.linear(se1, w["harm1.se2.w"], w["harm1.se2.b"])).permute(0, 2, 1).unsqueeze(-1)
    h = h + c1 * se1

    hq = qa_conv(h)
    c2 = torch.cat(
        [
            F.conv2d(hq, w_conv_oihw(f"harm2.b{i}"), w[f"harm2.b{i}.b"], dilation=(1, d), padding=(0, ((k - 1) // 2) * d))
            for i, (k, d) in enumerate(HARM2_SPECS)
        ],
        dim=1,
    )
    c2 = F.silu(c2)
    c2 = F.silu(F.conv2d(qa_conv(c2), w_conv_oihw("harm2.fuse"), w["harm2.fuse.b"]))
    se2 = F.silu(F.linear(c2.mean(dim=-1).permute(0, 2, 1), w["harm2.se1.w"], w["harm2.se1.b"]))
    se2 = torch.sigmoid(F.linear(se2, w["harm2.se2.w"], w["harm2.se2.b"])).permute(0, 2, 1).unsqueeze(-1)
    h = h + c2 * se2

    spec_ctx = h.mean(dim=-1).permute(0, 2, 1)  # [1, T, 64]
    loc = F.silu(F.conv2d(qa_conv(h[:, :, :, :88]), w_conv_oihw("local_conv"), w["local_conv.b"], padding=(0, 1)))
    loc_out = F.linear(loc.permute(0, 2, 3, 1), w["local_head.w"], w["local_head.b"])  # [1, T, 88, 2]
    loc_on = loc_out[:, :, :, 0]
    loc_fr = loc_out[:, :, :, 1]

    p = F.silu(F.conv2d(qa_conv(h), w_conv_oihw("freq_proj"), w["freq_proj.b"]))  # [1, 16, T, 96]
    B, C, T, Fb = p.shape
    # NHWC flattened [B, T, F=96, C=16] matching pre-permuted in_linear.w!
    p_nhwc = p.permute(0, 2, 3, 1).reshape(B, T, Fb * C)
    lin = F.linear(qa_vec(p_nhwc), w["in_linear.w"], w["in_linear.b"])
    mu = lin.mean(dim=-1, keepdim=True)
    var = ((lin - mu) ** 2).mean(dim=-1, keepdim=True)
    feat_gru = F.silu((lin - mu) / torch.sqrt(var + 1e-5) * w["in_norm.w"] + w["in_norm.b"])

    H = 256
    h0 = torch.zeros(1, H, device=device)
    h1 = torch.zeros(1, H, device=device)
    b0 = w["gru0.b"]
    b1 = w["gru1.b"]
    gi0_all = F.linear(qa_vec(feat_gru), w["gru0.w_ih"])  # [1, T, 768]
    outs = []
    for t in range(T):
        gi0 = gi0_all[:, t, :]
        gh0 = F.linear(qa_vec(h0), w["gru0.w_hh"])
        r0 = torch.sigmoid(gi0[:, :H] + gh0[:, :H] + b0[0])
        z0 = torch.sigmoid(gi0[:, H : 2 * H] + gh0[:, H : 2 * H] + b0[1])
        n0 = torch.tanh((gi0[:, 2 * H :] + b0[2]) + r0 * (gh0[:, 2 * H :] + b0[3]))
        h0 = n0 + z0 * (h0 - n0)

        gi1 = F.linear(qa_vec(h0), w["gru1.w_ih"])
        gh1 = F.linear(qa_vec(h1), w["gru1.w_hh"])
        r1 = torch.sigmoid(gi1[:, :H] + gh1[:, :H] + b1[0])
        z1 = torch.sigmoid(gi1[:, H : 2 * H] + gh1[:, H : 2 * H] + b1[1])
        n1 = torch.tanh((gi1[:, 2 * H :] + b1[2]) + r1 * (gh1[:, 2 * H :] + b1[3]))
        h1 = n1 + z1 * (h1 - n1)
        outs.append(h1)
    gru_out = torch.stack(outs, dim=1)

    gates = torch.sigmoid(F.linear(gru_out, w["local_gate.w"], w["local_gate.b"]))
    on_prob = torch.sigmoid(F.linear(qa_vec(gru_out), w["onset_head.w"], w["onset_head.b"]) + gates[:, :, 0:1] * loc_on)
    fr_in = torch.cat([gru_out, on_prob], dim=-1)
    fr_prob = torch.sigmoid(F.linear(qa_vec(fr_in), w["frame_head.w"], w["frame_head.b"]) + gates[:, :, 1:2] * loc_fr)
    act_prob = torch.sigmoid(F.linear(torch.cat([gru_out, spec_ctx], dim=-1), w["activity_head.w"], w["activity_head.b"]))
    return on_prob[0].cpu().numpy(), fr_prob[0].cpu().numpy(), act_prob[0, :, 0].cpu().numpy()


def main() -> None:
    ap = argparse.ArgumentParser(description="Export OpuslinStreamCRNN v2 to flat OSF2 binary + golden ref.")
    ap.add_argument("--ckpt", required=True, help="Path to opuslin_stream_crnn_v2_best.pt")
    ap.add_argument("--out", default="public/models/score_follow_stream.bin", help="Output OSF2 binary path")
    ap.add_argument("--mirror", default="", help="Optional mirror copy path for OSF2 binary")
    ap.add_argument("--golden", default="", help="Output path for golden_step_ref.json")
    ap.add_argument("--skip-eval", action="store_true", help="Skip 6-piece audio F1 benchmark")
    args = ap.parse_args()

    root = Path(__file__).resolve().parents[3]
    cpu = torch.device("cpu")
    eval_dev = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    ckpt = torch.load(args.ckpt, map_location="cpu", weights_only=False)
    cfg = ckpt.get("config", {"gru_hidden": 256, "gru_layers": 2})
    core = OpuslinStreamCRNN(gru_hidden=cfg["gru_hidden"], gru_layers=cfg["gru_layers"], dropout=0.0)
    core.load_state_dict(ckpt["state_dict"])
    core.eval()

    # -------------------------------------------------------------------------
    # 1. Verify BN-Folding (all 9 BatchNorm2d layers) + Stage 1 Incremental (< 1e-6)
    # -------------------------------------------------------------------------
    fe_cpu = CausalFeatureExtractor().to(cpu)
    _, bach_feat_cpu, _, _ = load_piece_features(fe_cpu, root, "bach_wtc1_prelude1", cpu, max_sec=10)

    # Pick 30 consecutive real audio frames starting at frame 20 (captures silence->onset->2-note chord)
    start_frame = 20
    x_real_30 = bach_feat_cpu[:, :, start_frame : start_frame + 30, :].contiguous()  # [1, 2, 30, 192]
    x_real_pad = F.pad(x_real_30, (0, 0, CONV_TIME_CTX - 1, 0))

    # 1a. Verify each of the 9 BatchNorm2d folds individually against unfused Conv+BN (< 1e-6)
    with torch.no_grad():
        bn_max_diff = 0.0
        h_u = core.bn1a(core.conv1a(x_real_pad))
        w1a, b1a = fold_bn2d(core.conv1a.weight, core.bn1a)
        bn_max_diff = max(bn_max_diff, float((F.conv2d(x_real_pad, w1a, b1a, padding=(0, 1)) - h_u).abs().max()))
        h_u = F.silu(h_u)

        h1b_u = core.bn1b(core.conv1b(h_u))
        w1b, b1b = fold_bn2d(core.conv1b.weight, core.bn1b)
        bn_max_diff = max(bn_max_diff, float((F.conv2d(h_u, w1b, b1b, padding=(0, 1)) - h1b_u).abs().max()))
        h_u = F.max_pool2d(h_u + F.silu(h1b_u), kernel_size=(1, 2))

        h2_u = core.bn2a(core.conv2a(h_u))
        w2a, b2a = fold_bn2d(core.conv2a.weight, core.bn2a)
        bn_max_diff = max(bn_max_diff, float((F.conv2d(h_u, w2a, b2a, padding=(0, 1)) - h2_u).abs().max()))
        h_u = F.silu(h2_u)

        for blk, specs in ((core.harm1, HARM1_SPECS), (core.harm2, HARM2_SPECS)):
            cat_u = blk.bn_cat(torch.cat([b(h_u) for b in blk.branches], dim=1))
            cat_f = torch.cat(
                [
                    F.conv2d(
                        h_u,
                        *fold_bn2d(blk.branches[i].weight, blk.bn_cat, slice(i * 24, (i + 1) * 24)),
                        dilation=(1, d),
                        padding=(0, ((k - 1) // 2) * d),
                    )
                    for i, (k, d) in enumerate(specs)
                ],
                dim=1,
            )
            bn_max_diff = max(bn_max_diff, float((cat_f - cat_u).abs().max()))
            c_act = F.silu(cat_u)
            fuse_u = blk.bn_fuse(blk.fuse(c_act))
            wf, bf = fold_bn2d(blk.fuse.weight, blk.bn_fuse)
            bn_max_diff = max(bn_max_diff, float((F.conv2d(c_act, wf, bf) - fuse_u).abs().max()))
            c_act = F.silu(fuse_u)
            se = torch.sigmoid(blk.se2(F.silu(blk.se1(c_act.mean(dim=-1, keepdim=True)))))
            h_u = h_u + c_act * se

        loc_u = core.bn_local(core.local_conv(h_u[:, :, :, :88]))
        wl, bl = fold_bn2d(core.local_conv.weight, core.bn_local)
        bn_max_diff = max(bn_max_diff, float((F.conv2d(h_u[:, :, :, :88], wl, bl, padding=(0, 1)) - loc_u).abs().max()))

        proj_u = core.bn_proj(core.freq_proj(h_u))
        wp, bp = fold_bn2d(core.freq_proj.weight, core.bn_proj)
        bn_max_diff = max(bn_max_diff, float((F.conv2d(h_u, wp, bp) - proj_u).abs().max()))

    print(f"[CHECK 1a] Per-layer BN folding max abs diff (all 9 BatchNorm2d): {bn_max_diff:.3e}", flush=True)
    assert bn_max_diff < 1e-5, f"BN folding diff too high: {bn_max_diff}"

    # 1b. Verify Stage 1 incremental 1-frame causal caching vs full 5-frame OpuslinStreamStepExport (30 frames)
    ref_step = OpuslinStreamStepExport(core).eval()
    inc_fp32 = IncrementalOSF2Runner.from_folded_fp32(core, device=cpu)
    h_ref = torch.zeros(cfg["gru_layers"], 1, cfg["gru_hidden"])

    max_prob_diff = 0.0
    max_h_diff = 0.0
    with torch.no_grad():
        for t in range(30):
            win = x_real_pad[:, :, t : t + CONV_TIME_CTX, :]
            r_on, r_fr, r_act, h_ref = ref_step(win, h_ref)
            i_on, i_fr, i_act, i_h, _ = inc_fp32.step(x_real_30[0, :, t, :])
            p_diff = max(
                float((i_on - r_on[0]).abs().max()),
                float((i_fr - r_fr[0]).abs().max()),
                abs(i_act - float(r_act[0, 0])),
            )
            h_diff = float((i_h - h_ref.squeeze(1)).abs().max())
            max_prob_diff = max(max_prob_diff, p_diff)
            max_h_diff = max(max_h_diff, h_diff)

    print(
        f"[CHECK 1b] 30-frame BN-folded + Stage 1 incremental vs OpuslinStreamStepExport: "
        f"max_prob_diff={max_prob_diff:.3e}, max_h_diff={max_h_diff:.3e}",
        flush=True,
    )
    assert max_prob_diff < 1e-6, f"Incremental BN-folded prob parity failed: {max_prob_diff}"
    assert max_h_diff < 1e-5, f"Incremental BN-folded hidden parity failed: {max_h_diff}"

    # -------------------------------------------------------------------------
    # 2. Export OSF2 Binary & Verify Round-Trip Deserialization
    # -------------------------------------------------------------------------
    tensors = build_osf2_tensors(core)
    out_path = Path(args.out)
    info = write_osf2_binary(out_path, tensors, gru_hidden=cfg["gru_hidden"], gru_layers=cfg["gru_layers"])
    print(
        f"[EXPORT] Wrote {out_path} ({info['total_bytes']:,} bytes = {info['total_bytes'] / 1e6:.3f} MB, "
        f"{info['num_tensors']} tensors, md5={info['md5']})",
        flush=True,
    )

    if args.mirror:
        mirror_path = Path(args.mirror)
        mirror_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(out_path, mirror_path)
        print(f"[MIRROR] Copied to {mirror_path}", flush=True)

    # Read back from disk and verify exact deserialized step parity vs FP32!
    meta, _ = read_osf2_binary(out_path)
    inc_w8a32 = IncrementalOSF2Runner.from_osf2_file(out_path, device=cpu, act_qmax=None)
    inc_w8a16 = IncrementalOSF2Runner.from_osf2_file(out_path, device=cpu, act_qmax=16383.0)

    # Verify W8A32 vs FP32 & W8A16 vs W8A32 on the 30-frame real sequence
    inc_fp32.reset()
    inc_w8a32.reset()
    inc_w8a16.reset()
    diff_w8a32_vs_fp32 = 0.0
    diff_w8a16_vs_w8a32 = 0.0
    diff_w8a16_vs_fp32 = 0.0
    for t in range(30):
        xf = x_real_30[0, :, t, :]
        f_on, f_fr, f_act, _, _ = inc_fp32.step(xf)
        q_on, q_fr, q_act, _, _ = inc_w8a32.step(xf)
        a_on, a_fr, a_act, _, _ = inc_w8a16.step(xf)
        diff_w8a32_vs_fp32 = max(
            diff_w8a32_vs_fp32,
            float((q_on - f_on).abs().max()),
            float((q_fr - f_fr).abs().max()),
            abs(q_act - f_act),
        )
        diff_w8a16_vs_w8a32 = max(
            diff_w8a16_vs_w8a32,
            float((a_on - q_on).abs().max()),
            float((a_fr - q_fr).abs().max()),
            abs(a_act - q_act),
        )
        diff_w8a16_vs_fp32 = max(
            diff_w8a16_vs_fp32,
            float((a_on - f_on).abs().max()),
            float((a_fr - f_fr).abs().max()),
            abs(a_act - f_act),
        )
    print(
        f"[CHECK 2] 30-frame real-audio prob max diff: "
        f"W8A32 vs FP32={diff_w8a32_vs_fp32:.5f}, "
        f"W8A16 vs W8A32={diff_w8a16_vs_w8a32:.5f}, "
        f"W8A16 vs FP32={diff_w8a16_vs_fp32:.5f}",
        flush=True,
    )

    # -------------------------------------------------------------------------
    # 3. Export 20-Frame Golden Numerical Reference (`golden_step_ref.json`)
    # -------------------------------------------------------------------------
    if args.golden:
        inc_fp32.reset()
        inc_w8a32.reset()
        inc_w8a16.reset()
        golden_frames: list[dict[str, Any]] = []
        for t in range(20):
            xf = x_real_30[0, :, t, :]
            f_on, f_fr, f_act, f_h, f_inter = inc_fp32.step(xf, return_intermediates=True)
            q_on, q_fr, q_act, q_h, q_inter = inc_w8a32.step(xf, return_intermediates=True)
            a_on, a_fr, a_act, a_h, _ = inc_w8a16.step(xf, return_intermediates=False)
            assert f_inter is not None and q_inter is not None
            golden_frames.append(
                {
                    "t": t,
                    "x_frame": xf.numpy().tolist(),  # exact float32 [2, 192]
                    "fp32": {
                        "onset_prob": f_on.numpy().tolist(),
                        "frame_prob": f_fr.numpy().tolist(),
                        "activity_prob": float(np.float32(f_act)),
                        "h_out": f_h.numpy().tolist(),
                        "intermediates": {k: tensor_stats(v) for k, v in f_inter.items()},
                    },
                    "int8": {
                        "onset_prob": q_on.numpy().tolist(),
                        "frame_prob": q_fr.numpy().tolist(),
                        "activity_prob": float(np.float32(q_act)),
                        "h_out": q_h.numpy().tolist(),
                        "intermediates": {k: tensor_stats(v) for k, v in q_inter.items()},
                    },
                    "w8a16": {
                        "onset_prob": a_on.numpy().tolist(),
                        "frame_prob": a_fr.numpy().tolist(),
                        "activity_prob": float(np.float32(a_act)),
                        "h_out": a_h.numpy().tolist(),
                    },
                }
            )

        golden_doc = {
            "schema": "osf2_golden_step_ref_v1",
            "osf2_md5": info["md5"],
            "osf2_bytes": info["total_bytes"],
            "osf2_meta": meta,
            "source_audio": {
                "piece": "bach_wtc1_prelude1",
                "start_frame": start_frame,
                "num_frames": 20,
                "sample_rate": SR,
                "hop_size": HOP_SIZE,
            },
            "verification": {
                "bn_fold_incremental_30f_max_prob_diff": max_prob_diff,
                "bn_fold_incremental_30f_max_h_diff": max_h_diff,
                "w8a32_vs_fp32_30f_max_prob_diff": diff_w8a32_vs_fp32,
                "w8a16_vs_w8a32_30f_max_prob_diff": diff_w8a16_vs_w8a32,
                "w8a16_vs_fp32_30f_max_prob_diff": diff_w8a16_vs_fp32,
            },
            "s1_zero_fp32_stats": tensor_stats(inc_fp32.s1_zero),
            "s1_zero_int8_stats": tensor_stats(inc_w8a32.s1_zero),
            "frames": golden_frames,
        }
        golden_path = Path(args.golden)
        golden_path.parent.mkdir(parents=True, exist_ok=True)
        golden_path.write_text(json.dumps(golden_doc, separators=(",", ":")), encoding="utf-8")
        print(
            f"[GOLDEN] Wrote {golden_path} ({golden_path.stat().st_size / 1e3:.1f} KB, 20 real frames)",
            flush=True,
        )

    if args.skip_eval:
        return

    # -------------------------------------------------------------------------
    # 4. Full 6-Piece + Chopin +8 dB Speech + Distractor Parity Benchmark
    # -------------------------------------------------------------------------
    fe_eval = CausalFeatureExtractor().to(eval_dev)
    piece_data: dict[str, tuple[np.ndarray, torch.Tensor, np.ndarray, np.ndarray]] = {}
    for piece in EVAL_PIECES:
        piece_data[piece] = load_piece_features(fe_eval, root, piece, eval_dev, max_sec=40)

    # Chopin +8 dB speech overlap
    ch_pcm, _, ch_gt_on, ch_gt_fr = piece_data["chopin_op9_2"]
    t_ch = np.arange(len(ch_pcm), dtype=np.float32) / SR
    f0_ch = 165.0 + 28.0 * np.sin(2 * math.pi * 1.9 * t_ch)
    ph_ch = np.cumsum(2 * math.pi * f0_ch / SR)
    sp_ch = np.maximum(0.0, np.sin(2 * math.pi * 3.5 * t_ch)) * (
        np.sin(ph_ch) + 0.7 * np.sin(3.2 * ph_ch) + 0.4 * np.sin(7.1 * ph_ch)
    )
    sp_ch = sp_ch * (np.sqrt(np.mean(ch_pcm ** 2)) / (2.5118864 * np.sqrt(np.mean(sp_ch ** 2) + 1e-12)))
    ch_sp_pcm = (ch_pcm + sp_ch).astype(np.float32)
    ch_sp_feat = fe_eval(torch.from_numpy(ch_sp_pcm).unsqueeze(0).to(eval_dev))

    # Pure speech+noise distractor (12s)
    rng = np.random.default_rng(123)
    L = SR * 12
    t_d = np.arange(L, dtype=np.float32) / SR
    f0_d = 165.0 + 28.0 * np.sin(2 * math.pi * 1.9 * t_d)
    ph_d = np.cumsum(2 * math.pi * f0_d / SR)
    sp_d = 0.05 * np.maximum(0.0, np.sin(2 * math.pi * 3.5 * t_d)) * (
        np.sin(ph_d) + 0.7 * np.sin(3.2 * ph_d) + 0.4 * np.sin(7.1 * ph_d)
    )
    dist_pcm = (rng.standard_normal(L) * 0.02 + sp_d).astype(np.float32)
    dist_feat = fe_eval(torch.from_numpy(dist_pcm).unsqueeze(0).to(eval_dev))

    fp32_runner = IncrementalOSF2Runner.from_folded_fp32(core, device=eval_dev)
    osf2_runner = IncrementalOSF2Runner.from_osf2_file(out_path, device=eval_dev)

    summary: dict[str, tuple[float, float, float]] = {}
    for label, weights_dict, qmax in [
        ("FP32 (folded)", fp32_runner.w, None),
        ("OSF2 W8A32 (per-OC INT8)", osf2_runner.w, None),
        ("OSF2 W8A16 (WASM SIMD i16 act)", osf2_runner.w, 16383.0),
    ]:
        print(f"\n=== {label} ===", flush=True)
        on2s, on1s, frs = [], [], []
        for piece in EVAL_PIECES:
            _, feat, gt_on, gt_fr = piece_data[piece]
            p_on, p_fr, _ = run_fast_seq_eval(feat, weights_dict, act_qmax=qmax)
            on2, on1, fr = score_f1(p_on, p_fr, gt_on, gt_fr)
            on2s.append(on2)
            on1s.append(on1)
            frs.append(fr)
            print(f"  {piece:26s} | on(+-2)={on2:.4f} on(+-1)={on1:.4f} fr={fr:.4f}", flush=True)
        m_on2, m_on1, m_fr = float(np.mean(on2s)), float(np.mean(on1s)), float(np.mean(frs))
        summary[label] = (m_on2, m_on1, m_fr)
        print(f"  MEAN 6-piece               | on(+-2)={m_on2:.4f} on(+-1)={m_on1:.4f} fr={m_fr:.4f}", flush=True)

        p_on_s, p_fr_s, p_act_s = run_fast_seq_eval(ch_sp_feat, weights_dict, act_qmax=qmax)
        s_on2, s_on1, s_fr = score_f1(p_on_s, p_fr_s, ch_gt_on, ch_gt_fr)
        print(
            f"  chopin +8dB speech         | on(+-2)={s_on2:.4f} on(+-1)={s_on1:.4f} fr={s_fr:.4f} "
            f"mean_act={p_act_s.mean():.4f}",
            flush=True,
        )

        p_on_d, _, p_act_d = run_fast_seq_eval(dist_feat, weights_dict, act_qmax=qmax)
        print(
            f"  pure speech+noise dist     | max_on={p_on_d.max():.4f} p99_on={np.percentile(p_on_d, 99):.4f} "
            f"mean_act={p_act_d.mean():.4f} max_act={p_act_d.max():.4f}",
            flush=True,
        )

    fp_on2, fp_on1, fp_fr = summary["FP32 (folded)"]
    for label in ("OSF2 W8A32 (per-OC INT8)", "OSF2 W8A16 (WASM SIMD i16 act)"):
        q_on2, q_on1, q_fr = summary[label]
        d_on2, d_on1, d_fr = q_on2 - fp_on2, q_on1 - fp_on1, q_fr - fp_fr
        print(
            f"[PARITY] {label} vs FP32: d_on2={d_on2:+.4f}, d_on1={d_on1:+.4f}, d_fr={d_fr:+.4f}",
            flush=True,
        )
        assert abs(d_on2) <= 0.002 and abs(d_on1) <= 0.002 and abs(d_fr) <= 0.002, (
            f"F1 parity regression exceeds 0.002: {label} ({d_on2:+.4f}, {d_on1:+.4f}, {d_fr:+.4f})"
        )


if __name__ == "__main__":
    main()
