import { Suspense } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetReleaseRecoveryForTest } from '@/lib/releaseRecovery';
import { lazyWithRecovery, routePage } from '@/routes';

describe('routePage stale-chunk recovery and retry', () => {
  beforeEach(() => {
    resetReleaseRecoveryForTest();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('does not permanently latch Unavailable when offline and recovers cleanly on retry', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    let attempts = 0;
    const Page = routePage(async () => {
      attempts++;
      if (attempts === 1) {
        throw new TypeError('Failed to fetch dynamically imported module: /assets/Browse-old.js');
      }
      return {
        default: function RecoveredBrowse() {
          return <h1>Recovered Browse</h1>;
        },
      };
    });

    render(
      <Suspense fallback={<p>Loading…</p>}>
        <Page />
      </Suspense>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('此页面暂时无法打开。');
    expect(Page.isLoaded()).toBe(false);

    const retryBtn = screen.getByRole('button', { name: '重试' });
    await userEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Recovered Browse' })).toBeInTheDocument();
    });
    expect(Page.isLoaded()).toBe(true);
    expect(attempts).toBe(2);
  });

  it('auto-reloads on stale chunk error while online without flashing Unavailable', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    const reloadSpy = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, pathname: '/browse', search: '', reload: reloadSpy },
    });

    try {
      const Page = routePage(async () => {
        throw new TypeError('Failed to fetch dynamically imported module: /assets/Browse-old.js');
      });

      render(
        <Suspense fallback={<p role="progressbar">Loading route…</p>}>
          <Page />
        </Suspense>,
      );

      await waitFor(() => {
        expect(reloadSpy).toHaveBeenCalledTimes(1);
      });
      // Suspense fallback stays visible instead of flashing Unavailable
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('lazyWithRecovery renders Unavailable with Retry and recovers on retry without latching', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    let attempts = 0;
    const Panel = lazyWithRecovery(async () => {
      attempts++;
      if (attempts === 1) {
        throw new TypeError(
          'Failed to fetch dynamically imported module: /assets/SheetMusicPanel-old.js',
        );
      }
      return {
        default: function RecoveredPanel({ label }: { label: string }) {
          return <h2>{label}</h2>;
        },
      };
    });

    render(
      <Suspense fallback={<p>Loading…</p>}>
        <Panel label="Recovered Sheet Panel" />
      </Suspense>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('此页面暂时无法打开。');

    const retryBtn = screen.getByRole('button', { name: '重试' });
    await userEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Recovered Sheet Panel' })).toBeInTheDocument();
    });
    expect(attempts).toBe(2);
  });
});
