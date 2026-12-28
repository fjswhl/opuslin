import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_TRANSCRIBE_SESSIONS,
  useTranscribeStore,
  type TranscribeSessionItem,
} from '@/store/useTranscribeStore';
import { useStudioStore } from '@/store/useStudioStore';

function makeMidiBytes(): Uint8Array<ArrayBuffer> {
  const midi = new Midi();
  const track = midi.addTrack();
  track.addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
  const raw = midi.toArray();
  const buf = new ArrayBuffer(raw.byteLength);
  const bytes = new Uint8Array(buf);
  bytes.set(raw);
  return bytes;
}

function makeSession(index: number, originalUrl: string | null): TranscribeSessionItem {
  const midiBytes = makeMidiBytes();
  return {
    id: `tx_${index}`,
    title: `Take ${index}`,
    result: {
      midiBytes,
      midiFile: new File([midiBytes], `take-${index}.mid`, { type: 'audio/midi' }),
      noteCount: 1,
      bpm: 120,
      elapsedSec: 1,
      tokens: 10,
      adapter: 'mock',
      variant: 'piano',
    },
    trackMode: 'piano_only',
    notes: [{ index: 0, pitch: 60, start: 0, end: 1, instrument: 'acoustic_piano' }],
    playableNotes: [{ p: 60, s: 0, d: 1, v: 100 }],
    durationSec: 1,
    isMultiInstrument: false,
    originalUrl,
    sheetPages: [`<svg data-take="${index}"></svg>`],
    musicXml: `<score-partwise data-take="${index}"></score-partwise>`,
  };
}

describe('useTranscribeStore session persistence & URL lifecycle', () => {
  let revokeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    useTranscribeStore.getState().resetStore();
    revokeSpy.mockClear();
  });

  afterEach(() => {
    useTranscribeStore.getState().resetStore();
    revokeSpy.mockRestore();
  });

  it('caps sessions at 8 and revokes the oldest session URL on the 9th transcription when unreferenced', () => {
    const store = useTranscribeStore.getState();
    for (let i = 1; i <= MAX_TRANSCRIBE_SESSIONS; i++) {
      store.addSession(makeSession(i, `blob:audio-${i}`));
    }
    expect(useTranscribeStore.getState().sessions).toHaveLength(MAX_TRANSCRIBE_SESSIONS);
    expect(useTranscribeStore.getState().activeSessionId).toBe('tx_8');
    expect(revokeSpy).not.toHaveBeenCalled();

    // 9th session evicts tx_1 and revokes blob:audio-1
    store.addSession(makeSession(9, 'blob:audio-9'));
    const state = useTranscribeStore.getState();
    expect(state.sessions).toHaveLength(MAX_TRANSCRIBE_SESSIONS);
    expect(state.sessions[0].id).toBe('tx_9');
    expect(state.sessions.some((s) => s.id === 'tx_1')).toBe(false);
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:audio-1');
  });

  it('does not revoke an evicted session URL if a remaining session still shares that URL', () => {
    const store = useTranscribeStore.getState();
    store.addSession(makeSession(1, 'blob:shared'));
    for (let i = 2; i <= 7; i++) {
      store.addSession(makeSession(i, `blob:audio-${i}`));
    }
    // Session 8 shares blob:shared with session 1
    store.addSession(makeSession(8, 'blob:shared'));
    // Session 9 evicts session 1, but session 8 still references blob:shared
    store.addSession(makeSession(9, 'blob:audio-9'));

    expect(revokeSpy).not.toHaveBeenCalled();
  });

  it('revokes an unattached pending upload URL when replaced or cleared, but preserves URLs attached to sessions', () => {
    const store = useTranscribeStore.getState();
    store.setPendingUploadUrl('blob:unattached-1');
    store.setPendingUploadUrl('blob:unattached-2');
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:unattached-1');

    // Attach blob:unattached-2 to a session, then clear pending upload URL (simulating unmount)
    revokeSpy.mockClear();
    store.addSession(makeSession(1, 'blob:unattached-2'));
    store.setPendingUploadUrl(null);
    expect(revokeSpy).not.toHaveBeenCalled();

    // Selecting and clearing another unattached upload revokes only the unattached one
    store.setPendingUploadUrl('blob:unattached-3');
    store.setPendingUploadUrl(null);
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:unattached-3');
  });

  it('revokes all tracked URLs on clearSessions and updates sessions in place via updateSession', () => {
    const store = useTranscribeStore.getState();
    store.setPendingUploadUrl('blob:pending');
    store.addSession(makeSession(1, 'blob:sess-1'));
    store.addSession(makeSession(2, 'blob:sess-2'));

    store.updateSession('tx_1', (item) => ({
      ...item,
      sheetPages: ['<svg data-updated="1"></svg>'],
      musicXml: '<score-partwise updated="1"/>',
    }));
    const updated = useTranscribeStore.getState().sessions.find((s) => s.id === 'tx_1');
    expect(updated?.sheetPages).toEqual(['<svg data-updated="1"></svg>']);
    expect(updated?.musicXml).toBe('<score-partwise updated="1"/>');

    store.clearSessions();
    expect(useTranscribeStore.getState().sessions).toEqual([]);
    expect(useTranscribeStore.getState().activeSessionId).toBeNull();
    expect(revokeSpy).toHaveBeenCalledWith('blob:sess-1');
    expect(revokeSpy).toHaveBeenCalledWith('blob:sess-2');
    expect(revokeSpy).toHaveBeenCalledWith('blob:pending');
  });

  it('keeps transcription settings and trackMode/variant invariants in the store', () => {
    const store = useTranscribeStore.getState();
    store.setTrackMode('all_to_piano');
    expect(useTranscribeStore.getState().trackMode).toBe('all_to_piano');
    expect(useTranscribeStore.getState().variant).toBe('small');

    store.setVariant('medium');
    store.setTrackMode('multi_instrument');
    expect(useTranscribeStore.getState().variant).toBe('medium');

    store.setTrackMode('piano_only');
    expect(useTranscribeStore.getState().variant).toBe('piano');

    store.setAutoOpenStudio(true);
    store.setBpmInput('108');
    store.setTimeSig('3/4');
    store.setMetronome(true);
    store.setPreviewTab('roll');

    const s = useTranscribeStore.getState();
    expect(s.autoOpenStudio).toBe(true);
    expect(s.bpmInput).toBe('108');
    expect(s.timeSig).toBe('3/4');
    expect(s.metronome).toBe(true);
    expect(s.previewTab).toBe('roll');
  });
});

describe('useStudioStore returnOrigin tracking', () => {
  beforeEach(() => {
    useStudioStore.setState({
      busy: false,
      returnOrigin: null,
      pieceId: undefined,
    });
  });

  it('decouples suppressMissingOriginal from returnOrigin across transcribe, records, and editor loads', () => {
    const bytes = makeMidiBytes();

    // 1. Transcribe handoff sets transcribe origin and suppresses missing original warning
    useStudioStore.getState().openPerformanceMidi(bytes, 'Transcribed Take', 'Piano', undefined, {
      returnOrigin: 'transcribe',
      suppressMissingOriginal: true,
      autoShowSheet: true,
    });
    expect(useStudioStore.getState().returnOrigin).toBe('transcribe');
    expect(useStudioStore.getState().suppressMissingOriginal).toBe(true);

    // 2. My Music (records) handoff sets records origin and suppresses missing original warning
    useStudioStore.getState().openPerformanceMidi(bytes, 'Saved Recording', 'Local', undefined, {
      returnOrigin: 'records',
      suppressMissingOriginal: true,
      autoShowSheet: true,
    });
    expect(useStudioStore.getState().returnOrigin).toBe('records');
    expect(useStudioStore.getState().suppressMissingOriginal).toBe(true);

    // 3. Editor / live bridge suppresses missing original without setting a transcribe origin
    useStudioStore.getState().openPerformanceMidi(bytes, 'Editor Score', 'Score', undefined, {
      pieceId: 'chopin_op9_1',
      suppressMissingOriginal: true,
    });
    expect(useStudioStore.getState().returnOrigin).toBeNull();
    expect(useStudioStore.getState().suppressMissingOriginal).toBe(true);

    // 4. Plain load resets both returnOrigin and suppressMissingOriginal
    useStudioStore.getState().openPerformanceMidi(bytes, 'Catalog Piece', 'Score', undefined, {
      pieceId: 'chopin-nocturne',
    });
    expect(useStudioStore.getState().returnOrigin).toBeNull();
    expect(useStudioStore.getState().suppressMissingOriginal).toBe(false);
  });
});
