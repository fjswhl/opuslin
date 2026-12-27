import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import IdentifyPanel from '@/components/IdentifyPanel';
import Listening from '@/components/records/ListeningPage';
import { loadLocale, setLocale } from '@/i18n';
import { useRecords } from '@/store/recordPlayer';

vi.mock('@/engine/scoreIdentify/client', () => ({
  ScoreIdentifySession: class MockSession {
    async start() {}
    async stop() {}
  },
}));

vi.mock('@/components/records/RecordSheet', () => ({
  default: ({ onSwitchStyle }: { onSwitchStyle: (scoreTime?: number) => void }) => (
    <button type="button" onClick={() => onSwitchStyle(35.4)}>
      Mock Switch Style
    </button>
  ),
}));

describe('IdentifyPanel paused-audio notice and bar-labeled handoffs', () => {
  beforeEach(async () => {
    localStorage.clear();
    await loadLocale('en');
    setLocale('en');
  });

  afterEach(() => {
    localStorage.clear();
    setLocale('zh-CN');
  });

  it('renders compact paused-audio notice, supports dismiss & return, and auto-hides on capture start', () => {
    const openScore = vi.fn();
    const onDismiss = vi.fn();
    const onReturn = vi.fn();

    render(
      <IdentifyPanel
        openScore={openScore}
        pausedAudio={{
          source: 'record',
          recordIndex: 5,
          title: 'Chopin · Etude Op. 25 No. 1',
          time: 35,
          href: '/listen/ks_chopin_etude_op25_no1',
        }}
        onDismissPausedAudio={onDismiss}
        onReturnToPausedAudio={onReturn}
      />,
    );

    expect(
      screen.getByText('Paused Chopin · Etude Op. 25 No. 1 at 00:35 for microphone capture'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Return to piece' }));
    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));
    expect(onDismiss).toHaveBeenCalledTimes(2);

    // Starting capture automatically dismisses the notice strip
    fireEvent.click(screen.getByRole('button', { name: 'Start listening' }));
    expect(onDismiss).toHaveBeenCalledTimes(3);
  });

  it('passes play: true and startAtMeasure from history card CTA', () => {
    localStorage.setItem(
      'opuslin_identify_history_v1',
      JSON.stringify([
        {
          id: 'ks_chopin_etude_op25_no1',
          titleZh: '练习曲「竖琴」',
          titleEn: 'Etude in A-flat major, Op. 25 No. 1',
          composer: 'Chopin',
          bars: 49,
          measureNumber: 24,
          confidence: 0.96,
          identifiedAt: Date.now(),
        },
      ]),
    );

    const openScore = vi.fn();
    render(<IdentifyPanel openScore={openScore} />);

    const playBtn = screen.getByRole('button', { name: 'Play from bar 24' });
    fireEvent.click(playBtn);

    expect(openScore).toHaveBeenCalledWith('ks_chopin_etude_op25_no1', {
      play: true,
      startAtMeasure: 24,
    });
  });
});

describe('ListeningPage Editor handoff contract', () => {
  beforeEach(async () => {
    await loadLocale('en');
    setLocale('en');
    useRecords.setState({ index: 5, playing: true });
  });

  afterEach(() => {
    useRecords.setState({ playing: false });
    setLocale('zh-CN');
  });

  it('passes active play state and score offset when switching styles from ListeningPage', () => {
    const openScore = vi.fn();
    render(<Listening openScore={openScore} returnTo="library" returnHref="/" />);

    fireEvent.click(screen.getByRole('button', { name: 'Styles' }));

    expect(openScore).toHaveBeenCalledWith(
      'ks_chopin_etude_op25_no1',
      expect.objectContaining({
        play: true,
        startAtScoreTime: expect.any(Number),
      }),
    );
  });
});
