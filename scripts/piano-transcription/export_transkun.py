"""Export Transkun 2.0 inference graphs + DSP tables for pure-browser ONNX Runtime Web.

Produces:
  - transkun_backbone.onnx  (mel [1, 691, 229, 6] -> ctx [90, 691, 256])
  - transkun_scorer.onnx    (ctx_slice [P, 691, 256] -> score [P, 691, 691])
  - transkun_attrs.onnx     (attr_input [N, 768] -> velocity_logits [N, 128], refined_of [N, 4])
  - transkun_dsp.json       (exact 6x4096 learned windows + sparse Mel filterbank + model config)

Verifies numerical parity against PyTorch Transkun on a real audio file when --verify-audio is given.
"""

from __future__ import annotations

import argparse
import base64
import json
import math
import time
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from onnxruntime.quantization import QuantType, quantize_dynamic
import torch
import torch.nn as nn
import torch.nn.functional as F
import moduleconf


class TranskunBackboneExport(nn.Module):
    """Exports Backbone with fixed T=691 frames (16s @ 44.1kHz, hop=1024) and pre-baked pos embeddings."""

    def __init__(self, model: nn.Module, n_frames: int = 691):
        super().__init__()
        self.backbone = model.backbone
        # Disable gradient checkpointing for clean ONNX export
        self.backbone.useGradientCheckpoint = False
        self.n_frames = n_frames
        self.n_freq = model.conf.n_mels
        self.target_midi = list(model.targetMIDIPitch)

        with torch.no_grad():
            coord_f0 = torch.arange(self.n_freq, dtype=torch.float32)
            pos_in = self.backbone.posEmbedBuilder(coord_f0).transpose(-1, -2).unsqueeze(-2)  # [1, C, 1, F]
            self.register_buffer("pos_in", pos_in)

            # Determine downsampled shape dynamically once
            dummy = torch.zeros(1, self.backbone.inputConv.in_channels, n_frames, self.n_freq)
            h = self.backbone.downConv(self.backbone.inputConv(dummy) + pos_in)
            h = h.permute(0, 2, 3, 1)
            h = F.pad(h, (0, 0, 1, 0, 1, 0))
            t_down, f_down = h.shape[1], h.shape[2]

            coord_t = torch.arange(t_down, dtype=torch.float32)
            coord_f = torch.arange(f_down, dtype=torch.float32)
            out_idx = torch.tensor(self.target_midi, dtype=torch.float32)

            pos_tf = self.backbone.posEmbedBuilderAttnTF(coord_t, coord_f).unsqueeze(0)  # [1, T', F', D]
            pos_tgt = self.backbone.posEmbedBuilderAttnTE(coord_t, out_idx).unsqueeze(0)  # [1, T', 90, D]
            self.register_buffer("pos_tf", pos_tf)
            self.register_buffer("pos_tgt", pos_tgt)
            self.f_down = f_down
            self.n_sym = len(self.target_midi)

    def _mha_forward(self, mha: nn.Module, query: torch.Tensor, key: torch.Tensor, value: torch.Tensor) -> torch.Tensor:
        q = torch.matmul(query, mha.q_proj_weight)
        k = torch.matmul(key, mha.k_proj_weight)
        v = torch.matmul(value, mha.v_proj_weight)

        # query/key/value shape: [..., L, H*Dh]
        prefix = q.shape[:-2]
        lq, lk = q.shape[-2], k.shape[-2]
        nh, dh = mha.num_heads, mha.head_dim

        q = q.reshape(*prefix, lq, nh, dh).transpose(-2, -3)
        k = k.reshape(*prefix, lk, nh, dh).transpose(-2, -3)
        v = v.reshape(*prefix, lk, nh, dh).transpose(-2, -3)

        scale = 1.0 / math.sqrt(dh)
        scores = torch.matmul(q * scale, k.transpose(-1, -2))
        attn = torch.softmax(scores, dim=-1)
        out = torch.matmul(attn, v)
        out = out.transpose(-2, -3).reshape(*prefix, lq, nh * dh)
        return mha.out_proj(out)

    def _block_forward(self, block: nn.Module, x: torch.Tensor) -> torch.Tensor:
        mem = x
        h = x
        if "F" in block.enabled:
            norm_h = block.mhaBlockF.norm(h)
            h = h + self._mha_forward(block.mhaBlockF.module, norm_h, mem, mem) * block.mhaBlockF.scale
            h = h + block.fnnBlockF.module(block.fnnBlockF.norm(h)) * block.fnnBlockF.scale

        h = h.transpose(-3, -2)
        mem = mem.transpose(-3, -2)
        if "T" in block.enabled:
            norm_h = block.mhaBlockT.norm(h)
            h = h + self._mha_forward(block.mhaBlockT.module, norm_h, mem, mem) * block.mhaBlockT.scale
            h = h + block.fnnBlockT.module(block.fnnBlockT.norm(h)) * block.fnnBlockT.scale

        h = h.transpose(-3, -2)
        return h

    def forward(self, mel: torch.Tensor) -> torch.Tensor:
        # mel: [1, T, 229, 6]
        x = mel.permute(0, 3, 1, 2)  # [1, 6, T, 229]
        h = self.backbone.inputConv(x) + self.pos_in
        h = self.backbone.downConv(h)
        h = h.permute(0, 2, 3, 1)  # [1, T_down-1, F_down-1, D]
        h = F.pad(h, (0, 0, 1, 0, 1, 0))
        h = h + self.pos_tf

        h_all = torch.cat([h, self.pos_tgt], dim=-2)
        for layer in self.backbone.encoderLayers:
            h_all = self._block_forward(layer, h_all)

        h_tgt = h_all[:, 1:, self.f_down :, :]  # [1, T_down-1, 90, D]
        h_tgt = h_tgt.permute(0, 2, 3, 1).reshape(self.n_sym, -1, h_tgt.shape[1])  # [90, D, T_down-1]
        h_tgt = self.backbone.upConv1dSkip(h_tgt)  # [90, D_out, 8*(T_down-1)]
        h_tgt = h_tgt[:, :, : self.n_frames]  # [90, D_out, T]
        ctx = h_tgt.permute(0, 2, 1)  # [90, T, 256]
        return ctx


class TranskunScorerExport(nn.Module):
    """Computes Semi-CRF score matrices S[P, T, T] for a slice of P symbols.

    Computes |e - b| and eye(T) from a 1D index vector of length T (2.7 KB) instead of
    storing two [T, T] float32 matrices (~3.8 MB) inside the ONNX graph.
    """

    def __init__(self, scorer: nn.Module, n_frames: int = 691):
        super().__init__()
        self.map = scorer.map
        self.dim = scorer.size * scorer.expansionFactor
        self.scale = 1.0 / math.sqrt(self.dim)
        self.length_scaling = scorer.lengthScaling

    def forward(self, ctx_slice: torch.Tensor) -> torch.Tensor:
        # ctx_slice: [P, T, 256]
        t_len = ctx_slice.shape[1]
        idx = torch.arange(t_len, device=ctx_slice.device, dtype=ctx_slice.dtype)
        mapped = self.map(ctx_slice)  # [P, T, 513]
        q = mapped[:, :, : self.dim] * self.scale
        k = mapped[:, :, self.dim : 2 * self.dim]
        diag = mapped[:, :, 2 * self.dim]  # [P, T]
        diff = idx.unsqueeze(1) - idx.unsqueeze(0)  # [T, T]
        len_eb = diff.abs()
        if self.length_scaling == "sqrt":
            len_eb = len_eb.sqrt()
        elif self.length_scaling == "none":
            len_eb = torch.ones_like(len_eb)
        eye = (diff == 0).to(q.dtype)
        s = torch.matmul(q, k.transpose(-1, -2)) * len_eb.unsqueeze(0)
        s = s + diag.unsqueeze(-1) * eye.unsqueeze(0)
        return s  # [P, T, T] where s[p, endPos, beginPos] matches PyTorch S_batch[endPos, beginPos, p]


class TranskunAttrsExport(nn.Module):
    """Predicts velocity logits [N, 128] and refined onset/offset + presence [N, 4]."""

    def __init__(self, model: nn.Module):
        super().__init__()
        self.velocity = model.velocityPredictor
        self.refined_of = model.refinedOFPredictor

    def forward(self, attr_input: torch.Tensor):
        return self.velocity(attr_input), self.refined_of(attr_input)


def load_transkun():
    import transkun

    pkg_dir = Path(transkun.__file__).resolve().parent
    weight_path = pkg_dir / "pretrained" / "2.0.pt"
    conf_path = pkg_dir / "pretrained" / "2.0.conf"
    conf_mgr = moduleconf.parseFromFile(str(conf_path))
    TransKun = conf_mgr["Model"].module.TransKun
    conf = conf_mgr["Model"].config
    ckpt = torch.load(str(weight_path), map_location="cpu", weights_only=False)
    model = TransKun(conf=conf)
    sd = ckpt.get("best_state_dict", ckpt["state_dict"])
    model.load_state_dict(sd, strict=False)
    model.eval()
    return model


def export_dsp_tables(model: nn.Module, out_path: Path):
    fe = model.framewiseFeatureExtractor
    spec = fe.spectrogramExtractor
    with torch.no_grad():
        extra_wins = spec.winGen.get()  # [4096, 5]
        wins = torch.cat([spec.win.unsqueeze(0), extra_wins.t()], dim=0).cpu().numpy().astype(np.float32)  # [6, 4096]
        fb = fe.freq2mels.cpu().numpy().astype(np.float32)  # [2049, 229]

    # Store sparse mel filterbank per mel bin (m = 0..228 -> list of [freqStart, weights...])
    mel_bins = []
    nz_total = 0
    for m in range(fb.shape[1]):
        col = fb[:, m]
        nz = np.nonzero(col)[0]
        if len(nz) == 0:
            mel_bins.append([0, []])
        else:
            start = int(nz[0])
            end = int(nz[-1]) + 1
            vals = col[start:end].tolist()
            nz_total += len(vals)
            mel_bins.append([start, [round(v, 7) for v in vals]])

    payload = {
        "fs": int(model.fs),
        "hopSize": int(model.hopSize),
        "windowSize": int(model.windowSize),
        "segmentSizeInSecond": float(model.segmentSizeInSecond),
        "segmentHopSizeInSecond": float(model.segmentHopSizeInSecond),
        "nMels": int(model.conf.n_mels),
        "nChannels": int(fe.nChannel),
        "nFrames": math.ceil(math.ceil(model.segmentSizeInSecond * model.fs) / model.hopSize) + 1,
        "eps": float(fe.eps),
        "targetMidiPitch": [int(p) for p in model.targetMIDIPitch],
        "winsShape": list(wins.shape),
        "winsF32B64": base64.b64encode(wins.tobytes()).decode("ascii"),
        "melBins": mel_bins,
    }
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {out_path.name}: {out_path.stat().st_size / 1024:.1f} KiB (mel nz={nz_total})")


def compress_weights_fp16(src_path: Path, dst_path: Path, min_elems: int = 4096):
    """Store large FP32 initializers as FP16 + Cast(fp16->fp32) so graphs stay 100% FP32-compute
    (compatible with every WebGPU & WASM backend without shader-f16) at half the download size."""
    from onnx import TensorProto, helper, numpy_helper

    model = onnx.load(str(src_path))
    graph = model.graph
    new_inits = []
    cast_nodes = []
    replaced = set()

    for init in list(graph.initializer):
        if init.data_type == TensorProto.FLOAT:
            arr = numpy_helper.to_array(init)
            if arr.size >= min_elems:
                fp16_name = init.name + "__fp16"
                arr16 = np.clip(arr, -65504.0, 65504.0).astype(np.float16)
                new_inits.append(numpy_helper.from_array(arr16, name=fp16_name))
                cast_nodes.append(
                    helper.make_node("Cast", inputs=[fp16_name], outputs=[init.name], to=TensorProto.FLOAT)
                )
                replaced.add(init.name)
                continue
        new_inits.append(init)

    del graph.initializer[:]
    graph.initializer.extend(new_inits)
    for node in reversed(cast_nodes):
        graph.node.insert(0, node)
    onnx.save(model, str(dst_path))
    print(f"FP16-weight compressed {src_path.name}: {src_path.stat().st_size/1e6:.2f} MB -> {dst_path.stat().st_size/1e6:.2f} MB ({len(replaced)} tensors)")


def run_onnx_export(model: nn.Module, out_dir: Path, quantize_backbone: bool):
    out_dir.mkdir(parents=True, exist_ok=True)
    seg_samples = math.ceil(model.segmentSizeInSecond * model.fs)
    n_frames = math.ceil(seg_samples / model.hopSize) + 1
    print(f"Transkun segment: {seg_samples} samples -> fixed n_frames={n_frames}")

    backbone = TranskunBackboneExport(model, n_frames=n_frames).eval()
    scorer = TranskunScorerExport(model.scorer, n_frames=n_frames).eval()
    attrs = TranskunAttrsExport(model).eval()

    dummy_mel = torch.randn(1, n_frames, model.conf.n_mels, model.framewiseFeatureExtractor.nChannel)
    with torch.no_grad():
        orig_ctx = model.backbone(
            dummy_mel, outputIndices=torch.tensor(model.targetMIDIPitch, dtype=torch.long)
        ).squeeze(0)
        ref_ctx = backbone(dummy_mel)
        print(f"Export wrapper vs original model.backbone max diff: {(orig_ctx - ref_ctx).abs().max().item():.3e}")
        ref_s = scorer(ref_ctx[:15])
        orig_s, _ = model.scorer(orig_ctx.unsqueeze(0))
        orig_s_15 = orig_s[:, :, 0, :15].permute(2, 0, 1)
        print(f"Export scorer vs original model.scorer max diff:    {(orig_s_15 - ref_s).abs().max().item():.3e}")
        dummy_attr = torch.randn(16, ref_ctx.shape[-1] * 3)
        ref_vel, ref_of = attrs(dummy_attr)

    bb_fp32 = out_dir / "transkun_backbone_fp32.onnx"
    sc_fp32 = out_dir / "transkun_scorer_fp32.onnx"
    at_fp32 = out_dir / "transkun_attrs_fp32.onnx"
    bb_out = out_dir / "transkun_backbone.onnx"
    sc_out = out_dir / "transkun_scorer.onnx"
    at_out = out_dir / "transkun_attrs.onnx"

    print("Exporting transkun_backbone...")
    torch.onnx.export(
        backbone,
        (dummy_mel,),
        str(bb_fp32),
        input_names=["mel"],
        output_names=["ctx"],
        opset_version=17,
        dynamo=False,
    )
    print("Exporting transkun_scorer...")
    torch.onnx.export(
        scorer,
        (ref_ctx[:15],),
        str(sc_fp32),
        input_names=["ctx_slice"],
        output_names=["score"],
        dynamic_axes={"ctx_slice": {0: "symbols"}, "score": {0: "symbols"}},
        opset_version=17,
        dynamo=False,
    )
    print("Exporting transkun_attrs...")
    torch.onnx.export(
        attrs,
        (dummy_attr,),
        str(at_fp32),
        input_names=["attr_input"],
        output_names=["velocity_logits", "refined_of"],
        dynamic_axes={
            "attr_input": {0: "intervals"},
            "velocity_logits": {0: "intervals"},
            "refined_of": {0: "intervals"},
        },
        opset_version=17,
        dynamo=False,
    )

    if quantize_backbone:
        compress_weights_fp16(bb_fp32, bb_out)
        compress_weights_fp16(sc_fp32, sc_out)
        compress_weights_fp16(at_fp32, at_out)
    else:
        bb_fp32.replace(bb_out)
        sc_fp32.replace(sc_out)
        at_fp32.replace(at_out)

    sess_bb = ort.InferenceSession(str(bb_out), providers=["CPUExecutionProvider"])
    ort_ctx = sess_bb.run(None, {"mel": dummy_mel.numpy()})[0]
    print(f"Final backbone max abs diff: {np.max(np.abs(ort_ctx - ref_ctx.numpy())):.3e}")

    sess_sc = ort.InferenceSession(str(sc_out), providers=["CPUExecutionProvider"])
    ort_s = sess_sc.run(None, {"ctx_slice": ref_ctx[:15].numpy()})[0]
    print(f"Final scorer max abs diff:   {np.max(np.abs(ort_s - ref_s.numpy())):.3e}")

    sess_at = ort.InferenceSession(str(at_out), providers=["CPUExecutionProvider"])
    ort_vel, ort_of = sess_at.run(None, {"attr_input": dummy_attr.numpy()})
    print(f"Final attrs max abs diff:    vel={np.max(np.abs(ort_vel - ref_vel.numpy())):.3e}, of={np.max(np.abs(ort_of - ref_of.numpy())):.3e}")

    for p in [bb_out, sc_out, at_out]:
        print(f"Final {p.name}: {p.stat().st_size / 1e6:.2f} MB")


def verify_on_audio(model: nn.Module, out_dir: Path, audio_path: Path):
    from transkun.transcribe import readAudio
    from transkun.Util import makeFrame
    from transkun.CRF.NeuralSemiCRFInterval import viterbiBackward
    import soxr

    print(f"\n=== Verifying ONNX vs PyTorch on first 2 chunks of {audio_path.name} ===")
    fs, audio = readAudio(str(audio_path))
    if fs != model.fs:
        audio = soxr.resample(audio, fs, model.fs)
    x = torch.from_numpy(audio).transpose(-1, -2)  # [C, N]
    pad_time = model.segmentSizeInSecond - model.segmentHopSizeInSecond
    x = F.pad(x, (math.ceil(pad_time * model.fs), math.ceil(pad_time * model.fs)))
    seg_samples = math.ceil(model.segmentSizeInSecond * model.fs)
    slice0 = x[:, :seg_samples]
    frames = makeFrame(slice0, model.hopSize, model.windowSize).unsqueeze(0)  # [1, C, 691, 4096]

    # PyTorch reference
    with torch.no_grad():
        pt_mean = frames.mean(dim=[1, 2, 3], keepdim=True)
        pt_std = frames.std(dim=[1, 2, 3], keepdim=True)
        norm_frames = (frames - pt_mean) / (pt_std + 1e-8)
        mel = model.framewiseFeatureExtractor(norm_frames).contiguous()
        mel = mel.view(1, *mel.shape[-3:])  # [1, 691, 229, 6]
        start_idx = math.floor(pad_time * model.fs / model.hopSize)
        start_pos = [start_idx] * len(model.targetMIDIPitch)
        pt_notes, _ = model.transcribeFrames(
            frames, forcedStartPos=start_pos, velocityCriteron="hamming", lastFrameIdx=round(seg_samples / model.hopSize)
        )
        pt_notes = pt_notes[0]

    for label, bb_file in [("FP32", out_dir / "transkun_backbone_fp32.onnx"), ("FP16-wt", out_dir / "transkun_backbone.onnx")]:
        if not bb_file.exists():
            continue
        t0 = time.perf_counter()
        sess_bb = ort.InferenceSession(str(bb_file), providers=["CPUExecutionProvider"])
        sess_sc = ort.InferenceSession(str(out_dir / "transkun_scorer.onnx"), providers=["CPUExecutionProvider"])
        sess_at = ort.InferenceSession(str(out_dir / "transkun_attrs.onnx"), providers=["CPUExecutionProvider"])

        ctx = sess_bb.run(None, {"mel": mel.numpy()})[0]  # [90, 691, 256]
        # Score in slices of 15 symbols
        all_paths = []
        for p0 in range(0, 90, 15):
            s_slice = sess_sc.run(None, {"ctx_slice": ctx[p0 : p0 + 15]})[0]  # [15, 691, 691]
            # Convert to [T, T, P] for viterbiBackward reference
            s_t = torch.from_numpy(np.transpose(s_slice, (1, 2, 0)))
            noise_t = torch.zeros(s_t.shape[0] - 1, s_t.shape[2])
            paths = viterbiBackward(s_t, noise_t, start_pos[p0 : p0 + 15])
            all_paths.extend(paths)

        # Count pitch matches
        pt_pitches = [(n.pitch, round(n.start, 2)) for n in pt_notes if n.pitch > 0]
        onnx_count = sum(len(all_paths[j]) for j, p in enumerate(model.targetMIDIPitch) if p > 0)
        pt_count = len(pt_pitches)
        # Match intervals with exact pitch & onset within 2 frames
        matched = 0
        frame_dur = model.hopSize / model.fs
        onnx_notes = []
        for j, p in enumerate(model.targetMIDIPitch):
            if p <= 0:
                continue
            for a, b in all_paths[j]:
                onnx_notes.append((p, a * frame_dur, b * frame_dur))
        used = set()
        for p, s_t in pt_pitches:
            for k, (op, os_t, _) in enumerate(onnx_notes):
                if k not in used and op == p and abs(os_t - s_t) < 0.05:
                    used.add(k)
                    matched += 1
                    break
        dt = time.perf_counter() - t0
        f1 = 2 * matched / max(1, pt_count + onnx_count)
        print(f"  [{label}] PyTorch notes={pt_count}, ONNX notes={onnx_count}, matched={matched}, F1={f1:.4f} (CPU time={dt:.2f}s)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--dsp-json", type=Path, required=True)
    parser.add_argument("--no-quantize", action="store_true")
    parser.add_argument("--verify-audio", type=Path, default=None)
    args = parser.parse_args()

    model = load_transkun()
    export_dsp_tables(model, args.dsp_json)
    run_onnx_export(model, args.out, quantize_backbone=not args.no_quantize)
    if args.verify_audio:
        verify_on_audio(model, args.out, args.verify_audio)


if __name__ == "__main__":
    main()
