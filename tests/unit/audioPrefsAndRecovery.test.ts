import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUDIO_PREFS_KEY,
  DEFAULT_AUDIO_PREFS,
  loadAudioPrefs,
  saveAudioPrefs,
  validateAudioPrefs,
} from '@/store/audioPrefs';
import {
  DEFAULT_TIMBRE_ID,
  HALL_IR_PRESETS,
  PIANO_PRESETS,
  StudioGrandPianoPlayer,
} from '@/engine/pianoAudio';
import { pianoPlayer } from '@/engine/instances';
import { useStudioStore } from '@/store/useStudioStore';

function installMemoryStorage() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return [...map.keys()][i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
  vi.stubGlobal('localStorage', storage);
  return map;
}

describe('audioPrefs validation and persistence', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('validates stored preferences against presets and numeric bounds', () => {
    const valid = validateAudioPrefs({
      activeTimbreId: 'fazioli_f308',
      activeHallId: 'french_salon',
      reverbWet: 0.45,
      resonanceAmount: 0.8,
      rubatoStyleId: 6,
      rubatoCfgScale: 1.5,
    });
    expect(valid).toEqual({
      activeTimbreId: 'fazioli_f308',
      activeHallId: 'french_salon',
      reverbWet: 0.45,
      resonanceAmount: 0.8,
      rubatoStyleId: 6,
      rubatoCfgScale: 1.5,
    });

    const invalid = validateAudioPrefs({
      activeTimbreId: 'custom_local.sf2',
      activeHallId: 'unknown_hall',
      reverbWet: 99,
      resonanceAmount: -2,
      rubatoStyleId: 999,
      rubatoCfgScale: 0.1,
    });
    expect(invalid).toEqual({
      activeTimbreId: DEFAULT_TIMBRE_ID,
      activeHallId: HALL_IR_PRESETS[0].id,
      reverbWet: 0.65,
      resonanceAmount: 0,
      rubatoStyleId: DEFAULT_AUDIO_PREFS.rubatoStyleId,
      rubatoCfgScale: 1,
    });
  });

  it('persists preferences under pianora.audioPrefs.v1 and never saves custom_* timbre IDs', () => {
    saveAudioPrefs({ activeTimbreId: 'chateau_grand_v22', reverbWet: 0.4 });
    saveAudioPrefs({ activeTimbreId: 'custom_user.sf2', activeHallId: 'la_scala' });

    const stored = JSON.parse(localStorage.getItem(AUDIO_PREFS_KEY) ?? '{}');
    expect(stored.activeTimbreId).toBe('chateau_grand_v22');
    expect(stored.activeHallId).toBe('la_scala');
    expect(stored.reverbWet).toBe(0.4);
    expect(loadAudioPrefs().activeTimbreId).toBe('chateau_grand_v22');
  });

  it('gracefully handles throwing localStorage without failing', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    expect(loadAudioPrefs()).toEqual(DEFAULT_AUDIO_PREFS);
    expect(() => saveAudioPrefs({ reverbWet: 0.5 })).not.toThrow();
  });
});

describe('StudioGrandPianoPlayer.loadHallIr commit-after-success', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps prior activeHallId when hall IR fetch fails and commits only on success', async () => {
    const player = new StudioGrandPianoPlayer();
    expect(player.activeHallId).toBe('musikverein');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network error'));
    await expect(player.loadHallIr('french_salon')).rejects.toThrow('network error');
    expect(player.activeHallId).toBe('musikverein');

    const okBuffer = new ArrayBuffer(16);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(okBuffer, { status: 200 }),
    );
    await expect(player.loadHallIr('french_salon')).resolves.toMatchObject({ id: 'french_salon' });
    expect(player.activeHallId).toBe('french_salon');
  });
});

describe('useStudioStore audio recovery, hall rollback, and preference writes', () => {
  beforeEach(() => {
    installMemoryStorage();
    useStudioStore.setState({
      activeTimbreId: DEFAULT_TIMBRE_ID,
      activeHallId: HALL_IR_PRESETS[0].id,
      pianoReady: false,
      pianoLoading: false,
      pianoError: '',
      pianoProgress: null,
      hallError: '',
      failedHallId: null,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('records pianoError on soundfont failure and recovers via retryTimbre', async () => {
    const spec = PIANO_PRESETS.find((p) => p.id === DEFAULT_TIMBRE_ID)!;
    const loadSpy = vi
      .spyOn(pianoPlayer, 'loadPreset')
      .mockRejectedValueOnce(new Error('download aborted'))
      .mockImplementationOnce(async (_id, onStatus, onProgress) => {
        onProgress?.(4_400_000, 8_800_000, { cached: 0, fetched: 4, total: 8 });
        onStatus?.(false, 'Abbey Steinway D 就绪');
        return spec;
      });

    await useStudioStore.getState().switchTimbre(DEFAULT_TIMBRE_ID);
    expect(useStudioStore.getState().pianoLoading).toBe(false);
    expect(useStudioStore.getState().pianoReady).toBe(false);
    expect(useStudioStore.getState().pianoError).toBeTruthy();

    await useStudioStore.getState().retryTimbre();
    expect(loadSpy).toHaveBeenCalledTimes(2);
    expect(useStudioStore.getState().pianoLoading).toBe(false);
    expect(useStudioStore.getState().pianoReady).toBe(true);
    expect(useStudioStore.getState().pianoError).toBe('');
    expect(useStudioStore.getState().pianoProgress).toBeNull();
  });

  it('rolls back activeHallId on failure, sets hallError, and retries via retryHallIr', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const hallSpy = vi
      .spyOn(pianoPlayer, 'loadHallIr')
      .mockRejectedValueOnce(new Error('IR network aborted'))
      .mockResolvedValueOnce(HALL_IR_PRESETS[1]);

    await useStudioStore.getState().switchHallIr('french_salon');
    expect(useStudioStore.getState().activeHallId).toBe('musikverein');
    expect(useStudioStore.getState().failedHallId).toBe('french_salon');
    expect(useStudioStore.getState().hallError).toBeTruthy();
    expect(loadAudioPrefs().activeHallId).toBe('musikverein');

    await useStudioStore.getState().retryHallIr();
    expect(hallSpy).toHaveBeenCalledTimes(2);
    expect(useStudioStore.getState().activeHallId).toBe('french_salon');
    expect(useStudioStore.getState().failedHallId).toBeNull();
    expect(useStudioStore.getState().hallError).toBe('');
    expect(loadAudioPrefs().activeHallId).toBe('french_salon');
    consoleSpy.mockRestore();
  });

  it('writes reverb, resonance, and rubato preferences to localStorage', () => {
    useStudioStore.getState().setReverbWet(0.45);
    useStudioStore.getState().setResonanceAmount(0.75);
    useStudioStore.getState().setRubatoStyleId(6);
    useStudioStore.getState().setRubatoCfgScale(1.5);

    const saved = loadAudioPrefs();
    expect(saved.reverbWet).toBe(0.45);
    expect(saved.resonanceAmount).toBe(0.75);
    expect(saved.rubatoStyleId).toBe(6);
    expect(saved.rubatoCfgScale).toBe(1.5);
  });
});
