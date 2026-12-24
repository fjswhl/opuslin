/**
 * OpuslinRubato v5 (28M 1024-note, 96-dim note + 48-dim bar Repeat Memory,
 * Native Cross-Hand Neural Arpeggios, Baroque Polyphony & Classical Articulation).
 *
 * Mirrors `scripts/performance-models/train/features_v5.py` 1-to-1 and shares
 * the calibrated tempo, pedal, and acoustic voicing decoder with v4.
 */

import {
  decodeOpuslinV4Performance,
  OPUSLIN_V4_TARGET_DIM,
} from './opuslinPerformerV4';
import {
  extractOpuslinV5Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_FEATURE_DIM,
  type ExtractedOpuslinV5,
} from './rubatoScoreFeatures';
import type { ModelScore, Performance } from './types';

export {
  extractOpuslinV5Features,
  OPUSLIN_V5_BAR_FEATURE_DIM,
  OPUSLIN_V5_FEATURE_DIM,
  type ExtractedOpuslinV5,
};

export const OPUSLIN_V5_CRITIC_IN_DIM = 112;
export const OPUSLIN_V5_TARGET_DIM = OPUSLIN_V4_TARGET_DIM;

export function decodeOpuslinV5Performance(
  score: ModelScore,
  pred: Float32Array,
  spans: Array<[number, number]>,
  features: Float32Array,
  globalTempoBias = 0.0,
  barFeatures?: Float32Array,
  nBars = 0,
  styleId = 0,
): Performance {
  return decodeOpuslinV4Performance(score, pred, spans, features, globalTempoBias, barFeatures, nBars, {
    featureDim: OPUSLIN_V5_FEATURE_DIM,
    barFeatureDim: OPUSLIN_V5_BAR_FEATURE_DIM,
    nativeArpeggios: true,
    styleId,
  });
}
