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
import {
  DEFAULT_METRONOME_SETTINGS,
  type CountInBars,
  type MetronomeMode,
} from '../engine/metronome';

export { AUDIO_PREFS_KEY, DEFAULT_REVERB_WET, DEFAULT_RESONANCE_AMOUNT };
export const DEFAULT_METRONOME_ENABLED = DEFAULT_METRONOME_SETTINGS.enabled;
export const DEFAULT_METRONOME_MODE: MetronomeMode = DEFAULT_METRONOME_SETTINGS.mode;
export const DEFAULT_METRONOME_VOLUME = DEFAULT_METRONOME_SETTINGS.volume;
export const DEFAULT_COUNT_IN_BARS: CountInBars = 0;

export interface AudioPrefs {
  activeTimbreId: string;
  activeHallId: string;
  reverbWet: number;
  resonanceAmount: number;
  rubatoStyleId: RubatoStyleId;
  rubatoCfgScale: number;
  metronomeEnabled: boolean;
  metronomeMode: MetronomeMode;
  metronomeVolume: number;
  countInBars: CountInBars;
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
  metronomeEnabled: DEFAULT_METRONOME_ENABLED,
  metronomeMode: DEFAULT_METRONOME_MODE,
  metronomeVolume: DEFAULT_METRONOME_VOLUME,
  countInBars: DEFAULT_COUNT_IN_BARS,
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
  const metronomeEnabled = typeof record.metronomeEnabled === 'boolean'
    ? record.metronomeEnabled
    : DEFAULT_METRONOME_ENABLED;
  const metronomeMode: MetronomeMode =
    record.metronomeMode === 'downbeat' || record.metronomeMode === 'beat'
      ? record.metronomeMode
      : DEFAULT_METRONOME_MODE;
  const metronomeVolume = clampFinite(record.metronomeVolume, 0, 1, DEFAULT_METRONOME_VOLUME);
  const countInBars: CountInBars =
    record.countInBars === 1 || record.countInBars === 2 || record.countInBars === 0
      ? record.countInBars
      : DEFAULT_COUNT_IN_BARS;

  return {
    activeTimbreId,
    activeHallId,
    reverbWet,
    resonanceAmount,
    rubatoStyleId,
    rubatoCfgScale,
    metronomeEnabled,
    metronomeMode,
    metronomeVolume,
    countInBars,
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
