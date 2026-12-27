import { render, waitFor } from '@testing-library/react';
import { Midi } from '@tonejs/midi';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const prewarmMock = vi.fn(async () => {});
const performForListeningMock = vi.fn();

vi.mock('@/engine/performance/client', () => ({
  prewarmRubatoWorker: () => prewarmMock(),
}));

vi.mock('@/engine/performance/listening', async () => {
  const actual = await vi.importActual<typeof import('@/engine/performance/listening')>(
    '@/engine/performance/listening',
  );
  return {
    ...actual,
    performForListening: (...args: unknown[]) => performForListeningMock(...args),
  };
});

vi.mock('@/engine/piece', () => ({
  preparePiece: vi.fn(() => new Promise(() => {})),
}));

vi.mock('@/components/TransportBar', () => ({
  PlayerBar: () => null,
}));

vi.mock('@/components/RubatoStylePicker', () => ({
  RubatoStylePicker: () => null,
}));

vi.mock('@/components/music/MusicDesk', () => ({
  MusicDesk: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  PieceHeading: () => null,
}));

vi.mock('@/components/music/useAlbumTracks', () => ({
  useAlbumTracks: () => null,
}));

vi.mock('@/components/repertoire/scoreArtwork', () => ({
  albumArt: () => '',
  scoreTitle: () => '',
  useLazyAlbumIndex: () => ({ index: null }),
  useScoreArtwork: () => '',
}));

vi.mock('@/components/records/Collection', () => ({
  FavoriteButton: () => null,
}));

import { ScoreSidebar } from '@/components/ScoreSidebar';
import { useScoreStore } from '@/store/useScoreStore';

function makeMidi(instrumentNumber: number): Midi {
  const midi = new Midi();
  const track = midi.addTrack();
  track.instrument.number = instrumentNumber;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  return midi;
}

describe('ScoreSidebar load-time Rubato worker prewarming', () => {
  beforeEach(() => {
    prewarmMock.mockClear();
    performForListeningMock.mockClear();
    useScoreStore.setState({
      loading: false,
      error: '',
      selectedPresetId: '',
      selectedPreset: null,
      lyCode: '',
      importedScore: null,
      originalFile: null,
      transposition: undefined,
    });
  });

  it('triggers prewarmRubatoWorker immediately when a keyboard score begins loading before performForListening runs', async () => {
    useScoreStore.setState({
      loading: true,
      selectedPresetId: 'chopin-nocturne-op9-no2',
    });

    render(<ScoreSidebar publishableKey={null} />);

    await waitFor(() => {
      expect(prewarmMock).toHaveBeenCalledTimes(1);
    });
    expect(performForListeningMock).not.toHaveBeenCalled();
  });

  it('does not trigger prewarmRubatoWorker for a non-keyboard imported score', async () => {
    const violinMidi = makeMidi(40);
    useScoreStore.setState({
      loading: false,
      selectedPresetId: 'custom',
      importedScore: {
        kind: 'midi',
        fileName: 'violin.mid',
        title: 'Violin Solo',
        composer: 'Bach',
        midi: violinMidi,
        rawAnnotations: [],
        noteCount: 1,
        barCount: 1,
        durationSec: 0.5,
        tempoBpm: 120,
        timeSig: '4/4',
      },
    });

    render(<ScoreSidebar publishableKey={null} />);

    await new Promise((r) => setTimeout(r, 30));
    expect(prewarmMock).not.toHaveBeenCalled();
  });
});
