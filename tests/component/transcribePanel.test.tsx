import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import TranscribePanel, {
  LIVE_SHEET_MAX_COOLDOWN_MS,
  LIVE_SHEET_MIN_COOLDOWN_MS,
  computeLiveSheetCooldownMs,
} from '@/components/TranscribePanel';
import { pianoPlayer } from '@/engine/instances';
import { renderMusicXmlToSvgPages } from '@/engine/musicXmlSheet';
import {
  clearTranscribeDrafts,
  loadTranscribeDrafts,
  saveTranscribeDraft,
} from '@/store/transcribeDrafts';
import {
  abortTranscription,
  getTranscriberModelStatus,
  preloadTranscriberModel,
  startLiveRecordingTranscription,
  subscribeTranscriberStatus,
  supportsSystemAudioCapture,
  transcribeAudioFile,
  type TranscriberModelStatus,
} from '@/engine/transcription/client';
import { useStudioStore } from '@/store/useStudioStore';
import { useTranscribeStore } from '@/store/useTranscribeStore';
import { expectNoA11yViolations } from '../helpers/a11y';

vi.mock('@/components/GuestAllowance', () => ({
  useGuestAllowance: () => ({
    allow: () => true,
    modal: null,
    notice: null,
  }),
}));

vi.mock('@/lib/analytics', () => ({
  trackTranscription: vi.fn(),
}));

vi.mock('@/engine/instances', () => ({
  pianoPlayer: {
    stop: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    play: vi.fn(async () => undefined),
    loadPreset: vi.fn(async () => ({ desc: 'Grand' })),
    setTrack: vi.fn(),
    getCurrentTime: vi.fn(() => 0),
    isPlaying: false,
    ready: true,
    activePresetId: 'default',
  },
}));

vi.mock('@/engine/musicXmlSheet', () => ({
  renderMusicXmlToSvgPages: vi.fn(async () => ['<svg xmlns="http://www.w3.org/2000/svg"></svg>']),
}));

vi.mock('@/store/transcribeDrafts', () => ({
  TRANSCRIBE_DRAFTS_DB: 'pianora-transcribe-drafts',
  loadTranscribeDrafts: vi.fn(async () => ({ sessions: [], activeSessionId: null })),
  saveTranscribeDraft: vi.fn(async () => true),
  setActiveTranscribeDraftId: vi.fn(async () => true),
  clearTranscribeDrafts: vi.fn(async () => true),
}));

vi.mock('@/engine/midiToMusicXml', () => ({
  convertMidiToMusicXml: vi.fn(() => '<score-partwise version="3.1"></score-partwise>'),
}));

vi.mock('@/engine/transcription/client', () => ({
  TRANSCRIBER_MODELS: {
    piano: { label: 'Transkun', shortLabel: 'Transkun', sizeMb: 20 },
    small: { label: 'Small', shortLabel: 'Small', sizeMb: 12 },
  },
  abortTranscription: vi.fn(),
  decodeAudioFileTo16k: vi.fn(async () => ({
    pcm16k: new Float32Array(16000),
    durationSec: 25,
  })),
  getTranscriberModelStatus: vi.fn(() => ({
    variant: 'piano',
    phase: 'ready',
    message: 'Ready',
    progress: 1,
  })),
  preloadTranscriberModel: vi.fn(async () => undefined),
  startLiveRecordingTranscription: vi.fn(),
  subscribeTranscriberStatus: vi.fn(() => () => {}),
  supportsSystemAudioCapture: vi.fn(() => false),
  transcribeAudioFile: vi.fn(
    async (_file: File, opts?: { onProgress?: (done: number, total: number) => void }) => {
      opts?.onProgress?.(1, 1);
      const midi = new Midi();
      const track = midi.addTrack();
      track.addNote({ midi: 60, time: 0, duration: 2, velocity: 0.8 });
      track.addNote({ midi: 64, time: 23, duration: 2, velocity: 0.8 });
      const raw = midi.toArray();
      const buf = new ArrayBuffer(raw.byteLength);
      const midiBytes = new Uint8Array(buf);
      midiBytes.set(raw);
      return {
        midiBytes,
        midiFile: new File([midiBytes], 'sample.mid', { type: 'audio/midi' }),
        noteCount: 2,
        bpm: 120,
        durationSec: 25,
        variant: 'piano',
      };
    },
  ),
}));

describe('TranscribePanel Radix Tabs & piano-roll keyboard slider seek', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useTranscribeStore.getState().resetStore();
    useStudioStore.setState({ returnOrigin: null, pieceId: undefined, busy: false });
    if (!URL.createObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', {
        writable: true,
        value: vi.fn(() => 'blob:mock-url'),
      });
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', {
        writable: true,
        value: vi.fn(),
      });
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
  });

  it('uses valid Radix Tabs without aria-pressed and supports keyboard slider seeking on piano-roll canvas', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    // Both tablists expose valid role="tab" without prohibited aria-pressed
    const allTabs = screen.getAllByRole('tab');
    expect(allTabs.length).toBe(4);
    for (const tab of allTabs) {
      expect(tab).not.toHaveAttribute('aria-pressed');
      expect(tab).toHaveAttribute('aria-controls');
    }

    // Switch preview tab with ArrowRight keyboard navigation
    const sheetTab = screen.getByRole('tab', { name: /五线谱/ });
    const rollTab = screen.getByRole('tab', { name: /钢琴卷帘/ });
    expect(sheetTab).toHaveAttribute('aria-selected', 'true');
    sheetTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(rollTab).toHaveAttribute('aria-selected', 'true');
    expect(rollTab).toHaveFocus();

    // Idle piano-roll canvas falls back to non-focusable role="img"
    const idleCanvas = screen.getByRole('img', { name: '实时扒谱钢琴卷帘预览' });
    expect(idleCanvas.tagName).toBe('CANVAS');
    expect(idleCanvas).not.toHaveAttribute('tabindex');
    expect(idleCanvas).not.toHaveAttribute('aria-valuenow');

    await expectNoA11yViolations(container);

    // Upload a file and run transcription so activeSession becomes available
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    const audioFile = new File([new Uint8Array([1, 2, 3, 4])], 'etude.wav', { type: 'audio/wav' });
    await user.upload(fileInput, audioFile);

    const startBtn = await screen.findByRole('button', { name: /开始扒谱/ });
    await user.click(startBtn);

    // Wait for session completion and playback dock to appear
    await waitFor(() => {
      expect(screen.getByRole('region', { name: '扒谱试听与对照' })).toBeInTheDocument();
    });

    // Switch to piano-roll tab and verify slider semantics
    await user.click(screen.getByRole('tab', { name: /钢琴卷帘/ }));
    const canvasSlider = screen.getByRole('slider', { name: '实时扒谱钢琴卷帘预览' });
    expect(canvasSlider.tagName).toBe('CANVAS');
    expect(canvasSlider).toHaveAttribute('tabindex', '0');
    expect(canvasSlider).toHaveAttribute('aria-valuemin', '0');
    expect(canvasSlider).toHaveAttribute('aria-valuemax', '25');
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '0');
    expect(canvasSlider).toHaveAttribute('aria-valuetext', '00:00 / 00:25');

    canvasSlider.focus();
    expect(canvasSlider).toHaveFocus();

    // ArrowRight (+1s)
    fireEvent.keyDown(canvasSlider, { key: 'ArrowRight' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '1');
    expect(canvasSlider).toHaveAttribute('aria-valuetext', '00:01 / 00:25');

    // ArrowUp (+1s)
    fireEvent.keyDown(canvasSlider, { key: 'ArrowUp' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '2');

    // Shift+ArrowRight (+5s)
    fireEvent.keyDown(canvasSlider, { key: 'ArrowRight', shiftKey: true });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '7');

    // PageUp (+10s)
    fireEvent.keyDown(canvasSlider, { key: 'PageUp' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '17');

    // PageUp clamps at durationSec (25)
    fireEvent.keyDown(canvasSlider, { key: 'PageUp' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '25');
    expect(canvasSlider).toHaveAttribute('aria-valuetext', '00:25 / 00:25');

    // ArrowLeft (-1s)
    fireEvent.keyDown(canvasSlider, { key: 'ArrowLeft' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '24');

    // ArrowDown (-1s)
    fireEvent.keyDown(canvasSlider, { key: 'ArrowDown' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '23');

    // Shift+ArrowLeft (-5s)
    fireEvent.keyDown(canvasSlider, { key: 'ArrowLeft', shiftKey: true });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '18');

    // PageDown (-10s)
    fireEvent.keyDown(canvasSlider, { key: 'PageDown' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '8');

    // Home (0s)
    fireEvent.keyDown(canvasSlider, { key: 'Home' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '0');

    // ArrowLeft clamps at 0
    fireEvent.keyDown(canvasSlider, { key: 'ArrowLeft' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '0');

    // End (durationSec = 25s)
    fireEvent.keyDown(canvasSlider, { key: 'End' });
    expect(canvasSlider).toHaveAttribute('aria-valuenow', '25');

    await expectNoA11yViolations(container);
  });

  it('preserves completed take, engraved sheets, and original audio URL across Studio handoff unmount/remount', async () => {
    const user = userEvent.setup();
    const onOpenStudio = vi.fn();
    let urlCounter = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:tx-url-${++urlCounter}`);
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { container, unmount } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={onOpenStudio} onImported={vi.fn()} />,
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const audioFile = new File([new Uint8Array([1, 2, 3, 4])], 'nocturne.wav', {
      type: 'audio/wav',
    });
    await user.upload(fileInput, audioFile);

    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: '扒谱试听与对照' })).toBeInTheDocument();
    });

    // Click "在演奏室打开" and unmount to simulate navigating to /studio
    await user.click(screen.getByRole('button', { name: /在演奏室打开/ }));
    expect(onOpenStudio).toHaveBeenCalledTimes(1);
    expect(useStudioStore.getState().returnOrigin).toBe('transcribe');

    const sessionAudioUrl = useTranscribeStore.getState().sessions[0]?.originalUrl;
    expect(sessionAudioUrl).toBe('blob:tx-url-1');

    unmount();

    // Unmounting must NOT revoke the completed session's original audio URL
    expect(revokeSpy).not.toHaveBeenCalledWith(sessionAudioUrl);

    // Remounting /transcribe restores the active take, engraved sheets, and A/B audio controls
    const { container: remountedContainer } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={onOpenStudio} onImported={vi.fn()} />,
    );

    expect(screen.getByRole('region', { name: '扒谱试听与对照' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '原声对照' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: '混合试听' })).not.toBeDisabled();
    const audioEl = remountedContainer.querySelector('audio');
    expect(audioEl).toHaveAttribute('src', sessionAudioUrl);
    await waitFor(() => {
      expect(remountedContainer.querySelector('.tx-sheet-viewport img')).toBeInTheDocument();
    });
  });

  it('persists session and completes sheet engraving into store when autoOpenStudio triggers immediate unmount', async () => {
    const user = userEvent.setup();
    let unmountPanel: (() => void) | null = null;
    const onOpenStudio = vi.fn(() => {
      unmountPanel?.();
    });

    const rendered = render(
      <TranscribePanel publishableKey={null} onOpenStudio={onOpenStudio} onImported={vi.fn()} />,
    );
    unmountPanel = rendered.unmount;

    // Enable autoOpenStudio
    await user.click(screen.getByText('完成后自动进入演奏室'));
    expect(useTranscribeStore.getState().autoOpenStudio).toBe(true);

    const fileInput = rendered.container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      fileInput,
      new File([new Uint8Array([9, 8, 7])], 'auto-studio.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    await waitFor(() => {
      expect(onOpenStudio).toHaveBeenCalledTimes(1);
    });
    expect(useStudioStore.getState().returnOrigin).toBe('transcribe');

    // Background engraving updates sheetPages and musicXml in the store even after unmount
    await waitFor(() => {
      const saved = useTranscribeStore.getState().sessions[0];
      expect(saved).toBeDefined();
      expect(saved?.sheetPages.length).toBeGreaterThan(0);
      expect(saved?.musicXml).toContain('<score-partwise');
    });

    // Returning to /transcribe restores the take with export controls
    render(<TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />);
    expect(screen.getByRole('region', { name: '扒谱试听与对照' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /MIDI/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /MusicXML/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /WAV/ })).toBeInTheDocument();
  });

  it('aborts an in-flight transcription on unmount while preserving previously completed sessions and their audio URLs', async () => {
    const user = userEvent.setup();
    let urlCounter = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:keep-url-${++urlCounter}`);
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { container, unmount } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    // Complete take 1
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      fileInput,
      new File([new Uint8Array([1, 2])], 'first.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    await waitFor(() => {
      expect(useTranscribeStore.getState().sessions).toHaveLength(1);
    });
    const firstUrl = useTranscribeStore.getState().sessions[0].originalUrl;

    // Start take 2 that stays pending, then unmount mid-run
    vi.mocked(transcribeAudioFile).mockImplementationOnce(() => new Promise(() => {}));
    await user.click(screen.getByRole('button', { name: /开始扒谱/ }));

    unmount();

    expect(abortTranscription).toHaveBeenCalled();
    expect(useTranscribeStore.getState().sessions).toHaveLength(1);
    expect(revokeSpy).not.toHaveBeenCalledWith(firstUrl);
  });

  it('hydrates drafts on mount, shows restored indicator and kept edits, preserves Proofread undo across remount, and clears drafts', async () => {
    const user = userEvent.setup();
    const midi = new Midi();
    const track = midi.addTrack();
    track.addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
    const raw = midi.toArray();
    const buf = new ArrayBuffer(raw.byteLength);
    const midiBytes = new Uint8Array(buf);
    midiBytes.set(raw);

    vi.mocked(loadTranscribeDrafts).mockResolvedValueOnce({
      activeSessionId: 'tx_restored',
      sessions: [
        {
          id: 'tx_restored',
          title: 'Chopin Nocturne',
          savedAt: Date.now() - 120_000,
          result: {
            midiBytes,
            midiFile: new File([midiBytes], 'nocturne.mid', { type: 'audio/midi' }),
            noteCount: 1,
            bpm: 72,
            elapsedSec: 1,
            tokens: 12,
            adapter: 'mock',
            variant: 'piano',
          },
          trackMode: 'piano_only',
          notes: [{ index: 0, pitch: 60, start: 0, end: 1, instrument: 'acoustic_piano' }],
          playableNotes: [{ p: 60, s: 0, d: 1, v: 100 }],
          durationSec: 1,
          isMultiInstrument: false,
          originalUrl: null,
          sheetPages: ['<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
          musicXml: '<score-partwise version="3.1"></score-partwise>',
          proofreadUndo: [midiBytes, midiBytes],
        },
      ],
    });

    const { unmount } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText('已从本地恢复草稿 · 保留 2 处校对修改')).toBeInTheDocument();
    });
    expect(screen.getByText('逐小节校对 · 已修改 2 处')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /撤销修改 \(2\)/ })).toBeInTheDocument();

    // Unmount and remount — Proofread undo history stays intact
    unmount();
    render(<TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />);
    expect(screen.getByRole('button', { name: /撤销修改 \(2\)/ })).toBeInTheDocument();

    // Clear drafts removes sessions and calls clearTranscribeDrafts
    await user.click(screen.getByRole('button', { name: '清空草稿' }));
    await waitFor(() => {
      expect(clearTranscribeDrafts).toHaveBeenCalledTimes(1);
    });
    expect(useTranscribeStore.getState().sessions).toHaveLength(0);
    expect(screen.queryByRole('region', { name: '扒谱试听与对照' })).not.toBeInTheDocument();
    expect(saveTranscribeDraft).not.toHaveBeenCalled();
  });

  it('registers a beforeunload warning while a transcription is actively running', async () => {
    const user = userEvent.setup();
    vi.mocked(transcribeAudioFile).mockImplementationOnce(() => new Promise(() => {}));

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    // Idle state does not prevent unload
    const idleEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idleEvent);
    expect(idleEvent.defaultPrevented).toBe(false);

    // Start transcription -> beforeunload calls preventDefault()
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      fileInput,
      new File([new Uint8Array([1, 2, 3])], 'running.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    const runningEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(runningEvent);
    expect(runningEvent.defaultPrevented).toBe(true);
  });

  it('catches MusicXML engraving errors, clears busy state, and allows retrying via inline alert', async () => {
    const user = userEvent.setup();
    const midi = new Midi();
    midi.addTrack().addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
    const raw = midi.toArray();
    const buf = new ArrayBuffer(raw.byteLength);
    const midiBytes = new Uint8Array(buf);
    midiBytes.set(raw);

    useTranscribeStore.getState().addSession({
      id: 'tx_xml_fail',
      title: 'XML Fail Test',
      result: {
        midiBytes,
        midiFile: new File([midiBytes], 'xml-fail.mid', { type: 'audio/midi' }),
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
      originalUrl: null,
      sheetPages: ['<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
      musicXml: null,
    });

    vi.mocked(renderMusicXmlToSvgPages).mockRejectedValueOnce(new Error('Engraver crashed'));

    render(<TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />);

    const xmlBtn = screen.getByRole('button', { name: /MusicXML/ });
    await user.click(xmlBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Engraver crashed');
    });
    expect(screen.getByRole('button', { name: 'MusicXML' })).not.toBeDisabled();

    // Retry succeeds on second attempt
    const retryBtn = screen.getByRole('button', { name: '重试' });
    await user.click(retryBtn);
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('falls back to a hidden printable iframe when window.open is blocked, and surfaces an inline alert if printing fails', async () => {
    const user = userEvent.setup();
    const midi = new Midi();
    midi.addTrack().addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
    const raw = midi.toArray();
    const buf = new ArrayBuffer(raw.byteLength);
    const midiBytes = new Uint8Array(buf);
    midiBytes.set(raw);

    useTranscribeStore.getState().addSession({
      id: 'tx_print_test',
      title: 'Print Fallback Test',
      result: {
        midiBytes,
        midiFile: new File([midiBytes], 'print.mid', { type: 'audio/midi' }),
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
      originalUrl: null,
      sheetPages: ['<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'],
      musicXml: '<score-partwise version="3.1"></score-partwise>',
    });

    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const printMock = vi.fn();
    const origCreateElement = document.createElement.bind(document);
    const createElSpy = vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      const el = origCreateElement(tag);
      if (tag.toLowerCase() === 'iframe') {
        const fakeDoc = document.implementation.createHTMLDocument('print');
        Object.defineProperty(el, 'contentDocument', { configurable: true, get: () => fakeDoc });
        Object.defineProperty(el, 'contentWindow', {
          configurable: true,
          get: () => ({ focus: vi.fn(), print: printMock, addEventListener: vi.fn() }),
        });
      }
      return el;
    }) as typeof document.createElement);

    render(<TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />);

    const printBtn = screen.getByRole('button', { name: /打印/ });
    await user.click(printBtn);

    expect(openSpy).toHaveBeenCalled();
    expect(printMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Now force iframe print to throw and verify inline error alert + Retry button
    printMock.mockImplementationOnce(() => {
      throw new Error('Print blocked');
    });
    await user.click(printBtn);

    expect(screen.getByRole('alert')).toHaveTextContent(
      '无法打开打印窗口，请允许浏览器弹出窗口后重试。',
    );
    expect(screen.getByRole('button', { name: '重试' })).toBeInTheDocument();

    createElSpy.mockRestore();
    openSpy.mockRestore();
  });

  it('schedules next live sheet render after adaptive cooldown instead of immediate zero-cooldown re-entry', async () => {
    expect(computeLiveSheetCooldownMs(200)).toBe(LIVE_SHEET_MIN_COOLDOWN_MS);
    expect(computeLiveSheetCooldownMs(2000)).toBe(3000);
    expect(computeLiveSheetCooldownMs(10000)).toBe(LIVE_SHEET_MAX_COOLDOWN_MS);

    vi.useFakeTimers();
    try {
      let emitBatch:
        | ((
            events: Array<{
              type: 'start' | 'end';
              index: number;
              pitch?: number;
              start?: number;
              end?: number;
            }>,
          ) => void)
        | null = null;
      vi.mocked(transcribeAudioFile).mockImplementationOnce(
        (
          _file,
          opts?: {
            onNotes?: (
              events: Array<{
                type: 'start' | 'end';
                index: number;
                pitch?: number;
                start?: number;
                end?: number;
              }>,
            ) => void;
          },
        ) => {
          emitBatch = opts?.onNotes ?? null;
          return new Promise(() => {});
        },
      );

      let resolveFirstRender: ((pages: string[]) => void) | null = null;
      vi.mocked(renderMusicXmlToSvgPages)
        .mockImplementationOnce(
          () =>
            new Promise<string[]>((resolve) => {
              resolveFirstRender = resolve;
            }),
        )
        .mockImplementation(async () => ['<svg xmlns="http://www.w3.org/2000/svg"></svg>']);

      const { container } = render(
        <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
      );

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      const audioFile = new File([new Uint8Array([1, 2, 3])], 'live-cooldown.wav', {
        type: 'audio/wav',
      });
      fireEvent.change(fileInput, { target: { files: [audioFile] } });

      const startBtn = screen.getByRole('button', { name: /开始扒谱/ });
      fireEvent.click(startBtn);

      await act(async () => {
        await Promise.resolve();
      });
      expect(emitBatch).toBeTruthy();

      // Batch 1 arrives on the default Sheet tab -> arms 1200ms timer
      act(() => {
        emitBatch!([
          { type: 'start', index: 1, pitch: 60, start: 0 },
          { type: 'end', index: 1, end: 0.5 },
          { type: 'start', index: 2, pitch: 64, start: 0.5 },
          { type: 'end', index: 2, end: 1.0 },
        ]);
      });

      expect(renderMusicXmlToSvgPages).toHaveBeenCalledTimes(0);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(LIVE_SHEET_MIN_COOLDOWN_MS);
      });
      expect(renderMusicXmlToSvgPages).toHaveBeenCalledTimes(1);

      // Simulate a slow 2000ms render while batch 2 arrives mid-render
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      act(() => {
        emitBatch!([
          { type: 'start', index: 3, pitch: 67, start: 1.0 },
          { type: 'end', index: 3, end: 1.5 },
        ]);
      });

      // Resolve the first render; finally MUST NOT re-enter immediately (zero-cooldown)
      await act(async () => {
        resolveFirstRender!(['<svg xmlns="http://www.w3.org/2000/svg"></svg>']);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(renderMusicXmlToSvgPages).toHaveBeenCalledTimes(1);

      // Adaptive cooldown for a 2000ms render is 3000ms: must still wait at 2999ms
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2999);
      });
      expect(renderMusicXmlToSvgPages).toHaveBeenCalledTimes(1);

      // At 3000ms, the scheduled cooldown timer fires the second render
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(renderMusicXmlToSvgPages).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('updates playback slider and piano-roll ARIA attributes on animation ticks with 0 root re-renders', async () => {
    const user = userEvent.setup();
    const rafQueue: FrameRequestCallback[] = [];
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    let currentPlayTime = 0;
    const player = pianoPlayer as unknown as {
      isPlaying: boolean;
      getCurrentTime: ReturnType<typeof vi.fn>;
      play: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    };
    player.isPlaying = false;
    player.getCurrentTime.mockImplementation(() => currentPlayTime);
    player.play.mockImplementation(async (sec = 0) => {
      currentPlayTime = sec;
      player.isPlaying = true;
    });
    player.stop.mockImplementation(() => {
      player.isPlaying = false;
    });

    try {
      const { container } = render(
        <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
      );

      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(
        fileInput,
        new File([new Uint8Array([1, 2, 3])], 'playback.wav', { type: 'audio/wav' }),
      );
      await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

      await waitFor(() => {
        expect(screen.getByRole('region', { name: '扒谱试听与对照' })).toBeInTheDocument();
      });

      // Switch to piano-roll tab so both PlaybackTimeline and PianoRollCanvas are mounted
      await user.click(screen.getByRole('tab', { name: /钢琴卷帘/ }));

      // Start playback and capture only the playback RAF loop callbacks
      rafQueue.length = 0;
      await user.click(screen.getByRole('button', { name: '播放' }));
      await waitFor(() => {
        expect(screen.getByRole('button', { name: '暂停' })).toBeInTheDocument();
      });

      const timelineSlider = screen.getByRole('slider', { name: '播放进度' }) as HTMLInputElement;
      const canvasSlider = screen.getByRole('slider', { name: '实时扒谱钢琴卷帘预览' });
      const rootRendersBefore = vi.mocked(supportsSystemAudioCapture).mock.calls.length;

      // Advance through multiple 60Hz animation frames
      for (const nextTime of [2.4, 5.8, 12.0]) {
        currentPlayTime = nextTime;
        const nextCb = rafQueue.pop();
        expect(nextCb).toBeDefined();
        act(() => {
          nextCb?.(performance.now());
        });
      }

      // Root TranscribePanel must have 0 re-renders during playback ticks
      expect(vi.mocked(supportsSystemAudioCapture).mock.calls.length).toBe(rootRendersBefore);

      // Leaf components must reflect the latest playhead state
      expect(timelineSlider.value).toBe('12');
      expect(screen.getByText('00:12 / 00:25')).toBeInTheDocument();
      expect(canvasSlider).toHaveAttribute('aria-valuenow', '12');
      expect(canvasSlider).toHaveAttribute('aria-valuetext', '00:12 / 00:25');

      // Switching away to sheet and back to roll must preserve current playhead snapshot on mount
      await user.click(screen.getByRole('tab', { name: /五线谱/ }));
      await user.click(screen.getByRole('tab', { name: /钢琴卷帘/ }));
      const remountedCanvas = screen.getByRole('slider', { name: '实时扒谱钢琴卷帘预览' });
      expect(remountedCanvas).toHaveAttribute('aria-valuenow', '12');
      expect(remountedCanvas).toHaveAttribute('aria-valuetext', '00:12 / 00:25');

      // Stopping resets playhead store so stale values do not remain visible
      await user.click(screen.getByRole('button', { name: '停止' }));
      expect(timelineSlider.value).toBe('0');
      expect(screen.getByText('00:00 / 00:25')).toBeInTheDocument();
      expect(remountedCanvas).toHaveAttribute('aria-valuenow', '0');
      expect(remountedCanvas).toHaveAttribute('aria-valuetext', '00:00 / 00:25');
    } finally {
      player.isPlaying = false;
      rafSpy.mockRestore();
      cancelRafSpy.mockRestore();
    }
  });

  it('updates live timer and 24-segment VU meter on capture callbacks with 0 root re-renders', async () => {
    const user = userEvent.setup();
    let capturedOnLevel: ((level: number) => void) | undefined;
    let capturedOnElapsed: ((sec: number) => void) | undefined;
    const cancelCapture = vi.fn(async () => undefined);

    vi.mocked(startLiveRecordingTranscription).mockImplementationOnce(async (opts) => {
      capturedOnLevel = opts.onLevel;
      capturedOnElapsed = opts.onElapsed;
      return {
        stopAndFinish: vi.fn(),
        cancel: cancelCapture,
      };
    });

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    // Switch to live recording tab and start mic capture
    await user.click(screen.getByRole('tab', { name: /现场录音/ }));
    await user.click(screen.getByRole('button', { name: /开始麦克风录音/ }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /停止并完成扒谱/ })).toBeInTheDocument();
    });
    expect(capturedOnLevel).toBeDefined();
    expect(capturedOnElapsed).toBeDefined();

    const rootRendersBefore = vi.mocked(supportsSystemAudioCapture).mock.calls.length;

    // Emit multiple high-frequency callbacks (sub-second elapsed & varying levels)
    act(() => {
      capturedOnElapsed?.(1.1);
      capturedOnElapsed?.(1.4);
      capturedOnElapsed?.(1.9);
      capturedOnLevel?.(0.5);
    });

    expect(vi.mocked(supportsSystemAudioCapture).mock.calls.length).toBe(rootRendersBefore);
    expect(screen.getByText('00:01')).toBeInTheDocument();
    expect(container.querySelectorAll('.tx-vu i[data-lit="ink"]')).toHaveLength(12);
    expect(container.querySelectorAll('.tx-vu i[data-lit="red"]')).toHaveLength(0);

    // Push into red zone (idx >= 19) and next whole second
    act(() => {
      capturedOnElapsed?.(2.05);
      capturedOnLevel?.(0.9);
    });

    expect(vi.mocked(supportsSystemAudioCapture).mock.calls.length).toBe(rootRendersBefore);
    expect(screen.getByText('00:02')).toBeInTheDocument();
    expect(container.querySelectorAll('.tx-vu i[data-lit="ink"]')).toHaveLength(19);
    expect(container.querySelectorAll('.tx-vu i[data-lit="red"]')).toHaveLength(3);

    // Canceling resets VU meter and timer so stale values do not remain visible
    await user.click(screen.getByRole('button', { name: /放弃/ }));
    await waitFor(() => {
      expect(cancelCapture).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('00:00')).toBeInTheDocument();
    expect(container.querySelectorAll('.tx-vu i[data-lit]')).toHaveLength(0);
  });

  it('exposes .tx-sheet-viewport as a focusable named region in empty and multi-page states with zero a11y violations', async () => {
    const user = userEvent.setup();
    vi.mocked(renderMusicXmlToSvgPages).mockResolvedValueOnce([
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"></svg>',
    ]);

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const emptyViewport = screen.getByRole('region', { name: '实时扒谱五线谱预览' });
    expect(emptyViewport).toHaveClass('tx-sheet-viewport');
    expect(emptyViewport).toHaveAttribute('tabindex', '0');
    await expectNoA11yViolations(container);

    // Upload and transcribe to render multi-page score images inside .tx-sheet-viewport
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      fileInput,
      new File([new Uint8Array([1, 2, 3])], 'sonata.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    await waitFor(() => {
      expect(container.querySelectorAll('.tx-sheet-viewport img')).toHaveLength(2);
    });

    const populatedViewport = screen.getByRole('region', { name: '实时扒谱五线谱预览' });
    expect(populatedViewport).toHaveClass('tx-sheet-viewport');
    expect(populatedViewport).toHaveAttribute('tabindex', '0');
    await expectNoA11yViolations(container);
  });

  it('announces model preload 25% milestones, ready transition once, and preload errors via role="alert"', async () => {
    const user = userEvent.setup();
    let emitModelStatus: ((status: TranscriberModelStatus) => void) | null = null;
    vi.mocked(getTranscriberModelStatus).mockReturnValue({
      variant: 'piano',
      phase: 'idle',
      message: '',
      progress: 0,
    });
    vi.mocked(subscribeTranscriberStatus).mockImplementation((cb) => {
      emitModelStatus = cb;
      return () => {
        emitModelStatus = null;
      };
    });

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const modelLive = container.querySelector('[data-tx-live="model"]') as HTMLElement;
    expect(modelLive).not.toBeNull();
    expect(modelLive).toHaveAttribute('role', 'status');
    expect(modelLive).toHaveAttribute('aria-live', 'polite');
    expect(modelLive.className).toContain('sr-only');
    expect(modelLive).toHaveTextContent('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Trigger preload
    await user.click(screen.getByRole('button', { name: /预载/ }));
    expect(preloadTranscriberModel).toHaveBeenCalledWith('piano');
    expect(emitModelStatus).not.toBeNull();

    // 0% bucket announced
    act(() => {
      emitModelStatus!({
        variant: 'piano',
        phase: 'loading',
        message: '下载模型中',
        progress: 0.05,
      });
    });
    expect(modelLive).toHaveTextContent('下载模型中 0%');

    // Intermediate ticks inside [0, 25) stay silent
    act(() => {
      emitModelStatus!({
        variant: 'piano',
        phase: 'loading',
        message: '下载模型中',
        progress: 0.14,
      });
      emitModelStatus!({
        variant: 'piano',
        phase: 'loading',
        message: '下载模型中',
        progress: 0.24,
      });
    });
    expect(modelLive).toHaveTextContent('下载模型中 0%');

    // Crossing 25%, 50%, 75%, 100% buckets updates live region
    act(() => {
      emitModelStatus!({
        variant: 'piano',
        phase: 'loading',
        message: '下载模型中',
        progress: 0.28,
      });
    });
    expect(modelLive).toHaveTextContent('下载模型中 25%');

    act(() => {
      emitModelStatus!({
        variant: 'piano',
        phase: 'loading',
        message: '下载模型中',
        progress: 0.52,
      });
    });
    expect(modelLive).toHaveTextContent('下载模型中 50%');

    act(() => {
      emitModelStatus!({
        variant: 'piano',
        phase: 'loading',
        message: '下载模型中',
        progress: 0.77,
      });
    });
    expect(modelLive).toHaveTextContent('下载模型中 75%');

    // Ready state transition announces once
    act(() => {
      emitModelStatus!({ variant: 'piano', phase: 'ready', message: 'Ready', progress: 1 });
    });
    await waitFor(() => {
      expect(modelLive).toHaveTextContent('Transkun 已就绪');
    });
    expect(modelLive).toHaveAttribute('role', 'status');
    expect(modelLive).toHaveAttribute('aria-live', 'polite');

    // Preload failure switches to role="alert" (aria-live="assertive") without populating errorMsg
    act(() => {
      emitModelStatus!({
        variant: 'piano',
        phase: 'error',
        message: 'Network timeout',
        progress: 0,
      });
    });
    expect(modelLive).toHaveAttribute('role', 'alert');
    expect(modelLive).toHaveAttribute('aria-live', 'assertive');
    expect(modelLive).toHaveTextContent('模型加载异常：Network timeout');
    expect(screen.getByRole('alert')).toBe(modelLive);

    await expectNoA11yViolations(container);

    // Restore default mock for subsequent tests
    vi.mocked(getTranscriberModelStatus).mockReturnValue({
      variant: 'piano',
      phase: 'ready',
      message: 'Ready',
      progress: 1,
    });
  });

  it('announces upload decoding start, 25% chunk milestones, completion, and resets cleanly on cancel and retry', async () => {
    const user = userEvent.setup();
    let emitProgress: ((completed: number, total: number) => void) | undefined;
    let resolveUpload: ((res: Awaited<ReturnType<typeof transcribeAudioFile>>) => void) | undefined;

    const makeResult = () => {
      const midi = new Midi();
      const track = midi.addTrack();
      track.addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
      track.addNote({ midi: 64, time: 1, duration: 1, velocity: 0.8 });
      const raw = midi.toArray();
      const buf = new ArrayBuffer(raw.byteLength);
      const midiBytes = new Uint8Array(buf);
      midiBytes.set(raw);
      return {
        midiBytes,
        midiFile: new File([midiBytes], 'upload-live.mid', { type: 'audio/midi' }),
        noteCount: 2,
        bpm: 120,
        elapsedSec: 1,
        tokens: 10,
        adapter: 'mock',
        variant: 'piano' as const,
      };
    };

    vi.mocked(transcribeAudioFile)
      .mockImplementationOnce((_file, opts) => {
        emitProgress = opts?.onProgress;
        return new Promise((resolve) => {
          resolveUpload = resolve;
        });
      })
      .mockImplementationOnce((_file, opts) => {
        emitProgress = opts?.onProgress;
        return new Promise((resolve) => {
          resolveUpload = resolve;
        });
      });

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const txLive = container.querySelector('[data-tx-live="transcription"]') as HTMLElement;
    expect(txLive).not.toBeNull();
    expect(txLive).toHaveAttribute('role', 'status');
    expect(txLive).toHaveAttribute('aria-live', 'polite');
    expect(txLive.className).toContain('sr-only');
    expect(txLive).toHaveTextContent('');

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      fileInput,
      new File([new Uint8Array([1, 2, 3])], 'milestones.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    // Decoding start announced
    expect(txLive).toHaveTextContent('正在解码音轨…');

    // Intermediate ticks < 25% stay silent
    act(() => {
      emitProgress?.(1, 10);
      emitProgress?.(2, 10);
    });
    expect(txLive).toHaveTextContent('正在解码音轨…');

    // 25% bucket announced; 40% stays in 25% bucket
    act(() => {
      emitProgress?.(3, 10);
    });
    expect(txLive).toHaveTextContent('音频扒谱进度 25%');

    act(() => {
      emitProgress?.(4, 10);
    });
    expect(txLive).toHaveTextContent('音频扒谱进度 25%');

    // 50%, 75%, 100% milestones announced
    act(() => {
      emitProgress?.(5, 10);
    });
    expect(txLive).toHaveTextContent('音频扒谱进度 50%');

    act(() => {
      emitProgress?.(8, 10);
    });
    expect(txLive).toHaveTextContent('音频扒谱进度 75%');

    act(() => {
      emitProgress?.(10, 10);
    });
    expect(txLive).toHaveTextContent('音频扒谱进度 100%');

    // Completion announces note count and BPM
    await act(async () => {
      resolveUpload?.(makeResult());
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(txLive).toHaveTextContent('扒谱完成：2 个音符 · 估算速度 120 BPM');
    });

    // Starting a second run and canceling resets live region cleanly without stale completion text
    await user.click(screen.getByRole('button', { name: /开始扒谱/ }));
    expect(txLive).toHaveTextContent('正在解码音轨…');

    await user.click(screen.getByRole('button', { name: /取消/ }));
    await waitFor(() => {
      expect(txLive).toHaveTextContent('');
    });

    await expectNoA11yViolations(container);
  });

  it('announces live recording start, finishing, and completion while staying silent on elapsed and liveStats ticks', async () => {
    const user = userEvent.setup();
    let capturedOnElapsed: ((sec: number) => void) | undefined;
    let capturedOnLevel: ((level: number) => void) | undefined;
    let capturedOnLiveProgress: ((processed: number, queued: number) => void) | undefined;
    let resolveFinish: ((res: Awaited<ReturnType<typeof transcribeAudioFile>>) => void) | undefined;

    vi.mocked(startLiveRecordingTranscription).mockImplementationOnce(async (opts) => {
      capturedOnElapsed = opts.onElapsed;
      capturedOnLevel = opts.onLevel;
      capturedOnLiveProgress = opts.onLiveProgress;
      return {
        stopAndFinish: () =>
          new Promise((resolve) => {
            resolveFinish = resolve;
          }),
        cancel: vi.fn(async () => undefined),
      };
    });

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const txLive = container.querySelector('[data-tx-live="transcription"]') as HTMLElement;
    expect(txLive).toHaveTextContent('');

    await user.click(screen.getByRole('tab', { name: /现场录音/ }));
    await user.click(screen.getByRole('button', { name: /开始麦克风录音/ }));

    await waitFor(() => {
      expect(txLive).toHaveTextContent('实时录音');
    });

    // High-frequency timer, VU level, and liveStats chunk updates stay silent in live region
    act(() => {
      capturedOnElapsed?.(1.5);
      capturedOnElapsed?.(5.2);
      capturedOnLevel?.(0.6);
      capturedOnLiveProgress?.(1, 0);
      capturedOnLiveProgress?.(2, 1);
    });
    expect(txLive).toHaveTextContent('实时录音');

    // Stopping announces finishing
    await user.click(screen.getByRole('button', { name: /停止并完成扒谱/ }));
    expect(txLive).toHaveTextContent('正在完成尾音识别并排版五线谱…');

    // Resolving announces completion with note count
    const midi = new Midi();
    midi.addTrack().addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
    const raw = midi.toArray();
    const buf = new ArrayBuffer(raw.byteLength);
    const midiBytes = new Uint8Array(buf);
    midiBytes.set(raw);

    await act(async () => {
      resolveFinish?.({
        midiBytes,
        midiFile: new File([midiBytes], 'mic.mid', { type: 'audio/midi' }),
        noteCount: 1,
        bpm: 100,
        elapsedSec: 5,
        tokens: 8,
        adapter: 'mock',
        variant: 'piano',
      });
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(txLive).toHaveTextContent('扒谱完成：1 个音符 · 估算速度 100 BPM');
    });

    await expectNoA11yViolations(container);
  });

  it('announces playback timbre loading/ready transitions and sheet engraving start/completion while ignoring noteCountLive ticks', async () => {
    const user = userEvent.setup();
    useStudioStore.setState({
      pianoLoading: false,
      pianoReady: false,
      pianoStatus: '',
      activeTimbreId: 'default',
    });

    let emitNotes:
      | ((
          events: Array<{
            type: 'start' | 'end';
            index: number;
            pitch?: number;
            start?: number;
            end?: number;
          }>,
        ) => void)
      | undefined;
    let resolveSheet: ((pages: string[]) => void) | undefined;

    vi.mocked(transcribeAudioFile).mockImplementationOnce(async (_file, opts) => {
      emitNotes = opts?.onNotes;
      const midi = new Midi();
      midi.addTrack().addNote({ midi: 60, time: 0, duration: 1, velocity: 0.8 });
      const raw = midi.toArray();
      const buf = new ArrayBuffer(raw.byteLength);
      const midiBytes = new Uint8Array(buf);
      midiBytes.set(raw);
      return {
        midiBytes,
        midiFile: new File([midiBytes], 'engrave.mid', { type: 'audio/midi' }),
        noteCount: 1,
        bpm: 110,
        elapsedSec: 1,
        tokens: 8,
        adapter: 'mock',
        variant: 'piano',
      };
    });

    vi.mocked(renderMusicXmlToSvgPages).mockImplementationOnce(
      () =>
        new Promise<string[]>((resolve) => {
          resolveSheet = resolve;
        }),
    );

    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const timbreLive = container.querySelector('[data-tx-live="timbre"]') as HTMLElement;
    const sheetLive = container.querySelector('[data-tx-live="sheet"]') as HTMLElement;
    expect(timbreLive).not.toBeNull();
    expect(timbreLive).toHaveAttribute('role', 'status');
    expect(timbreLive).toHaveAttribute('aria-live', 'polite');
    expect(timbreLive.className).toContain('sr-only');
    expect(timbreLive).toHaveTextContent('');

    expect(sheetLive).not.toBeNull();
    expect(sheetLive).toHaveAttribute('role', 'status');
    expect(sheetLive).toHaveAttribute('aria-live', 'polite');
    expect(sheetLive.className).toContain('sr-only');
    expect(sheetLive).toHaveTextContent('');

    // Timbre loading -> ready transitions
    act(() => {
      useStudioStore.setState({
        pianoLoading: true,
        pianoReady: false,
        pianoStatus: '加载音色中...',
      });
    });
    expect(timbreLive).toHaveTextContent('加载音色中...');

    act(() => {
      useStudioStore.setState({
        pianoLoading: false,
        pianoReady: true,
        pianoStatus: '施坦威 D 就绪',
      });
    });
    expect(timbreLive).toHaveTextContent('施坦威 D 就绪');

    // Start upload to trigger sheet engraving
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      fileInput,
      new File([new Uint8Array([1, 2, 3])], 'engrave.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    await waitFor(() => {
      expect(sheetLive).toHaveTextContent('排谱中…');
    });

    // Frequent noteCountLive updates do not disturb sheet engraving live region
    act(() => {
      emitNotes?.([
        { type: 'start', index: 1, pitch: 60, start: 0 },
        { type: 'end', index: 1, end: 0.5 },
        { type: 'start', index: 2, pitch: 64, start: 0.5 },
        { type: 'end', index: 2, end: 1.0 },
      ]);
    });
    expect(sheetLive).toHaveTextContent('排谱中…');

    // Completing engraving announces sheet ready
    await act(async () => {
      resolveSheet?.(['<svg xmlns="http://www.w3.org/2000/svg"></svg>']);
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(sheetLive).toHaveTextContent('五线谱 就绪');
    });

    await expectNoA11yViolations(container);
  });

  it('exposes localized alt text for single-page and multi-page transcribed score images inside the sheet region', async () => {
    const user = userEvent.setup();

    // 1. Single-page transcription
    vi.mocked(renderMusicXmlToSvgPages).mockResolvedValueOnce([
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"></svg>',
    ]);

    const { container, unmount } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const singleRegion = screen.getByRole('region', { name: '实时扒谱五线谱预览' });
    expect(singleRegion).toHaveClass('tx-sheet-viewport');

    const singleFileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      singleFileInput,
      new File([new Uint8Array([1, 2, 3])], 'prelude.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    const singlePageImg = await screen.findByRole('img', { name: '第 1 页钢琴谱，共 1 页' });
    expect(singlePageImg.tagName).toBe('IMG');
    expect(singlePageImg).toHaveAttribute('alt', '第 1 页钢琴谱，共 1 页');
    expect(singleRegion).toContainElement(singlePageImg);
    await expectNoA11yViolations(container);

    unmount();
    useTranscribeStore.getState().resetStore();

    // 2. Multi-page transcription
    vi.mocked(renderMusicXmlToSvgPages).mockResolvedValueOnce([
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><text>p1</text></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><text>p2</text></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><text>p3</text></svg>',
    ]);

    const { container: multiContainer } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
    );

    const multiRegion = screen.getByRole('region', { name: '实时扒谱五线谱预览' });
    expect(multiRegion).toHaveClass('tx-sheet-viewport');

    const multiFileInput = multiContainer.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(
      multiFileInput,
      new File([new Uint8Array([1, 2, 3])], 'ballade.wav', { type: 'audio/wav' }),
    );
    await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

    const page1 = await screen.findByRole('img', { name: '第 1 页钢琴谱，共 3 页' });
    const page2 = screen.getByRole('img', { name: '第 2 页钢琴谱，共 3 页' });
    const page3 = screen.getByRole('img', { name: '第 3 页钢琴谱，共 3 页' });
    expect(page1).toHaveAttribute('alt', '第 1 页钢琴谱，共 3 页');
    expect(page2).toHaveAttribute('alt', '第 2 页钢琴谱，共 3 页');
    expect(page3).toHaveAttribute('alt', '第 3 页钢琴谱，共 3 页');
    expect(multiRegion).toContainElement(page1);
    expect(multiRegion).toContainElement(page2);
    expect(multiRegion).toContainElement(page3);
    await expectNoA11yViolations(multiContainer);
  });

  it('coalesces multiple onNotes batches into one requestAnimationFrame drawPreview on roll tab, skips sheet tab, and cancels pending rAF on unmount', async () => {
    const user = userEvent.setup();

    let emitNotes:
      | ((
          events: Array<{
            type: 'start' | 'end';
            index: number;
            pitch?: number;
            start?: number;
            end?: number;
            instrument?: string;
          }>,
        ) => void)
      | undefined;

    vi.mocked(transcribeAudioFile).mockImplementationOnce(
      async (_file, opts) =>
        new Promise(() => {
          emitNotes = opts?.onNotes;
        }),
    );

    const ctxMock = {
      setTransform: vi.fn(),
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      globalAlpha: 1,
    };
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(
        (() => ctxMock) as unknown as typeof HTMLCanvasElement.prototype.getContext,
      );

    let nextRafId = 1;
    const rafQueue = new Map<number, FrameRequestCallback>();
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    });
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      rafQueue.delete(id);
    });

    try {
      const { container, unmount } = render(
        <TranscribePanel publishableKey={null} onOpenStudio={vi.fn()} onImported={vi.fn()} />,
      );

      // Start a transcription while on the default 'sheet' preview tab
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(
        fileInput,
        new File([new Uint8Array([1, 2, 3])], 'burst.wav', { type: 'audio/wav' }),
      );
      await user.click(await screen.findByRole('button', { name: /开始扒谱/ }));

      await waitFor(() => {
        expect(emitNotes).toBeTypeOf('function');
      });

      rafSpy.mockClear();
      ctxMock.setTransform.mockClear();

      // Dispatching notes on 'sheet' tab must not schedule a piano-roll rAF draw
      act(() => {
        emitNotes?.([
          { type: 'start', index: 0, pitch: 60, start: 0.1, instrument: 'acoustic_piano' },
          { type: 'end', index: 0, end: 0.5 },
        ]);
      });
      expect(rafSpy).not.toHaveBeenCalled();

      // Switch to 'roll' tab and give the piano-roll canvas non-zero dimensions
      await user.click(screen.getByRole('tab', { name: /钢琴卷帘/ }));
      const rollCanvas = screen.getByRole('img', { name: '实时扒谱钢琴卷帘预览' });
      Object.defineProperty(rollCanvas, 'clientWidth', { configurable: true, value: 600 });
      Object.defineProperty(rollCanvas, 'clientHeight', { configurable: true, value: 200 });

      rafSpy.mockClear();
      cancelRafSpy.mockClear();
      ctxMock.setTransform.mockClear();
      ctxMock.fillRect.mockClear();

      // Dispatch 4 note batches in the same frame
      act(() => {
        for (let i = 1; i <= 4; i++) {
          emitNotes?.([
            {
              type: 'start',
              index: i,
              pitch: 60 + i,
              start: i * 0.5,
              instrument: 'acoustic_piano',
            },
            { type: 'end', index: i, end: i * 0.5 + 0.4 },
          ]);
        }
      });

      // Only one rAF should be scheduled, and drawPreview must not have run synchronously
      expect(rafSpy).toHaveBeenCalledTimes(1);
      expect(ctxMock.setTransform).not.toHaveBeenCalled();

      // Flush the single animation frame -> drawPreview runs exactly once with all 5 notes
      act(() => {
        const entries = Array.from(rafQueue.entries());
        rafQueue.clear();
        for (const [, cb] of entries) cb(16);
      });
      expect(ctxMock.setTransform).toHaveBeenCalledTimes(1);
      // 1 background fillRect + 5 note fillRects (index 0..4)
      expect(ctxMock.fillRect).toHaveBeenCalledTimes(6);

      // Schedule another pending rAF and unmount before it fires
      rafSpy.mockClear();
      cancelRafSpy.mockClear();
      ctxMock.setTransform.mockClear();

      act(() => {
        emitNotes?.([
          { type: 'start', index: 5, pitch: 72, start: 3.0, instrument: 'acoustic_piano' },
          { type: 'end', index: 5, end: 3.5 },
        ]);
      });
      expect(rafSpy).toHaveBeenCalledTimes(1);
      const pendingId = rafSpy.mock.results[0].value as number;

      unmount();
      expect(cancelRafSpy).toHaveBeenCalledWith(pendingId);
      expect(rafQueue.size).toBe(0);
      expect(ctxMock.setTransform).not.toHaveBeenCalled();
    } finally {
      getContextSpy.mockRestore();
      rafSpy.mockRestore();
      cancelRafSpy.mockRestore();
    }
  });
});
