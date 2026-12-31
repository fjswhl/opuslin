import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Midi } from '@tonejs/midi';
import enDict from 'virtual:i18n-locale/en';
import { setLocale } from '@/i18n';
import { registerLocale } from '@/i18n/catalog';
import { useStudioStore } from '@/store/useStudioStore';

registerLocale('en', enDict);

vi.mock('@/routes', () => {
  const PianoRoll = Object.assign(() => <div data-testid="mock-studio-piano-roll" />, {
    preload: () => Promise.resolve(null),
  });
  const GrandPianoStage = Object.assign(() => <div data-testid="mock-studio-grand" />, {
    preload: () => Promise.resolve(null),
  });
  const lazyWithRecovery = (factory: () => Promise<{ default: unknown }>) => {
    void factory;
    return () => null;
  };
  return { PianoRoll, GrandPianoStage, lazyWithRecovery };
});

vi.mock('@/components/GuestAllowance', () => ({
  useGuestAllowance: () => ({ allow: () => true, hint: null, gate: null }),
}));

vi.mock('@/components/FollowScorePanel', () => ({
  FollowScorePanel: ({ degrees }: { degrees?: boolean }) => (
    <div data-testid="studio-follow-score" data-degrees={String(Boolean(degrees))} />
  ),
}));

vi.mock('@/components/HarmonyAnalysis', () => ({
  HarmonyReadout: ({ degrees }: { degrees?: boolean }) => (
    <div data-testid="studio-harmony-readout" data-degrees={String(Boolean(degrees))}>
      {degrees ? 'C · I (1-3-5)' : 'C · I'}
    </div>
  ),
  useHarmony: () => ({
    midi: null,
    events: [],
    times: [],
    live: { subscribe: () => () => {}, getSnapshot: () => -1 },
  }),
}));

vi.mock('@/components/TransportBar', () => ({
  SoundPanel: () => null,
}));

vi.mock('@/components/music/PlaybackKeyboard', () => ({
  PlaybackKeyboard: () => <div data-testid="studio-playback-keyboard" />,
}));

vi.mock('@/components/repertoire/albumLookup', () => ({
  useScoreArtwork: () => undefined,
}));

vi.mock('@/components/SaveControl', () => ({
  SaveControl: ({ disabled }: { disabled?: boolean }) => (
    <button type="button" data-testid="mock-cloud-save" disabled={disabled}>
      Cloud save
    </button>
  ),
}));

vi.mock('@/components/records/SaveRecord', () => ({
  SaveRecord: ({ open, hideTrigger }: { open?: boolean; hideTrigger?: boolean }) =>
    open ? <div data-testid="mock-save-record-dialog" /> : hideTrigger ? null : <button type="button">Save record</button>,
}));

import { StudioPanel } from '@/components/StudioPanel';

const fakeMidi = {
  header: {
    ppq: 480,
    tempos: [{ ticks: 0, bpm: 120 }],
    timeSignatures: [{ ticks: 0, timeSignature: [4, 4] }],
    ticksToSeconds: (ticks: number) => ticks / 960,
    secondsToTicks: (sec: number) => Math.round(sec * 960),
  },
  tracks: [],
  duration: 8,
} as unknown as Midi;

describe('StudioPanel mobile overflow and display tools popovers', () => {
  const downloadMidi = vi.fn();
  const exportWav = vi.fn(() => Promise.resolve());
  const selectTrack = vi.fn((next: 'score' | 'final_restored') => {
    useStudioStore.setState({ activeTrack: next });
  });

  beforeEach(() => {
    setLocale('en');
    downloadMidi.mockClear();
    exportWav.mockClear();
    selectTrack.mockClear();
    useStudioStore.setState({
      pieceId: 'chopin_op9_1',
      performanceTitle: 'Nocturne in B-flat minor, Op. 9, No. 1',
      takes: [],
      activeTakeId: 'take-1',
      activeTrack: 'final_restored',
      scoreMidi: fakeMidi,
      scoreNotes: [{ p: 60, s: 0, d: 1, v: 80, ch: 0 }],
      scoreDuration: 8,
      totalBars: 86,
      busy: false,
      exportingWav: false,
      isPlaying: false,
      midiNotation: false,
      autoShowSheet: true,
      downloadMidi,
      exportWav,
      selectTrack,
    });
  });

  afterEach(() => {
    setLocale('zh-CN');
    useStudioStore.setState({ scoreMidi: null, scoreNotes: [], totalBars: 0, busy: false, exportingWav: false });
  });

  it('exposes Save record, cloud save, Export WAV, and Download MIDI with matching disabled states in the header overflow popover', async () => {
    const { rerender } = render(<StudioPanel publishableKey="pk_test_123" />);

    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));

    const saveRecordBtn = screen.getByRole('button', { name: /Save record/i });
    const exportWavBtn = screen.getByRole('button', { name: /Export WAV/i });
    const downloadMidiBtn = screen.getByRole('button', { name: /Download MIDI/i });
    const cloudSaveBtn = await screen.findByTestId('mock-cloud-save');

    expect(saveRecordBtn).toBeEnabled();
    expect(cloudSaveBtn).toBeEnabled();
    expect(exportWavBtn).toBeEnabled();
    expect(downloadMidiBtn).toBeEnabled();

    fireEvent.click(downloadMidiBtn);
    expect(downloadMidi).toHaveBeenCalledTimes(1);

    // Busy disables save, cloud save, and export actions identically
    useStudioStore.setState({ busy: true });
    rerender(<StudioPanel publishableKey="pk_test_123" />);
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));

    expect(screen.getByRole('button', { name: /Save record/i })).toBeDisabled();
    expect(await screen.findByTestId('mock-cloud-save')).toBeDisabled();
    expect(screen.getByRole('button', { name: /Export WAV/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Download MIDI/i })).toBeDisabled();

    // Exporting WAV disables only Export WAV when not busy
    useStudioStore.setState({ busy: false, exportingWav: true });
    rerender(<StudioPanel publishableKey="pk_test_123" />);

    const menuPopover = document.querySelector('.studio-menu-popover') as HTMLElement;
    expect(menuPopover).not.toBeNull();
    expect(within(menuPopover).getByRole('button', { name: /Save record/i })).toBeEnabled();
    expect(within(menuPopover).getByRole('button', { name: /Rendering/i })).toBeDisabled();
    expect(within(menuPopover).getByRole('button', { name: /Download MIDI/i })).toBeEnabled();
  });

  it('exposes Track switch, Harmony analysis, Show scale degrees, and Music stand in the Tools popover and updates the score immediately', () => {
    render(<StudioPanel publishableKey={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tools' }));

    const popover = document.querySelector('.studio-tools-popover') as HTMLElement;
    expect(popover).not.toBeNull();

    // Track switch
    const scoreTrackBtn = within(popover).getByRole('button', { name: 'Original score' });
    fireEvent.click(scoreTrackBtn);
    expect(selectTrack).toHaveBeenCalledWith('score');

    // Music stand link
    const standLink = within(popover).getByRole('link', { name: 'Music stand' });
    expect(standLink).toHaveAttribute('href', expect.stringContaining('/stand'));

    // Scale degrees toggle updates readout immediately
    expect(screen.getByTestId('studio-harmony-readout')).toHaveAttribute('data-degrees', 'false');
    fireEvent.click(within(popover).getByLabelText('Show scale degrees'));
    expect(screen.getByTestId('studio-harmony-readout')).toHaveAttribute('data-degrees', 'true');

    // Disabling Harmony analysis hides Scale degrees and removes harmony readout
    fireEvent.click(within(popover).getByLabelText('Harmony analysis'));
    expect(screen.queryByTestId('studio-harmony-readout')).not.toBeInTheDocument();
    expect(within(popover).queryByLabelText('Show scale degrees')).not.toBeInTheDocument();
  });
});
