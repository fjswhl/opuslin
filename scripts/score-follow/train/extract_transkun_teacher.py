"""
Precompute exact Transkun 2.0 Semi-CRF soft marginal probabilities (`onset_prob` & `frame_prob`)
on the cached MAESTRO v3.0 training tracks for Knowledge Distillation into `OpuslinStreamCRNN v2`.

Key alignment guarantee:
  - Transkun runs at 44,100 Hz with hop = 1024 (23.21995 ms) -> IDENTICAL hop to OpuslinStreamCRNN
    at 22,050 Hz with hop = 512 (23.21995 ms).
  - Transkun `makeFrame` uses symmetric centered windows (0 ms group delay), so output frame `f`
    corresponds to exact physical audio time `t = f * 512 / 22050` seconds.
  - Exact Semi-CRF forward-backward marginals give:
      * `onset_prob[f, p] = sum_{e >= f} P(interval (f, e) for key p)` (calibrated soft onset!)
      * `frame_prob[f, p] = sum_{b <= f <= e} P(interval (b, e) for key p)` (key-active marginal!)
  - Saved compactly as uint8 (`0..255`, ~650 MB total for 24h) in the scratch distillation directory.
"""
from __future__ import annotations

import argparse
import json
import math
import time
from pathlib import Path

import moduleconf
import numpy as np
import torch
import torch.nn.functional as F
import torchaudio
import transkun
from transkun.CRF.NeuralSemiCRFInterval import forward_backward
from transkun.Util import makeFrame

SR_IN = 22050
HOP_IN = 512
SR_TK = 44100
HOP_TK = 1024
SEG_FRAMES = 691          # Transkun native 16s window (690 hops -> 691 frames)
SEG_SAMPLES = (SEG_FRAMES - 1) * HOP_TK  # 706,560 samples
MARGIN = 86               # 2.0s context margin on BOTH left and right
USABLE = SEG_FRAMES - 2 * MARGIN         # 519 frames (~12.05s) per segment


def load_transkun_gpu(device: torch.device):
    pkg_dir = Path(transkun.__file__).resolve().parent
    conf_mgr = moduleconf.parseFromFile(str(pkg_dir / "pretrained" / "2.0.conf"))
    model = conf_mgr["Model"].module.TransKun(conf=conf_mgr["Model"].config)
    ckpt = torch.load(str(pkg_dir / "pretrained" / "2.0.pt"), map_location="cpu", weights_only=False)
    model.load_state_dict(ckpt.get("best_state_dict", ckpt["state_dict"]), strict=False)
    model.backbone.useGradientCheckpoint = False
    model.eval().to(device)
    return model


@torch.no_grad()
def infer_batch_marginals(
    model,
    segs: torch.Tensor,
    target_midi_t: torch.Tensor,
) -> tuple[np.ndarray, np.ndarray]:
    """
    segs: [B, 1, SEG_SAMPLES] float32 @ 44.1 kHz on GPU.
    Returns (onset_u8 [B, USABLE, 88], frame_u8 [B, USABLE, 88]).
    """
    B = segs.shape[0]
    frames = makeFrame(segs, model.hopSize, model.windowSize)  # [B, 1, 691, 4096]
    m = frames.mean(dim=[1, 2, 3], keepdim=True)
    sd = frames.std(dim=[1, 2, 3], keepdim=True)
    fnorm = (frames - m) / (sd + 1e-8)

    with torch.amp.autocast("cuda", dtype=torch.bfloat16):
        feat = model.framewiseFeatureExtractor(fnorm).contiguous()
        feat = feat.view(B, *feat.shape[-3:])
        ctx = model.backbone(feat, outputIndices=target_midi_t)
        s_batch, s_skip = model.scorer(ctx)

    s_f32 = s_batch.flatten(-2, -1).float()
    sn_f32 = s_skip.flatten(-2, -1).float()
    _, grad, _ = forward_backward(s_f32, sn_f32)  # [T_end, T_beg, B*90]

    T = grad.shape[0]
    # Keep 88 piano keys (indices 2..89; indices 0,1 are sustain & una corda pedals)
    grad_p = grad.view(T, T, B, 90)[:, :, :, 2:]  # [T_end, T_beg, B, 88]

    # Exact onset marginal: sum over all endPos >= beginPos
    onset_p = grad_p.sum(dim=0).clamp_(0.0, 1.0)  # [T_beg, B, 88]

    # Exact frame marginal: sum_{b <= t <= e} grad[e, b] via 2D cumsum
    cs_beg = torch.cumsum(grad_p, dim=1)
    cs_end = torch.flip(torch.cumsum(torch.flip(cs_beg, dims=[0]), dim=0), dims=[0])
    # diagonal over (dim0=T_end, dim1=T_beg) -> [B, 88, T] -> permute to [T, B, 88]
    frame_p = torch.diagonal(cs_end, dim1=0, dim2=1).permute(2, 0, 1).clamp_(0.0, 1.0)

    # Extract interior [MARGIN : MARGIN + USABLE] -> [B, USABLE, 88]
    on_mid = onset_p[MARGIN : MARGIN + USABLE].permute(1, 0, 2)
    fr_mid = frame_p[MARGIN : MARGIN + USABLE].permute(1, 0, 2)

    on_u8 = torch.round(on_mid * 255.0).to(torch.uint8).cpu().numpy()
    fr_u8 = torch.round(fr_mid * 255.0).to(torch.uint8).cpu().numpy()
    return on_u8, fr_u8


def extract_track(
    model,
    resampler,
    target_midi_t: torch.Tensor,
    pcm_path: Path,
    out_on: Path,
    out_fr: Path,
    batch_size: int,
    device: torch.device,
) -> tuple[int, float]:
    pcm22 = np.load(pcm_path).astype(np.float32) / 32768.0
    n_frames = len(pcm22) // HOP_IN
    if n_frames <= 0:
        return 0, 0.0

    # Resample 22.05 kHz -> 44.1 kHz on GPU (zero spectral loss since Transkun f_max=8kHz < 11.025kHz!)
    x22_t = torch.from_numpy(pcm22).to(device)
    x44_t = resampler(x22_t)
    del x22_t

    n_segs = math.ceil(n_frames / USABLE)
    need_end = (n_segs - 1) * USABLE * HOP_TK + SEG_SAMPLES
    pad_l = MARGIN * HOP_TK
    pad_r = max(0, need_end - (x44_t.shape[0] + pad_l))
    x_pad = F.pad(x44_t, (pad_l, pad_r))
    del x44_t

    full_on = np.zeros((n_segs * USABLE, 88), dtype=np.uint8)
    full_fr = np.zeros((n_segs * USABLE, 88), dtype=np.uint8)

    for b0 in range(0, n_segs, batch_size):
        b1 = min(n_segs, b0 + batch_size)
        chunks = []
        for k in range(b0, b1):
            s0 = k * USABLE * HOP_TK
            chunks.append(x_pad[s0 : s0 + SEG_SAMPLES])
        batch_t = torch.stack(chunks, dim=0).unsqueeze(1)  # [B, 1, SEG_SAMPLES]
        on_u8, fr_u8 = infer_batch_marginals(model, batch_t, target_midi_t)
        for j, k in enumerate(range(b0, b1)):
            f0 = k * USABLE
            full_on[f0 : f0 + USABLE] = on_u8[j]
            full_fr[f0 : f0 + USABLE] = fr_u8[j]

    del x_pad
    full_on = full_on[:n_frames]
    full_fr = full_fr[:n_frames]
    np.save(out_on, full_on)
    np.save(out_fr, full_fr)
    return n_frames, float((full_on > 127).sum())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="MAESTRO cache dir containing manifest.json")
    ap.add_argument("--out", required=True, help="Output directory for Transkun uint8 teacher cache")
    ap.add_argument("--split", default="train")
    ap.add_argument("--batch-size", type=int, default=8)
    ap.add_argument("--limit", type=int, default=0, help="0 = all tracks")
    args = ap.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Transkun teacher extraction on {device} ({torch.cuda.get_device_name(0) if device.type == 'cuda' else 'CPU'})", flush=True)

    data_dir = Path(args.data)
    out_dir = Path(args.out) / args.split
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest = json.loads((data_dir / "manifest.json").read_text(encoding="utf-8"))
    entries = manifest[args.split]
    if args.limit > 0:
        entries = entries[: args.limit]

    model = load_transkun_gpu(device)
    resampler = torchaudio.transforms.Resample(SR_IN, SR_TK).to(device)
    target_midi_t = torch.tensor(model.targetMIDIPitch, device=device)

    t_all = time.perf_counter()
    done_sec = 0.0
    skipped = 0
    for idx, e in enumerate(entries, 1):
        uid = e["uid"]
        pcm_p = data_dir / args.split / f"{uid}.pcm16.npy"
        out_on = out_dir / f"{uid}.tk_on.u8.npy"
        out_fr = out_dir / f"{uid}.tk_fr.u8.npy"
        if out_on.exists() and out_fr.exists():
            skipped += 1
            done_sec += e["sec"]
            continue

        t0 = time.perf_counter()
        n_frames, n_on = extract_track(
            model, resampler, target_midi_t, pcm_p, out_on, out_fr, args.batch_size, device
        )
        dt = time.perf_counter() - t0
        done_sec += e["sec"]

        # Quick alignment sanity check on the very first newly extracted track
        extra = ""
        if idx - skipped == 1:
            notes = np.load(data_dir / args.split / f"{uid}.notes.npy")
            tk_on = np.load(out_on).astype(np.float32) / 255.0
            gt_on = np.zeros_like(tk_on)
            for p, s, _, _ in notes:
                f0 = int(round(s * SR_IN / HOP_IN))
                if 0 <= f0 < len(gt_on) and 0 <= int(p) < 88:
                    gt_on[f0, int(p)] = 1.0
            g_dil = gt_on > 0.5
            g_dil[1:] |= gt_on[:-1] > 0.5
            g_dil[:-1] |= gt_on[1:] > 0.5
            tp = np.sum((tk_on >= 0.35) & g_dil)
            fp = np.sum((tk_on >= 0.35) & (~g_dil))
            fn = np.sum((tk_on < 0.35) & (gt_on > 0.5))
            f1 = 2 * tp / max(1, 2 * tp + fp + fn)
            extra = f" | sanity +-1f onset F1 vs GT={f1:.4f}"

        if idx % 10 == 0 or idx == len(entries) or extra:
            elapsed = time.perf_counter() - t_all
            rate_x = done_sec / max(1e-3, elapsed)
            print(
                f"  [{idx:3d}/{len(entries)}] {uid[:36]:36s} ({e['sec']:5.1f}s -> {dt:4.1f}s) "
                f"| total={done_sec/3600:.2f}h, {rate_x:.0f}x RT, elapsed={elapsed/60:.1f}m{extra}",
                flush=True,
            )

    print(
        f"DONE! Extracted {len(entries) - skipped} tracks (skipped {skipped}) "
        f"in {(time.perf_counter() - t_all)/60:.1f} min -> {out_dir}",
        flush=True,
    )


if __name__ == "__main__":
    main()
