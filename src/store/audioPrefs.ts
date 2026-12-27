import {
  AUDIO_PREFS_KEY,
  DEFAULT_HALL_ID,
  DEFAULT_RESONANCE_AMOUNT,
  DEFAULT_REVERB_WET,
  DEFAULT_RUBATO_CFG,
  DEFAULT_RUBATO_STYLE_ID,
  DEFAULT_TIMBRE_ID,
} from '../engine/audioDefaults';
import {
  isRubatoStyleId,
  type RubatoStyleId,
} from '../engine/performance/rubatoStyles';
import {
  HALL_IR_PRESETS,
  PIANO_PRESETS,
} from '../engine/pianoAudio';

export { AUDIO_PREFS_KEY, DEFAULT_REVERB_WET, DEFAULT_RESONANCE_AMOUNT };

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
      : DEFAULT_HALL_ID;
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
