import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerBar } from '@/components/PlayerBar';
import { loadLocale, setLocale } from '@/i18n';
import {
  registerLivePlaybackAdapter,
  usePlaybackStore,
  type LivePlaybackAdapter,
} from '@/store/playbackStore';

function createStubLiveAdapter(overrides?: Partial<LivePlaybackAdapter>): LivePlaybackAdapter {
  return {
    play: vi.fn(),
    pause: vi.fn(),
    stop: vi.fn(),
    seek: vi.fn(),
    getCurrentTime: () => 0,
    getDuration: () => 180,
    getPlaybackOriginMs: () => null,
    subscribeClock: () => () => {},
    isReady: () => false,
    isLoading: () => false,
    retryTimbre: vi.fn(async () => {}),
    loadAndPlayPiece: vi.fn(async () => {}),
    cancelPendingLoad: vi.fn(),
    ...overrides,
  };
}

describe('PlayerBar inline startup status and error recovery', () => {
  beforeEach(async () => {
    await loadLocale('en');
    setLocale('en');
    usePlaybackStore.setState({
      activePiece: {
        scoreId: 'chopin_op9_1',
        title: 'Larghetto (B♭ minor)',
        titleEn: 'Larghetto (B♭ minor)',
        artist: 'Chopin',
        artistEn: 'Chopin',
        opus: 'Op. 9 No. 1',
        href: '/editor/chopin_op9_1',
        source: 'catalog',
      },
      backend: 'live',
      playing: false,
      waiting: false,
      failed: false,
      errorMsg: '',
      startupPhase: 'idle',
      loadingPct: undefined,
      duration: 0,
      queue: null,
    });
  });

  afterEach(() => {
    registerLivePlaybackAdapter(null);
    setLocale('zh-CN');
  });

  it('renders inline stage label, percentage, progressbar, and Cancel button while waiting', () => {
    const adapter = createStubLiveAdapter();
    registerLivePlaybackAdapter(adapter);
    usePlaybackStore.setState({
      playing: true,
      waiting: true,
      startupPhase: 'rubato',
      loadingPct: 42,
    });

    render(<PlayerBar />);

    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Preparing expressive playback · 42%');

    const progress = screen.getByRole('progressbar');
    expect(progress.getAttribute('aria-valuenow')).toBe('42');

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelBtn);

    expect(adapter.cancelPendingLoad).toHaveBeenCalledTimes(1);
    expect(usePlaybackStore.getState().playing).toBe(false);
    expect(usePlaybackStore.getState().waiting).toBe(false);
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('shows destructive .sample-error alert with working Retry button when failed', () => {
    const retryTimbre = vi.fn(async () => {});
    registerLivePlaybackAdapter(createStubLiveAdapter({ retryTimbre }));
    usePlaybackStore.setState({
      playing: false,
      waiting: false,
      failed: true,
      startupPhase: 'failed',
      errorMsg: 'Loading timed out. Check your connection and try again.',
    });

    const { container } = render(<PlayerBar />);

    const region = container.querySelector('.record-bar.player');
    expect(region?.getAttribute('data-playing')).toBe('false');
    expect(container.querySelector('.sample-error')).not.toBeNull();
    expect(screen.getByText('Loading timed out. Check your connection and try again.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryTimbre).toHaveBeenCalledTimes(1);
  });
});
