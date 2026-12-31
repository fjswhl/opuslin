import { describe, expect, it } from 'vitest';
import {
  buildHlArpeggioInputFromV12Features,
  hlOrnamentKindIdFromName,
  inferHlOrnamentKindId,
  populateOrnamentNeighborCtx,
  populateOrnamentNeighborCtxFromPitches,
  predictHlArpeggioRoll,
  predictHlArpeggiosBatch,
  predictHlOrnament,
  predictHlOrnamentsBatch,
  type HlOrnamentKindId,
} from '../hlOrnaments';
import {
  applyPedal5ToPred12,
  extractPedal5FromPred12,
  inferHlPedalEra,
  predictHlPedalPure,
  refinePedalWithHlHybrid,
  type HlPedalInput,
} from '../hlPedal';

// ============================================================================
// Real Eval40 / Heldout Python Reference Vectors (Frozen R13 / R11)
// ============================================================================

interface OrnamentRefVector {
  kindId: HlOrnamentKindId;
  tag32: readonly number[];
  ref: {
    logK: number;
    landing: number;
    timing16: readonly number[];
    vel16: readonly number[];
    legato: number;
    hostStretch: number;
    turnLinger: number;
    graceOnBeatProb: number;
    graceDurLog: number;
    stealRatio: number;
    graceVelDelta: number;
  };
}

const REAL_ORNAMENT_REFS: readonly OrnamentRefVector[] = [
  {
    kindId: 1,
    tag32: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, -0.575981, -0.575981, 0.028156, 1, 0, -0.166667, 0.28125, 0.46875, 0.1875, 0, 1, 0.333333, 1, 0, -0.235796, 0.93617, 0, 0.139047, 0, 0, 0, 0],
    ref: {
      logK: 2.5517592, landing: 0.7165848,
      timing16: [0, 0.055819, 0.1125358, 0.1709358, 0.231597, 0.294827, 0.3606422, 0.42879, 0.4988098, 0.5701217, 0.6421272, 0.7143028, 0.786274, 0.8578542, 0.9290453, 1],
      vel16: [-0.0302625, -0.0456992, -0.0603893, -0.0739744, -0.0860244, -0.0961441, -0.1039978, -0.1093233, -0.1119411, -0.1117607, -0.1087815, -0.1030914, -0.0948611, -0.0843356, -0.0723998, -0.0600852],
      legato: 0.7489061, hostStretch: -0.0347261, turnLinger: 0.2068406, graceOnBeatProb: 0, graceDurLog: -3.5, stealRatio: 0.4, graceVelDelta: -0.0302625,
    },
  },
  {
    kindId: 2,
    tag32: [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, -1.241556, -0.241556, -0.344999, 0.75, 0.75, 0.083333, 0.25, 0.59375, 0.34375, 0, 1, 0.166667, 0, 1, 0.475942, 0.814815, 0, 0.219434, 0, 0, 0, 0],
    ref: {
      logK: 1.5849625, landing: 0.5051578,
      timing16: [0, 0.0634351, 0.1273705, 0.1922224, 0.2582536, 0.3255303, 0.3939123, 0.4630792, 0.5325865, 0.6019428, 0.6706954, 0.7385076, 0.8052159, 0.8708568, 0.9356588, 1],
      vel16: [-0.0132875, -0.0138286, -0.0138278, -0.0134653, -0.0127151, -0.0115238, -0.0098309, -0.0075765, -0.0047045, -0.0011649, 0.0030847, 0.0080779, 0.013839, 0.0203819, 0.0273644, 0.034375],
      legato: 0.7281492, hostStretch: -0.1505329, turnLinger: 0.2273378, graceOnBeatProb: 0, graceDurLog: -3.5, stealRatio: 0.4, graceVelDelta: -0.0132875,
    },
  },
  {
    kindId: 3,
    tag32: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0.197716, 1.197716, -0.344999, 0.625, 1, 1, -0.40625, 0.25, 0.65625, 1, 1, 0.166667, 1, 1, 0.221629, 0.538462, 0, -0.784176, 0, 0, 0, 0],
    ref: {
      logK: 1.9535719, landing: 0.7141827,
      timing16: [0, 0.1021521, 0.2006537, 0.2923767, 0.3751528, 0.4480536, 0.5114698, 0.5669801, 0.6170328, 0.6645007, 0.712184, 0.7623486, 0.8163791, 0.8746033, 0.936317, 1],
      vel16: [0.046375, 0.0607774, 0.0758935, 0.0910627, 0.1060273, 0.1205961, 0.1346089, 0.1479264, 0.1604279, 0.1720094, 0.1825848, 0.1920851, 0.2004595, 0.2076754, 0.2142809, 0.2209375],
      legato: 0.5045431, hostStretch: 0.25, turnLinger: 0.3449086, graceOnBeatProb: 0, graceDurLog: -3.5, stealRatio: 0.4, graceVelDelta: 0.046375,
    },
  },
  {
    kindId: 4,
    tag32: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1.33704, 0.66296, -0.694786, 0.708333, -0.166667, -0.083333, 0.375, 0.8125, 0.4375, 0, 1, 0.083333, 1, 1, 0.521032, 0.5, 0, 0.060354, 0, 0, 0, 0],
    ref: {
      logK: 2.1288025, landing: 0.6596659,
      timing16: [0, 0.0629034, 0.1259714, 0.1893611, 0.2532157, 0.3176582, 0.3827858, 0.4486657, 0.5153324, 0.5827858, 0.6509916, 0.7198824, 0.7893611, 0.8593047, 0.9295701, 1],
      vel16: [0.037975, 0.0413989, 0.0453634, 0.0498132, 0.0548597, 0.0606334, 0.0672649, 0.0748781, 0.0835863, 0.093489, 0.1046705, 0.1171975, 0.1311184, 0.1464623, 0.1625942, 0.17875],
      legato: 1.3950307, hostStretch: 0.0360734, turnLinger: 0.193574, graceOnBeatProb: 0, graceDurLog: -3.5, stealRatio: 0.4, graceVelDelta: 0.037975,
    },
  },
  {
    kindId: 5,
    tag32: [0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -0.830075, 0.169925, -0.344999, 0.208333, 0.666667, -0.083333, -0.3125, -0.78125, -0.46875, 0, 1, 0.166667, 1, 0, -0.758982, 1, 1, -0.190342, 0, 0, 0, 0],
    ref: {
      logK: 2.1769168, landing: 0.4838504,
      timing16: [0, 0.0626307, 0.1254378, 0.1885899, 0.2522407, 0.316522, 0.3815381, 0.447361, 0.5140277, 0.5815381, 0.6498554, 0.7189074, 0.7885899, 0.8587711, 0.9292973, 1],
      vel16: [0.0995312, 0.1123269, 0.1243131, 0.135695, 0.1463894, 0.1562768, 0.1652307, 0.1731283, 0.1798564, 0.1853147, 0.1894182, 0.1920996, 0.1933101, 0.193021, 0.191895, 0.1907292],
      legato: 0.8297999, hostStretch: 0.088649, turnLinger: 0.2462481, graceOnBeatProb: 0, graceDurLog: -3.5, stealRatio: 0.4, graceVelDelta: 0.0995312,
    },
  },
  {
    kindId: 6,
    tag32: [0.5, 0, 0, 0, 0, 0, 0, 1, 0, 0, -1.292181, -1.292181, 0.028156, -0.208333, -1, 0, -0.0625, -0.03125, 0.03125, 0, -1, 0.333333, 1, 0, -0.17407, 0.666667, 0, 0.090748, 1, 0, 0, 0],
    ref: {
      logK: 1.9072223, landing: 0.7928156,
      timing16: [0, 0.0632348, 0.1266197, 0.1902979, 0.2544002, 0.3190386, 0.3843017, 0.4502509, 0.5169176, 0.5843017, 0.6523719, 0.7210668, 0.7902979, 0.859953, 0.9299015, 1],
      vel16: [-0.0468813, -0.0595756, -0.071778, -0.0830974, -0.093145, -0.1015687, -0.1080664, -0.1123968, -0.1143875, -0.1139405, -0.111036, -0.1057326, -0.0981659, -0.0885445, -0.0771042, -0.0641317],
      legato: 0.8971784, hostStretch: -0.0533593, turnLinger: 0.2211564, graceOnBeatProb: 0, graceDurLog: -3.5, stealRatio: 0.4, graceVelDelta: -0.0468813,
    },
  },
  {
    kindId: 7,
    tag32: [0, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, -1.649503, -0.29956, -0.694786, 0.166667, -0.416667, -2, -0.1875, -0.625, -0.4375, 0, -1, 0.130769, 0, 1, -0.168555, 0.8, 0.4, -0.544699, 0, 1, 0, 0],
    ref: {
      logK: 1.2265085, landing: 0.6330338,
      timing16: [0, 0.0783097, 0.1561106, 0.232916, 0.3082828, 0.3818308, 0.4532592, 0.5223599, 0.5890266, 0.6532592, 0.7151641, 0.7749494, 0.832916, 0.8894439, 0.9449764, 1],
      vel16: [-0.021, -0.0374226, -0.0553408, -0.0738749, -0.0928331, -0.112127, -0.1317064, -0.1515401, -0.171607, -0.1918919, -0.2123833, -0.2330721, -0.2539503, -0.2750106, -0.2962101, -0.3175],
      legato: 1.8631452, hostStretch: 0.0655586, turnLinger: 0.227, graceOnBeatProb: 0.8843831, graceDurLog: -3.5180166, stealRatio: 0.6330338, graceVelDelta: -0.021,
    },
  },
  {
    kindId: 8,
    tag32: [0, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, -0.941106, -1.105991, 0.41425, 0.541667, 0.083333, -0.666667, 1.65625, 0.84375, -0.8125, 1, 1, 0.373692, 0, 1, 0.056724, 0, 0, -0.563108, 0, 0, 1, 0],
    ref: {
      logK: 1.1763228, landing: 0.7628605,
      timing16: [0, 0.054192, 0.1089291, 0.1647329, 0.222078, 0.2813718, 0.3429366, 0.4069954, 0.473662, 0.5429366, 0.6147051, 0.6887447, 0.7647329, 0.8422624, 0.9208586, 1],
      vel16: [-0.049025, -0.0917384, -0.1366587, -0.1822359, -0.2280134, -0.2737045, -0.3190926, -0.3640016, -0.4082844, -0.4518178, -0.4945001, -0.5362502, -0.5770074, -0.6167303, -0.6559506, -0.6953125],
      legato: 1.4862618, hostStretch: 0.0336729, turnLinger: 0.227, graceOnBeatProb: 0.995, graceDurLog: -3.3507221, stealRatio: 0.7628605, graceVelDelta: -0.049025,
    },
  },
];

const REAL_ARPEGGIO_REFS = [
  {
    label: 'Baroque 5-note two-hand (Eval40 pid=7)',
    input: {
      pitches: [52, 67, 71, 76, 79], hands: [-1, 1, 1, 1, 1], direction: 1, era: 0,
      bpm: 72.002708, durQ: 1.03034, nextGapQ: 0.5, fermata: 0, beatImp: -0.25, density: 1.666992, cadence: 0, climax: 0.777832,
    },
    refMs: [-81.357918, -35.472054, 0, 35.472054, 81.357918],
  },
  {
    label: 'Classical 5-note two-hand (Eval40 pid=447)',
    input: {
      pitches: [44, 48, 51, 56, 60], hands: [-1, -1, -1, 1, 1], direction: 1, era: 1,
      bpm: 155.006012, durQ: 0.082017, nextGapQ: 0.125, fermata: 0, beatImp: 0, density: -0.25, cadence: 0, climax: 0.298828,
    },
    refMs: [-38.407543, -16.745689, 0, 16.745689, 38.407543],
  },
  {
    label: 'Romantic 5-note wide chord (Eval40 pid=41)',
    input: {
      pitches: [55, 61, 64, 69, 86], hands: [-1, -1, -1, -1, 1], direction: 1, era: 2,
      bpm: 160.016724, durQ: 0, nextGapQ: 0.25, fermata: 0, beatImp: 0, density: -0.083313, cadence: 0, climax: 0.944824,
    },
    refMs: [-60.124752, -26.214392, 0, 26.214392, 60.124752],
  },
  {
    label: 'Impressionist 7-note harp chord (Eval40 pid=718)',
    input: {
      pitches: [58, 61, 64, 66, 73, 80, 84], hands: [-1, -1, -1, -1, 1, 1, 1], direction: 1, era: 3,
      bpm: 74.999916, durQ: 1.03034, nextGapQ: 0.166668, fermata: 0, beatImp: 0, density: 0, cadence: 0, climax: 0.906738,
    },
    refMs: [-90.311157, -55.201885, -25.098167, 0, 25.098167, 55.201885, 90.311157],
  },
] as const;

interface SparsePedalRef {
  label: string;
  era: number;
  n: number;
  mBars: number;
  tBeats: number;
  f176Nz: ReadonlyArray<readonly [number, number]>;
  bf112Nz: ReadonlyArray<readonly [number, number]>;
  btfNz: ReadonlyArray<readonly [number, number]>;
  q: readonly number[];
  gStart: readonly number[];
  gLen: readonly number[];
  gBar: readonly number[];
  gBt: readonly number[];
  neuPed5: readonly number[];
  refPure: readonly number[];
  refHybrid: readonly number[];
}

const REAL_PEDAL_REFS: readonly SparsePedalRef[] = [
  {
    label: 'Eval40 Baroque pid=293 (6 groups)',
    era: 0, n: 6, mBars: 1, tBeats: 2,
    f176Nz: [[0,-0.375],[1,-0.33325],[5,1],[15,0.04166],[16,0.77051],[17,0.07971],[18,0.07971],[20,1],[22,1],[23,1],[24,1],[28,-0.15198],[29,1],[30,0.27734],[31,1],[32,1],[35,0.00865],[36,1],[38,1.33301],[39,0.39282],[41,1],[44,1],[63,1],[74,0.5],[75,-1],[76,-1],[78,0.00303],[97,0.94434],[98,0.00241],[106,1],[108,0.16663],[112,-0.70605],[113,0.13123],[115,-0.66064],[118,0.5],[119,0.36133],[124,0.30005],[127,0.0302],[130,1],[132,0.7002],[135,1],[136,0.77051],[137,0.97314],[140,1],[144,0.14246],[145,0.03134],[146,0.5],[147,0.5],[148,-1],[151,0.09717],[156,1],[159,0.50049],[170,0.15942],[171,0.54785],[174,0.87207],[176,0.29175],[185,1],[192,-0.69482],[193,0.07971],[194,0.07971],[195,0.38257],[196,0.92383],[197,1],[203,0.00089],[204,-0.15198],[206,0.27734],[207,1],[208,1],[211,0.47241],[213,1.33301],[214,0.08331],[215,0.41748],[216,1],[218,0.8335],[220,1],[238,0.05313],[239,1],[249,0.01587],[250,0.5],[251,0.23071],[252,1],[253,0.72021],[254,0.09448],[265,0.33325],[267,1],[272,0.01587],[273,0.94434],[274,0.00325],[278,0.03525],[284,0.04166],[288,0.23535],[289,0.13123],[291,-0.66064],[292,1],[295,0.07971],[297,0.40674],[300,0.5498],[303,0.03214],[305,1],[308,0.48657],[309,1],[311,0.08331],[312,0.00707],[313,0.07971],[315,0.33325],[320,0.16357],[321,0.0068],[322,0.18396],[324,-0.875],[327,0.22815],[332,0.08331],[335,0.50049],[338,0.6499],[346,0.15942],[347,0.54785],[352,0.33325],[362,1],[368,-0.69482],[369,0.07971],[370,0.07971],[371,0.70703],[372,0.70703],[374,-1],[379,0.00179],[380,-0.15198],[382,0.27734],[383,1],[384,1],[387,0.60645],[389,0.08331],[390,0.16663],[391,0.44067],[392,1],[394,0.6665],[396,1],[414,0.09656],[415,1],[425,0.03174],[426,0.5],[427,0.30762],[428,1],[429,0.72021],[430,0.12128],[441,0.33325],[443,1],[448,0.03174],[449,0.94434],[450,0.00434],[454,0.04434],[459,0.04166],[460,0.08331],[464,0.29419],[465,0.13123],[466,0.02451],[467,-0.66064],[468,1],[471,0.14478],[473,0.44946],[475,0.22949],[476,0.5498],[479,0.03421],[481,1],[484,0.45044],[486,0.08331],[487,0.16663],[488,0.07971],[489,0.07971],[491,0.33325],[496,0.17383],[497,0.01258],[498,0.21729],[500,-0.75],[503,-0.02786],[505,0.09998],[507,0.08331],[508,0.16663],[511,0.50049],[514,0.73047],[522,0.15942],[523,0.54785],[528,0.41675],[540,1],[544,-0.69482],[545,0.07971],[546,0.07971],[547,0.92383],[548,0.38257],[549,-1],[555,0.00268],[556,-0.15198],[558,0.27734],[559,1],[560,1],[563,1],[565,0.16663],[566,-0.16663],[567,0.46216],[570,0.5],[572,1],[590,0.1333],[591,1],[601,0.04761],[602,0.5],[603,0.46143],[604,1],[605,0.72021],[606,0.19995],[617,0.33325],[619,1],[624,0.04761],[625,0.94434],[626,0.00575],[630,0.01401],[635,0.08331],[636,0.08331],[640,0.41187],[641,0.13123],[643,-0.66064],[644,1],[646,1],[647,0.28955],[649,0.48364],[651,0.05374],[652,0.5498],[655,0.03644],[657,1],[660,0.54395],[662,0.16663],[663,-0.16663],[664,0.07971],[665,0.07971],[667,0.33325],[668,-0.35156],[672,0.17041],[673,0.05286],[674,0.25659],[676,-0.625],[679,0.1731],[683,0.16663],[684,0.16663],[687,0.50049],[690,0.66895],[698,0.15942],[699,0.54785],[704,0.33325],[714,1],[720,-0.69482],[721,0.07971],[722,0.07971],[723,1],[726,1],[727,0.3999],[731,0.00357],[732,-0.15198],[734,0.27734],[735,1],[736,1],[739,0.60645],[741,-0.16663],[742,-0.08331],[743,0.48242],[746,0.33325],[748,1],[766,0.16504],[767,1],[777,0.06348],[778,0.5],[779,0.30762],[780,1],[781,0.38794],[782,0.12128],[793,0.33325],[795,1],[800,0.06348],[801,0.94434],[802,0.00758],[806,0.04434],[811,0.08331],[812,0.04166],[816,0.29419],[817,0.13123],[819,-0.66064],[820,0.64844],[823,0.07971],[825,0.51172],[827,0.19763],[828,0.5498],[831,0.03879],[833,1],[836,0.56543],[838,-0.16663],[839,-0.08331],[840,0.07971],[841,0.07971],[843,0.33325],[844,0.06396],[848,0.1864],[849,0.07843],[850,0.30322],[852,-0.5],[855,0.09839],[857,0.09998],[858,0.36792],[859,0.16663],[860,0.08331],[863,0.50049],[866,0.52832],[874,0.15942],[875,0.54785],[880,0.29175],[889,1],[896,-0.69482],[897,0.07971],[898,0.07971],[899,0.92383],[900,-0.38257],[901,1],[907,0.00446],[908,-0.15198],[910,0.27734],[911,1],[912,1],[915,0.22314],[917,-0.08331],[918,-0.16663],[919,0.50146],[922,0.33325],[924,1],[942,0.19312],[943,1],[953,0.07935],[954,0.5],[955,0.23071],[956,1],[957,0.63623],[958,0.04462],[969,0.33325],[971,1],[976,0.07935],[977,0.94434],[978,0.0099],[982,0.03525],[987,0.04166],[988,0.08331],[992,0.23535],[993,0.13123],[995,-0.66064],[996,0.7124],[999,0.07971],[1001,0.53467],[1003,0.2406],[1004,0.5498],[1007,0.04126],[1009,1],[1012,0.57031],[1014,-0.08331],[1015,-0.16663],[1016,0.07971],[1017,0.07971],[1019,0.33325],[1020,0.2876],[1024,0.22327],[1025,0.07092],[1026,0.35815],[1028,-0.375],[1031,0.00826],[1034,0.13538],[1035,0.08331],[1036,0.16663],[1039,0.50049],[1042,0.61572],[1050,0.15942],[1051,0.54785]],
    bf112Nz: [[2,0.70801],[4,0.71045],[9,0.62939],[10,0.7085],[11,0.16663],[12,0.04166],[13,0.5415],[14,-0.375],[15,0.45825],[16,-0.05728],[17,-0.08331],[18,-0.10132],[20,0.43311],[26,1],[30,0.20825],[31,1],[44,0.3125],[49,1],[51,1],[54,0.125],[55,0.05603],[57,0.0625],[58,0.46875],[59,0.14062],[60,0.5],[64,0.58838],[65,0.13123],[66,0.14709],[67,-0.66064],[68,0.7251],[69,1],[72,0.15137],[74,0.48755],[75,1],[76,-0.16858],[77,0.23438],[78,-0.66064],[79,0.00127],[85,0.71973],[90,-1],[92,1],[93,0.61035],[96,0.50049],[97,0.54785],[98,0.02505],[99,0.26172],[101,0.224],[102,0.125],[103,0.20007],[105,0.15942],[108,0.87207]],
    btfNz: [[0,0.16663],[1,-0.32837],[12,0.5],[13,0.05884],[14,0.75],[16,0.33496],[18,0.0708],[19,0.1626],[20,0.02589],[21,-0.8125],[23,0.51221],[32,0.02451],[34,0.5],[35,0.5],[38,0.53662],[39,0.64355],[40,0.41675],[41,-0.375],[42,0.7915],[43,1],[45,1],[47,1],[50,0.15942],[51,0.50049],[52,0.54785],[53,0.02505],[54,0.20007],[55,0.87207],[58,1],[64,0.23962],[65,-0.37256],[76,1],[77,0.16174],[78,0.69922],[80,0.54248],[82,0.15833],[83,0.24219],[84,0.06113],[85,-0.3125],[87,0.58838],[98,0.5],[99,0.5],[102,0.53662],[103,0.64355],[104,0.33325],[105,0.125],[106,0.20837],[107,1],[108,0.25],[110,1],[112,0.00362],[114,0.15942],[115,0.50049],[116,0.54785],[117,0.02505],[118,0.20007],[119,0.87207],[122,1]],
    q: [0, 0.25, 0.5, 0.75, 1, 1.25], gStart: [0, 1, 2, 3, 4, 5], gLen: [1, 1, 1, 1, 1, 1], gBar: [0, 0, 0, 0, 0, 0], gBt: [0, 0, 0, 0, 1, 1],
    neuPed5: [0.02376,0.01508,0,0.3396,0.11761,0.03656,0.00443,0.00146,0.34229,0.16064,0.0022,0,0,0.34204,0.17493,0.00108,0,0,0.3396,0.177,0,0.00089,0,0.33325,0.15149,0,0.00354,0,0.33057,0.14282],
    refPure: [0.27807,0.217054,0,0.427881,0,0.310927,0.112068,0,0.358823,0,0.250176,0.126644,0,0.360659,0,0.184392,0.131512,0,0.359253,0,0.180235,0.149967,0,0.368002,0,0.243711,0.125117,0,0.360748,0],
    refHybrid: [0.027072,0.024416,0,0.352842,0.029403,0.04268,0,0.001241,0.34477,0.04016,0.004625,0,0,0.344833,0.043733,0,0,0,0.342548,0.04425,0,0.002291,0,0.338463,0.037873,0.001828,0.000816,0,0.335097,0.035705],
  },
  {
    label: 'Eval40 Romantic pid=903 (6 groups, bass-clash guard + Una Corda)',
    era: 2, n: 6, mBars: 1, tBeats: 2,
    f176Nz: [[0,-0.5415],[1,-0.6665],[13,1],[15,0.20837],[16,-0.55322],[17,0.10272],[18,0.10272],[19,0.64258],[20,0.76611],[21,0.86621],[22,-0.5],[25,-0.25],[27,0.00085],[28,-1],[30,0.27734],[31,1],[32,1],[35,0.60645],[36,1],[38,0.08331],[39,0.30542],[44,1],[45,-0.3999],[46,0.7002],[52,1],[65,1],[71,0.28027],[74,0.5],[75,-1],[76,-1],[78,0.04245],[97,0.71973],[100,1],[101,0.3999],[102,0.07587],[108,0.04166],[112,-1.08008],[115,-0.85938],[118,-1],[119,0.10272],[127,0.15991],[131,1],[132,0.31177],[135,0.08331],[136,0.00707],[137,0.10272],[140,1],[144,0.72314],[145,-0.21533],[146,0.17358],[147,0.03705],[148,-1],[151,-0.53027],[156,0.08331],[159,0.52734],[163,1],[168,1],[169,0.51465],[170,0.02428],[171,0.60254],[176,-0.5],[177,-0.33325],[178,1],[191,0.16663],[192,-0.55322],[193,0.10272],[194,0.10272],[195,0.98486],[196,0.17371],[197,-0.86621],[198,-0.5],[201,-0.25],[203,0.00171],[204,-0.73682],[206,0.27734],[207,1],[208,1],[211,0.36792],[213,0.08331],[214,0.08331],[215,0.30542],[218,1],[219,1],[220,1],[221,-0.3999],[222,0.7002],[229,1],[238,0.06848],[241,1],[245,0.19995],[246,0.58789],[247,0.28027],[249,0.01923],[250,0.5],[251,-0.90479],[252,-1],[253,1],[254,0.02576],[272,0.04544],[273,0.71973],[276,1],[277,-0.19995],[278,0.04971],[283,0.04166],[284,0.04166],[288,-1.04004],[291,-0.85938],[292,1],[294,-1],[295,0.10272],[296,0.18188],[299,0.35254],[303,0.17383],[307,1],[308,0.42383],[310,0.08331],[311,0.08331],[312,0.10272],[313,0.10272],[320,0.64014],[321,-0.31885],[322,0.21667],[323,0.03705],[324,-0.6001],[327,-0.46704],[331,0.08331],[332,0.08331],[334,0.9585],[335,0.52734],[338,0.77344],[339,1],[344,1],[345,0.51465],[346,0.02428],[347,0.60254],[352,-0.45825],[353,-0.33325],[355,1],[367,0.125],[368,-0.55322],[369,0.10272],[370,0.10272],[371,0.86621],[372,-0.5],[374,1],[375,0.3999],[377,-0.25],[379,0.00256],[380,-0.41504],[382,0.27734],[383,1],[384,1],[387,0.36792],[389,0.08331],[390,0.25],[391,0.30542],[394,1],[395,1],[396,1],[397,-0.3999],[398,0.7002],[405,1],[414,0.12164],[417,1],[421,0.3999],[422,0.95117],[423,0.28027],[425,0.03845],[426,0.5],[427,-0.80957],[428,-1],[429,1],[430,0.02576],[448,0.09088],[449,0.71973],[450,0.00001],[452,1],[453,-0.4978],[454,0.03503],[459,0.04166],[460,0.125],[464,-1],[467,-0.85938],[468,1],[470,-1],[471,0.10272],[472,0.29663],[475,0.35181],[479,0.18884],[483,1],[484,0.49487],[486,0.08331],[487,0.25],[488,0.10272],[489,0.10272],[496,0.5083],[497,-0.18811],[498,0.27075],[499,0.03705],[500,-0.19995],[502,0.04617],[503,-0.38867],[507,0.08331],[508,0.25],[510,0.9585],[511,0.52734],[514,0.77295],[515,1],[520,1],[521,0.51465],[522,0.02428],[523,0.60254],[528,-0.33325],[529,-0.33325],[534,1],[544,-0.55322],[545,0.10272],[546,0.10272],[547,0.34204],[548,-0.93945],[549,0.86621],[550,-0.5],[553,-0.25],[555,0.00342],[556,-0.41504],[558,0.27734],[559,1],[560,1],[563,0.36792],[565,0.25],[566,0.08331],[567,0.33716],[570,1],[571,1],[572,1],[573,-0.3999],[574,0.7002],[581,1],[590,0.16504],[593,1],[597,0.6001],[598,0.95117],[599,0.28027],[601,0.05768],[602,0.5],[603,-0.52393],[604,-1],[605,0.97021],[606,0.02576],[624,0.13635],[625,0.71973],[626,0.00003],[628,1],[629,-0.69482],[630,0.07886],[635,0.125],[636,0.04166],[640,-0.87988],[643,-0.85938],[644,1],[646,-1],[647,0.10272],[648,0.37842],[651,0.01999],[655,0.20532],[659,1],[660,0.53857],[662,0.25],[663,0.08331],[664,0.10272],[665,0.10272],[672,0.32129],[673,-0.03198],[674,0.33813],[675,0.07526],[676,0.19995],[679,-0.34058],[683,0.25],[684,0.08331],[686,0.80908],[687,0.52734],[690,0.65723],[691,1],[696,1],[697,0.51465],[698,0.02428],[699,0.60254],[704,-0.29175],[705,-0.33325],[711,1],[720,-0.55322],[721,0.10272],[722,0.10272],[723,-0.34204],[724,-0.93945],[725,-0.86621],[726,-0.5],[729,-0.25],[731,0.00427],[732,-1],[734,0.27734],[735,1],[736,1],[739,0.47241],[741,0.08331],[742,0.25],[743,0.33716],[746,1],[747,1],[748,1],[749,-0.3999],[757,1],[766,0.20178],[769,1],[773,0.7998],[774,0.58789],[775,0.28027],[777,0.0769],[778,0.5],[779,-0.42847],[780,-1],[781,1],[782,0.03305],[800,0.18176],[801,0.71973],[802,0.00008],[804,1],[805,-0.8916],[806,0.04193],[811,0.04166],[812,0.125],[816,-0.83984],[819,-0.85938],[820,1],[822,-1],[823,0.35034],[824,0.35547],[825,0.17175],[827,0.30225],[831,0.22314],[835,1],[836,0.56738],[838,0.08331],[839,0.25],[840,0.10272],[841,0.10272],[848,0.32007],[849,0.45532],[850,0.42212],[851,0.06232],[852,0.6001],[855,-0.28296],[859,0.08331],[860,0.25],[862,0.93604],[863,0.52734],[866,0.75586],[867,1],[872,1],[873,0.51465],[874,0.02428],[875,0.60254],[880,-0.16663],[881,-0.33325],[890,1],[896,0.18726],[897,0.10272],[898,0.30249],[899,-0.86621],[900,-0.5],[902,1],[903,0.3999],[905,-0.25],[907,0.00513],[908,-1],[910,0.27734],[911,1],[912,1],[915,1],[917,0.25],[918,-0.16663],[919,0.39282],[921,0.61719],[922,1],[924,1],[925,-0.3999],[933,1],[942,0.23352],[945,1],[949,1],[951,0.28027],[953,0.09613],[954,0.5],[955,-0.14282],[956,-1],[957,0.97021],[958,0.26807],[970,0.7002],[976,0.22729],[977,0.71973],[978,0.00022],[980,1],[981,-0.81738],[982,0.05536],[987,0.125],[988,0.08331],[992,-0.72021],[995,-0.85938],[996,1],[998,1],[999,0.49512],[1000,0.3335],[1001,0.27515],[1007,0.24255],[1011,1],[1012,0.64941],[1014,0.25],[1015,-0.16663],[1016,0.10272],[1017,0.30249],[1024,0.28931],[1025,0.48608],[1026,0.52734],[1027,0.52734],[1028,1],[1031,-0.06076],[1035,0.25],[1036,0.16663],[1038,0.7998],[1039,0.52734],[1042,0.6499],[1043,1],[1048,1],[1049,0.51465],[1050,0.02428],[1051,0.60254]],
    bf112Nz: [[2,0.77393],[4,0.77588],[9,0.43237],[10,0.48657],[11,0.16663],[12,-0.38184],[13,-0.16663],[14,-0.5415],[15,0.1875],[16,-0.32349],[17,-1.3125],[18,-0.49121],[20,0.46216],[21,-0.3999],[22,-0.3999],[23,0.46655],[26,1],[27,0.33325],[30,0.20056],[33,1],[49,1],[51,1],[52,1],[55,0.05612],[59,0.09723],[60,0.5],[67,-0.85938],[68,0.8335],[69,1],[71,0.25757],[72,0.17114],[75,0.5],[76,-0.85938],[77,-0.86133],[78,-0.85938],[79,0.00547],[85,0.63965],[90,-0.99951],[92,0.25],[96,0.52734],[97,0.60254],[98,0.28271],[99,0.46704],[101,0.00769],[103,0.21082],[104,0.51465],[105,0.02428]],
    btfNz: [[0,-0.5],[1,-0.55322],[2,0.7002],[8,0.33325],[9,0.6665],[12,-1],[13,-1.04004],[14,0.6665],[15,0.15955],[18,0.23474],[19,0.62402],[20,-0.24072],[21,-0.6001],[23,0.51562],[34,0.27075],[35,0.03705],[36,0.9585],[38,0.46216],[39,0.55469],[40,-0.45825],[41,-0.5415],[42,0.08331],[43,1],[45,1],[47,1],[49,0.51465],[50,0.02428],[51,0.52734],[52,0.60254],[53,0.28271],[54,0.21082],[60,1],[64,-0.26392],[65,-0.3064],[66,0.23328],[73,1],[76,-1],[77,-0.81348],[78,1],[79,0.35571],[80,0.14893],[82,0.10742],[83,0.31006],[84,0.30322],[85,0.6001],[87,0.6875],[98,0.52734],[99,0.52734],[100,0.93604],[102,0.46216],[103,0.55469],[104,-0.16663],[105,-0.33325],[106,0.16663],[107,1],[108,0.5],[111,-1],[112,0.00259],[113,0.51465],[114,0.02428],[115,0.52734],[116,0.60254],[117,0.28271],[118,0.21082],[124,1]],
    q: [0.33333, 0.66667, 1, 1.33333, 1.66667, 2], gStart: [0, 1, 2, 3, 4, 5], gLen: [1, 1, 1, 1, 1, 1], gBar: [0, 0, 0, 0, 0, 0], gBt: [0, 0, 0, 1, 1, 1],
    neuPed5: [0.53711,0,0,0.34814,0.14294,0.50879,0,0.00071,0.35571,0.15808,0.50781,0,0,0.35278,0.16919,0.39624,0.00105,0.00185,0.32959,0.14233,0.42041,0.00089,0.0047,0.323,0.13525,0.33911,0.02124,0.01549,0.33569,0.12311],
    refPure: [0.357845,0.018891,0,0.448496,0.494913,0.28464,0.12877,0,0.436578,0.492871,0.254536,0.148066,0,0.426151,0.490903,0.300063,0.056511,0,0.415898,0.49121,0.314658,0.090189,0,0.450914,0.494868,0.332056,0.152878,0,0.48559,0.495386],
    refHybrid: [0.532212,0,0,0.363193,0.40692,0.497608,0.455,0.000603,0.36784,0.409173,0.492551,0.455,0,0.363786,0.410475,0.402974,0,0.001572,0.342536,0.40399,0.425804,0,0.003995,0.342187,0.404964,0.358321,0.026683,0.013167,0.358175,0.402317],
  },
];

function hydrateSparse(len: number, entries: ReadonlyArray<readonly [number, number]>): Float32Array {
  const out = new Float32Array(len);
  for (const [idx, val] of entries) out[idx] = val;
  return out;
}

function buildPedalInputFromRef(r: SparsePedalRef): HlPedalInput {
  return {
    nNotes: r.n,
    features176: hydrateSparse(r.n * 176, r.f176Nz),
    barFeatures112: hydrateSparse(r.mBars * 112, r.bf112Nz),
    beatFeatures64: hydrateSparse(r.tBeats * 64, r.btfNz),
    scoreQuarter: Float32Array.from(r.q),
    groupNoteStart: Int32Array.from(r.gStart),
    groupNoteLen: Uint16Array.from(r.gLen),
    groupBarIdx: Int16Array.from(r.gBar),
    groupBeatIdx: Int16Array.from(r.gBt),
    era: r.era,
  };
}

function maxAbsDiff(a: ArrayLike<number>, b: ArrayLike<number>): number {
  expect(a.length).toBe(b.length);
  let mx = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    expect(Number.isFinite(d)).toBe(true);
    if (d > mx) mx = d;
  }
  return mx;
}

function makeSyntheticPedalPiece(
  n: number,
  gc: number,
  mBars: number,
  tBeats: number,
  era = 2,
): HlPedalInput {
  const gs = new Int32Array(gc);
  const gl = new Uint16Array(gc);
  for (let g = 0; g < gc; g++) {
    gs[g] = Math.floor((g * n) / Math.max(1, gc));
  }
  for (let g = 0; g < gc; g++) {
    const nextS = g + 1 < gc ? gs[g + 1] : n;
    gl[g] = Math.max(1, nextS - gs[g]);
  }
  const q = new Float32Array(n);
  for (let g = 0; g < gc; g++) {
    for (let i = gs[g]; i < Math.min(n, gs[g] + gl[g]); i++) q[i] = g * 0.5;
  }
  const gBar = new Int16Array(gc);
  const gBt = new Int16Array(gc);
  for (let g = 0; g < gc; g++) {
    gBar[g] = Math.min(Math.max(0, mBars - 1), g >> 1);
    gBt[g] = Math.min(Math.max(0, tBeats - 1), g);
  }
  const f176 = new Float32Array(n * 176);
  for (let i = 0; i < n; i++) {
    f176[i * 176 + 0] = ((i % 12) - 6) / 24;
    f176[i * 176 + 16] = 0.2;
    f176[i * 176 + 76] = i % 2 === 0 ? -1 : 1;
    if (era >= 0 && era < 5) f176[i * 176 + 63 + era] = 1;
  }
  return {
    nNotes: n,
    features176: f176,
    barFeatures112: new Float32Array(mBars * 112),
    beatFeatures64: new Float32Array(tBeats * 64),
    scoreQuarter: q,
    groupNoteStart: gs,
    groupNoteLen: gl,
    groupBarIdx: gBar,
    groupBeatIdx: gBt,
    era,
  };
}

// ============================================================================
// Track 2: `hlOrnaments.ts` Parity, Caveats & Edge Cases
// ============================================================================

describe('hlOrnaments — Python↔TS numerical parity (Frozen R13)', () => {
  it('matches hl_ornament.py (< 1e-4) across all 8 real ornament kinds (single & batch)', () => {
    const flatTags = new Float32Array(REAL_ORNAMENT_REFS.length * 32);
    const kinds = new Int32Array(REAL_ORNAMENT_REFS.length);

    REAL_ORNAMENT_REFS.forEach((v, idx) => {
      flatTags.set(v.tag32, idx * 32);
      kinds[idx] = v.kindId;

      expect(inferHlOrnamentKindId(v.tag32)).toBe(v.kindId);
      const pred = predictHlOrnament(v.tag32, v.kindId);
      const predInferred = predictHlOrnament(v.tag32);

      expect(pred.logK).toBeCloseTo(v.ref.logK, 4);
      expect(pred.landing).toBeCloseTo(v.ref.landing, 4);
      expect(pred.legato).toBeCloseTo(v.ref.legato, 4);
      expect(pred.hostStretch).toBeCloseTo(v.ref.hostStretch, 4);
      expect(pred.turnLinger).toBeCloseTo(v.ref.turnLinger, 4);
      expect(pred.graceOnBeatProb).toBeCloseTo(v.ref.graceOnBeatProb, 4);
      expect(pred.graceDurLog).toBeCloseTo(v.ref.graceDurLog, 4);
      expect(pred.stealRatio).toBeCloseTo(v.ref.stealRatio, 4);
      expect(pred.graceVelDelta).toBeCloseTo(v.ref.graceVelDelta, 4);
      expect(maxAbsDiff(pred.timing16, v.ref.timing16)).toBeLessThan(1e-4);
      expect(maxAbsDiff(pred.vel16, v.ref.vel16)).toBeLessThan(1e-4);
      expect(predInferred.logK).toBe(pred.logK);

      // Derived physical S4 gesture fields
      expect(pred.kPred).toBeGreaterThanOrEqual(2);
      expect(pred.kPred).toBeLessThanOrEqual(24);
      expect(pred.subNoteOnsetsSec.length).toBe(pred.kPred);
      expect(pred.subNoteIoisSec.length).toBe(pred.kPred - 1);
      expect(pred.totalDurationSec).toBeCloseTo(pred.landing * pred.spanSec, 6);
      expect(pred.landingOffsetSec).toBe(pred.totalDurationSec);
      expect(pred.graceDurationSec).toBeCloseTo(Math.pow(2, pred.graceDurLog), 6);
      for (let j = 0; j < pred.subNoteIoisSec.length; j++) {
        expect(pred.subNoteIoisSec[j]).toBeGreaterThanOrEqual(0);
      }
    });

    const batch = predictHlOrnamentsBatch(flatTags, kinds);
    REAL_ORNAMENT_REFS.forEach((v, idx) => {
      expect(Math.abs(batch.logK[idx] - v.ref.logK)).toBeLessThan(1e-4);
      expect(Math.abs(batch.landing[idx] - v.ref.landing)).toBeLessThan(1e-4);
      expect(Math.abs(batch.legato[idx] - v.ref.legato)).toBeLessThan(1e-4);
      expect(Math.abs(batch.hostStretch[idx] - v.ref.hostStretch)).toBeLessThan(1e-4);
      expect(Math.abs(batch.turnLinger[idx] - v.ref.turnLinger)).toBeLessThan(1e-4);
      expect(Math.abs(batch.graceOnBeatProb[idx] - v.ref.graceOnBeatProb)).toBeLessThan(1e-4);
      expect(Math.abs(batch.graceDurLog[idx] - v.ref.graceDurLog)).toBeLessThan(1e-4);
      expect(Math.abs(batch.stealRatio[idx] - v.ref.stealRatio)).toBeLessThan(1e-4);
      expect(Math.abs(batch.graceVelDelta[idx] - v.ref.graceVelDelta)).toBeLessThan(1e-4);
      expect(maxAbsDiff(batch.timing16.subarray(idx * 16, (idx + 1) * 16), v.ref.timing16)).toBeLessThan(1e-4);
      expect(maxAbsDiff(batch.vel16.subarray(idx * 16, (idx + 1) * 16), v.ref.vel16)).toBeLessThan(1e-4);
    });
  });

  it('matches hl_ornament.py:predict_arpeggios (< 1e-4 ms) on real Eval40 chords across all 4 eras', () => {
    const chNoteStart = [0];
    const ntPitch: number[] = [];
    const ntHand: number[] = [];
    const chDir: number[] = [];
    const chEra: number[] = [];
    const chBpm: number[] = [];
    const chDurQ: number[] = [];
    const chNextGapQ: number[] = [];
    const chFerm: number[] = [];
    const chBeatImp: number[] = [];
    const chDens: number[] = [];
    const chCad: number[] = [];
    const chClm: number[] = [];

    for (const ref of REAL_ARPEGGIO_REFS) {
      const res = predictHlArpeggioRoll(ref.input);
      expect(maxAbsDiff(res.offsetsMs, ref.refMs)).toBeLessThan(1e-4);
      for (let i = 0; i < res.offsetsMs.length; i++) {
        expect(res.offsetsSec[i]).toBeCloseTo(res.offsetsMs[i] * 1e-3, 6);
      }
      ntPitch.push(...ref.input.pitches);
      ntHand.push(...ref.input.hands);
      chNoteStart.push(ntPitch.length);
      chDir.push(ref.input.direction);
      chEra.push(ref.input.era);
      chBpm.push(ref.input.bpm);
      chDurQ.push(ref.input.durQ);
      chNextGapQ.push(ref.input.nextGapQ);
      chFerm.push(ref.input.fermata);
      chBeatImp.push(ref.input.beatImp);
      chDens.push(ref.input.density);
      chCad.push(ref.input.cadence);
      chClm.push(ref.input.climax);
    }

    const batchMs = predictHlArpeggiosBatch({
      chNoteStart, ntPitch, ntHand, chDir, chEra, chBpm, chDurQ, chNextGapQ, chFerm, chBeatImp, chDens, chCad, chClm,
    });
    REAL_ARPEGGIO_REFS.forEach((ref, idx) => {
      const slice = batchMs.subarray(chNoteStart[idx], chNoteStart[idx + 1]);
      expect(maxAbsDiff(slice, ref.refMs)).toBeLessThan(1e-4);
    });
  });
});

describe('hlOrnaments — Critical #178 caveats & edge cases', () => {
  it('populates ctx[22..23] neighbor context cleanly and drives grace-cluster & classic differences', () => {
    const tag = new Float32Array(32);
    tag[3] = 0.5;
    tag[7] = 1.0; // Romantic
    tag[10] = -1.0;
    tag[11] = -0.3;
    tag[12] = -0.5;
    tag[29] = 1.0; // grace_acc

    // Multi-note grace cluster spanning both upper & lower neighbors
    populateOrnamentNeighborCtx(tag, 2, 1);
    expect(tag[22]).toBe(1);
    expect(tag[23]).toBe(1);
    const clusterPred = predictHlOrnament(tag, 7);

    // Single upper neighbor only
    populateOrnamentNeighborCtx(tag, 2, 0);
    expect(tag[22]).toBe(1);
    expect(tag[23]).toBe(0);
    const singleUpPred = predictHlOrnament(tag, 7);

    // Neither neighbor (same pitch) -> escapement legato 0.37
    populateOrnamentNeighborCtx(tag, 0, 0);
    expect(tag[22]).toBe(0);
    expect(tag[23]).toBe(0);
    const noNbPred = predictHlOrnament(tag, 7);

    expect(clusterPred.k).toBeGreaterThan(singleUpPred.k);
    expect(noNbPred.legato).toBeCloseTo(0.37, 4);

    // Pitch-list helper mirrors build_ornaments_v11.py
    populateOrnamentNeighborCtxFromPitches(tag, 60, [58, 60, 62]);
    expect(tag[22]).toBe(1);
    expect(tag[23]).toBe(1);
    populateOrnamentNeighborCtxFromPitches(tag, 60, [60, 64]);
    expect(tag[22]).toBe(1);
    expect(tag[23]).toBe(0);
  });

  it('builds arpeggio input from ORV12 f176 with exact prepare_baselines.py expressions + strict monotonicity guard', () => {
    const f176 = new Float32Array(5 * 176);
    const pitches = [36, 43, 60, 67, 76]; // wide 17-semitone LH/RH gap (ws > 0.35!)
    const hands = [-1, -1, 1, 1, 1];
    for (let i = 0; i < 5; i++) {
      const o = i * 176;
      f176[o + 0] = (pitches[i] - 60) / 24;
      f176[o + 16] = 0.45;
      f176[o + 25] = 0.5; // barLen -> ch_beat_imp
      f176[o + 28] = -0.35; // ~78 BPM
      f176[o + 37] = -0.2; // melPrevG -> ch_dens
      f176[o + 58] = 0;
      f176[o + 65] = 1; // Romantic (era=2)
      f176[o + 68] = 1; // upward arpeggio
      f176[o + 76] = hands[i];
      f176[o + 99] = 0;
      f176[o + 170] = 0.3;
    }
    const quarter = Float32Array.from([0, 0, 0, 0, 0, 2.0]);
    const chord = buildHlArpeggioInputFromV12Features({
      features176: f176,
      startIdx: 0,
      endIdx: 5,
      quarter,
      nextGroupStartIdx: 5,
    });

    expect(chord.beatImp).toBeCloseTo(0.5, 6);
    expect(chord.density).toBeCloseTo(-0.2, 6);
    expect(chord.durQ).toBeCloseTo(Math.expm1(0.45 * 2.8), 6);
    expect(chord.era).toBe(2);
    expect(chord.nextGapQ).toBeCloseTo(2.0, 6);

    const rollStrict = predictHlArpeggioRoll(chord, { strictMonotonic: true, minStepMs: 8 });
    expect(rollStrict.isTwoHand).toBe(true);
    expect(rollStrict.handGapOctaves).toBeGreaterThan(0.35);
    for (let r = 1; r < rollStrict.pitchOrder.length; r++) {
      const prev = rollStrict.offsetsMs[rollStrict.pitchOrder[r - 1]];
      const cur = rollStrict.offsetsMs[rollStrict.pitchOrder[r]];
      expect(cur - prev).toBeGreaterThanOrEqual(8 - 1e-4);
    }

    // Romantic sweep is substantially broader than Classical on identical chord geometry
    const classicalRoll = predictHlArpeggioRoll({ ...chord, era: 1 });
    expect(rollStrict.sweepMs).toBeGreaterThan(classicalRoll.sweepMs + 40);
  });

  it('handles empty, 1-note, NaN/±Inf, ±1e30 pitches, unknown kind, and extreme tempos cleanly', () => {
    // Empty ornament batch
    const emptyBatch = predictHlOrnamentsBatch(new Float32Array(0), new Int32Array(0));
    expect(emptyBatch.logK.length).toBe(0);
    expect(emptyBatch.timing16.length).toBe(0);

    // Adversarial ornament tags + unknown kinds (-5, 0, 99) + truncated tag
    const badTags = [
      new Array<number>(32).fill(Number.NaN),
      new Array<number>(32).fill(Number.POSITIVE_INFINITY),
      new Array<number>(32).fill(Number.NEGATIVE_INFINITY),
      new Array<number>(32).fill(1e30),
      new Array<number>(32).fill(-1e30),
      new Array<number>(18).fill(0.5),
    ];
    const badKinds = [-5, 0, 1, 7, 8, 99];
    const out = predictHlOrnamentsBatch(badTags, badKinds);
    for (let i = 0; i < badKinds.length; i++) {
      expect(Number.isFinite(out.logK[i])).toBe(true);
      expect(out.landing[i]).toBeGreaterThanOrEqual(0.15);
      expect(out.landing[i]).toBeLessThanOrEqual(0.99);
      expect(out.legato[i]).toBeGreaterThanOrEqual(0.35);
      expect(out.legato[i]).toBeLessThanOrEqual(2.0);
      expect(out.hostStretch[i]).toBeGreaterThanOrEqual(-0.25);
      expect(out.hostStretch[i]).toBeLessThanOrEqual(0.25);
      const t16 = out.timing16.subarray(i * 16, (i + 1) * 16);
      expect(t16[0]).toBe(0);
      expect(t16[15]).toBe(1);
      for (let j = 1; j < 16; j++) {
        expect(Number.isFinite(t16[j])).toBe(true);
        expect(t16[j]).toBeGreaterThanOrEqual(t16[j - 1] - 1e-6);
      }
    }

    // Extreme arpeggio inputs: empty, 1-note, NaN/±Inf/±1e30 pitches, extreme BPM, downward roll
    expect(predictHlArpeggioRoll({ pitches: [], hands: [] }).offsetsMs.length).toBe(0);
    const oneNote = predictHlArpeggioRoll({ pitches: [60], hands: [1] });
    expect(oneNote.offsetsMs[0]).toBe(0);
    expect(oneNote.sweepMs).toBe(0);

    const advArp = predictHlArpeggioRoll({
      pitches: [-1e30, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 1e30],
      hands: [Number.NaN, -1, 1, Number.POSITIVE_INFINITY, 1],
      direction: -1,
      era: 99,
      bpm: Number.NaN,
      durQ: Number.POSITIVE_INFINITY,
      nextGapQ: -5,
      fermata: Number.NaN,
      beatImp: Number.POSITIVE_INFINITY,
      density: Number.NEGATIVE_INFINITY,
    });
    expect(advArp.sweepMs).toBeGreaterThanOrEqual(16);
    expect(advArp.sweepMs).toBeLessThanOrEqual(360);
    for (let i = 0; i < advArp.offsetsMs.length; i++) {
      expect(Number.isFinite(advArp.offsetsMs[i])).toBe(true);
    }

    // Kind name helper sanity
    expect(hlOrnamentKindIdFromName('acciaccatura')).toBe(7);
    expect(hlOrnamentKindIdFromName('appoggiatura')).toBe(8);
    expect(hlOrnamentKindIdFromName('reverseturn')).toBe(3);
    expect(hlOrnamentKindIdFromName('unknown_kind')).toBe(0);
  });
});

// ============================================================================
// Track 3: `hlPedal.ts` Parity, Acoustic Physics & Edge Cases
// ============================================================================

describe('hlPedal — Python↔TS numerical parity (Frozen R11)', () => {
  it('matches hl_pedal.py Mode A (PureHL) and Mode B (HybridHL) (< 1e-4) on real Eval40 slices', () => {
    for (const ref of REAL_PEDAL_REFS) {
      const inp = buildPedalInputFromRef(ref);
      expect(inferHlPedalEra(inp.features176)).toBe(ref.era);

      const pure = predictHlPedalPure(inp);
      expect(maxAbsDiff(pure.ped5, ref.refPure)).toBeLessThan(1e-4);

      const hyb = refinePedalWithHlHybrid(Float32Array.from(ref.neuPed5), inp);
      expect(maxAbsDiff(hyb.ped5, ref.refHybrid)).toBeLessThan(1e-4);

      // Pure Una Corda exposed cleanly by Hybrid output matches Mode A identically
      expect(maxAbsDiff(hyb.pureUnaCorda, pure.unaCorda)).toBeLessThan(1e-6);

      // Full ORV12 pred12 [N * 12] adapter parity
      const pred12 = new Float32Array(ref.n * 12);
      applyPedal5ToPred12(pred12, ref.neuPed5);
      const hybFrom12 = refinePedalWithHlHybrid(pred12, inp);
      expect(maxAbsDiff(hybFrom12.ped5, ref.refHybrid)).toBeLessThan(1e-4);

      const roundTrip5 = extractPedal5FromPred12(
        applyPedal5ToPred12(new Float32Array(ref.n * 12), hyb.ped5, {
          pureUnaCorda: hyb.pureUnaCorda,
          usePureUnaCorda: true,
        }),
        ref.n,
      );
      expect(roundTrip5[4]).toBeCloseTo(pure.unaCorda[0], 5);

      // Spans input form produces bit-identical output
      const spans = ref.gStart.map((s, g) => [s, s + ref.gLen[g]] as const);
      const pureSpans = predictHlPedalPure({
        ...inp,
        groupNoteStart: undefined,
        groupNoteLen: undefined,
        spans,
      });
      expect(maxAbsDiff(pureSpans.ped5, pure.ped5)).toBe(0);
    }

    // Baroque has zero Una Corda while Romantic activates Una Corda
    const barPure = predictHlPedalPure(buildPedalInputFromRef(REAL_PEDAL_REFS[0]));
    const romPure = predictHlPedalPure(buildPedalInputFromRef(REAL_PEDAL_REFS[1]));
    expect(Math.max(...barPure.unaCorda)).toBe(0);
    expect(Math.min(...romPure.unaCorda)).toBeGreaterThan(0.4);
  });

  it('triggers 128-string acoustic bass-clash guard on dissonant pedal-held low bass changes', () => {
    const inp = makeSyntheticPedalPiece(12, 12, 3, 6, 2);
    const f = inp.features176 as Float32Array;
    // Short finger-released alternating low bass semitones C2 (36) -> C#2 (37) so ONLY pedal sustains C2
    for (let i = 0; i < 12; i++) {
      f[i * 176 + 0] = (36 + (i % 2) - 60) / 24;
      f[i * 176 + 16] = -0.7; // ~0.25q finger duration < 0.5q IOI -> pedal-only residue at next strike
    }
    const neu = new Float32Array(12 * 5);
    for (let i = 0; i < 12; i++) {
      neu[i * 5 + 0] = 0.9; // heavy neural sustain
      neu[i * 5 + 1] = 0.0; // neural forgot to clear!
      neu[i * 5 + 2] = 0.4;
      neu[i * 5 + 3] = 0.2;
      neu[i * 5 + 4] = 0.0;
    }
    const hyb = refinePedalWithHlHybrid(neu, inp);
    // Bass-clash guard should inject syncopated lifts >= 0.455 and tighten trough <= 0.05
    expect(hyb.groupLift[1]).toBeGreaterThanOrEqual(0.455 - 1e-5);
    expect(hyb.groupTrough[1]).toBeLessThanOrEqual(0.05 + 1e-5);
    expect(hyb.groupCatch[1]).toBeGreaterThanOrEqual(0.3 - 1e-5);
  });
});

describe('hlPedal — Edge cases, adversarial inputs & determinism', () => {
  it('handles empty, 1-note, tiny <4-group hybrid, zero bars/beats, all eras, and NaN/±Inf/±1e30', () => {
    const cases: Array<{ name: string; pc: HlPedalInput; advNeu?: boolean }> = [
      { name: 'empty', pc: makeSyntheticPedalPiece(0, 0, 0, 0, 2) },
      { name: 'single_note', pc: makeSyntheticPedalPiece(1, 1, 1, 1, 2) },
      { name: 'tiny_3g', pc: makeSyntheticPedalPiece(5, 3, 1, 2, 2) },
      { name: 'zero_bars_beats', pc: makeSyntheticPedalPiece(10, 5, 0, 0, 2) },
      { name: 'era_neg5', pc: makeSyntheticPedalPiece(16, 8, 2, 4, -5) },
      { name: 'era_neg1', pc: makeSyntheticPedalPiece(16, 8, 2, 4, -1) },
      { name: 'era_0', pc: makeSyntheticPedalPiece(16, 8, 2, 4, 0) },
      { name: 'era_3', pc: makeSyntheticPedalPiece(16, 8, 2, 4, 3) },
      { name: 'era_4', pc: makeSyntheticPedalPiece(16, 8, 2, 4, 4) },
      { name: 'era_99', pc: makeSyntheticPedalPiece(16, 8, 2, 4, 99) },
    ];

    const adv = makeSyntheticPedalPiece(24, 12, 4, 8, 2);
    const af = adv.features176 as Float32Array;
    const abf = adv.barFeatures112 as Float32Array;
    const abtf = adv.beatFeatures64 as Float32Array;
    const aq = adv.scoreQuarter as Float32Array;
    for (let c = 0; c < 176; c++) {
      af[0 * 176 + c] = Number.NaN;
      af[1 * 176 + c] = Number.POSITIVE_INFINITY;
      af[2 * 176 + c] = Number.NEGATIVE_INFINITY;
      af[3 * 176 + c] = 1e30;
      af[4 * 176 + c] = -1e30;
    }
    abf[0] = Number.NaN;
    abtf[0] = Number.POSITIVE_INFINITY;
    aq[2] = Number.NaN;
    aq[5] = 1e30;
    cases.push({ name: 'adversarial', pc: adv, advNeu: true });

    const ext = makeSyntheticPedalPiece(20, 10, 4, 8, 2);
    const ef = ext.features176 as Float32Array;
    const eq = ext.scoreQuarter as Float32Array;
    for (let i = 0; i < 20; i++) {
      ef[i * 176 + 28] = i < 10 ? -50 : 50;
      ef[i * 176 + 0] = i < 10 ? -100 : 100;
      eq[i] = (20 - i) * 0.5; // non-monotonic reversed quarter positions
    }
    cases.push({ name: 'extreme_bpm_pitch_revq', pc: ext });

    for (const { pc, advNeu } of cases) {
      const n = pc.nNotes ?? 0;
      const p1 = predictHlPedalPure(pc);
      const p2 = predictHlPedalPure(pc);
      expect(p1.ped5.length).toBe(n * 5);
      expect(maxAbsDiff(p1.ped5, p2.ped5)).toBe(0);

      const neu = new Float32Array(n * 5).fill(0.7);
      if (advNeu && n >= 4) {
        neu.fill(Number.NaN, 0, 5);
        neu.fill(Number.POSITIVE_INFINITY, 5, 10);
        neu.fill(Number.NEGATIVE_INFINITY, 10, 15);
        neu.fill(1e30, 15, 20);
      }
      const h1 = refinePedalWithHlHybrid(neu, pc);
      const h2 = refinePedalWithHlHybrid(neu, pc);
      expect(h1.ped5.length).toBe(n * 5);
      expect(maxAbsDiff(h1.ped5, h2.ped5)).toBe(0);

      for (let i = 0; i < p1.ped5.length; i++) {
        expect(Number.isFinite(p1.ped5[i])).toBe(true);
        expect(p1.ped5[i]).toBeGreaterThanOrEqual(0);
        expect(p1.ped5[i]).toBeLessThanOrEqual(1);
        expect(Number.isFinite(h1.ped5[i])).toBe(true);
        expect(h1.ped5[i]).toBeGreaterThanOrEqual(0);
        expect(h1.ped5[i]).toBeLessThanOrEqual(1);
      }
    }
  });
});
