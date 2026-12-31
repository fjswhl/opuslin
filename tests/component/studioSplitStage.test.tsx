import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Midi } from '@tonejs/midi';
import enDict from 'virtual:i18n-locale/en';
import { setLocale } from '@/i18n';
import { registerLocale } from '@/i18n/catalog';
import { useStudioStore } from '@/store/useStudioStore';

registerLocale('en', enDict);

const pianoRollPreload = vi.fn(() => Promise.resolve(null));
const grandPianoPreload = vi.fn(() => Promise.resolve(null));

vi.mock('@/routes', () => {
  const PianoRoll = Object.assign(
    ({ className, showCues }: { className?: string; showCues?: boolean }) => (
      <div
        data-testid="mock-studio-piano-roll"
        data-show-cues={String(showCues ?? true)}
        className={className}
      />
    ),
    { preload: () => pianoRollPreload() },
  );
  const GrandPianoStage = Object.assign(() => <div data-testid="mock-studio-grand" />, {
    preload: () => grandPianoPreload(),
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
  FollowScorePanel: () => <div data-testid="studio-follow-score" />,
}));

vi.mock('@/components/HarmonyAnalysis', () => ({
  HarmonyReadout: () => <div data-testid="studio-harmony-readout">C · I</div>,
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

describe('StudioPanel split stage mode', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    pianoRollPreload.mockClear();
    useStudioStore.setState({
      pieceId: 'short_etude',
      performanceTitle: 'Moonlight Miniature',
      takes: [],
      activeTakeId: '',
      activeTrack: 'score',
      scoreMidi: fakeMidi,
      scoreNotes: [{ p: 60, s: 0, d: 1, v: 80, ch: 0 }],
      scoreDuration: 8,
      totalBars: 4,
      busy: false,
      isPlaying: false,
      midiNotation: false,
      autoShowSheet: true,
    });
  });

  afterEach(() => {
    setLocale('zh-CN');
    useStudioStore.setState({ scoreMidi: null, scoreNotes: [], totalBars: 0 });
  });

  it('stacks compact PianoRoll above FollowScorePanel without PlaybackKeyboard, keeps harmony readout, and expands cleanly in fullscreen', () => {
    const { container, rerender } = render(<StudioPanel publishableKey={null} />);

    const followTab = screen.getByRole('button', { name: '随奏谱' });
    const splitTab = screen.getByRole('button', { name: '分屏' });
    expect(followTab).toHaveAttribute('aria-pressed', 'true');
    expect(splitTab).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('studio-playback-keyboard')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-studio-piano-roll')).not.toBeInTheDocument();

    fireEvent.pointerEnter(splitTab);
    expect(pianoRollPreload).toHaveBeenCalledTimes(1);

    fireEvent.click(splitTab);
    expect(splitTab).toHaveAttribute('aria-pressed', 'true');
    expect(followTab).toHaveAttribute('aria-pressed', 'false');

    const reader = container.querySelector('.desk-reader.studio-reader');
    expect(reader).toHaveAttribute('data-view', 'split');
    expect(reader).toHaveAttribute('data-keys', 'false');

    const roll = screen.getByTestId('mock-studio-piano-roll');
    const scoreBook = container.querySelector('.score-book');
    expect(roll).toHaveClass('desk-roll', 'desk-roll-split');
    expect(roll).toHaveAttribute('data-show-cues', 'false');
    expect(scoreBook).toBeInTheDocument();
    expect(
      roll.compareDocumentPosition(scoreBook!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(screen.getByTestId('studio-follow-score')).toBeInTheDocument();
    expect(screen.getByTestId('studio-harmony-readout')).toBeInTheDocument();
    expect(screen.queryByTestId('studio-playback-keyboard')).not.toBeInTheDocument();

    // Fullscreen keeps both stacked panels expanded
    fireEvent.click(screen.getByRole('button', { name: '全屏看谱' }));
    expect(reader).toHaveAttribute('data-expanded', 'true');
    expect(screen.getByTestId('mock-studio-piano-roll')).toBeInTheDocument();
    expect(screen.getByTestId('studio-follow-score')).toBeInTheDocument();

    // Localized English label
    setLocale('en');
    rerender(<StudioPanel publishableKey={null} />);
    expect(screen.getByRole('button', { name: 'Split' })).toHaveAttribute('aria-pressed', 'true');

    // Switching back to Follow score restores PlaybackKeyboard
    fireEvent.click(screen.getByRole('button', { name: 'Follow score' }));
    expect(reader).toHaveAttribute('data-view', 'score');
    expect(reader).toHaveAttribute('data-keys', 'true');
    expect(screen.queryByTestId('mock-studio-piano-roll')).not.toBeInTheDocument();
    expect(screen.getByTestId('studio-playback-keyboard')).toBeInTheDocument();
  });
});
