/**
 * Acoustic Engine 4.0 — Concert-Hall Dynamic Early/Diffuse Send & Micro-Acoustics Helpers.
 *
 * 1. `DynamicHallSendController`: Modulates Stage 1 (0–171 ms Early Reflections) vs Stage 2
 *    (171 ms+ Diffuse Hall Tail) independently at zero extra FFT cost:
 *      - Dense dry Baroque/Classical runs (high strike density & low pedal): gently ducks the
 *        diffuse hall tail by up to `-2.0 dB` (`0.794x`) while keeping Stage 1 early reflections
 *        at full clarity!
 *      - Slow pedaled Romantic/Impressionist chords (low-moderate density & high pedal): blooms
 *        the diffuse hall tail by up to `+1.5 dB` (`1.188x`) for lush concert-hall envelopment!
 * 2. `computeStrikeMicroVariation`: Deterministic, stereo-phase-locked duplex micro-detuning,
 *    rapid-repeat sample-start micro-jitter, and felt cutoff variation.
 */

const DB_MINUS_2 = Math.pow(10, -2.0 / 20); // ~0.7943
const DB_PLUS_1_5 = Math.pow(10, 1.5 / 20); // ~1.1885

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export interface DynamicHallGains {
  earlyWet: number;
  diffuseWet: number;
}

export class DynamicHallSendController {
  private noteRateEma = 0; // smoothed strikes/sec
  private pedalSmooth = 0;
  private diffuseScale = 1.0;
  private pendingStrikes = 0;

  reset(): void {
    this.noteRateEma = 0;
    this.pedalSmooth = 0;
    this.diffuseScale = 1.0;
    this.pendingStrikes = 0;
  }

  noteOn(): void {
    this.pendingStrikes++;
  }

  setPedalDepth(depth: number): void {
    const d = clamp(depth, 0, 1);
    // Track pedal target cleanly; smoothed per convolution block
    this.pedalSmooth = 0.72 * this.pedalSmooth + 0.28 * d;
  }

  get currentDiffuseScale(): number {
    return this.diffuseScale;
  }

  /**
   * Computes smooth, click-free `{ earlyWet, diffuseWet }` gains for one convolution block
   * (`blockDurSec ≈ 1024 / 48000 ≈ 0.0213 s`).
   */
  stepBlock(baseWet: number, blockDurSec: number, currentPedalDepth: number): DynamicHallGains {
    if (baseWet <= 0.0005) {
      this.pendingStrikes = 0;
      return { earlyWet: 0, diffuseWet: 0 };
    }
    const dt = Math.max(1e-3, blockDurSec);
    const instRate = this.pendingStrikes / dt;
    this.pendingStrikes = 0;

    // 0.75 s integration window for note density, 0.35 s for pedal state
    const rateAlpha = 1.0 - Math.exp(-dt / 0.75);
    this.noteRateEma += rateAlpha * (instRate - this.noteRateEma);

    const pedAlpha = 1.0 - Math.exp(-dt / 0.35);
    const pedTarget = clamp(currentPedalDepth, 0, 1);
    this.pedalSmooth += pedAlpha * (pedTarget - this.pedalSmooth);

    // Dry dense passages (rate 6..14 notes/s, pedal < 0.25) -> duck diffuse tail up to -2.0 dB
    const dryFactor = clamp((0.30 - this.pedalSmooth) / 0.30, 0, 1);
    const denseFactor = clamp((this.noteRateEma - 5.5) / 7.5, 0, 1);
    const duckAmount = dryFactor * denseFactor;

    // Slow pedaled passages (rate <= 5.5 notes/s, pedal > 0.50) -> bloom diffuse tail up to +1.5 dB
    const pedFactor = clamp((this.pedalSmooth - 0.45) / 0.50, 0, 1);
    const slowFactor = clamp((6.0 - this.noteRateEma) / 4.5, 0, 1);
    const bloomAmount = pedFactor * slowFactor;

    const targetScale =
      1.0 + bloomAmount * (DB_PLUS_1_5 - 1.0) - duckAmount * (1.0 - DB_MINUS_2);

    // Smooth ~320 ms gain glide -> strictly click-free across 1024-sample convolution blocks
    const slewAlpha = 1.0 - Math.exp(-dt / 0.32);
    this.diffuseScale += slewAlpha * (targetScale - this.diffuseScale);

    return {
      earlyWet: baseWet,
      diffuseWet: Math.min(0.95, baseWet * this.diffuseScale),
    };
  }
}

export interface StrikeMicroVariation {
  detuneCents: number;
  cursorJitterSamples: number;
  fcJitterCents: number;
}

/**
 * Computes subtle phase-locked duplex micro-detuning (~±0.7c RMS) and rapid-repeat
 * sample-start / felt-cutoff micro-variation to layer seamlessly on top of Zone-Aware 3-Way RR.
 */
export function computeStrikeMicroVariation(
  sampleRate: number,
  isRapidRepeat: boolean,
  repeatRun: number,
  rand1: number,
  rand2: number,
): StrikeMicroVariation {
  if (isRapidRepeat) {
    const detuneCents = repeatRun & 1 ? 1 : -1;
    const maxJitter = Math.min(18, Math.round(0.00035 * sampleRate));
    const cursorJitterSamples = Math.round(rand1 * maxJitter);
    const fcJitterCents = Math.round((rand2 * 2 - 1) * 160);
    return { detuneCents, cursorJitterSamples, fcJitterCents };
  }
  const detuneCents = rand1 < 0.25 ? -1 : rand1 > 0.75 ? 1 : 0;
  return { detuneCents, cursorJitterSamples: 0, fcJitterCents: 0 };
}
