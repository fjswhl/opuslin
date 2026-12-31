import { describe, expect, it } from 'vitest';
import {
  HL_CRITIC_BAR_FEAT_DIM,
  HL_CRITIC_BEAT_FEAT_DIM,
  HL_CRITIC_BEAT_PLAN_DIM,
  scoreCandidatesHlCritic,
} from '../hlCritic';
import {
  blendHlWithOrv12Tempo,
  extractHlTempoBioStats,
  predictHlTempoFp128,
  predictHlTempoFull,
  type HlTempoBioStats,
} from '../hlTempoCalibrator';
import { predictConcertTempoFromFingerprint } from '../tempoCalibrator';

// ── Embedded Real Eval40 Reference Vectors (verified against Python hl_critic.py R15 & hl_tempo.py R12) ──

const CRITIC_REF = {
  C: 6,
  T: 20,
  M: 6,
  bidx: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4],
  tmp: [
    [
      -0.05566, -0.01373, -0.02856, -0.08691, -0.04248, -0.02466, 0.01953, -0.01904, -0.04688,
      -0.02478, 0.00989, -0.06445, -0.05713, -0.0918, -0.03711, -0.05322, -0.04639, -0.05933,
      -0.05396, -0.08838,
    ],
    [
      0.03369, 0.07568, 0.05444, 0.01074, 0.04541, 0.06738, 0.09961, 0.06738, 0.01855, 0.03613,
      0.07666, 0.02393, 0.03076, -0.02075, 0.02991, 0.03015, 0.03223, 0.01416, 0.021, 0.00659,
    ],
    [
      -0.16406, -0.14453, -0.14844, -0.19922, -0.16992, -0.15332, -0.10254, -0.14355, -0.1709,
      -0.16406, -0.12012, -0.18262, -0.18555, -0.20801, -0.16406, -0.16895, -0.16699, -0.18066,
      -0.17188, -0.20898,
    ],
    [
      -0.10645, -0.07031, -0.08398, -0.14062, -0.10938, -0.08398, -0.04565, -0.08154, -0.10107,
      -0.10449, -0.04395, -0.11914, -0.12793, -0.14941, -0.104, -0.11377, -0.09961, -0.12109,
      -0.11719, -0.14941,
    ],
    [
      -0.0282, 0.00299, -0.00745, -0.06592, -0.03662, -0.0069, 0.03687, -0.00269, -0.03564,
      -0.01929, 0.0177, -0.04492, -0.04419, -0.06836, -0.02271, -0.02576, -0.0271, -0.04541,
      -0.02588, -0.06152,
    ],
    [
      -0.03687, -0.00244, -0.01721, -0.08203, -0.04834, -0.02222, 0.02551, -0.00928, -0.0481,
      -0.03101, -0.0011, -0.05737, -0.05322, -0.09033, -0.04297, -0.04102, -0.05566, -0.06006,
      -0.05371, -0.07812,
    ],
  ],
  slp: [
    [
      0.13379, 0.02148, 0.00787, -0.08203, 0.06104, 0.02429, 0.05029, -0.12695, 0.03223, 0.00604,
      0.0752, -0.08838, 0.03882, -0.04956, 0.07764, -0.02222, -0.00897, -0.01208, 0.05884, -0.12793,
    ],
    [
      0.11914, -0.00366, -0.02014, -0.10693, 0.02588, -0.01013, 0.02051, -0.14551, -0.00134,
      -0.02368, 0.03979, -0.11035, -0.00098, -0.07715, 0.04785, -0.05151, -0.03809, -0.05347,
      0.02466, -0.14844,
    ],
    [
      0.14453, 0.0293, 0.02026, -0.07324, 0.0625, 0.02747, 0.05615, -0.12402, 0.03296, 0.00836,
      0.0752, -0.08691, 0.03711, -0.05029, 0.08496, -0.02368, -0.00702, -0.02539, 0.05713, -0.12061,
    ],
    [
      0.12158, 0.01532, 0.00168, -0.0957, 0.04688, 0.01373, 0.04541, -0.13379, 0.02698, -0.00449,
      0.06201, -0.09326, 0.02783, -0.05347, 0.06787, -0.03809, -0.01331, -0.02539, 0.05151,
      -0.13379,
    ],
    [
      0.12207, 0.01709, 0.00316, -0.0835, 0.05176, 0.01733, 0.04614, -0.125, 0.01978, -0.00122,
      0.0625, -0.09424, 0.02747, -0.05542, 0.07373, -0.02612, -0.01562, -0.02832, 0.04248, -0.13379,
    ],
    [
      0.09863, -0.005, -0.02698, -0.10693, 0.02979, -0.00287, 0.02002, -0.14844, -0.00061, -0.02441,
      0.03735, -0.11475, 0.00537, -0.07568, 0.04224, -0.05371, -0.03857, -0.04932, 0.02185,
      -0.15625,
    ],
  ],
  clm: [
    [
      0.32812, 0.24023, 0.24219, 0.2832, 0.2793, 0.24316, 0.22363, 0.22266, 0.28711, 0.25586,
      0.24023, 0.25586, 0.27539, 0.27148, 0.28125, 0.25195, 0.27734, 0.26758, 0.29688, 0.26758,
    ],
    [
      -0.20898, -0.32031, -0.30469, -0.25586, -0.27734, -0.33398, -0.35352, -0.33789, -0.2793,
      -0.29883, -0.33008, -0.31641, -0.29492, -0.29883, -0.29492, -0.32031, -0.29492, -0.28711,
      -0.26562, -0.28906,
    ],
    [
      0.33789, 0.26367, 0.26562, 0.3125, 0.29883, 0.25586, 0.24121, 0.25195, 0.30469, 0.2832,
      0.24805, 0.2793, 0.29297, 0.28125, 0.27734, 0.26953, 0.27734, 0.27734, 0.29297, 0.28125,
    ],
    [
      0.23828, 0.14844, 0.15723, 0.19141, 0.18945, 0.13379, 0.11328, 0.11572, 0.18555, 0.16797,
      0.12891, 0.14746, 0.17676, 0.17773, 0.1709, 0.15137, 0.16602, 0.18164, 0.20605, 0.18164,
    ],
    [
      0.12695, 0.04248, 0.04785, 0.07715, 0.07324, 0.03882, 0.02759, 0.03076, 0.07227, 0.05469,
      0.00903, 0.04175, 0.06104, 0.06592, 0.05615, 0.05713, 0.05933, 0.05225, 0.06104, 0.05859,
    ],
    [
      0.03174, -0.0708, -0.06689, -0.02136, -0.03076, -0.08398, -0.11719, -0.09668, -0.04028,
      -0.06445, -0.09766, -0.08447, -0.06445, -0.05298, -0.05469, -0.08984, -0.04468, -0.05518,
      -0.03809, -0.03809,
    ],
  ],
  bfCols: {
    1: [
      -0.32837, -0.37256, -0.40088, -0.25562, -0.40088, -0.37256, -0.40088, -0.69482, -0.40088,
      -0.37256, -0.40088, -0.69482, -0.40088, -0.69482, -0.22461, -0.69482, -0.69482, -0.54785,
      -0.45972, -0.69482,
    ],
    26: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    30: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    35: [
      0.5, 0.5, 0.5, 0.50049, 0.54785, 0.5, 0.5, 0, 0.5, 0.54395, 0.5249, 0.01358, 0.56641, 0,
      0.96875, 1, 0.02109, 0.50439, 0.5166, 0.00038,
    ],
    39: [
      0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355,
      0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355, 0.64355,
    ],
    49: [
      0, 0, 0, 0, 0.43481, 0.43481, 0.43481, 0.43481, 0.3479, 0.3479, 0.3479, 0.3479, 0.94189,
      0.94189, 0.94189, 0.94189, 0.05798, 0.05798, 0.05798, 0.05798,
    ],
    50: [
      0.15942, 0.15942, 0.15942, 0.15942, 0.39136, 0.39136, 0.39136, 0.39136, 0.65234, 0.65234,
      0.65234, 0.65234, 0.75342, 0.75342, 0.75342, 0.75342, 0.94189, 0.94189, 0.94189, 0.94189,
    ],
    53: [
      0.02505, 0.02505, 0.02505, 0.02505, 0.0251, 0.0251, 0.0251, 0.0251, 0.07373, 0.07373, 0.07373,
      0.07373, 0.03513, 0.03513, 0.03513, 0.03513, 0.09692, 0.09692, 0.09692, 0.09692,
    ],
    54: [
      0.20007, 0.20007, 0.20007, 0.20007, 0.21924, 0.21924, 0.21924, 0.21924, 0.2644, 0.2644,
      0.2644, 0.2644, 0.48999, 0.48999, 0.48999, 0.48999, 0.37378, 0.37378, 0.37378, 0.37378,
    ],
  } as Record<number, number[]>,
  barCols: {
    67: [-0.66064, -0.16858, 0.23438, 0.51172, 0.83496, 0.94922],
    98: [0.02505, 0.0251, 0.07373, 0.03513, 0.09692, 0.1087],
    103: [0.20007, 0.21924, 0.2644, 0.48999, 0.37378, 0.4436],
    104: [0, 0.43481, 0.3479, 0.94189, 0.05798, 0.68115],
    105: [0.15942, 0.39136, 0.65234, 0.75342, 0.94189, 0.98535],
  } as Record<number, number[]>,
  pyScores: [0.7950643, -2.4597377, -0.0561918, 0.3957504, 0.6025252, 0.7225896],
  pyBestIdx: 0,
};

interface TempoRefCase {
  name: string;
  era: number;
  fp128: number[];
  bio12: HlTempoBioStats;
  orv12: { muLog2: number; sigmaOct: number };
  pyFp128: { muLog2: number; sigmaOct: number };
  pyFull: { muLog2: number; sigmaOct: number };
  pyHybrid: { muLog2: number; sigmaOct: number };
}

const TEMPO_REFS: TempoRefCase[] = [
  {
    name: 'Bach Goldberg Aria (Baroque, Eval40 #7)',
    era: 0,
    fp128: [
      0.223671, -0.00877, 0.100478, 0.026316, 0.126794, 0.023923, 0.143541, 0.007177, 0.126794,
      0.162679, 0, 0.141148, 0, 0.141148, 0.053627, 0.02213, -0.359033, 0.103655, 0.105029,
      0.070119, 0.089136, -0.055893, 0.146634, 0.343744, 0.172249, -0.25, 0, 0.548891, 0.191,
      0.388265, 0.679426, 0.679426, -0.000001, 0.500806, 0.336267, 0.129187, 0.069989, -0.0917,
      0.590993, 0.233254, 0.059211, 0.388883, 0.184211, 1, 0, 0, 0, 0, 0, 0, 0, 0.057416, 0.035885,
      0.045455, 0, 0, 0, 0, 0.038278, 0.064593, 0.015944, 0.937278, 1, 0, 0, 0, 0, 0.011962,
      0.07416, 0.072593, 0.021386, 0, 0.500857, 0.5, 0.468594, 0.186603, 0.644157, 0.10853, 0,
      0.424882, 0.423371, 0.048442, 0.049475, 0, 0.2791, 0.098279, 0.468738, 0, 0, 0.231041,
      0.160521, 0.695801, 0.888184, 0.139129, 0.472234, 0.578354, 0.562317, 0.248886, 0.231852,
      0.705711, -0.427094, 0.566399, 0.008438, -0.044258, 0, 0, 0, 0, 0, 1, 0, 0.530392, 0.038909,
      0.331978, 1, 0, 0, 0, 0, 0.064316, 0.086124, 0.322967, 0.299043, 0.033493, 0.117225, 0.110048,
      0.028708, 0.002392,
    ],
    bio12: {
      ioiP05: 0.124962,
      ioiP50: 0.250062,
      veryFastIoiFrac: 0.127877,
      durP10: 0.24998,
      barOnsetsPerQP75: 3.747868,
      barOnsetsPerQP90: 3.99785,
      chordalGe3Frac: 0.090909,
      twMed: 0,
      twP90: 0,
      twPresentFrac: 0,
      twOpening: 0,
      dynP90: 0,
    },
    orv12: { muLog2: -0.728585, sigmaOct: 0.345426 },
    pyFp128: { muLog2: -0.3097605, sigmaOct: 0.4205055 },
    pyFull: { muLog2: -0.420205, sigmaOct: 0.4298933 },
    pyHybrid: { muLog2: -0.6075974, sigmaOct: 0.3102916 },
  },
  {
    name: 'Chopin Fantaisie-Impromptu Op. 66 (Romantic, Eval40 #41)',
    era: 2,
    fp128: [
      0.192275, -0.013982, 0.057358, 0.182891, 0.009177, 0.137988, 0.073746, 0.045231, 0.107506,
      0.019993, 0.214356, 0.071124, 0.045231, 0.035398, 0.081008, 0.031792, -0.508158, 0.071899,
      0.071521, -0.017752, -0.012034, -0.004406, 0.05603, 0.208744, 0.086857, 0, 0, 0.497101,
      0.25112, 0.334743, 0.83448, 0.83448, -0.000002, 0.269532, 0.250435, 0.099639, 0.051995,
      -0.009428, 0.654916, 0.340216, 0.083839, 0.444467, 0.111767, 1, -0.012494, -0.022491, 0.00213,
      0.498079, 0.235319, 0.011472, 0, 0.151754, 0.643068, 0.161914, 0.032776, 0.005572, 0.052442,
      0, 0.003278, 0.000328, 0.008094, 0.325265, 0, 0, 1, 0, 0, 0.007539, 0.453047, 0.529446,
      0.21215, 0.042609, 0.503203, 0.5, 0.221858, 0.073746, 0.598912, 0.100953, -0.029826, 0.488627,
      0.312017, 0.037929, 0.032524, 0, 0.289719, 0.091025, 0.448589, 0.398081, 0.347175, 0.245866,
      0.181237, 0.821289, 0.921567, 0.136896, 0.600611, 0.690458, 0.73219, 0.203347, 0.156757,
      0.788371, -0.606443, 0.697431, -0.024759, -0.045014, -0.030711, 0.014631, -0.036369, 0.043796,
      0.065693, 1, 0.017435, 0.363971, 0.016473, 0.39623, 0, 0, 1, 0, 0, 0.068936, 0.02196,
      0.421173, 0.407407, 0.009505, 0.091445, 0.041298, 0.002294, 0.004916,
    ],
    bio12: {
      ioiP05: 0.083358,
      ioiP50: 0.250062,
      veryFastIoiFrac: 0.183607,
      durP10: 0.24998,
      barOnsetsPerQP75: 5.999214,
      barOnsetsPerQP90: 5.999214,
      chordalGe3Frac: 0.039659,
      twMed: 0.5,
      twP90: 0.799805,
      twPresentFrac: 0.773517,
      twOpening: 0.5,
      dynP90: 0.399902,
    },
    orv12: { muLog2: 0.332157, sigmaOct: 0.240951 },
    pyFp128: { muLog2: 0.1274231, sigmaOct: 0.2686952 },
    pyFull: { muLog2: 0.1267583, sigmaOct: 0.2686387 },
    pyHybrid: { muLog2: 0.2405848, sigmaOct: 0.2066906 },
  },
  {
    name: 'Pop909 #126 (Pop, Eval40 #2274)',
    era: -1,
    fp128: [
      0.110574, -0.092752, 0.067734, 0.048645, 0.140394, 0.010468, 0.133621, 0.00431, 0.112685,
      0.129926, 0.025862, 0.152709, 0, 0.173645, 0.037303, 0.021424, -0.285294, 0.131005, 0.13406,
      -0.05717, 0.057751, -0.017241, 0.240148, 0.387956, 0.201355, 0, 0, 0.521597, 0.105288,
      0.485718, 0.500616, 0.500616, -0.000004, 0.546027, 0.326276, 0.150862, 0.088365, -0.140555,
      0.606542, 0.370074, 0.041718, 0.464354, 0.32697, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0.028385, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.499669, 0.49999, 0.40827, 0.102217,
      0.496633, 0.108026, 0, 0.384861, 0.391088, 0.038226, 0.038844, 0, 0.320988, 0.135444,
      0.446062, 0, 0, 0.253622, 0.18399, 0.753418, 0.894462, 0.148316, 0.568561, 0.645371, 0.5694,
      0.336052, 0.095077, 0.634144, -0.597075, 0.615618, 0.003138, -0.032512, 0, 0, 0, 0, 0, 0,
      0.005036, 0.552909, 0.018303, 0.394352, 0, 0, 0, 0, 0, 0.058561, 0, 0.350369, 0.258005,
      0.14101, 0.130542, 0.074507, 0.037562, 0.008005,
    ],
    bio12: {
      ioiP05: 0.250062,
      ioiP50: 0.499859,
      veryFastIoiFrac: 0,
      durP10: 0.24998,
      barOnsetsPerQP75: 2.501492,
      barOnsetsPerQP90: 2.998388,
      chordalGe3Frac: 0.458128,
      twMed: 0,
      twP90: 0,
      twPresentFrac: 0,
      twOpening: 0,
      dynP90: 0,
    },
    orv12: { muLog2: -0.261488, sigmaOct: 0.245063 },
    pyFp128: { muLog2: -0.2457493, sigmaOct: 0.2086602 },
    pyFull: { muLog2: -0.2821033, sigmaOct: 0.2117503 },
    pyHybrid: { muLog2: -0.2747621, sigmaOct: 0.18 },
  },
];

function buildCriticRefTensors() {
  const { C, T, M, bidx, tmp, slp, clm, bfCols, barCols } = CRITIC_REF;
  const candList = Array.from({ length: C }, (_, c) => {
    const arr = new Float32Array(T * HL_CRITIC_BEAT_PLAN_DIM);
    for (let t = 0; t < T; t++) {
      arr[t * 12 + 1] = tmp[c][t];
      arr[t * 12 + 2] = slp[c][t];
      arr[t * 12 + 8] = clm[c][t];
    }
    return arr;
  });
  const candFlat = new Float32Array(C * T * HL_CRITIC_BEAT_PLAN_DIM);
  for (let c = 0; c < C; c++) candFlat.set(candList[c], c * T * 12);

  const bf = new Float32Array(T * HL_CRITIC_BEAT_FEAT_DIM);
  for (const [colStr, vals] of Object.entries(bfCols)) {
    const col = Number(colStr);
    for (let t = 0; t < T; t++) bf[t * 64 + col] = vals[t];
  }
  const barF = new Float32Array(M * HL_CRITIC_BAR_FEAT_DIM);
  for (const [colStr, vals] of Object.entries(barCols)) {
    const col = Number(colStr);
    for (let m = 0; m < M; m++) barF[m * 112 + col] = vals[m];
  }
  return { candList, candFlat, bf, bidx: Int32Array.from(bidx), barF };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('hlCritic (Track 4 — 9-Pillar Programmatic Musical Critic)', () => {
  it('matches Python hl_critic.py R15 within < 1e-4 on real Eval40 reference candidates', () => {
    const { candList, candFlat, bf, bidx, barF } = buildCriticRefTensors();

    const resList = scoreCandidatesHlCritic(candList, bf, bidx, barF);
    const resFlat = scoreCandidatesHlCritic(candFlat, bf, bidx, barF);

    expect(resList.bestIdx).toBe(CRITIC_REF.pyBestIdx);
    expect(resFlat.bestIdx).toBe(CRITIC_REF.pyBestIdx);

    for (let c = 0; c < CRITIC_REF.C; c++) {
      expect(Math.abs(resList.scoresF64[c] - CRITIC_REF.pyScores[c])).toBeLessThan(1e-4);
      expect(Math.abs(resFlat.scoresF64[c] - CRITIC_REF.pyScores[c])).toBeLessThan(1e-4);
      expect(resFlat.scores[c]).toBeCloseTo(resList.scores[c], 6);
    }

    // Verify diagnostic breakdown arrays have exact length C and finite values
    for (const vec of Object.values(resList.breakdown)) {
      expect(vec.length).toBe(CRITIC_REF.C);
      for (let c = 0; c < CRITIC_REF.C; c++) expect(Number.isFinite(vec[c])).toBe(true);
    }
  });

  it('satisfies exact candidate permutation equivariance', () => {
    const { candList, bf, bidx, barF } = buildCriticRefTensors();
    const base = scoreCandidatesHlCritic(candList, bf, bidx, barF);

    const perm = [3, 5, 0, 4, 1, 2];
    const permuted = perm.map((idx) => candList[idx]);
    const resP = scoreCandidatesHlCritic(permuted, bf, bidx, barF);

    for (let i = 0; i < perm.length; i++) {
      expect(Math.abs(resP.scoresF64[i] - base.scoresF64[perm[i]])).toBeLessThan(1e-5);
    }
    expect(perm[resP.bestIdx]).toBe(base.bestIdx);
  });

  it('handles all edge cases cleanly (C=0, C=1, T=0..3, T=2000, NaN/Inf, narrow/empty barFeatures, pickup bidx, saturation)', () => {
    const rand = mulberry32(42);
    const fillRand = (n: number, scale = 0.5) =>
      Float32Array.from({ length: n }, () => (rand() * 2 - 1) * scale);

    // C=0
    const r0 = scoreCandidatesHlCritic(
      [],
      new Float32Array(16 * 64),
      new Int32Array(16),
      new Float32Array(4 * 112),
    );
    expect(r0.scores.length).toBe(0);
    expect(r0.bestIdx).toBe(-1);

    // C=1
    const r1 = scoreCandidatesHlCritic(
      [fillRand(16 * 12)],
      new Float32Array(16 * 64),
      new Int32Array(16),
      new Float32Array(4 * 112),
    );
    expect(r1.scores.length).toBe(1);
    expect(r1.scores[0]).toBe(0);
    expect(r1.bestIdx).toBe(0);

    // T=0, T=1, T=2, T=3
    for (const T of [0, 1, 2, 3]) {
      const cands = Array.from({ length: 4 }, () => fillRand(T * 12));
      const res = scoreCandidatesHlCritic(
        cands,
        fillRand(T * 64),
        Int32Array.from({ length: T }, (_, i) => i >> 1),
        fillRand(Math.max(1, T) * 112),
      );
      expect(res.scores.length).toBe(4);
      expect(res.bestIdx).toBeGreaterThanOrEqual(0);
      expect(res.bestIdx).toBeLessThan(4);
      for (const s of res.scores) expect(Number.isFinite(s)).toBe(true);
    }

    // Long piece T=2000, C=16
    const TLong = 2000;
    const cLong = fillRand(16 * TLong * 12, 0.3);
    const bfLong = fillRand(TLong * 64, 0.5);
    const bidxLong = Int32Array.from({ length: TLong }, (_, i) => i >> 2);
    const barLong = fillRand(500 * 112, 0.5);
    const rLong = scoreCandidatesHlCritic(cLong, bfLong, bidxLong, barLong);
    expect(rLong.scores.length).toBe(16);
    for (const s of rLong.scores) expect(Number.isFinite(s)).toBe(true);

    // All NaN / ±Inf
    const cNan = new Float32Array(4 * 24 * 12).fill(Number.NaN);
    const bfInf = new Float32Array(24 * 64).fill(Number.POSITIVE_INFINITY);
    const barNegInf = new Float32Array(6 * 112).fill(Number.NEGATIVE_INFINITY);
    const rNan = scoreCandidatesHlCritic(
      cNan,
      bfInf,
      Int32Array.from({ length: 24 }, (_, i) => i >> 2),
      barNegInf,
    );
    expect(rNan.scores.length).toBe(4);
    for (const s of rNan.scores) expect(Number.isFinite(s)).toBe(true);

    // Empty & narrow barFeatures, negative pickup bidx, mismatched bidx len, hostile bidx gap
    const cStd = fillRand(6 * 32 * 12, 0.3);
    const bfStd = fillRand(32 * 64, 0.5);
    const bidxPickup = Int32Array.from({ length: 32 }, (_, i) => (i >> 2) - 2);
    const rEmptyBar = scoreCandidatesHlCritic(cStd, bfStd, bidxPickup, new Float32Array(0));
    const rNarrowBar = scoreCandidatesHlCritic(cStd, bfStd, bidxPickup, fillRand(8 * 40), {
      barFeatureDim: 40,
    });
    const rBadBidx = scoreCandidatesHlCritic(cStd, bfStd, new Int32Array(5), fillRand(8 * 112));
    const hostileBidx = Int32Array.from({ length: 32 }, (_, i) =>
      i === 31 ? 1_000_000_000 : i >> 2,
    );
    const rHostile = scoreCandidatesHlCritic(cStd, bfStd, hostileBidx, fillRand(8 * 112));
    for (const r of [rEmptyBar, rNarrowBar, rBadBidx, rHostile]) {
      expect(r.scores.length).toBe(6);
      for (const s of r.scores) expect(Number.isFinite(s)).toBe(true);
    }

    // Saturation guard rejects extreme +-100 tempo candidate
    const satCands = Array.from({ length: 4 }, () => fillRand(32 * 12, 0.15));
    for (let t = 0; t < 32; t++) satCands[2][t * 12 + 1] = 80.0;
    const rSat = scoreCandidatesHlCritic(
      satCands,
      bfStd,
      Int32Array.from({ length: 32 }, (_, i) => i >> 2),
      fillRand(8 * 112),
    );
    expect(rSat.bestIdx).not.toBe(2);
    expect(rSat.breakdown.saturationPenalty[2]).toBeGreaterThan(400);
    expect(rSat.scores[2]).toBeLessThan(rSat.scores[0]);
  });
});

describe('hlTempoCalibrator (Track 1 — Pure-TS Concert Tempo Calibrator)', () => {
  it('matches Python hl_tempo.py R12 within < 1e-3 BPM across fp128, full, and ORV12 hybrid modes', () => {
    for (const tc of TEMPO_REFS) {
      const fp = Float32Array.from(tc.fp128);

      const pFp = predictHlTempoFp128(fp);
      const pyFpBpm = 100 * Math.pow(2, tc.pyFp128.muLog2);
      expect(Math.abs(pFp.predBpm - pyFpBpm), `${tc.name} fp128 BPM`).toBeLessThan(1e-3);
      expect(Math.abs(pFp.sigmaOct - tc.pyFp128.sigmaOct), `${tc.name} fp128 sigma`).toBeLessThan(
        1e-4,
      );

      // Standalone tempoCalibrator.ts drop-in must match predictHlTempoFp128 bit-for-bit
      const pDropIn = predictConcertTempoFromFingerprint(fp);
      expect(pDropIn.muLog2).toBe(pFp.muLog2);
      expect(pDropIn.predBpm).toBe(pFp.predBpm);
      expect(pDropIn.sigmaOct).toBe(pFp.sigmaOct);

      const pFull = predictHlTempoFull(fp, null, tc.bio12);
      const pyFullBpm = 100 * Math.pow(2, tc.pyFull.muLog2);
      expect(Math.abs(pFull.predBpm - pyFullBpm), `${tc.name} full BPM`).toBeLessThan(1e-3);
      expect(Math.abs(pFull.sigmaOct - tc.pyFull.sigmaOct), `${tc.name} full sigma`).toBeLessThan(
        1e-4,
      );

      const pHyb = blendHlWithOrv12Tempo(pFull, tc.orv12);
      const pyHybBpm = 100 * Math.pow(2, tc.pyHybrid.muLog2);
      expect(Math.abs(pHyb.predBpm - pyHybBpm), `${tc.name} hybrid BPM`).toBeLessThan(1e-3);
      expect(
        Math.abs(pHyb.sigmaOct - tc.pyHybrid.sigmaOct),
        `${tc.name} hybrid sigma`,
      ).toBeLessThan(1e-4);
    }
  });

  it('fixes the #176 era=UNK caveat: engraved classical scores stay in Art branch while Pop stays in Pop branch', () => {
    // Bach Goldberg Aria & Chopin Fantaisie-Impromptu with zeroed era one-hot [62..66]
    for (const tc of TEMPO_REFS.filter((r) => r.era >= 0)) {
      const fpKnown = Float32Array.from(tc.fp128);
      const fpUnk = Float32Array.from(tc.fp128);
      for (let k = 62; k < 67; k++) fpUnk[k] = 0;

      const pKnown = predictHlTempoFull(fpKnown, null, tc.bio12);
      const pUnk = predictHlTempoFull(fpUnk, null, tc.bio12);

      expect(pKnown.isPop).toBe(false);
      expect(pUnk.isPop, `${tc.name} with era=UNK should stay in Art branch`).toBe(false);
      // Should stay reasonably close to known-era concert tempo (not dragged down to Pop ~55-75 BPM)
      const relDrift = Math.abs(pUnk.predBpm / pKnown.predBpm - 1);
      expect(relDrift).toBeLessThan(0.25);
    }

    // Pop909 piece with era=UNK & no engraving marks stays cleanly in Pop branch
    const popCase = TEMPO_REFS.find((r) => r.era < 0)!;
    const pPop = predictHlTempoFull(Float32Array.from(popCase.fp128), null, popCase.bio12);
    expect(pPop.isPop).toBe(true);
  });

  it('extractHlTempoBioStats is 100% BPM-blind and stride-invariant between 80/36 and 176/112 layouts', () => {
    const nNotes = 32;
    const nBars = 8;
    const f80A = new Float32Array(nNotes * 80);
    const f80B = new Float32Array(nNotes * 80);
    const b36A = new Float32Array(nBars * 36);
    const b36B = new Float32Array(nBars * 36);
    const f176 = new Float32Array(nNotes * 176);
    const b112 = new Float32Array(nBars * 112);

    for (let i = 0; i < nNotes; i++) {
      const base80 = i * 80;
      const base176 = i * 176;
      const vals: Array<[number, number]> = [
        [16, -0.35 + 0.05 * (i % 4)],
        [18, 0.12 + 0.03 * (i % 3)],
        [25, -0.25],
        [30, 0.35 + 0.2 * (i % 2)],
        [45, -0.2 + 0.15 * (i % 5)],
        [48, i < 8 ? 0.4 : 0.25],
        [60, i === 0 ? 1 : 0],
      ];
      for (const [col, v] of vals) {
        f80A[base80 + col] = v;
        f80B[base80 + col] = v;
        f176[base176 + col] = v;
      }
      // Perturb BPM col 28 wildly between A and B!
      f80A[base80 + 28] = -1.2;
      f80B[base80 + 28] = 1.4;
      f176[base176 + 28] = 2.0;
    }

    for (let m = 0; m < nBars; m++) {
      const v10 = 0.5 + 0.05 * m;
      b36A[m * 36 + 10] = v10;
      b36B[m * 36 + 10] = v10;
      b112[m * 112 + 10] = v10;
      // Perturb bar BPM cols 18..20 wildly!
      b36A[m * 36 + 18] = -1.0;
      b36A[m * 36 + 19] = 0.8;
      b36A[m * 36 + 20] = -0.5;
      b36B[m * 36 + 18] = 1.5;
      b36B[m * 36 + 19] = -0.9;
      b36B[m * 36 + 20] = 1.2;
    }

    const bioA = extractHlTempoBioStats(f80A, nNotes, b36A, nBars, 80, 36);
    const bioB = extractHlTempoBioStats(f80B, nNotes, b36B, nBars, 80, 36);
    const bioV12 = extractHlTempoBioStats(f176, nNotes, b112, nBars, 176, 112);

    expect(bioA).toEqual(bioB);
    expect(bioA).toEqual(bioV12);
    expect(bioA.barOnsetsPerQP90).toBeGreaterThan(0);
    expect(bioA.twPresentFrac).toBe(1);
  });

  it('survives empty, all-zero, NaN/±Inf, extreme density (±1e30), and corrupted ORV12 inputs', () => {
    const cases: Array<[string, Float32Array, Float32Array]> = [
      ['empty', new Float32Array(0), new Float32Array(0)],
      ['zeros', new Float32Array(128), new Float32Array(52)],
      ['nan', new Float32Array(128).fill(Number.NaN), new Float32Array(52).fill(Number.NaN)],
      [
        'posInf',
        new Float32Array(128).fill(Number.POSITIVE_INFINITY),
        new Float32Array(52).fill(Number.POSITIVE_INFINITY),
      ],
      [
        'negInf',
        new Float32Array(128).fill(Number.NEGATIVE_INFINITY),
        new Float32Array(52).fill(Number.NEGATIVE_INFINITY),
      ],
      ['extremePos', new Float32Array(128).fill(1e30), new Float32Array(52).fill(1e30)],
      ['extremeNeg', new Float32Array(128).fill(-1e30), new Float32Array(52).fill(-1e30)],
    ];

    for (const [name, fp, bio52] of cases) {
      const pFp = predictHlTempoFp128(fp);
      const pFull = predictHlTempoFull(fp, null, { bio52 });
      const pHybNan = blendHlWithOrv12Tempo(pFull, {
        muLog2: Number.NaN,
        sigmaOct: Number.POSITIVE_INFINITY,
      });
      const pHybNull = blendHlWithOrv12Tempo(pFull, null);

      for (const p of [pFp, pFull, pHybNan, pHybNull]) {
        expect(Number.isFinite(p.muLog2), `${name} muLog2`).toBe(true);
        expect(Number.isFinite(p.predBpm), `${name} predBpm`).toBe(true);
        expect(Number.isFinite(p.sigmaOct), `${name} sigmaOct`).toBe(true);
        expect(p.muLog2).toBeGreaterThanOrEqual(-1.95);
        expect(p.muLog2).toBeLessThanOrEqual(1.55);
        expect(p.sigmaOct).toBeGreaterThanOrEqual(0.18);
        expect(p.sigmaOct).toBeLessThanOrEqual(0.68);
        expect(p.predBpm).toBeGreaterThan(20);
        expect(p.predBpm).toBeLessThan(320);
      }
      // Corrupted ORV12 falls back cleanly to HL instead of dragging toward 100 BPM
      expect(pHybNan.muLog2).toBe(pHybNull.muLog2);
    }
  });
});
