import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayerBar } from '@/components/TransportBar';
import { PlaybackKeyboard } from '@/components/music/PlaybackKeyboard';
import StandFollowSettings from '@/components/music/StandFollowSettings';
import { TooltipProvider } from '@/components/ui/tooltip';
import { pianoPlayer } from '@/engine/instances';
import { setLocale } from '@/i18n';
import { useStudioStore } from '@/store/useStudioStore';
import { expectNoA11yViolations } from '../helpers/a11y';

const MOCK_MIDI = new Midi();
const MOCK_NOTES = [
  { p: 48, s: 0, d: 2, v: 80 },
  { p: 72, s: 0, d: 2, v: 90 },
];

describe('Per-hand practice UI controls and keyboard visual sync', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    useStudioStore.setState({
      pieceId: 'bach_wtc1_prelude1',
      scoreMidi: MOCK_MIDI,
      pianoReady: true,
      pianoLoading: false,
      busy: false,
      isPlaying: false,
      isMultiInstrument: false,
      handPracticeMode: 'both',
      activeTrack: 'score',
      takes: [],
      activeTakeId: '',
    });
    pianoPlayer.setHandMode('both');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    useStudioStore.setState({
      pieceId: '',
      scoreMidi: null,
      isMultiInstrument: false,
      handPracticeMode: 'both',
    });
    pianoPlayer.setHandMode('both');
  });

  it('renders accessible LH / Both / RH toggle in PlayerBar with click and keyboard navigation', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TooltipProvider>
        <PlayerBar title="Prelude in C major" />
      </TooltipProvider>,
    );

    const group = screen.getByRole('group', { name: '分手练习' });
    const lhBtn = screen.getByRole('button', { name: '左手' });
    const bothBtn = screen.getByRole('button', { name: '双手' });
    const rhBtn = screen.getByRole('button', { name: '右手' });

    expect(group).toHaveAttribute('data-hand-mode', 'both');
    expect(bothBtn).toHaveAttribute('aria-pressed', 'true');
    expect(lhBtn).toHaveAttribute('aria-pressed', 'false');
    expect(rhBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(lhBtn);
    expect(useStudioStore.getState().handPracticeMode).toBe('lh');
    expect(lhBtn).toHaveAttribute('aria-pressed', 'true');
    expect(bothBtn).toHaveAttribute('aria-pressed', 'false');

    // Keyboard ArrowRight moves focus and selects next option (Both -> RH)
    lhBtn.focus();
    fireEvent.keyDown(lhBtn, { key: 'ArrowRight' });
    expect(useStudioStore.getState().handPracticeMode).toBe('both');
    expect(bothBtn).toHaveFocus();

    fireEvent.keyDown(bothBtn, { key: 'ArrowRight' });
    expect(useStudioStore.getState().handPracticeMode).toBe('rh');
    expect(rhBtn).toHaveFocus();

    await expectNoA11yViolations(container);
  });

  it('disables the PlayerBar hand toggle and explains why on multi-instrument scores', async () => {
    useStudioStore.setState({ isMultiInstrument: true, handPracticeMode: 'both' });

    const { container } = render(
      <TooltipProvider>
        <PlayerBar title="String Quartet" />
      </TooltipProvider>,
    );

    const group = screen.getByRole('group', { name: '分手练习' });
    expect(group).toHaveAttribute('data-disabled', 'true');
    expect(group).toHaveAttribute('title', '分手模式仅适用于钢琴独奏乐谱');

    for (const label of ['左手', '双手', '右手']) {
      expect(screen.getByRole('button', { name: label })).toBeDisabled();
    }

    await expectNoA11yViolations(container);
  });

  it('renders practice hand selector in StandFollowSettings and updates hand mode cleanly', async () => {
    const user = userEvent.setup();
    const onHandModeChange = vi.fn();

    const { baseElement } = render(
      <StandFollowSettings
        open={true}
        onOpenChange={vi.fn()}
        midiSupported={false}
        systemAudioSupported={false}
        followOn={true}
        followPhase="active"
        followSource="mic"
        handMode="both"
        followEst={null}
        onSourceChange={vi.fn()}
        onHandModeChange={onHandModeChange}
        onStartReanchor={vi.fn()}
      />,
    );

    const rhBtn = screen.getByRole('button', { name: '右手' });
    await user.click(rhBtn);
    expect(onHandModeChange).toHaveBeenCalledWith('rh');

    await expectNoA11yViolations(baseElement);
  });

  it('syncs PlaybackKeyboard data-hand-mode with store handPracticeMode', () => {
    const { container } = render(
      <PlaybackKeyboard midi={MOCK_MIDI} notes={MOCK_NOTES} clock={() => 0.5} playing={false} />,
    );

    const kb = container.querySelector('.playback-keyboard')!;
    expect(kb).toHaveAttribute('data-hand-mode', 'both');

    act(() => {
      useStudioStore.getState().setHandPracticeMode('lh');
    });
    expect(kb).toHaveAttribute('data-hand-mode', 'lh');

    act(() => {
      useStudioStore.getState().setHandPracticeMode('rh');
    });
    expect(kb).toHaveAttribute('data-hand-mode', 'rh');

    act(() => {
      useStudioStore.setState({ isMultiInstrument: true });
    });
    expect(kb).toHaveAttribute('data-hand-mode', 'both');
  });
});
