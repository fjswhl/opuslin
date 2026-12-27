import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Midi } from '@tonejs/midi';
import { PlayerBar } from '@/components/TransportBar';
import Stand from '@/components/music/Stand';
import type { Book } from '@/components/music/standBook';
import { TooltipProvider } from '@/components/ui/tooltip';
import { pianoPlayer } from '@/engine/instances';
import { useStudioStore } from '@/store/useStudioStore';

const openBookMock = vi.fn();
vi.mock('@/components/music/standBook', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/standBook')>();
  return {
    ...actual,
    openBook: (...args: unknown[]) => openBookMock(...args),
  };
});

function createStandBook(): Book {
  const midi = new Midi();
  midi.header.setTempo(120);
  midi.header.timeSignatures = [{ ticks: 0, timeSignature: [3, 4], measures: 0 }];
  midi.header.update();
  midi.addTrack().addNote({ midi: 60, time: 0, duration: 3.0 });

  const row = { page: 0, moment: 0, end: 1, left: 0, right: 100, top: 0, bottom: 20 };
  const measure = { moment: 0, end: 1, number: 1, left: 0, right: 100, row: 0 };
  return {
    score: {
      rows: [row],
      measures: [measure],
      repeats: '',
      pages: [{ box: [0, 0, 100, 40] }],
    },
    rows: [{ row, index: 0, measures: [measure], ratio: 0.2 }],
    pages: ['<svg></svg>'],
    anchor: 1,
    times: new Map([[measure, {
      bar: measure,
      start: 0,
      end: 1.5,
      scoreStart: 0,
      scoreEnd: 1.5,
      cues: [],
      pass: 0,
      nextRowIndex: -1,
    }]]),
    title: 'Waltz in A minor',
    credit: 'F. Chopin',
    play: vi.fn(),
    midi,
    pausedBar: undefined,
    ornaments: [],
    rawAnnotations: [],
    composer: 'Chopin',
    notes: [],
  };
}

const MOCK_MIDI = new Midi();

function renderBar() {
  return render(
    <TooltipProvider>
      <PlayerBar title="Prelude in C major" />
    </TooltipProvider>,
  );
}

describe('PlayerBar metronome and count-in controls', () => {
  let setMetroSpy: ReturnType<typeof vi.spyOn>;
  let cancelCountInSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    setMetroSpy = vi.spyOn(pianoPlayer, 'setMetronomeSettings').mockImplementation(() => {});
    cancelCountInSpy = vi.spyOn(pianoPlayer, 'cancelCountIn').mockImplementation(() => {});
    useStudioStore.setState({
      pieceId: 'bach_wtc1_prelude1',
      scoreMidi: MOCK_MIDI,
      pianoReady: true,
      pianoLoading: false,
      busy: false,
      streamingReady: false,
      isPlaying: false,
      countingIn: false,
      countInBeat: null,
      metronomeEnabled: false,
      metronomeMode: 'beat',
      metronomeVolume: 0.7,
      countInBars: 0,
      activeTrack: 'score',
      takes: [],
      activeTakeId: '',
    });
  });

  afterEach(() => {
    setMetroSpy.mockRestore();
    cancelCountInSpy.mockRestore();
  });

  it('toggles metronome state with aria-pressed and opens/closes settings popover via click and Escape', () => {
    renderBar();

    const toggleBtn = document.querySelector<HTMLButtonElement>('#metronomeBtn')!;
    const settingsBtn = document.querySelector<HTMLButtonElement>('#metronomeSettingsBtn')!;
    expect(toggleBtn).not.toBeNull();
    expect(settingsBtn).not.toBeNull();
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(toggleBtn);
    expect(useStudioStore.getState().metronomeEnabled).toBe(true);
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('true');
    expect(setMetroSpy).toHaveBeenCalledWith({ enabled: true });

    // Open popover and configure downbeat-only + 2-bar count-in + volume
    fireEvent.click(settingsBtn);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const downbeatBtn = screen.getByRole('button', { name: '仅重拍' });
    fireEvent.click(downbeatBtn);
    expect(useStudioStore.getState().metronomeMode).toBe('downbeat');
    expect(downbeatBtn.getAttribute('aria-pressed')).toBe('true');

    const twoBarsBtn = screen.getByRole('button', { name: '2 小节' });
    fireEvent.click(twoBarsBtn);
    expect(useStudioStore.getState().countInBars).toBe(2);
    expect(twoBarsBtn.getAttribute('aria-pressed')).toBe('true');
    expect(settingsBtn.dataset.countin).toBe('2');

    // Escape closes the popover
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders count-in pulse pill during count-in and cancels when cancel button is clicked', () => {
    useStudioStore.setState({
      isPlaying: true,
      countingIn: true,
      countInBeat: { beatInBar: 1, beatsPerBar: 4, index: 2, total: 4 },
    });

    renderBar();

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('2/4');

    const cancelBtn = screen.getByRole('button', { name: '取消预备拍' });
    fireEvent.click(cancelBtn);
    expect(cancelCountInSpy).toHaveBeenCalled();
    expect(useStudioStore.getState().countingIn).toBe(false);
    expect(useStudioStore.getState().isPlaying).toBe(false);
  });
});

describe('Music Stand metronome and count-in footer controls', () => {
  beforeEach(() => {
    localStorage.clear();
    openBookMock.mockResolvedValue(createStandBook());
    useStudioStore.setState({
      pianoReady: true,
      metronomeEnabled: false,
      metronomeMode: 'beat',
      metronomeVolume: 0.7,
      countInBars: 0,
    });
  });

  it('exposes metronome & count-in button in Stand footer and updates shared store preferences', async () => {
    const { container } = render(
      <Stand
        request={{ mode: 'track', id: 'chopin_waltz' }}
        direct={false}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('.stand-page')).not.toBeNull();
    });

    const metroBtn = container.querySelector<HTMLButtonElement>('.stand-metronome')!;
    expect(metroBtn).not.toBeNull();
    expect(metroBtn.getAttribute('aria-pressed')).toBe('false');
    expect(metroBtn.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(metroBtn);
    expect(metroBtn.getAttribute('aria-expanded')).toBe('true');
    const dialog = screen.getByRole('dialog', { name: '节拍器设置' });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '开启节拍器' }));
    expect(useStudioStore.getState().metronomeEnabled).toBe(true);
    expect(metroBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: '1 小节' }));
    expect(useStudioStore.getState().countInBars).toBe(1);
    expect(metroBtn.dataset.countin).toBe('1');

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '节拍器设置' })).toBeNull();
  });
});
