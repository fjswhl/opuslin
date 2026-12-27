/**
 * Entry-safe audio preference constants & lightweight reader (zero dependencies).
 * Shared by `audioCache.ts`, `audioPrefs.ts`, and `pianoAudio.ts` so the initial
 * Discover / PWA core bundle never pulls in `pianoAudio.ts` or synth dependencies.
 */
export const AUDIO_PREFS_KEY = 'pianora.audioPrefs.v1';

export const DEFAULT_TIMBRE_ID = 'abbey_steinway_d';
export const DEFAULT_HALL_ID = 'musikverein';
export const DEFAULT_REVERB_WET = 0.28;
export const DEFAULT_RESONANCE_AMOUNT = 0.55;
export const DEFAULT_RUBATO_STYLE_ID = 0 as const;
export const DEFAULT_RUBATO_CFG = 1.35;

export interface RawAudioPrefs {
  activeTimbreId: string;
  activeHallId: string;
  reverbWet: number;
  resonanceAmount: number;
  rubatoStyleId: number;
  rubatoCfgScale: number;
}

export const DEFAULT_RAW_AUDIO_PREFS: RawAudioPrefs = {
  activeTimbreId: DEFAULT_TIMBRE_ID,
  activeHallId: DEFAULT_HALL_ID,
  reverbWet: DEFAULT_REVERB_WET,
  resonanceAmount: DEFAULT_RESONANCE_AMOUNT,
  rubatoStyleId: DEFAULT_RUBATO_STYLE_ID,
  rubatoCfgScale: DEFAULT_RUBATO_CFG,
};

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

/**
 * Reads persisted audio preferences directly from `localStorage` without importing
 * `pianoAudio.ts` or `rubatoStyles.ts`. Unknown/invalid fields fall back to defaults.
 */
export function readRawAudioPrefs(): RawAudioPrefs {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_RAW_AUDIO_PREFS };
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { ...DEFAULT_RAW_AUDIO_PREFS };
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_RAW_AUDIO_PREFS };
    const activeTimbreId =
      typeof parsed.activeTimbreId === 'string' &&
      parsed.activeTimbreId.length > 0 &&
      !parsed.activeTimbreId.startsWith('custom_')
        ? parsed.activeTimbreId
        : DEFAULT_TIMBRE_ID;
    const activeHallId =
      typeof parsed.activeHallId === 'string' && parsed.activeHallId.length > 0
        ? parsed.activeHallId
        : DEFAULT_HALL_ID;
    const rubatoStyleId =
      typeof parsed.rubatoStyleId === 'number' &&
      Number.isInteger(parsed.rubatoStyleId) &&
      parsed.rubatoStyleId >= 0 &&
      parsed.rubatoStyleId < 16
        ? parsed.rubatoStyleId
        : DEFAULT_RUBATO_STYLE_ID;
    return {
      activeTimbreId,
      activeHallId,
      reverbWet: clampFinite(parsed.reverbWet, 0, 0.65, DEFAULT_REVERB_WET),
      resonanceAmount: clampFinite(parsed.resonanceAmount, 0, 1, DEFAULT_RESONANCE_AMOUNT),
      rubatoStyleId,
      rubatoCfgScale: clampFinite(parsed.rubatoCfgScale, 1, 1.65, DEFAULT_RUBATO_CFG),
    };
  } catch {
    return { ...DEFAULT_RAW_AUDIO_PREFS };
  }
}
