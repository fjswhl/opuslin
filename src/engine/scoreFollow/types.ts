/**
 * Shared types for Opuslin's real-time audio score following & automatic page-turning engine.
 *
 * Designed around a pluggable `AcousticFrontend` contract so the Stage 1 zero-download
 * DSP frontend, Stage 2 distilled causal ONNX frontend, and direct Web MIDI input all
 * drive the exact same alignment and page-turn state machine.
 */

import type { RawArpeggioAnnotation } from '../arpeggio';
import type { ScoreOrnament } from '../ornaments';

export type HandPracticeMode = 'both' | 'rh' | 'lh';
export type TurnTimingMode = 'early' | 'smart' | 'end';
export type FollowInputSource = 'mic' | 'system' | 'midi';
export type ScoreFollowEra = 'baroque' | 'classical' | 'romantic' | 'impressionist' | 'modern';

export interface ScoreFollowCompileOptions {
  ornaments?: ScoreOrnament[];
  arpeggios?: RawArpeggioAnnotation[];
  composer?: string;
  performanceNotes?: Array<{ p: number; s: number; d: number; v?: number; scoreTime?: number }>;
}

export interface AcousticObservation {
  /** Monotonic wall/audio time in seconds since session start. */
  timeSec: number;
  /** 88-key deconvolved onset activation (MIDI 21..108, non-negative, normalized). */
  onset88: Float32Array;
  /** 88-key deconvolved sustained/frame activation (MIDI 21..108, non-negative, normalized). */
  frame88: Float32Array;
  /** 12-bin L2-normalized pitch-class chroma (C=0..B=11). */
  chroma12: Float32Array;
  /** Aggregate half-wave rectified spectral flux (attack strength). */
  onsetStrength: number;
  /** Frame RMS level (0..1). */
  rms: number;
  /** Probability [0..1] that the frame contains pitched piano sound (vs silence/speech/noise). */
  pianoActivity: number;
  /** Current estimated piano tuning offset in cents relative to A4=440Hz. */
  tuningCents: number;
  /** True when frame is silent/ambient and should hold position rather than advance. */
  isSilent: boolean;
  /** True when `onset88` & `frame88` are calibrated [0..1] neural/MIDI key probabilities. */
  isNeural?: boolean;
}

export interface MidiNoteInput {
  timeSec: number;
  pitch: number; // MIDI 21..108
  velocity: number; // 0..127
  isNoteOn: boolean;
}

export interface ScoreEvent {
  /** Index in `CompiledScore.events` (0..E-1). */
  index: number;
  /** Nominal score time in seconds (from unfolded MIDI). */
  scoreTime: number;
  /** Nominal duration in seconds until the next event. */
  duration: number;
  /** Newly struck MIDI pitches (21..108) at this event. */
  onsetPitches: number[];
  /** Right-hand newly struck MIDI pitches. */
  rhOnsetPitches: number[];
  /** Left-hand newly struck MIDI pitches. */
  lhOnsetPitches: number[];
  /** All sounding MIDI pitches (onset + held from previous events). */
  activePitches: number[];
  /** Right-hand sounding pitches. */
  rhActivePitches: number[];
  /** Left-hand sounding pitches. */
  lhActivePitches: number[];
  /** 12-bin L2-normalized expected chroma for all active notes. */
  chromaBoth: Float32Array;
  /** 12-bin L2-normalized expected chroma for right hand. */
  chromaRh: Float32Array;
  /** 12-bin L2-normalized expected chroma for left hand. */
  chromaLh: Float32Array;
  /** Index into `followTimeline` bars (0..B-1). */
  timelineIndex: number;
  /** Printed measure number (1-based). */
  measureNumber: number;
  /** Engraved system row index (0-based). */
  rowIndex: number;
  /** Cue index within `timeline[timelineIndex].cues`, or -1 if none. */
  cueIndex: number;
  /** Repeat pass number (0, 1, ...). */
  pass: number;
  /** True if this is the first event of a printed measure (preferred global jump anchor). */
  isBarStart: boolean;
  /** Indices of alternate prior events that can legally transition here via repeat/volta skip or repeat-back. */
  repeatFrom: number[];
  /** Main + auxiliary MIDI pitches belonging to an ornament (trill/turn/mordent/tremolo) on this event. */
  ornamentPitches?: number[];
  /** True when this event is an annotated arpeggio or wide rolled/broken chord. */
  isArpeggio?: boolean;
  /** Expected roll / hand-asynchrony span in seconds (0 for unrolled simultaneous chords). */
  rolledSpanSec?: number;
  /** Per-pitch salience weights parallel to `onsetPitches` (melody & bass anchors weighted > 1.0). */
  pitchWeights?: Float32Array;
  /** Per-pitch salience weights parallel to `rhOnsetPitches`. */
  rhPitchWeights?: Float32Array;
  /** Per-pitch salience weights parallel to `lhOnsetPitches`. */
  lhPitchWeights?: Float32Array;
  /** Tempo/rubato duration elasticity factor (`1.0` nominal, `> 1.0` at cadences/phrase endings/rubato). */
  durationElasticity?: number;
  /** Musical phrase-ending / breath strength in `[0..1]` for natural page-turn timing. */
  phraseBreath?: number;
}

export type FollowJumpKind = 'none' | 'repeat' | 'local_retry' | 'phrase_reloc' | 'global';

export interface CompiledBarSpan {
  timelineIndex: number;
  measureNumber: number;
  rowIndex: number;
  pass: number;
  scoreStart: number;
  scoreEnd: number;
  firstEventIndex: number;
  lastEventIndex: number;
  /** Timeline index of the start of the current musical/repeat section (fast practice restart anchor). */
  sectionStartBarIndex: number;
  /** If this bar ends at a written repeat sign (`:|`), timeline index of the repeat-back destination. */
  repeatBackToBarIndex?: number;
  /** If this bar ends at a repeat sign or pre-volta branch, timeline index when skipping the repeat. */
  repeatSkipToBarIndex?: number;
}

export interface CompiledScore {
  events: ScoreEvent[];
  bars: CompiledBarSpan[];
  totalScoreDuration: number;
  /** True when the MIDI actually contains distinct RH and LH material. */
  hasTwoHands: boolean;
  /** Average nominal inter-onset interval in seconds. */
  medianIoi: number;
  /** Inferred historical style era (guides sustain-pedal decay & rubato elasticity). */
  era?: ScoreFollowEra;
}

export interface FollowEstimate {
  /** Current audio timestamp in seconds. */
  timeSec: number;
  /** Estimated event index in `CompiledScore.events`. */
  eventIndex: number;
  /** Estimated continuous score time in seconds. */
  scoreTime: number;
  /** Index into `followTimeline` bars. */
  timelineIndex: number;
  /** Printed measure number (1-based). */
  measureNumber: number;
  /** Engraved system row index (0-based). */
  rowIndex: number;
  /** Cue index within `timeline[timelineIndex].cues`, or -1. */
  cueIndex: number;
  /** Continuous progress [0..1] within the currently displayed measure. */
  barProgress?: number;
  /** Repeat pass (0, 1, ...). */
  pass: number;
  /** Estimated live tempo ratio relative to nominal score tempo (1.0 = nominal, 0.5 = half speed). */
  tempoRatio: number;
  /** Alignment confidence in [0..1]. */
  confidence: number;
  /** Estimated acoustic piano tuning deviation in cents. */
  tuningCents: number;
  /** Live audio level for subtle mic indicator [0..1]. */
  level: number;
  /** True when actively hearing piano sound. */
  listeningActive: boolean;
  /** True if a global relocalization jump just occurred on this step. */
  relocalized: boolean;
  /** Semantic classification of any non-linear jump on this step. */
  jumpKind?: FollowJumpKind;
}

export interface StandLayoutSnapshot {
  /** Number of systems per half-page/page group. */
  systemsPerGroup: number;
  /** Total number of groups (each group is one half-page or one page in spread). */
  groupCount: number;
  /** First printed measure number of each group. */
  groupFirstBar: number[];
  /** Last printed measure number of each group. */
  groupLastBar: number[];
  /** First row index of each group. */
  groupFirstRow: number[];
  /** Last row index (inclusive) of each group. */
  groupLastRow: number[];
  /** Whether half-page turn mode is enabled. */
  half: boolean;
  /** Current displayed leading group index (`first` in Stand.tsx). */
  first: number;
  /** Current displayed trailing group index (`second` in Stand.tsx). */
  second: number;
  /** Current `base` group index (even). */
  base: number;
  /** Whether Stand is currently in half-page preview state. */
  preview: boolean;
}

export interface PageTurnDecision {
  /** `1` to turn forward, `-1` to turn backward, `0` for no turn. */
  action: 'none' | 'turn_next' | 'jump_bar';
  /** Target printed measure number (used when `action === 'jump_bar'` for relocalization). */
  targetBar?: number;
  /** Target preview flag when jumping directly. */
  targetPreview?: boolean;
  /** Human-readable debug reason. */
  reason?: string;
}

export interface AcousticFrontend {
  readonly sampleRate: number;
  readonly hopSize: number;
  reset(): void;
  /** Push raw mono samples at `sampleRate`, yielding 0 or more frame observations. */
  processSamples(pcm: Float32Array, startTimeSec: number): AcousticObservation[];
}
