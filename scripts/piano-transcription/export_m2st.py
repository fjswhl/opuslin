"""Export MIDI2ScoreTransformer (RoFormer) inference graphs for pure-browser ONNX Runtime Web.

Produces:
  - m2st_encoder.onnx  (enc_tokens [1, T, 4] int64 -> cross_kv [8, 1, 8, T, 64] float32)
  - m2st_step.onnx     (dec_tokens [1, 13] int64, pos [1] int64, cross_kv [8, 1, 8, T, 64],
                        self_past [8, 1, 8, P, 64], self_mask [1, 1, 1, P+1]
                        -> 13 output logits + self_present [8, 1, 8, P+1, 64])

Verifies token-for-token parity against original PyTorch Roformer on a real MIDI file.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from onnxruntime.quantization import QuantType, quantize_dynamic
import torch
import torch.nn as nn
import torch.nn.functional as F


M2ST_DEC_INPUT_KEYS = [
    "offset",
    "downbeat",
    "duration",
    "pitch",
    "accidental",
    "keysignature",
    "grace",
    "trill",
    "staccato",
    "voice",
    "stem",
    "hand",
]

M2ST_DEC_OUTPUT_KEYS = [
    "offset",
    "downbeat",
    "duration",
    "pitch",
    "accidental",
    "keysignature",
    "velocity",
    "grace",
    "trill",
    "staccato",
    "voice",
    "stem",
    "hand",
    "pad",
]


def apply_rope(sinusoidal_pos: torch.Tensor, x: torch.Tensor) -> torch.Tensor:
    """RoFormer rotary position embedding on x: [B, H, T, Dh], sinusoidal_pos: [1, 1, T, Dh]."""
    sin, cos = sinusoidal_pos.chunk(2, dim=-1)  # [1, 1, T, Dh/2]
    sin_pos = torch.stack([sin, sin], dim=-1).reshape_as(sinusoidal_pos)
    cos_pos = torch.stack([cos, cos], dim=-1).reshape_as(sinusoidal_pos)
    x_even = x[..., 0::2]
    x_odd = x[..., 1::2]
    rot = torch.stack([-x_odd, x_even], dim=-1).reshape_as(x)
    return x * cos_pos + rot * sin_pos


def build_sinusoidal_table(max_len: int, head_dim: int, embed_positions: nn.Module) -> torch.Tensor:
    with torch.no_grad():
        return embed_positions((1, max_len), 0).detach().clone()  # [max_len, head_dim]


def linear_from_index(linear: nn.Linear, idx: torch.Tensor, mask: torch.Tensor) -> torch.Tensor:
    """Equivalent to linear(F.one_hot(idx, C).float() * mask) while preserving bias even when mask==0."""
    # idx: [B, T] int64, mask: [B, T, 1] float32
    w_t = linear.weight.t()  # [C, D]
    gathered = F.embedding(idx.clamp(min=0), w_t) * mask
    if linear.bias is not None:
        gathered = gathered + linear.bias
    return gathered


class M2STEncoderExport(nn.Module):
    """Encodes MIDI bucket indices [1, T, 4] and precomputes RoPE-rotated decoder cross_kv."""

    def __init__(self, model: nn.Module, max_len: int = 512):
        super().__init__()
        self.enc_emb = model.embeddings_enc
        self.enc_layers = model.encoder.encoder.layer
        self.enc_norm = model.norm
        self.dec_layers = model.decoder.encoder.layer
        self.num_heads = model.enc_config.num_attention_heads
        self.head_dim = model.enc_config.hidden_size // self.num_heads
        self.scale = 1.0 / math.sqrt(self.head_dim)

        enc_sin = build_sinusoidal_table(max_len, self.head_dim, model.encoder.encoder.embed_positions)
        dec_sin = build_sinusoidal_table(max_len, self.head_dim, model.decoder.encoder.embed_positions)
        self.register_buffer("enc_sin", enc_sin)
        self.register_buffer("dec_sin", dec_sin)

    def _split_heads(self, x: torch.Tensor) -> torch.Tensor:
        b, t, _ = x.shape
        return x.reshape(b, t, self.num_heads, self.head_dim).permute(0, 2, 1, 3)

    def forward(self, enc_tokens: torch.Tensor) -> torch.Tensor:
        # enc_tokens: [1, T, 4] int64 -> onset, duration, pitch, velocity
        b, t, _ = enc_tokens.shape
        ones = torch.ones((b, t, 1), dtype=torch.float32, device=enc_tokens.device)
        keys = ["onset", "duration", "pitch", "velocity"]
        h = linear_from_index(self.enc_emb.embeddings[keys[0]], enc_tokens[:, :, 0], ones)
        for i in range(1, 4):
            h = h + linear_from_index(self.enc_emb.embeddings[keys[i]], enc_tokens[:, :, i], ones)
        h = self.enc_emb.layer_norm(h)

        sin_enc = self.enc_sin[:t].unsqueeze(0).unsqueeze(0)  # [1, 1, T, Dh]
        for layer in self.enc_layers:
            sa = layer.attention.self
            normed = sa.norm(h)
            q, k, v = sa.query_key_value(normed).chunk(3, dim=-1)
            q = apply_rope(sin_enc, self._split_heads(q))
            k = apply_rope(sin_enc, self._split_heads(k))
            v = self._split_heads(v)
            scores = torch.matmul(q * self.scale, k.transpose(-1, -2))
            probs = torch.softmax(scores, dim=-1)
            ctx = torch.matmul(probs, v).permute(0, 2, 1, 3).reshape(b, t, -1)
            h = layer.attention.output.dense(ctx) + h

            inter = layer.intermediate(h)
            h = layer.output.dense(inter) + h

        enc_out = self.enc_norm(h)  # [1, T, 512]

        # Precompute cross-attention K (RoPE-rotated at 0..T-1) and V for all 4 decoder layers
        sin_dec = self.dec_sin[:t].unsqueeze(0).unsqueeze(0)
        cross_list = []
        for layer in self.dec_layers:
            ca = layer.crossattention.self
            k, v = ca.key_value(enc_out).chunk(2, dim=-1)
            k = apply_rope(sin_dec, self._split_heads(k))
            v = self._split_heads(v)
            cross_list.append(k)
            cross_list.append(v)
        return torch.stack(cross_list, dim=0)  # [2*L, 1, H, T, Dh]


class M2STStepExport(nn.Module):
    """Single autoregressive decoder step (S=1) with explicit self-attention KV cache and precomputed cross_kv."""

    def __init__(self, model: nn.Module, max_len: int = 520):
        super().__init__()
        self.dec_emb = model.embeddings_dec
        self.dec_layers = model.decoder.encoder.layer
        self.unemb = model.unembeddings_dec
        self.num_heads = model.dec_config.num_attention_heads
        self.head_dim = model.dec_config.hidden_size // self.num_heads
        self.scale = 1.0 / math.sqrt(self.head_dim)
        dec_sin = build_sinusoidal_table(max_len, self.head_dim, model.decoder.encoder.embed_positions)
        self.register_buffer("dec_sin", dec_sin)

    def _split_heads_1(self, x: torch.Tensor) -> torch.Tensor:
        # x: [1, 1, D] -> [1, H, 1, Dh]
        return x.reshape(1, 1, self.num_heads, self.head_dim).permute(0, 2, 1, 3)

    def forward(
        self,
        dec_tokens: torch.Tensor,  # [1, 13] int64: 12 stream indices + pad (0 or 1)
        pos: torch.Tensor,  # [1] int64: current decode position (0..511)
        cross_kv: torch.Tensor,  # [8, 1, 8, T_enc, 64]
        self_past: torch.Tensor,  # [8, 1, 8, P, 64] (slot 0 is masked dummy when P>=1)
        self_mask: torch.Tensor,  # [1, 1, 1, P+1] float32 (0.0 for valid, -1e9 for dummy slot 0)
    ):
        pad_f = dec_tokens[:, 12:13].to(torch.float32).unsqueeze(2)  # [1, 1, 1]
        h = self.dec_emb.mask_embeddings(pad_f)
        for i, key in enumerate(M2ST_DEC_INPUT_KEYS):
            idx = dec_tokens[:, i : i + 1]  # [1, 1]
            h = h + linear_from_index(self.dec_emb.embeddings[key], idx, pad_f)
        h = self.dec_emb.layer_norm(h)  # [1, 1, 512]

        sin_pos = F.embedding(pos, self.dec_sin).reshape(1, 1, 1, self.head_dim)  # [1, 1, 1, Dh]
        present_list = []

        for li, layer in enumerate(self.dec_layers):
            # 1. Self-attention
            sa = layer.attention.self
            normed = sa.norm(h)
            q, k, v = sa.query_key_value(normed).chunk(3, dim=-1)
            q = apply_rope(sin_pos, self._split_heads_1(q))
            k = apply_rope(sin_pos, self._split_heads_1(k))
            v = self._split_heads_1(v)

            k_all = torch.cat([self_past[2 * li], k], dim=2)
            v_all = torch.cat([self_past[2 * li + 1], v], dim=2)
            present_list.append(k_all)
            present_list.append(v_all)

            scores = torch.matmul(q * self.scale, k_all.transpose(-1, -2)) + self_mask
            probs = torch.softmax(scores, dim=-1)
            ctx = torch.matmul(probs, v_all).permute(0, 2, 1, 3).reshape(1, 1, -1)
            h = layer.attention.output.dense(ctx) + h

            # 2. Cross-attention (cross_kv already RoPE-rotated)
            ca = layer.crossattention.self
            q_c = apply_rope(sin_pos, self._split_heads_1(ca.query(ca.norm(h))))
            k_c = cross_kv[2 * li]
            v_c = cross_kv[2 * li + 1]
            c_scores = torch.matmul(q_c * self.scale, k_c.transpose(-1, -2))
            c_probs = torch.softmax(c_scores, dim=-1)
            c_ctx = torch.matmul(c_probs, v_c).permute(0, 2, 1, 3).reshape(1, 1, -1)
            h = layer.crossattention.output.dense(c_ctx) + h

            # 3. SwiGLU FFN
            inter = layer.intermediate(h)
            h = layer.output.dense(inter) + h

        h_out = self.unemb.layer_norm(h).squeeze(1)  # [1, 512]
        # Concatenate all 14 stream logits into one flat [1, sum_vocab] tensor for clean single-tensor ORT output
        logits_parts = [self.unemb.embeddings[k](h_out) for k in M2ST_DEC_OUTPUT_KEYS[:-1]]
        logits_parts.append(self.unemb.mask_embeddings(h_out))  # pad: [1, 1]
        logits_flat = torch.cat(logits_parts, dim=-1)  # [1, 567]
        present = torch.stack(present_list, dim=0)  # [8, 1, 8, P+1, 64]
        return logits_flat, present


def compress_weights_fp16(src_path: Path, dst_path: Path, min_elems: int = 4096):
    from onnx import TensorProto, helper, numpy_helper

    model = onnx.load(str(src_path))
    graph = model.graph
    new_inits = []
    cast_nodes = []
    replaced = 0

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
                replaced += 1
                continue
        new_inits.append(init)

    del graph.initializer[:]
    graph.initializer.extend(new_inits)
    for node in reversed(cast_nodes):
        graph.node.insert(0, node)
    onnx.save(model, str(dst_path))
    print(f"FP16-wt {src_path.name}: {src_path.stat().st_size/1e6:.2f} MB -> {dst_path.stat().st_size/1e6:.2f} MB ({replaced} tensors)")


def run_onnx_greedy_chunk(sess_enc, sess_step, x_chunk_idx: np.ndarray, vocab_slices: dict, y_prev_idx: np.ndarray | None = None):
    """Run one chunk with the exact greedy sampling + downbeat/accidental rules from BaseModel.generate."""
    cross_kv = sess_enc.run(None, {"enc_tokens": x_chunk_idx})[0]
    t_len = x_chunk_idx.shape[1]

    # Slot 0 is always a masked dummy slot so self_past never has length 0
    self_past = np.zeros((8, 1, 8, 1, 64), dtype=np.float32)

    # Impossible accidentals table (exact copy of BaseModel.generate)
    never_allowed = [0, 4, 6]
    impossible_acc = {
        0: [1, 4], 1: [0, 2, 5], 2: [1, 3], 3: [2, 4, 5],
        4: [0, 3], 5: [1, 4], 6: [0, 2, 5], 7: [1, 3],
        8: [0, 2, 4, 5], 9: [1, 3], 10: [2, 4, 5], 11: [0, 3],
    }

    # Prepare initial feed sequence: start token (all zeros, pad=0) + optional overlap prefix
    out_rows = []
    cur_in = np.zeros((1, 13), dtype=np.int64)
    pos = 0

    if y_prev_idx is not None:
        # Teacher-force overlap tokens through step graph to build self_past
        for oi in range(y_prev_idx.shape[0]):
            mask = np.zeros((1, 1, 1, self_past.shape[3] + 1), dtype=np.float32)
            mask[0, 0, 0, 0] = -1e9
            _, self_past = sess_step.run(
                None,
                {
                    "dec_tokens": cur_in,
                    "pos": np.array([pos], dtype=np.int64),
                    "cross_kv": cross_kv,
                    "self_past": self_past,
                    "self_mask": mask,
                },
            )
            cur_in = y_prev_idx[oi : oi + 1].copy()
            out_rows.append(y_prev_idx[oi].copy())
            pos += 1

    prev_offset = int(out_rows[-1][0]) if out_rows else -1
    steps_to_gen = t_len - len(out_rows)
    for _ in range(steps_to_gen):
        mask = np.zeros((1, 1, 1, self_past.shape[3] + 1), dtype=np.float32)
        mask[0, 0, 0, 0] = -1e9
        logits_flat, self_past = sess_step.run(
            None,
            {
                "dec_tokens": cur_in,
                "pos": np.array([pos], dtype=np.int64),
                "cross_kv": cross_kv,
                "self_past": self_past,
                "self_mask": mask,
            },
        )
        lf = logits_flat[0]

        def slice_logits(name: str) -> np.ndarray:
            s0, s1 = vocab_slices[name]
            return lf[s0:s1].copy()

        off_logits = slice_logits("offset")
        off_tok = int(np.argmax(off_logits))

        db_logits = slice_logits("downbeat")
        if len(out_rows) >= 1 and off_tok < prev_offset:
            db_logits[0] = -1e30
        db_tok = int(np.argmax(db_logits))

        dur_tok = int(np.argmax(slice_logits("duration")))
        pitch_tok = int(np.argmax(slice_logits("pitch")))

        acc_logits = slice_logits("accidental")
        for bad in impossible_acc[pitch_tok % 12] + never_allowed:
            acc_logits[bad] = -1e30
        acc_tok = int(np.argmax(acc_logits))

        ks_tok = int(np.argmax(slice_logits("keysignature")))
        # velocity is predicted by unemb but not fed back to dec_emb
        grace_tok = int(np.argmax(slice_logits("grace")))
        trill_tok = int(np.argmax(slice_logits("trill")))
        stacc_tok = int(np.argmax(slice_logits("staccato")))
        voice_tok = int(np.argmax(slice_logits("voice")))
        stem_tok = int(np.argmax(slice_logits("stem")))
        hand_tok = int(np.argmax(slice_logits("hand")))
        pad_logit = float(slice_logits("pad")[0])
        pad_tok = 1 if pad_logit >= 0.0 else 0

        if pad_tok == 0:
            row = np.zeros(13, dtype=np.int64)
            prev_offset = 0
        else:
            row = np.array(
                [off_tok, db_tok, dur_tok, pitch_tok, acc_tok, ks_tok, grace_tok, trill_tok, stacc_tok, voice_tok, stem_tok, hand_tok, 1],
                dtype=np.int64,
            )
            prev_offset = off_tok

        out_rows.append(row)
        cur_in = row.reshape(1, 13)
        pos += 1

    return np.stack(out_rows, axis=0)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--ckpt", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--meta-json", type=Path, required=True)
    parser.add_argument("--verify-midi", type=Path, default=None)
    parser.add_argument("--mode", choices=["int8", "fp16", "fp32"], default="int8")
    args = parser.parse_args()

    sys.path.insert(0, str(args.repo / "midi2scoretransformer"))
    _orig_load = torch.load
    def _compat_load(*a, **kw):
        if kw.get("weights_only") is None:
            kw["weights_only"] = False
        return _orig_load(*a, **kw)
    torch.load = _compat_load

    from models.roformer import Roformer
    from tokenizer import MultistreamTokenizer

    model = Roformer.load_from_checkpoint(str(args.ckpt), map_location="cpu").eval()
    dec_cfg = model.dec_config
    enc_cfg = model.enc_config

    vocab_sizes = {k: getattr(dec_cfg, f"out_{k}_vocab_size") for k in M2ST_DEC_OUTPUT_KEYS[:-1]}
    vocab_sizes["pad"] = 1
    vocab_slices = {}
    cursor = 0
    for k in M2ST_DEC_OUTPUT_KEYS:
        sz = vocab_sizes[k]
        vocab_slices[k] = [cursor, cursor + sz]
        cursor += sz

    meta = {
        "chunk": 512,
        "overlap": 64,
        "numLayers": int(dec_cfg.num_hidden_layers),
        "numHeads": int(dec_cfg.num_attention_heads),
        "headDim": int(dec_cfg.hidden_size // dec_cfg.num_attention_heads),
        "inVocab": {
            "onset": int(enc_cfg.in_onset_vocab_size),
            "duration": int(enc_cfg.in_duration_vocab_size),
            "pitch": int(enc_cfg.in_pitch_vocab_size),
            "velocity": int(enc_cfg.in_velocity_vocab_size),
        },
        "decInputKeys": M2ST_DEC_INPUT_KEYS,
        "decOutputKeys": M2ST_DEC_OUTPUT_KEYS,
        "vocabSizes": vocab_sizes,
        "vocabSlices": vocab_slices,
        "totalLogitDim": cursor,
    }
    args.meta_json.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {args.meta_json}")

    args.out.mkdir(parents=True, exist_ok=True)
    enc_mod = M2STEncoderExport(model, max_len=512).eval()
    step_mod = M2STStepExport(model, max_len=520).eval()

    dummy_enc = torch.randint(0, 8, (1, 32, 4), dtype=torch.long)
    with torch.no_grad():
        dummy_cross = enc_mod(dummy_enc)
    dummy_dec = torch.zeros((1, 13), dtype=torch.long)
    dummy_pos = torch.tensor([0], dtype=torch.long)
    dummy_past = torch.zeros((8, 1, 8, 4, 64), dtype=torch.float32)
    dummy_mask = torch.zeros((1, 1, 1, 5), dtype=torch.float32)
    dummy_mask[0, 0, 0, 0] = -1e9

    enc_fp32 = args.out / "m2st_encoder_fp32.onnx"
    step_fp32 = args.out / "m2st_step_fp32.onnx"
    enc_out = args.out / "m2st_encoder.onnx"
    step_out = args.out / "m2st_step.onnx"

    print("Exporting m2st_encoder...")
    torch.onnx.export(
        enc_mod,
        (dummy_enc,),
        str(enc_fp32),
        input_names=["enc_tokens"],
        output_names=["cross_kv"],
        dynamic_axes={"enc_tokens": {1: "enc_len"}, "cross_kv": {3: "enc_len"}},
        opset_version=17,
        dynamo=False,
    )
    print("Exporting m2st_step...")
    torch.onnx.export(
        step_mod,
        (dummy_dec, dummy_pos, dummy_cross, dummy_past, dummy_mask),
        str(step_fp32),
        input_names=["dec_tokens", "pos", "cross_kv", "self_past", "self_mask"],
        output_names=["logits", "self_present"],
        dynamic_axes={
            "cross_kv": {3: "enc_len"},
            "self_past": {3: "past_len"},
            "self_mask": {3: "total_len"},
            "self_present": {3: "total_len"},
        },
        opset_version=17,
        dynamo=False,
    )

    if args.mode == "int8":
        for src, dst in [(enc_fp32, enc_out), (step_fp32, step_out)]:
            quantize_dynamic(
                str(src),
                str(dst),
                weight_type=QuantType.QInt8,
                op_types_to_quantize=["MatMul"],
                extra_options={"MatMulConstBOnly": True},
            )
            print(f"Int8 {src.name}: {src.stat().st_size/1e6:.2f} MB -> {dst.stat().st_size/1e6:.2f} MB")
    elif args.mode == "fp16":
        compress_weights_fp16(enc_fp32, enc_out)
        compress_weights_fp16(step_fp32, step_out)
    else:
        enc_fp32.replace(enc_out)
        step_fp32.replace(step_out)

    if args.verify_midi:
        print(f"\n=== Verifying M2ST ONNX vs PyTorch on {args.verify_midi.name} (first 128 notes) ===")
        x_full = MultistreamTokenizer.tokenize_midi(str(args.verify_midi))
        n_test = min(128, x_full["pitch"].shape[0])
        x_sub = {k: v[:n_test].unsqueeze(0) for k, v in x_full.items()}
        with torch.no_grad():
            y_pt = model.generate(x=x_sub, top_k=1, max_length=n_test, kv_cache=True)

        # Build int64 enc_tokens [1, n_test, 4]
        enc_idx = np.stack(
            [
                x_sub["onset"][0].argmax(-1).numpy(),
                x_sub["duration"][0].argmax(-1).numpy(),
                x_sub["pitch"][0].argmax(-1).numpy(),
                x_sub["velocity"][0].argmax(-1).numpy(),
            ],
            axis=-1,
        )[None, :, :].astype(np.int64)

        pt_rows = np.stack(
            [y_pt[k][0].argmax(-1).numpy() for k in M2ST_DEC_INPUT_KEYS] + [y_pt["pad"][0, :, 0].long().numpy()],
            axis=-1,
        )

        for label, ef, sf in [
            ("FP32", enc_fp32, step_fp32),
            (args.mode.upper(), enc_out, step_out),
        ]:
            t0 = time.perf_counter()
            se = ort.InferenceSession(str(ef), providers=["CPUExecutionProvider"])
            ss = ort.InferenceSession(str(sf), providers=["CPUExecutionProvider"])
            out_rows = run_onnx_greedy_chunk(se, ss, enc_idx, vocab_slices)
            dt = time.perf_counter() - t0
            accs = {}
            for ci, name in enumerate(M2ST_DEC_INPUT_KEYS + ["pad"]):
                accs[name] = float(np.mean(out_rows[:, ci] == pt_rows[:, ci]))
            exact_all = float(np.mean(np.all(out_rows == pt_rows, axis=1)))
            print(
                f"  [{label}] {n_test} notes in {dt:.2f}s | exact_row={exact_all:.4f} | "
                f"pitch={accs['pitch']:.4f} offset={accs['offset']:.4f} dur={accs['duration']:.4f} "
                f"db={accs['downbeat']:.4f} hand={accs['hand']:.4f} acc={accs['accidental']:.4f} ks={accs['keysignature']:.4f}"
            )


if __name__ == "__main__":
    main()
