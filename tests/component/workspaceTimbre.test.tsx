import { render, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TIMBRE_ID, PREVIEW_TIMBRE_ID } from '@/engine/pianoAudio';

const switchTimbreMock = vi.fn().mockResolvedValue(undefined);

vi.mock('@/components/ScoreSidebar', () => ({
  ScoreSidebar: () => <div data-testid="score-sidebar-stub" />,
}));
vi.mock('@/components/RecentGenerations', () => ({
  RecentGenerations: () => null,
}));
vi.mock('@/components/TransportBar', () => ({
  StudioBar: () => null,
}));

import Workspace from '@/components/Workspace';
import { useAlbumTracks } from '@/components/music/useAlbumTracks';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';

describe('Workspace default piano timbre', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    switchTimbreMock.mockClear();
    useScoreStore.setState({
      playOnReady: true,
      loading: true,
      selectedPresetId: 'chopin_op9_1',
      lyCode: '',
      importedScore: null,
      selectedPreset: null,
    });
    useStudioStore.setState({
      activeTimbreId: DEFAULT_TIMBRE_ID,
      pianoLoading: false,
      pianoReady: false,
      switchTimbre: switchTimbreMock,
    });
  });

  it('keeps Abbey Road Steinway D on cold editor entry for non-cached scores even when playOnReady is true', async () => {
    render(<Workspace page="editor" shareId={null} publishableKey={null} />);

    await waitFor(() => {
      expect(switchTimbreMock).toHaveBeenCalledTimes(1);
    });
    expect(switchTimbreMock).toHaveBeenCalledWith(DEFAULT_TIMBRE_ID, false);
    expect(switchTimbreMock).not.toHaveBeenCalledWith(PREVIEW_TIMBRE_ID, expect.anything());
  });

  it('skips eager SoundFont download on cold editor entry when pre-generated audio cache applies', async () => {
    useScoreStore.setState({ selectedPresetId: 'chopin_op9_2' });
    render(<Workspace page="editor" shareId={null} publishableKey={null} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(switchTimbreMock).not.toHaveBeenCalled();
  });

  it('memoizes useAlbumTracks queue across re-renders to avoid render loops', () => {
    useScoreStore.setState({
      albumPlayback: {
        playlistTitle: '精选演奏',
        playlistHref: '/picks',
        tracks: [
          { id: 'chopin_op9_2', title: '降 E 大调夜曲' },
          { id: 'clair_de_lune', title: '月光' },
        ],
        ids: ['chopin_op9_2', 'clair_de_lune'],
        continuous: true,
      },
    });
    const { result, rerender } = renderHook(
      ({ ready, busy }) => useAlbumTracks('chopin_op9_2', ready, busy),
      { initialProps: { ready: true, busy: false } },
    );
    const firstQueue = result.current?.queue;
    expect(firstQueue).toBeDefined();
    expect(firstQueue?.ids).toEqual(['chopin_op9_2', 'clair_de_lune']);
    rerender({ ready: true, busy: false });
    expect(result.current?.queue).toBe(firstQueue);
  });
});
