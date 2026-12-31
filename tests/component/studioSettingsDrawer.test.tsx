import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import StudioSettingsDrawer from '@/components/music/StudioSettingsDrawer';
import { AppAvailability } from '@/components/AppAvailability';
import { useStudioStore } from '@/store/useStudioStore';

describe('StudioSettingsDrawer', () => {
  const originalState = useStudioStore.getState();

  beforeEach(() => {
    useStudioStore.setState({
      pianoStatus: '已就绪',
      pianoReady: true,
      pianoLoading: false,
      scoreMidi: new Midi(),
      exportingWav: false,
      busy: false,
      isPlaying: true,
    });
  });

  afterEach(() => {
    useStudioStore.setState({
      pianoStatus: originalState.pianoStatus,
      pianoReady: originalState.pianoReady,
      pianoLoading: originalState.pianoLoading,
      scoreMidi: originalState.scoreMidi,
      exportingWav: originalState.exportingWav,
      busy: originalState.busy,
      isPlaying: originalState.isPlaying,
    });
  });

  it('renders sound, model, export controls, and full studio link without pausing playback', () => {
    const onClose = vi.fn();
    const onSelectModel = vi.fn();

    render(
      <StudioSettingsDrawer
        onClose={onClose}
        sourceMode="rubato"
        onSelectModel={onSelectModel}
        canExport
      />,
    );

    expect(screen.getByTestId('studio-settings-drawer')).toBeInTheDocument();
    expect(screen.getByLabelText(/演奏模型|Performance model/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /导出 WAV|Export WAV/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /下载 MIDI|Download MIDI/ })).toBeEnabled();

    const studioLink = screen.getByRole('link', { name: /打开完整演奏室|Open full studio/ });
    expect(studioLink).toHaveAttribute('href', '/studio');
    // Playback remains active when drawer mounts.
    expect(useStudioStore.getState().isPlaying).toBe(true);
  });

  it('closes on Escape key and close button click', () => {
    const onClose = vi.fn();

    render(
      <StudioSettingsDrawer
        onClose={onClose}
        sourceMode="rubato"
        onSelectModel={vi.fn()}
      />,
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /关闭演奏室设置|Close studio settings/ }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('AppAvailability offline badge routing', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('routes offline badge to /editor/<id> when a recent piece exists, never /studio', () => {
    localStorage.setItem('pianora.lastPiece', JSON.stringify({ id: 'chopin_op9_2', title: 'Nocturne' }));
    render(<AppAvailability online={false} />);

    const offlineLink = screen.getByRole('link');
    expect(offlineLink).toHaveAttribute('href', '/editor/chopin_op9_2');
    expect(offlineLink.getAttribute('href')).not.toContain('/studio');
  });

  it('falls back to /records when offline with no cached piece', () => {
    render(<AppAvailability online={false} />);

    const offlineLink = screen.getByRole('link');
    expect(offlineLink).toHaveAttribute('href', '/records');
  });
});
