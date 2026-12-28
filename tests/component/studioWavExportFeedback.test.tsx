import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import enDict from 'virtual:i18n-locale/en';
import { StudioPanel } from '@/components/StudioPanel';
import { SoundPanel } from '@/components/TransportBar';
import { pianoPlayer } from '@/engine/instances';
import { setLocale } from '@/i18n';
import { registerLocale } from '@/i18n/catalog';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';
import { expectNoA11yViolations } from '../helpers/a11y';

registerLocale('en', enDict);

vi.mock('@/components/GuestAllowance', () => ({
  useGuestAllowance: () => ({
    allow: () => true,
    hint: null,
    gate: null,
  }),
}));

vi.mock('@/components/FollowScorePanel', () => ({
  FollowScorePanel: () => <div data-testid="follow-score" />,
}));

vi.mock('@/components/HarmonyAnalysis', () => ({
  HarmonyReadout: () => null,
  useHarmony: () => null,
}));

vi.mock('@/components/music/PlaybackKeyboard', () => ({
  PlaybackKeyboard: () => null,
}));

vi.mock('@/components/repertoire/albumLookup', () => ({
  useScoreArtwork: () => undefined,
}));

function makeTestMidi(): Midi {
  const midi = new Midi();
  const track = midi.addTrack();
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.8 });
  return midi;
}

describe('Studio WAV export topbar spinner, status banner, and inline SoundPanel feedback', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    setLocale('zh-CN');
    URL.createObjectURL = vi.fn(() => 'blob:test-wav');
    URL.revokeObjectURL = vi.fn();
    useScoreStore.setState({
      importedScore: null,
      lyCode: '',
    });
    useStudioStore.setState({
      pieceId: undefined,
      returnOrigin: null,
      performanceTitle: 'Nocturne in E-flat',
      takes: [],
      activeTakeId: '',
      scoreMidi: makeTestMidi(),
      scoreNotes: [{ p: 60, s: 0, d: 0.5, v: 80 }],
      scoreDuration: 1,
      totalBars: 1,
      activeTrack: 'score',
      busy: false,
      exportingWav: false,
      progressMsg: '',
      progressPct: 0,
      errorMsg: '',
      isPlaying: false,
      pianoReady: true,
      pianoStatus: '已就绪',
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    setLocale('zh-CN');
    useStudioStore.setState({
      pieceId: undefined,
      returnOrigin: null,
      scoreMidi: null,
      scoreNotes: [],
      scoreDuration: 0,
      busy: false,
      exportingWav: false,
      progressMsg: '',
      progressPct: 0,
      errorMsg: '',
    });
  });

  it('closes export popover, shows topbar spinner with aria-busy and role="status" banner while exporting, and clears on resolve', async () => {
    const user = userEvent.setup();
    let resolveRender!: (blob: Blob) => void;
    const renderSpy = vi.spyOn(pianoPlayer, 'renderOfflineWav').mockImplementation(
      () =>
        new Promise<Blob>((resolve) => {
          resolveRender = resolve;
        }),
    );
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const { container } = render(<StudioPanel publishableKey={null} />);

    // Open the topbar Export popover
    const exportTrigger = screen.getByRole('button', { name: '导出' });
    expect(exportTrigger).not.toBeDisabled();
    expect(exportTrigger).not.toHaveAttribute('aria-busy');
    await user.click(exportTrigger);

    // Click Export WAV inside the popover
    const wavMenuBtn = document.querySelector<HTMLButtonElement>('#exportWavBtn');
    expect(wavMenuBtn).not.toBeNull();
    await user.click(wavMenuBtn!);

    // Popover closes, topbar button switches to disabled + aria-busy="true" + Loader2 + rendering label
    await waitFor(() => {
      expect(document.querySelector('#exportWavBtn')).toBeNull();
    });
    const busyTrigger = screen.getByRole('button', { name: '渲染中…' });
    expect(busyTrigger).toBeDisabled();
    expect(busyTrigger).toHaveAttribute('aria-busy', 'true');
    expect(busyTrigger.querySelector('svg.animate-spin')).not.toBeNull();

    // Visible role="status" banner appears above the workspace
    const banner = screen
      .getByText('正在渲染 WAV 音频，部分操作暂不可用…')
      .closest('[role="status"]');
    expect(banner).not.toBeNull();
    expect(banner).toHaveClass('studio-busy-banner');
    expect(banner?.querySelector('svg.animate-spin')).not.toBeNull();

    // Verify English localization as well
    act(() => setLocale('en'));
    expect(screen.getByRole('button', { name: 'Rendering…' })).toHaveAttribute('aria-busy', 'true');
    expect(
      screen
        .getByText('Rendering WAV audio… Controls are paused until export finishes.')
        .closest('[role="status"]'),
    ).not.toBeNull();

    await expectNoA11yViolations(container);

    // Resolve offline WAV render
    await act(async () => {
      resolveRender(new Blob(['RIFF'], { type: 'audio/wav' }));
      await Promise.resolve();
    });

    await waitFor(() => {
      const idleTrigger = screen.getByRole('button', { name: 'Export' });
      expect(idleTrigger).not.toBeDisabled();
      expect(idleTrigger).not.toHaveAttribute('aria-busy');
      expect(idleTrigger.querySelector('svg.animate-spin')).toBeNull();
    });
    expect(
      screen.queryByText('Rendering WAV audio… Controls are paused until export finishes.'),
    ).toBeNull();
    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('clears busy state and displays the destructive error alert when exportWav rejects', async () => {
    const user = userEvent.setup();
    let rejectRender!: (err: Error) => void;
    vi.spyOn(pianoPlayer, 'renderOfflineWav').mockImplementation(
      () =>
        new Promise<Blob>((_resolve, reject) => {
          rejectRender = reject;
        }),
    );

    render(<StudioPanel publishableKey={null} />);

    await user.click(screen.getByRole('button', { name: '导出' }));
    const wavMenuBtn = document.querySelector<HTMLButtonElement>('#exportWavBtn');
    expect(wavMenuBtn).not.toBeNull();
    await user.click(wavMenuBtn!);

    expect(screen.getByRole('button', { name: '渲染中…' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('正在渲染 WAV 音频，部分操作暂不可用…')).toBeInTheDocument();

    await act(async () => {
      rejectRender(new Error('offline context crashed'));
      await Promise.resolve();
    });

    await waitFor(() => {
      const idleTrigger = screen.getByRole('button', { name: '导出' });
      expect(idleTrigger).not.toBeDisabled();
      expect(idleTrigger).not.toHaveAttribute('aria-busy');
    });
    expect(screen.queryByText('正在渲染 WAV 音频，部分操作暂不可用…')).toBeNull();
    const alert = screen
      .getByText('WAV 导出失败: offline context crashed')
      .closest('[role="alert"]');
    expect(alert).not.toBeNull();
  });

  it('renders generation progress banner without conflict when busy is true', () => {
    useStudioStore.setState({
      busy: true,
      exportingWav: true,
      progressMsg: '正在生成演奏…',
      progressPct: 45,
    });

    render(<StudioPanel publishableKey={null} />);

    expect(screen.getByText('正在生成演奏…')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '生成演奏进度' })).toBeInTheDocument();
    expect(screen.queryByText('正在渲染 WAV 音频，部分操作暂不可用…')).toBeNull();
  });

  it('updates inline #exportWavBtn in SoundPanel with spinning Loader2 and aria-busy while exportingWav is true', async () => {
    const { container, rerender } = render(<SoundPanel pianoStatus="已就绪" showExport />);

    const idleBtn = container.querySelector<HTMLButtonElement>('#exportWavBtn');
    expect(idleBtn).not.toBeNull();
    expect(idleBtn).not.toBeDisabled();
    expect(idleBtn).not.toHaveAttribute('aria-busy');
    expect(idleBtn?.querySelector('svg.animate-spin')).toBeNull();
    expect(idleBtn).toHaveTextContent('导出 WAV');

    act(() => {
      useStudioStore.setState({ exportingWav: true });
    });
    rerender(<SoundPanel pianoStatus="已就绪" showExport />);

    const busyBtn = container.querySelector<HTMLButtonElement>('#exportWavBtn');
    expect(busyBtn).not.toBeNull();
    expect(busyBtn).toBeDisabled();
    expect(busyBtn).toHaveAttribute('aria-busy', 'true');
    expect(busyBtn?.querySelector('svg.animate-spin')).not.toBeNull();
    expect(busyBtn).toHaveTextContent('渲染中…');

    await expectNoA11yViolations(container);

    act(() => {
      useStudioStore.setState({ exportingWav: false });
    });
    rerender(<SoundPanel pianoStatus="已就绪" showExport />);

    expect(busyBtn).not.toBeDisabled();
    expect(busyBtn).not.toHaveAttribute('aria-busy');
    expect(busyBtn?.querySelector('svg.animate-spin')).toBeNull();
    expect(busyBtn).toHaveTextContent('导出 WAV');
  });
});
