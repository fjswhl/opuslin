/**
 * OpuslinRubato v3 score feature extraction compatibility re-exports.
 * Implementation lives in `./rubatoScoreFeatures`.
 */

export {
  computeBarIndicesAndFeatures,
  computeLocalHarmonicChange,
  extractOpuslinV3Features,
  inferHandAssignment,
  OPUSLIN_V3_BAR_FEATURE_DIM,
  OPUSLIN_V3_FEATURE_DIM,
  OPUSLIN_V3_MAX_BARS,
  OPUSLIN_V3_NUM_STYLES,
} from './rubatoScoreFeatures';
