/**
 * Acoustic Engine 4.0 — DG Concert-Grand Studio Mastering Stage (`WorkerMasterLimiter`).
 *
 * Calibrated to Deutsche Grammophon / Decca solo concert-grand dynamic targets
 * (`-17..-21 LUFS`, `Crest 18–22 dB`, zero Classical brickwall squashing):
 *  1. `+5.0 dB` monitor gain (restores `+4.0 dB` of concert-grand headroom vs Engine 3.0's `+9.0 dB`)
 *  2. Ultra-transparent linked-stereo gentle glue compressor (`-2.5 dB` threshold, `6 dB` soft knee,
 *     `1.5:1` ratio, `8 ms` attack / `200 ms` release -> 100% bit-linear below `-5.5 dBFS`!)
 *  3. True `3.0 ms` lookahead peak guard (`-1.0 dBFS` = `0.89125` ceiling, O(1) monotonic sliding
 *     max deque) so Mozart/Beethoven stay at `0.0 dB` brickwall GR while extreme fortissimo climaxes
 *     never hard-clip at DAC outputs.
 *  4. Belt-and-suspenders C1 safety ceiling at `0.95` (untouched in normal operation).
 */

const LN10_INV_20 = 20 / Math.LN10; // 8.685889638...
const DB_TO_LN = Math.LN10 / 20; // 0.11512925464970229...

export const MASTER_MONITOR_GAIN_DB = 5.0;
export const MASTER_COMP_THRESHOLD_DB = -2.5;
export const MASTER_COMP_KNEE_DB = 6.0;
export const MASTER_COMP_RATIO = 1.5;
export const MASTER_LIMITER_CEILING_DB = -1.0;

export class WorkerMasterLimiter {
  private readonly monitorGain = Math.pow(10, MASTER_MONITOR_GAIN_DB / 20);
  private readonly atkCoeff: number;
  private readonly relCoeff: number;
  private readonly lookahead: number;
  private readonly ringMask = 255;
  private readonly delayL = new Float32Array(256);
  private readonly delayR = new Float32Array(256);
  private readonly dqIdx = new Int32Array(256);
  private readonly dqVal = new Float32Array(256);
  private readonly limAtkCoeff: number;
  private readonly limRelCoeff: number;
  private envDb = -28;
  private limGain = 1.0;
  private writePos = 0;
  private sampleIndex = 0;
  private dqHead = 0;
  private dqTail = 0;
  private minLimGainSeen = 1.0;
  private maxCompGrSeenDb = 0.0;

  constructor(sampleRate: number) {
    const sr = sampleRate || 48000;
    this.atkCoeff = 1 - Math.exp(-1 / (0.008 * sr));
    this.relCoeff = 1 - Math.exp(-1 / (0.20 * sr));
    // 3.0 ms lookahead (132 samples @ 44.1 kHz, 144 samples @ 48 kHz; fits inside 256-sample ring)
    this.lookahead = Math.max(32, Math.min(200, Math.round(0.003 * sr)));
    // Settle ~99% of gain reduction smoothly within the 3 ms lookahead window -> zero overshoot & zero click
    this.limAtkCoeff = 1 - Math.exp(-4.6 / this.lookahead);
    this.limRelCoeff = 1 - Math.exp(-1 / (0.095 * sr));
  }

  get latencySamples(): number {
    return this.lookahead;
  }

  /** Peak lookahead brickwall gain reduction observed since last `reset()` (dB, `>= 0`). */
  get maxLimiterGrDb(): number {
    return this.minLimGainSeen >= 0.999999 ? 0 : -Math.log(this.minLimGainSeen) * LN10_INV_20;
  }

  /** Peak gentle bus-compressor gain reduction observed since last `reset()` (dB, `>= 0`). */
  get maxCompGrDb(): number {
    return this.maxCompGrSeenDb;
  }

  reset(): void {
    this.envDb = -28;
    this.limGain = 1.0;
    this.writePos = 0;
    this.sampleIndex = 0;
    this.dqHead = 0;
    this.dqTail = 0;
    this.minLimGainSeen = 1.0;
    this.maxCompGrSeenDb = 0.0;
    this.delayL.fill(0);
    this.delayR.fill(0);
  }

  processInPlace(bufL: Float32Array, bufR: Float32Array, offset: number, frames: number): void {
    const mon = this.monitorGain;
    const atk = this.atkCoeff;
    const rel = this.relCoeff;
    const thresh = MASTER_COMP_THRESHOLD_DB; // -2.5 dBFS
    const halfKnee = MASTER_COMP_KNEE_DB * 0.5; // 3.0 dB -> 100% transparent linear below -5.5 dBFS
    const kneeStartDb = thresh - halfKnee; // -5.5 dBFS
    const slope = 1 - 1 / MASTER_COMP_RATIO; // 1/3 (gentle 1.5:1 glue)
    const kneeFactor = slope / (4 * halfKnee);
    const kneeLinear = Math.pow(10, kneeStartDb / 20); // ~0.53088
    const ceiling = Math.pow(10, MASTER_LIMITER_CEILING_DB / 20); // ~0.89125 (-1.0 dBFS)
    const clipKnee = 0.90;
    const clipHeadroom = 0.95 - clipKnee;

    const look = this.lookahead;
    const mask = this.ringMask;
    const delayL = this.delayL;
    const delayR = this.delayR;
    const dqIdx = this.dqIdx;
    const dqVal = this.dqVal;
    const limAtk = this.limAtkCoeff;
    const limRel = this.limRelCoeff;

    let envDb = this.envDb;
    let limGain = this.limGain;
    let wp = this.writePos;
    let sIdx = this.sampleIndex;
    let dqH = this.dqHead;
    let dqT = this.dqTail;
    let minLim = this.minLimGainSeen;
    let maxCompGr = this.maxCompGrSeenDb;

    for (let i = 0; i < frames; i++) {
      const idx = offset + i;
      let l = bufL[idx] * mon;
      let r = bufR[idx] * mon;

      const al0 = l < 0 ? -l : l;
      const ar0 = r < 0 ? -r : r;
      const peak0 = al0 > ar0 ? al0 : ar0;

      // 1. Gentle concert-hall bus glue (100% bit-linear fast-path below -5.5 dBFS while keeping
      //    envDb floored at -28 dB so sudden fortissimo bursts never outrun the attack envelope!)
      if (peak0 <= kneeLinear && envDb <= kneeStartDb) {
        envDb += rel * (-28 - envDb);
      } else {
        const inDb = peak0 > 1e-6 ? Math.log(peak0) * LN10_INV_20 : -96;
        const clampedInDb = inDb < -28 ? -28 : inDb;
        const coeff = clampedInDb > envDb ? atk : rel;
        envDb += coeff * (clampedInDb - envDb);

        const over = envDb - thresh;
        if (over > -halfKnee) {
          const grDb =
            over < halfKnee ? kneeFactor * (over + halfKnee) * (over + halfKnee) : slope * over;
          if (grDb > maxCompGr) maxCompGr = grDb;
          const gain = Math.exp(-grDb * DB_TO_LN);
          l *= gain;
          r *= gain;
        }
      }

      // 2. Write stereo sample into 3 ms lookahead ring & update O(1) sliding max deque
      const al1 = l < 0 ? -l : l;
      const ar1 = r < 0 ? -r : r;
      const cPeak = al1 > ar1 ? al1 : ar1;

      delayL[wp] = l;
      delayR[wp] = r;

      while (dqH !== dqT && dqVal[(dqT - 1) & mask] <= cPeak) {
        dqT = (dqT - 1) & mask;
      }
      dqIdx[dqT] = sIdx;
      dqVal[dqT] = cPeak;
      dqT = (dqT + 1) & mask;

      const expiredBefore = sIdx - look;
      while (dqH !== dqT && dqIdx[dqH] <= expiredBefore) {
        dqH = (dqH + 1) & mask;
      }

      const rp = (wp - look) & mask;
      let dL = delayL[rp];
      let dR = delayR[rp];

      // 3. Smooth -1.0 dBFS lookahead peak guard (0.0 dB GR unless true peak exceeds -1.0 dBFS!)
      const winPeak = dqH !== dqT ? dqVal[dqH] : 0;
      const targetLim = winPeak > ceiling ? ceiling / winPeak : 1.0;
      if (targetLim < limGain) {
        limGain += limAtk * (targetLim - limGain);
        if (limGain < targetLim) limGain = targetLim;
      } else if (limGain < 0.99995) {
        limGain += limRel * (targetLim - limGain);
        if (limGain > 0.99995 && targetLim === 1.0) limGain = 1.0;
      }

      if (limGain < 1.0) {
        if (limGain < minLim) minLim = limGain;
        dL *= limGain;
        dR *= limGain;
      }

      // 4. Belt-and-suspenders C1 safety ceiling (untouched in normal operation)
      const adL = dL < 0 ? -dL : dL;
      if (adL > clipKnee) {
        const y = clipKnee + clipHeadroom * Math.tanh((adL - clipKnee) / clipHeadroom);
        dL = dL < 0 ? -y : y;
      }
      const adR = dR < 0 ? -dR : dR;
      if (adR > clipKnee) {
        const y = clipKnee + clipHeadroom * Math.tanh((adR - clipKnee) / clipHeadroom);
        dR = dR < 0 ? -y : y;
      }

      bufL[idx] = dL;
      bufR[idx] = dR;

      wp = (wp + 1) & mask;
      sIdx++;
    }

    this.envDb = envDb;
    this.limGain = limGain;
    this.writePos = wp;
    this.sampleIndex = sIdx;
    this.dqHead = dqH;
    this.dqTail = dqT;
    this.minLimGainSeen = minLim;
    this.maxCompGrSeenDb = maxCompGr;
  }
}
