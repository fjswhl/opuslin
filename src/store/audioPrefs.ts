import {
  DEFAULT_RUBATO_CFG,
  DEFAULT_RUBATO_STYLE_ID,
  isRubatoStyleId,
  type RubatoStyleId,
} from '../engine/performance/rubatoStyles';
import {
  DEFAULT_TIMBRE_ID,
  HALL_IR_PRESETS,
  PIANO_PRESETS,
} from '../engine/pianoAudio';

export const AUDIO_PREFS_KEY = 'pianora.audioPrefs.v1';

export const DEFAULT_REVERB_WET = 0.28;
export const DEFAULT_RESONANCE_AMOUNT = 0.55;

export interface AudioPrefs {
  activeTimbreId: string;
  activeHallId: string;
  reverbWet: number;
  resonanceAmount: number;
  rubatoStyleId: RubatoStyleId;
  rubatoCfgScale: number;
}

const VALID_TIMBRE_IDS = new Set(PIANO_PRESETS.map((p) => p.id));
const VALID_HALL_IDS = new Set(HALL_IR_PRESETS.map((h) => h.id));

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  activeTimbreId: DEFAULT_TIMBRE_ID,
  activeHallId: HALL_IR_PRESETS[0].id,
  reverbWet: DEFAULT_REVERB_WET,
  resonanceAmount: DEFAULT_RESONANCE_AMOUNT,
  rubatoStyleId: DEFAULT_RUBATO_STYLE_ID,
  rubatoCfgScale: DEFAULT_RUBATO_CFG,
};

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function isPersistableTimbreId(id: unknown): id is string {
  return typeof id === 'string' && !id.startsWith('custom_') && VALID_TIMBRE_IDS.has(id);
}

export function validateAudioPrefs(raw: unknown): AudioPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AUDIO_PREFS };
  const record = raw as Record<string, unknown>;
  const activeTimbreId = isPersistableTimbreId(record.activeTimbreId)
    ? record.activeTimbreId
    : DEFAULT_TIMBRE_ID;
  const activeHallId =
    typeof record.activeHallId === 'string' && VALID_HALL_IDS.has(record.activeHallId)
      ? record.activeHallId
      : HALL_IR_PRESETS[0].id;
  const reverbWet = clampFinite(record.reverbWet, 0, 0.65, DEFAULT_REVERB_WET);
  const resonanceAmount = clampFinite(record.resonanceAmount, 0, 1, DEFAULT_RESONANCE_AMOUNT);
  const rubatoStyleId =
    typeof record.rubatoStyleId === 'number' && isRubatoStyleId(record.rubatoStyleId)
      ? record.rubatoStyleId
      : DEFAULT_RUBATO_STYLE_ID;
  const rubatoCfgScale = clampFinite(record.rubatoCfgScale, 1, 1.65, DEFAULT_RUBATO_CFG);

  return {
    activeTimbreId,
    activeHallId,
    reverbWet,
    resonanceAmount,
    rubatoStyleId,
    rubatoCfgScale,
  };
}

export function loadAudioPrefs(): AudioPrefs {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_AUDIO_PREFS };
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_PREFS };
    return validateAudioPrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AUDIO_PREFS };
  }
}

export function saveAudioPrefs(prefs: Partial<AudioPrefs>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const current = loadAudioPrefs();
    const merged: AudioPrefs = validateAudioPrefs({
      ...current,
      ...prefs,
      // Never overwrite a valid stored timbre with an ephemeral custom_* handle.
      activeTimbreId:
        prefs.activeTimbreId !== undefined && isPersistableTimbreId(prefs.activeTimbreId)
          ? prefs.activeTimbreId
          : current.activeTimbreId,
    });
    localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(merged));
  } catch {
    // Storage may be disabled or quota exceeded in private browsing.
  }
}
