import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../../engine/arpeggio';
import { UNDAMPED_TREBLE_MIDI } from '../../engine/performance/playback';
import { handsFor } from '../../engine/scoreStructure';

export const NOTE_COUNT = 88;
export const MIN_MIDI = 21;
export const MAX_MIDI = 108;

// Mirrors SympatheticResonanceEngine (src/engine/sympatheticResonance.ts):
// Harmonically coupled sympathetic string intervals in semitones.
export const SYMP_INTERVALS = new Map<number, number>([
  [12, 1.0],
  [19, 0.78],
  [24, 0.66],
  [7, 0.54],
  [28, 0.48],
  [31, 0.4],
  [16, 0.38],
  [5, 0.34],
  [36, 0.3],
  [4, 0.28],
]);

export interface GrandNoteEvent {
  start: number;
  keyEnd: number;
  ringEnd: number;
  latestRing: number;
  pitch: number;
  velocity: number; // 0..1
  hand: 1 | 2; // 1 = RH, 2 = LH
  unaCorda: number;
}

export interface GrandTimeline {
  events: GrandNoteEvent[];
  sustainSpans: Array<[number, number]>;
  unaCordaSpans: Array<[number, number]>;
  duration: number;
}

export interface SoundboardPulse {
  pitch: number;
  energy: number;
  age: number;
  sympathetic: number; // 0 = direct strike (amber-gold), 1 = sympathetic (cyan-aqua)
}

function mergeSpans(spans: Array<[number, number]>, gap = 0.06): Array<[number, number]> {
  if (!spans.length) return [];
  spans.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [spans[0]];
  for (let i = 1; i < spans.length; i++) {
    const prev = merged[merged.length - 1];
    if (spans[i][0] <= prev[1] + gap) {
      if (spans[i][1] > prev[1]) prev[1] = spans[i][1];
    } else {
      merged.push(spans[i]);
    }
  }
  return merged;
}

function inSpans(spans: Array<[number, number]>, time: number): boolean {
  let lo = 0;
  let hi = spans.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const [s, e] = spans[mid];
    if (time < s) hi = mid - 1;
    else if (time > e) lo = mid + 1;
    else return true;
  }
  return false;
}

/**
 * Prepares a deterministic playback timeline (note strikes, key releases,
 * sustain/una-corda pedal spans, and left/right hand assignments) for the 3D
 * Steinway Model D-274 stage.
 */
export function prepareGrandTimeline(midi: Midi | null, notes: SimpleNote[]): GrandTimeline {
  const pitched: SimpleNote[] = [];
  let sorted = true;
  let prevS = -Infinity;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    if (n.p >= MIN_MIDI && n.p <= MAX_MIDI && n.ch !== 9) {
      if (n.s < prevS) sorted = false;
      prevS = n.s;
      pitched.push(n);
    }
  }
  if (!sorted) pitched.sort((a, b) => a.s - b.s);

  const handMap = midi ? handsFor(midi, pitched).hand : null;
  const sustainRaw: Array<[number, number]> = [];
  const unaCordaRaw: Array<[number, number]> = [];

  let latestRing = 0;
  const events: GrandNoteEvent[] = pitched.map((n) => {
    const keyDur = Math.max(0.03, Math.min(n.keyDuration ?? n.d, n.d));
    const ringDur = Math.max(keyDur, Math.max(0.06, n.d));
    const keyEnd = n.s + keyDur;
    const ringEnd = n.s + ringDur;
    if (ringEnd > latestRing) latestRing = ringEnd;

    const extended = n.keyDuration !== undefined && n.d > n.keyDuration + 0.03;
    const partial = (n.pedalRelease ?? 0) > 0.05;
    if (extended || partial) {
      const pedStart = Math.max(0, n.s + (n.keyDuration ?? 0.03));
      if (ringEnd > pedStart + 0.02) sustainRaw.push([pedStart, ringEnd]);
    }
    const uc = n.unaCorda ?? 0;
    if (uc > 0.05) {
      unaCordaRaw.push([n.s, ringEnd]);
    }

    const assigned = handMap?.get(n);
    const hand: 1 | 2 = assigned ? (assigned === 'right' ? 1 : 2) : n.p >= 60 ? 1 : 2;
    return {
      start: n.s,
      keyEnd,
      ringEnd,
      latestRing,
      pitch: n.p,
      velocity: Math.max(0.18, Math.min(1.0, (n.v ?? 78) / 108)),
      hand,
      unaCorda: uc,
    };
  });

  return {
    events,
    sustainSpans: mergeSpans(sustainRaw, 0.06),
    unaCordaSpans: mergeSpans(unaCordaRaw, 0.08),
    duration: latestRing,
  };
}

function upperBoundStart(events: GrandNoteEvent[], time: number): number {
  let lo = 0;
  let hi = events.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (events[mid].start <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Standing-wave harmonic mode on receiver string `receiverMidi` excited by
 * struck string `sourceMidi` at a consonant interval.
 */
export function sympatheticHarmonicMode(sourceMidi: number, receiverMidi: number): number {
  const diff = sourceMidi - receiverMidi;
  if (diff <= 0) {
    // Upper open string vibrates primarily at its fundamental or 2nd partial
    const abs = -diff;
    return abs === 7 || abs === 5 ? 2 : 1;
  }
  // Lower open string vibrates at the matching upper partial node pattern
  switch (diff) {
    case 12:
      return 2; // octave -> 2nd harmonic
    case 19:
      return 3; // 12th   -> 3rd harmonic
    case 24:
      return 4; // 2-oct  -> 4th harmonic
    case 28:
      return 5; // 17th   -> 5th harmonic
    case 31:
      return 6; // 19th   -> 6th harmonic
    case 36:
      return 4; // 3-oct  -> 4th visual harmonic (clear standing nodes)
    case 7:
      return 3; // 5th    -> shared 3rd/2nd partial
    case 16:
      return 5; // 10th   -> shared 5th partial
    case 5:
      return 4; // 4th    -> shared 4th/3rd partial
    case 4:
      return 5; // M3     -> shared 5th/4th partial
    default:
      return 2;
  }
}

export const MAX_SOUNDBOARD_PULSES = 12;

/**
 * Real-time 88-string + 68-damper + 88-hammer + 3-pedal acoustic state engine.
 * Synchronizes smoothly with playback clocks (including seek/pause) and merges
 * live interactive keyboard strikes, string plucks, and manual sustain pedal.
 */
export class GrandPianoPhysics {
  readonly keyDepress = new Float32Array(NOTE_COUNT);
  readonly hammerPos = new Float32Array(NOTE_COUNT);
  readonly hammerVel = new Float32Array(NOTE_COUNT);
  readonly damperLift = new Float32Array(NOTE_COUNT);
  readonly strikeEnergy = new Float32Array(NOTE_COUNT);
  readonly sympEnergy = new Float32Array(NOTE_COUNT);
  readonly sympTarget = new Float32Array(NOTE_COUNT);
  readonly harmonicMode = new Float32Array(NOTE_COUNT);
  readonly handTag = new Uint8Array(NOTE_COUNT);

  private readonly playbackHeld = new Uint8Array(NOTE_COUNT);
  private readonly manualHeld = new Uint8Array(NOTE_COUNT);
  private readonly pedaled = new Uint8Array(NOTE_COUNT);

  readonly pulses: SoundboardPulse[] = Array.from({ length: MAX_SOUNDBOARD_PULSES }, () => ({
    pitch: 60,
    energy: 0,
    age: 10,
    sympathetic: 0,
  }));
  private pulseCursor = 0;

  sustainDepth = 0;
  unaCordaDepth = 0;
  sostenutoDepth = 0;
  manualSustain = false;
  playbackSustain = false;
  playbackUnaCorda = false;

  activeStruckCount = 0;
  activeResonanceCount = 0;
  totalEnergy = 0;

  private timeline: GrandTimeline = {
    events: [],
    sustainSpans: [],
    unaCordaSpans: [],
    duration: 0,
  };
  private lastSongTime = -1;
  private lastTriggeredIdx = 0;

  constructor() {
    this.harmonicMode.fill(1);
    for (let i = 0; i < NOTE_COUNT; i++) {
      if (i + MIN_MIDI >= UNDAMPED_TREBLE_MIDI) this.damperLift[i] = 1;
    }
  }

  setTimeline(timeline: GrandTimeline) {
    this.timeline = timeline;
    this.lastSongTime = -1;
    this.lastTriggeredIdx = 0;
    this.playbackHeld.fill(0);
    this.playbackSustain = false;
    this.playbackUnaCorda = false;
  }

  reset() {
    this.keyDepress.fill(0);
    this.hammerPos.fill(0);
    this.hammerVel.fill(0);
    this.strikeEnergy.fill(0);
    this.sympEnergy.fill(0);
    this.sympTarget.fill(0);
    this.harmonicMode.fill(1);
    this.handTag.fill(0);
    this.playbackHeld.fill(0);
    this.manualHeld.fill(0);
    this.pedaled.fill(0);
    for (let i = 0; i < NOTE_COUNT; i++) {
      this.damperLift[i] = i + MIN_MIDI >= UNDAMPED_TREBLE_MIDI ? 1 : 0;
    }
    for (const p of this.pulses) {
      p.energy = 0;
      p.age = 10;
    }
    this.sustainDepth = 0;
    this.unaCordaDepth = 0;
    this.sostenutoDepth = 0;
    this.playbackSustain = false;
    this.playbackUnaCorda = false;
    this.lastSongTime = -1;
    this.lastTriggeredIdx = 0;
    this.activeStruckCount = 0;
    this.activeResonanceCount = 0;
    this.totalEnergy = 0;
  }

  setManualSustain(down: boolean) {
    const wasDown = this.isSustainDown();
    this.manualSustain = down;
    const isDown = this.isSustainDown();
    if (isDown && !wasDown) this.onPedalDown();
    else if (!isDown && wasDown) this.onPedalUp();
  }

  isSustainDown(): boolean {
    return this.manualSustain || this.playbackSustain;
  }

  private emitPulse(pitch: number, energy: number, sympathetic: number) {
    const slot = this.pulses[this.pulseCursor];
    this.pulseCursor = (this.pulseCursor + 1) % MAX_SOUNDBOARD_PULSES;
    slot.pitch = pitch;
    slot.energy = Math.min(1, energy);
    slot.age = 0;
    slot.sympathetic = sympathetic;
  }

  private onPedalDown() {
    for (let i = 0; i < NOTE_COUNT; i++) {
      if (this.playbackHeld[i] || this.manualHeld[i]) {
        this.pedaled[i] = 1;
      }
    }
  }

  private onPedalUp() {
    for (let i = 0; i < NOTE_COUNT; i++) {
      if (i + MIN_MIDI < UNDAMPED_TREBLE_MIDI && !this.playbackHeld[i] && !this.manualHeld[i]) {
        this.pedaled[i] = 0;
      }
    }
  }

  private exciteSympathetic(sourceMidi: number, velocity: number, resonanceEnabled: boolean) {
    if (!resonanceEnabled) return;
    const sustain = this.isSustainDown();
    const srcIdx = sourceMidi - MIN_MIDI;

    // 1. Cross-string coupling onto all currently undamped strings (finger-held, pedaled, or top treble)
    let coupled = 0;
    for (let uIdx = 0; uIdx < NOTE_COUNT; uIdx++) {
      if (uIdx === srcIdx) continue;
      const uMidi = uIdx + MIN_MIDI;
      const isUndamped =
        sustain ||
        this.playbackHeld[uIdx] === 1 ||
        this.manualHeld[uIdx] === 1 ||
        this.pedaled[uIdx] === 1 ||
        uMidi >= UNDAMPED_TREBLE_MIDI;
      if (!isUndamped) continue;

      const weight = SYMP_INTERVALS.get(Math.abs(uMidi - sourceMidi));
      if (!weight) continue;

      const heldDirectly = this.playbackHeld[uIdx] === 1 || this.manualHeld[uIdx] === 1;
      // Held silent bass keys or open sustain pedal strings bloom clearly; undamped top treble shimmers softly
      const receiverGain = heldDirectly ? 1.0 : sustain ? 0.72 : 0.45;
      const amount = Math.min(1.0, velocity * weight * receiverGain * 0.92);
      if (amount > 0.09) {
        if (amount > this.sympTarget[uIdx]) {
          this.sympTarget[uIdx] = amount;
          if (this.strikeEnergy[uIdx] < 0.25) {
            this.harmonicMode[uIdx] = sympatheticHarmonicMode(sourceMidi, uMidi);
          }
        }
        coupled++;
      }
    }

    // 2. When sustain pedal lifts all 68 dampers, guarantee rich acoustic open-harp halo
    //    (especially sympathetic lower-octave/12th bass bridge coupling + Steinway duplex shimmer)
    if (sustain && coupled > 0) {
      const lowerOct = sourceMidi - 12;
      if (lowerOct >= MIN_MIDI) {
        const idx = lowerOct - MIN_MIDI;
        const boost = Math.min(1, velocity * 0.78);
        if (boost > this.sympTarget[idx]) {
          this.sympTarget[idx] = boost;
          if (this.strikeEnergy[idx] < 0.25) this.harmonicMode[idx] = 2;
        }
        this.emitPulse(lowerOct, boost * 0.7, 1);
      }
      const upperOct = sourceMidi + 12;
      if (upperOct <= MAX_MIDI) {
        const idx = upperOct - MIN_MIDI;
        const boost = Math.min(1, velocity * 0.68);
        if (boost > this.sympTarget[idx]) {
          this.sympTarget[idx] = boost;
          if (this.strikeEnergy[idx] < 0.25) this.harmonicMode[idx] = 1;
        }
      }
    }
  }

  private strikeNote(
    midi: number,
    velocity: number,
    hand: 1 | 2 | 3,
    withHammer: boolean,
    resonanceEnabled: boolean,
  ) {
    const idx = midi - MIN_MIDI;
    if (idx < 0 || idx >= NOTE_COUNT) return;
    this.strikeEnergy[idx] = Math.min(
      1.0,
      Math.max(this.strikeEnergy[idx] * 0.45 + velocity, velocity),
    );
    this.harmonicMode[idx] = 1;
    this.handTag[idx] = hand;
    if (withHammer) {
      this.hammerPos[idx] = 1.0;
      this.hammerVel[idx] = 0;
    }
    if (this.isSustainDown() || midi >= UNDAMPED_TREBLE_MIDI) {
      this.pedaled[idx] = 1;
    }
    this.emitPulse(midi, velocity, 0);
    this.exciteSympathetic(midi, velocity, resonanceEnabled);
  }

  triggerManualNote(
    midi: number,
    velocity = 0.85,
    kind: 'key' | 'pluck' = 'key',
    resonanceEnabled = true,
  ) {
    const idx = midi - MIN_MIDI;
    if (idx < 0 || idx >= NOTE_COUNT) return;
    if (kind === 'key') {
      this.manualHeld[idx] = 1;
    } else if (midi >= UNDAMPED_TREBLE_MIDI || this.isSustainDown()) {
      this.pedaled[idx] = 1;
    } else {
      // Plucking a string directly inside the open harp rings freely like a finger-plucked harp string
      this.pedaled[idx] = 1;
    }
    this.strikeNote(midi, velocity, 3, kind === 'key', resonanceEnabled);
  }

  releaseManualNote(midi: number) {
    const idx = midi - MIN_MIDI;
    if (idx < 0 || idx >= NOTE_COUNT) return;
    this.manualHeld[idx] = 0;
    if (!this.isSustainDown() && midi < UNDAMPED_TREBLE_MIDI && !this.playbackHeld[idx]) {
      this.pedaled[idx] = 0;
    }
  }

  /**
   * Advances physical simulation by `dt` seconds at playback clock `songTime`.
   */
  step(songTime: number, dt: number, isPlaying: boolean, resonanceEnabled: boolean) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const events = this.timeline.events;
    const prevSustain = this.isSustainDown();

    // 1. Synchronize playback timeline events (with clean seek/scrub handling)
    if (events.length > 0 && songTime >= 0) {
      const jumpedBack = songTime < this.lastSongTime - 0.04;
      const jumpedForward = this.lastSongTime >= 0 && songTime > this.lastSongTime + 0.65;

      if (this.lastSongTime < 0 || jumpedBack || jumpedForward) {
        // Reconstruct instantaneous playback state cleanly after a seek or cold entry
        this.playbackHeld.fill(0);
        if (jumpedBack || jumpedForward) {
          for (let i = 0; i < NOTE_COUNT; i++) {
            if (!this.manualHeld[i]) {
              this.strikeEnergy[i] *= 0.15;
              this.sympEnergy[i] *= 0.15;
              this.sympTarget[i] = 0;
            }
          }
        }
        this.playbackSustain = inSpans(this.timeline.sustainSpans, songTime);
        this.playbackUnaCorda = inSpans(this.timeline.unaCordaSpans, songTime);

        const endIdx = upperBoundStart(events, songTime);
        // Back-scan recently sounding notes to seed realistic decay after a seek
        for (let i = endIdx - 1; i >= 0 && events[i].latestRing > songTime - 0.05; i--) {
          const ev = events[i];
          if (ev.ringEnd > songTime) {
            const age = songTime - ev.start;
            const idx = ev.pitch - MIN_MIDI;
            const pitchNorm = idx / 87;
            const tau = 4.6 - 3.3 * pitchNorm;
            const decayed = ev.velocity * Math.exp(-age / tau);
            if (decayed > this.strikeEnergy[idx]) {
              this.strikeEnergy[idx] = decayed;
              this.handTag[idx] = ev.hand;
            }
            if (ev.keyEnd > songTime) this.playbackHeld[idx] = 1;
            else if (this.isSustainDown() || ev.pitch >= UNDAMPED_TREBLE_MIDI)
              this.pedaled[idx] = 1;
          }
        }
        this.lastTriggeredIdx = endIdx;
      } else {
        // Normal monotonic playback: update sustain / una corda and fire newly started notes
        this.playbackSustain =
          isPlaying || songTime > 0 ? inSpans(this.timeline.sustainSpans, songTime) : false;
        this.playbackUnaCorda =
          isPlaying || songTime > 0 ? inSpans(this.timeline.unaCordaSpans, songTime) : false;

        this.playbackHeld.fill(0);
        const endIdx = upperBoundStart(events, songTime);
        // Fire new note onsets since last frame
        for (let i = this.lastTriggeredIdx; i < endIdx; i++) {
          const ev = events[i];
          this.strikeNote(ev.pitch, ev.velocity, ev.hand, true, resonanceEnabled);
        }
        this.lastTriggeredIdx = endIdx;

        // Mark currently depressed playback keys
        for (let i = endIdx - 1; i >= 0 && events[i].latestRing > songTime; i--) {
          const ev = events[i];
          if (ev.keyEnd > songTime) {
            const idx = ev.pitch - MIN_MIDI;
            this.playbackHeld[idx] = 1;
            this.handTag[idx] = ev.hand;
          }
        }
      }
      this.lastSongTime = songTime;
    } else {
      this.playbackHeld.fill(0);
      this.playbackSustain = false;
      this.playbackUnaCorda = false;
    }

    const nowSustain = this.isSustainDown();
    if (nowSustain && !prevSustain) this.onPedalDown();
    else if (!nowSustain && prevSustain) this.onPedalUp();

    // 2. Smooth mechanical pedal interpolation
    const pedalRate = 1 - Math.exp(-safeDt * 18);
    this.sustainDepth += ((nowSustain ? 1 : 0) - this.sustainDepth) * pedalRate;
    this.unaCordaDepth += ((this.playbackUnaCorda ? 1 : 0) - this.unaCordaDepth) * pedalRate;
    this.sostenutoDepth += (0 - this.sostenutoDepth) * pedalRate;

    // 3. Advance per-string vibration, sympathetic coupling envelope, keys, hammers, and dampers
    const keyAttack = 1 - Math.exp(-safeDt * 42);
    const keyRelease = 1 - Math.exp(-safeDt * 22);
    const damperRate = 1 - Math.exp(-safeDt * 26);
    const hammerDrop = 1 - Math.exp(-safeDt * 18);
    const sympRise = 1 - Math.exp(-safeDt * 16);

    let struckCount = 0;
    let resonanceCount = 0;
    let sumEnergy = 0;

    for (let i = 0; i < NOTE_COUNT; i++) {
      const midi = i + MIN_MIDI;
      const pitchNorm = i / 87;
      const held = this.playbackHeld[i] === 1 || this.manualHeld[i] === 1;
      const undamped = midi >= UNDAMPED_TREBLE_MIDI || held || nowSustain || this.pedaled[i] === 1;

      // Key motion
      const targetKey = held ? 1 : 0;
      const kRate = targetKey > this.keyDepress[i] ? keyAttack : keyRelease;
      this.keyDepress[i] += (targetKey - this.keyDepress[i]) * kRate;
      if (this.keyDepress[i] < 0.002) this.keyDepress[i] = 0;

      // Hammer rebound
      if (this.hammerPos[i] > 0.001) {
        this.hammerPos[i] *= 1 - hammerDrop;
        if (this.hammerPos[i] < 0.002) this.hammerPos[i] = 0;
      }

      // Damper lift (permanently absent / open on F6..C8)
      const targetDamper = midi >= UNDAMPED_TREBLE_MIDI ? 1 : undamped ? 1 : 0;
      this.damperLift[i] += (targetDamper - this.damperLift[i]) * damperRate;

      // Register-calibrated string decay (thick copper bass sustains longer than crisp high steel)
      const tauOpen = 4.6 - 3.35 * pitchNorm; // ~4.6 s bass -> ~1.25 s high treble
      const tauDamp = 0.145 - 0.115 * pitchNorm; // ~145 ms bass felt -> ~30 ms treble felt
      const decayStrike = Math.exp(-safeDt / (undamped ? tauOpen : tauDamp));
      this.strikeEnergy[i] *= decayStrike;
      if (this.strikeEnergy[i] < 0.004) {
        this.strikeEnergy[i] = 0;
        if (!held) this.handTag[i] = 0;
      }

      // Sympathetic string resonance rise & decay
      if (!resonanceEnabled || !undamped) {
        this.sympTarget[i] = 0;
      } else {
        const tauSymp = 2.6 - 1.55 * pitchNorm;
        this.sympTarget[i] *= Math.exp(-safeDt / tauSymp);
        if (this.sympTarget[i] < 0.005) this.sympTarget[i] = 0;
      }

      if (this.sympTarget[i] > this.sympEnergy[i]) {
        this.sympEnergy[i] += (this.sympTarget[i] - this.sympEnergy[i]) * sympRise;
      } else {
        const decaySymp = Math.exp(-safeDt / (undamped ? 2.2 - 1.2 * pitchNorm : tauDamp));
        this.sympEnergy[i] *= decaySymp;
      }
      if (this.sympEnergy[i] < 0.004) this.sympEnergy[i] = 0;

      if (this.strikeEnergy[i] > 0.06) struckCount++;
      else if (this.sympEnergy[i] > 0.07) resonanceCount++;
      sumEnergy += this.strikeEnergy[i] + this.sympEnergy[i] * 0.65;
    }

    // 4. Advance acoustic wavefront pulses radiating across the harp & soundboard
    for (const p of this.pulses) {
      if (p.energy > 0.004) {
        p.age += safeDt;
        p.energy *= Math.exp(-safeDt * 1.18);
        if (p.energy < 0.004 || p.age > 2.4) p.energy = 0;
      }
    }

    this.activeStruckCount = struckCount;
    this.activeResonanceCount = resonanceCount;
    this.totalEnergy = Math.min(1.0, sumEnergy / 6.0);
  }
}
