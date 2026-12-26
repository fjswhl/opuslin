import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const renderCounts = vi.hoisted(() => ({
  ScoreSidebar: 0,
}));

vi.mock('@/components/ScoreSidebar', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/ScoreSidebar')>();
  return {
    ...actual,
    ScoreSidebar: (props: Parameters<typeof actual.ScoreSidebar>[0]) => {
      renderCounts.ScoreSidebar++;
      return actual.ScoreSidebar(props);
    },
  };
});

import { ScoreSidebar } from '@/components/ScoreSidebar';
import { useScoreStore } from '@/store/useScoreStore';

describe('ScoreSidebar store selector isolation', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    renderCounts.ScoreSidebar = 0;
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ albums: [], works: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    useScoreStore.setState({
      loading: false,
      error: '',
      importedScore: null,
      originalFile: null,
      lyCode: '',
      selectedPresetId: 'short_etude',
      selectedPreset: null,
      playbackMode: 'sequential',
      pipelineBusy: false,
      playOnReady: false,
      stageView: 'score',
      albumPlayback: undefined,
    });
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('does not re-render ScoreSidebar when playbackMode, pipelineBusy, playOnReady, or stageView update', async () => {
    render(<ScoreSidebar publishableKey={null} />);

    // Let initial async mount effects settle
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    renderCounts.ScoreSidebar = 0;

    act(() => {
      useScoreStore.setState({ playbackMode: 'shuffle' });
      useScoreStore.setState({ playbackMode: 'repeat-one' });
      useScoreStore.setState({ pipelineBusy: true });
      useScoreStore.setState({ pipelineBusy: false });
      useScoreStore.setState({ playOnReady: true });
      useScoreStore.setState({ playOnReady: false });
      useScoreStore.setState({ stageView: 'waterfall' });
      useScoreStore.setState({ stageView: 'grand' });
    });

    expect(renderCounts.ScoreSidebar).toBe(0);
  });
});
