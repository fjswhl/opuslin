import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TIMBRE_ID, PIANO_PRESETS, PREVIEW_TIMBRE_ID } from '@/engine/pianoAudio';
import { expectNoA11yViolations } from '../helpers/a11y';

const getCachedAssetUrlsMock = vi.fn<(urls: readonly string[]) => Promise<Set<string>>>();

vi.mock('@/engine/assetPacks', () => ({
  getCachedAssetUrls: (urls: readonly string[]) => getCachedAssetUrlsMock(urls),
}));

import { PlayerBar, SoundFields } from '@/components/TransportBar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useStudioStore } from '@/store/useStudioStore';

describe('PlayerBar inline retry state', () => {
  const retryTimbreMock = vi.fn().mockResolvedValue(undefined);
  const togglePlayMock = vi.fn();

  beforeEach(() => {
    retryTimbreMock.mockClear();
    togglePlayMock.mockClear();
    useStudioStore.setState({
      scoreMidi: {} as never,
      busy: false,
      streamingReady: false,
      isPlaying: false,
      pianoLoading: false,
      pianoReady: false,
      pianoError: '音色加载失败，请重试',
      retryTimbre: retryTimbreMock,
      togglePlay: togglePlayMock,
    });
  });

  it('shows spinner while pianoLoading is true and switches to enabled Retry button when load fails', async () => {
    const user = userEvent.setup();
    useStudioStore.setState({ pianoLoading: true, pianoReady: false });

    const { rerender } = render(
      <TooltipProvider>
        <PlayerBar title="Prelude in C" />
      </TooltipProvider>,
    );

    const playBtn = document.getElementById('playBtn') as HTMLButtonElement;
    expect(playBtn).toBeDisabled();
    expect(playBtn.querySelector('svg.spin')).toBeInTheDocument();

    useStudioStore.setState({ pianoLoading: false, pianoReady: false });
    rerender(
      <TooltipProvider>
        <PlayerBar title="Prelude in C" />
      </TooltipProvider>,
    );

    expect(playBtn).toBeEnabled();
    expect(playBtn).toHaveAttribute('data-retry', 'true');
    expect(playBtn.querySelector('svg.spin')).not.toBeInTheDocument();
    expect(playBtn.querySelector('svg.retry-icon')).toBeInTheDocument();

    await user.click(playBtn);
    expect(retryTimbreMock).toHaveBeenCalledTimes(1);
    expect(togglePlayMock).not.toHaveBeenCalled();

    useStudioStore.setState({ pianoLoading: false, pianoReady: true, pianoError: '' });
    rerender(
      <TooltipProvider>
        <PlayerBar title="Prelude in C" />
      </TooltipProvider>,
    );
    expect(playBtn).not.toHaveAttribute('data-retry');
    await user.click(playBtn);
    expect(togglePlayMock).toHaveBeenCalledTimes(1);
  });
});

describe('SoundFields recovery, preset metadata, progress bar, and hall rollback', () => {
  const retryTimbreMock = vi.fn().mockResolvedValue(undefined);
  const switchTimbreMock = vi.fn().mockResolvedValue(undefined);
  const retryHallIrMock = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    retryTimbreMock.mockClear();
    switchTimbreMock.mockClear();
    retryHallIrMock.mockClear();
    const abbeyUrl = PIANO_PRESETS.find((p) => p.id === DEFAULT_TIMBRE_ID)!.sf2Url!;
    getCachedAssetUrlsMock.mockResolvedValue(new Set([abbeyUrl]));

    useStudioStore.setState({
      activeTimbreId: DEFAULT_TIMBRE_ID,
      activeHallId: 'musikverein',
      pianoLoading: false,
      pianoReady: false,
      pianoProgress: null,
      pianoError: '音色加载失败，请重试',
      hallError: '',
      failedHallId: null,
      retryTimbre: retryTimbreMock,
      switchTimbre: switchTimbreMock,
      retryHallIr: retryHallIrMock,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('displays sizeLabel and cached tag, inline retry + lightweight fallback, and passes a11y', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SoundFields pianoStatus="音色加载失败，请重试" compact />,
    );

    await waitFor(() => {
      const trigger = document.getElementById('timbreSelect');
      expect(trigger?.textContent).toContain('8.8 MB');
      expect(trigger?.textContent).toContain('已缓存');
    });

    const retryBtn = screen.getByRole('button', { name: '重试' });
    await user.click(retryBtn);
    expect(retryTimbreMock).toHaveBeenCalledTimes(1);

    const previewBtn = screen.getByRole('button', { name: '使用轻量钢琴' });
    await user.click(previewBtn);
    expect(switchTimbreMock).toHaveBeenCalledWith(PREVIEW_TIMBRE_ID);

    await expectNoA11yViolations(container);
  });

  it('renders inline progress bar while pianoLoading and hall error notice with Retry', async () => {
    const user = userEvent.setup();
    useStudioStore.setState({
      pianoLoading: true,
      pianoReady: false,
      pianoProgress: { loaded: 4_400_000, total: 8_800_000 },
      hallError: '无法加载「法式沙龙」，已恢复先前声场',
      failedHallId: 'french_salon',
    });

    render(<SoundFields pianoStatus="加载 Abbey Steinway D · 4.4 / 8.8 MB" compact />);

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '50');

    expect(screen.getByText('无法加载「法式沙龙」，已恢复先前声场')).toBeInTheDocument();
    const hallRetryBtn = screen.getByRole('button', { name: '重试' });
    await user.click(hallRetryBtn);
    expect(retryHallIrMock).toHaveBeenCalledTimes(1);
  });

  it('shows inline Retry strip when timbre rolled back to working preset while pianoReady is true', async () => {
    const user = userEvent.setup();
    useStudioStore.setState({
      activeTimbreId: DEFAULT_TIMBRE_ID,
      lastWorkingTimbreId: DEFAULT_TIMBRE_ID,
      failedTimbreId: 'finalencore_g275',
      pianoLoading: false,
      pianoReady: true,
      pianoError: '无法加载「FinalEncore G275 大三角」，已回退到「Abbey 施坦威 D」',
    });

    render(
      <SoundFields
        pianoStatus="无法加载「FinalEncore G275 大三角」，已回退到「Abbey 施坦威 D」"
        compact
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('无法加载「FinalEncore G275 大三角」，已回退到「Abbey 施坦威 D」');
    const retryBtn = screen.getByRole('button', { name: '重试' });
    await user.click(retryBtn);
    expect(retryTimbreMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: '使用轻量钢琴' })).not.toBeInTheDocument();
  });
});
