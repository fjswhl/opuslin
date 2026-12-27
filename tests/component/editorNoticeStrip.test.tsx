import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Midi } from '@tonejs/midi';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';

const performForListeningMock = vi.fn();
const preparePieceMock = vi.fn();

vi.mock('@/engine/performance/client', () => ({
  prewarmRubatoWorker: vi.fn(async () => {}),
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
  preparePiece: (...args: unknown[]) => preparePieceMock(...args),
}));

vi.mock('@/components/TransportBar', () => ({
  PlayerBar: () => null,
}));

vi.mock('@/components/RubatoStylePicker', () => ({
  RubatoStylePicker: () => null,
}));

vi.mock('@/components/music/MusicDesk', () => ({
  MusicDesk: () => <div data-testid="mock-music-desk">MusicDesk</div>,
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

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  ClerkFailed: ({ children }: { children: ReactNode }) => <>{children}</>,
  SignIn: () => null,
  useAuth: () => ({
    isLoaded: true,
    userId: 'user_test_alerts',
    getToken: vi.fn().mockResolvedValue('tok_test'),
  }),
  useClerk: () => ({ signOut: vi.fn() }),
  useUser: () => ({ user: { primaryEmailAddress: { emailAddress: 'pianist@example.com' } } }),
}));

import { ScoreSidebar } from '@/components/ScoreSidebar';
import { SheetMusicPanel } from '@/components/SheetMusicPanel';
import AccountLibrary from '@/components/AccountLibrary';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';
import { message } from '@/i18n';

function makePianoMidi(): Midi {
  const midi = new Midi();
  const track = midi.addTrack();
  track.instrument.number = 0;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  return midi;
}

describe('Unified editor notice strip and Pianora alert button migrations', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/editor');
    setLocale('zh-CN');
    performForListeningMock.mockReset();
    preparePieceMock.mockReset();
    useScoreStore.setState({
      loading: false,
      error: '',
      selectedPresetId: 'custom',
      selectedPreset: null,
      lyCode: '',
      importedScore: null,
      originalFile: null,
      transposition: undefined,
    });
    useStudioStore.setState({
      busy: false,
      progressPct: 0,
      errorMsg: '',
      takes: [],
      activeTakeId: undefined,
      pianoReady: false,
      pianoLoading: false,
      pianoStatus: message('音色加载失败，请重试'),
      loadSheetPages: null,
    });
  });

  afterEach(() => {
    window.history.pushState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('renders a single destructive notice strip with distinct Retry sound and Retry Rubato buttons when fallback and audio failure occur together', async () => {
    const user = userEvent.setup();
    const midi = makePianoMidi();
    const switchTimbre = vi.fn(async () => {});
    useStudioStore.setState({ switchTimbre });

    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      scoreNotes: [{ midi: 60, time: 0, duration: 0.5, velocity: 0.7 }],
      writtenChords: [],
      totalBars: 4,
      midiNotation: false,
      performanceMarks: new Map(),
      sheetPages: [],
      loadPages: vi.fn(async () => []),
    });
    performForListeningMock.mockRejectedValue(new Error('rubato unavailable'));

    useScoreStore.setState({
      loading: false,
      selectedPresetId: 'custom',
      importedScore: {
        kind: 'midi',
        fileName: 'nocturne.mid',
        title: 'Nocturne Test',
        composer: 'Chopin',
        midi,
        rawAnnotations: [],
        noteCount: 1,
        barCount: 4,
        durationSec: 2,
        tempoBpm: 120,
        timeSig: '4/4',
      },
    });

    const { container } = render(<ScoreSidebar publishableKey={null} />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-music-desk')).toBeInTheDocument();
    });

    // Only one unified notice strip renders above MusicDesk
    const strips = container.querySelectorAll('.editor-notice-strip');
    expect(strips).toHaveLength(1);
    const strip = strips[0] as HTMLElement;
    expect(strip).toHaveAttribute('role', 'alert');
    expect(strip).toHaveAttribute('data-slot', 'alert');
    expect(strip.className).toContain('bg-danger');
    expect(strip.className).toContain('text-danger-foreground');

    // Blocking audio error is ordered before the secondary OpuslinRubato fallback notice
    const text = strip.textContent ?? '';
    const soundIdx = text.indexOf('音色加载失败，请重试');
    const rubatoIdx = text.indexOf('OpuslinRubato 暂不可用，已切换到原谱。');
    expect(soundIdx).toBeGreaterThanOrEqual(0);
    expect(rubatoIdx).toBeGreaterThan(soundIdx);

    // Distinct Pianora retry buttons, zero duplicate "重试" buttons
    const retrySoundBtn = screen.getByRole('button', { name: '重试音色' });
    const retryRubatoBtn = screen.getByRole('button', { name: '重试 Rubato' });
    expect(retrySoundBtn).toHaveAttribute('data-slot', 'button');
    expect(retryRubatoBtn).toHaveAttribute('data-slot', 'button');
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();

    switchTimbre.mockClear();
    await user.click(retrySoundBtn);
    expect(switchTimbre).toHaveBeenCalledTimes(1);
  });

  it('uses Pianora Button inside Alert with zero raw buttons in SheetMusicPanel error state', async () => {
    useStudioStore.setState({
      loadSheetPages: () => Promise.reject(new Error('Engraving failed')),
    });

    render(<SheetMusicPanel degrees={false} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('data-slot', 'alert');
    const retryBtn = screen.getByRole('button', { name: '重试排版' });
    expect(retryBtn).toHaveAttribute('data-slot', 'button');
    expect(alert.querySelectorAll('button:not([data-slot="button"])')).toHaveLength(0);
  });

  it('uses Pianora Button inside Alert with zero raw buttons in AccountLibrary error states', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    render(<AccountLibrary publishableKey="pk_test_fake" search="" />);

    await waitFor(() => {
      const alerts = screen.getAllByRole('alert');
      expect(alerts.length).toBeGreaterThanOrEqual(1);
      for (const alert of alerts) {
        expect(alert).toHaveAttribute('data-slot', 'alert');
        expect(alert.querySelectorAll('button:not([data-slot="button"])')).toHaveLength(0);
      }
    });

    const retryBtn = screen.getByRole('button', { name: '重试' });
    expect(retryBtn).toHaveAttribute('data-slot', 'button');
  });
});
