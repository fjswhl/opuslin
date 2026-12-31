import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import IdentifyPanel from '@/components/IdentifyPanel';
import { setLocale } from '@/i18n';

vi.mock('@/lib/analytics', () => ({
  trackTranscription: vi.fn(),
}));

let capturedOnSnapshot: ((snap: unknown) => void) | null = null;

vi.mock('@/engine/scoreIdentify/client', () => ({
  ScoreIdentifySession: class {
    onSnapshot: (snap: unknown) => void;
    constructor(opts: { onSnapshot: (snap: unknown) => void }) {
      this.onSnapshot = opts.onSnapshot;
      capturedOnSnapshot = opts.onSnapshot;
    }
    async start() {
      return undefined;
    }
    async stop() {
      return undefined;
    }
  },
}));

describe('IdentifyPanel bar-aware Studio handoff', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setLocale('zh-CN');
  });

  it('displays target bar on history Studio button and invokes openInStudio with measureNumber', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'opuslin_identify_history_v1',
      JSON.stringify([
        {
          id: 'chopin_nocturne_9_2',
          titleZh: '降E大调夜曲 Op. 9 No. 2',
          titleEn: 'Nocturne Op. 9 No. 2',
          composer: 'Frédéric Chopin',
          bars: 34,
          measureNumber: 24,
          confidence: 0.96,
          identifiedAt: Date.now() - 120_000,
        },
        {
          id: 'debussy_clair_de_lune',
          titleZh: '月光',
          titleEn: 'Clair de Lune',
          composer: 'Claude Debussy',
          bars: 72,
          measureNumber: 1,
          confidence: 0.91,
          identifiedAt: Date.now() - 300_000,
        },
      ]),
    );

    const openScore = vi.fn();
    const openInStudio = vi.fn();
    render(<IdentifyPanel openScore={openScore} openInStudio={openInStudio} />);

    // Measure > 1 displays the bar number on the Studio action
    const bar24Btn = screen.getByRole('button', { name: '演奏室 · 第 24 小节' });
    await user.click(bar24Btn);
    expect(openInStudio).toHaveBeenCalledWith('chopin_nocturne_9_2', 24);
    expect(openScore).not.toHaveBeenCalled();

    // Measure === 1 omits the bar suffix
    const bar1Btn = screen.getByRole('button', { name: '演奏室' });
    await user.click(bar1Btn);
    expect(openInStudio).toHaveBeenCalledWith('debussy_clair_de_lune', 1);
  });

  it('displays target bar on primary match Studio CTA and invokes openInStudio with detected measureNumber', async () => {
    const user = userEvent.setup();
    capturedOnSnapshot = null;

    const openScore = vi.fn();
    const openInStudio = vi.fn();
    render(<IdentifyPanel openScore={openScore} openInStudio={openInStudio} />);

    // Start listening to receive the mocked primary match snapshot
    await user.click(screen.getByRole('button', { name: '点击开始听音' }));
    expect(capturedOnSnapshot).not.toBeNull();

    const { act } = await import('@testing-library/react');
    act(() => {
      capturedOnSnapshot!({
        phase: 'listening',
        activeSec: 6.2,
        detectedNotes: 28,
        catalogCount: 3118,
        level: 0.4,
        listeningActive: true,
        locked: true,
        switching: false,
        activePitches: [63, 67, 70],
        candidates: [
          {
            id: 'chopin_nocturne_9_2',
            titleZh: '降E大调夜曲 Op. 9 No. 2',
            titleEn: 'Nocturne Op. 9 No. 2',
            composer: 'Frédéric Chopin',
            bars: 34,
            measureNumber: 24,
            confidence: 0.95,
          },
        ],
      });
    });

    const primaryStudioBtn = await screen.findByRole('button', {
      name: /在演奏室试听 · 第 24 小节/,
    });
    await user.click(primaryStudioBtn);

    expect(openInStudio).toHaveBeenCalledWith('chopin_nocturne_9_2', 24);
    expect(openScore).not.toHaveBeenCalled();
  });
});
