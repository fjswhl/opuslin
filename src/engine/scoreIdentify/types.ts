/**
 * Shared types for Opuslin's on-device real-time classical piano identification ("听音识曲").
 *
 * Reuses the cached 1.37 MB `OpuslinStreamCRNN` (`score_follow_stream.onnx`) acoustic frontend
 * paired with a compact columnar catalog index (`score_id_index.bin`) covering Opuslin's entire
 * classical piano library.
 */

import type { FollowInputSource } from '../scoreFollow/types';

export type IdentifyInputSource = FollowInputSource;

export type IdentifyPhase =
  | 'idle'
  | 'loading'
  | 'listening'
  | 'matched'
  | 'no_match'
  | 'error';

export interface IdentifyCandidate {
  /** Opuslin catalog score ID (opens directly via `#stand/score/<id>` or Studio). */
  id: string;
  /** Primary Chinese title (or original if untranslated). */
  titleZh: string;
  /** English / original title when distinct from `titleZh`. */
  titleEn: string;
  /** Canonical composer name. */
  composer: string;
  /** Total bars in the score. */
  bars: number;
  /** Estimated printed measure number where the audio matched (1-based). */
  measureNumber: number;
  /** Calibrated confidence in [0..1]. */
  confidence: number;
  /** Raw normalized neural alignment score (for diagnostics). */
  rawScore: number;
}

export interface IdentifySnapshot {
  phase: IdentifyPhase;
  /** Cumulative active piano audio seconds heard so far (ignoring silence/noise). */
  activeSec: number;
  /** Total clean piano attack events detected so far. */
  detectedNotes: number;
  /** Live input level [0..1] for subtle audio visualizer. */
  level: number;
  /** True when active piano sound is currently heard. */
  listeningActive: boolean;
  /** Ranked top candidates (up to 5). */
  candidates: IdentifyCandidate[];
  /** True when Rank #1 has achieved decisive margin and high confidence. */
  locked: boolean;
  /** Monotonic counter incremented each time a new distinct piece locks in continuous mode. */
  matchSeq?: number;
  /** True during continuous listening when a new song/phrase is detected after an earlier match. */
  switching?: boolean;
  /** Currently heard piano MIDI pitches (21..108, up to 8) for the live mini-keyboard ear visualizer. */
  activePitches?: number[];
  /** Total indexed classical piano scores loaded in the local catalog index. */
  catalogCount?: number;
  /** Optional loading progress [0..1] while fetching/caching index + ONNX model. */
  loadProgress?: number;
  /** Optional human-readable error message. */
  error?: string;
}

export interface QueryAttackEvent {
  /** Monotonic audio time in seconds. */
  timeSec: number;
  /** Highest struck MIDI key (21..108). */
  topMidi: number;
  /** Lowest struck or active MIDI key (21..108). */
  bassMidi: number;
  /** 12-bit active pitch-class mask. */
  mask12: number;
  /** 88-key calibrated neural onset probabilities at this attack. */
  onset88: Float32Array;
  /** 88-key calibrated neural frame probabilities at this attack. */
  frame88: Float32Array;
  /** 12-bin L2-normalized chroma at this attack. */
  chroma12: Float32Array;
}
