import { render, waitFor } from '@testing-library/react';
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
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';

describe('Workspace default piano timbre', () => {
  beforeEach(() => {
    switchTimbreMock.mockClear();
    useScoreStore.setState({
      playOnReady: true,
      loading: true,
      selectedPresetId: 'chopin_op9_2',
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

  it('keeps Abbey Road Steinway D on cold editor entry even when playOnReady is true', async () => {
    render(<Workspace page="editor" shareId={null} publishableKey={null} />);

    await waitFor(() => {
      expect(switchTimbreMock).toHaveBeenCalledTimes(1);
    });
    expect(switchTimbreMock).toHaveBeenCalledWith(DEFAULT_TIMBRE_ID, false);
    expect(switchTimbreMock).not.toHaveBeenCalledWith(PREVIEW_TIMBRE_ID, expect.anything());
  });
});
