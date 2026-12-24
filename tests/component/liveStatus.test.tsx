import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveStatus } from '@/components/ui/live-status';
import { expectNoA11yViolations } from '../helpers/a11y';

describe('LiveStatus UI primitive', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a persistently mounted polite status region with atomic semantics by default', async () => {
    const { container, rerender } = render(<LiveStatus />);

    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('data-slot', 'live-status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'true');
    expect(region).toHaveTextContent('');

    rerender(<LiveStatus>3 playlists found</LiveStatus>);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('3 playlists found');

    rerender(<LiveStatus>{''}</LiveStatus>);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('');

    await expectNoA11yViolations(container);
  });

  it('supports assertive politeness, aria-atomic="false", srOnly, and custom element tags', async () => {
    const { container } = render(
      <LiveStatus as="p" politeness="assertive" atomic={false} srOnly message="Playback failed" />,
    );

    const alert = screen.getByRole('alert');
    expect(alert.tagName).toBe('P');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'false');
    expect(alert.className).toContain('sr-only');
    expect(alert).toHaveTextContent('Playback failed');

    await expectNoA11yViolations(container);
  });

  it('throttles updates by milestone key while clearing immediately when empty', () => {
    const { rerender } = render(
      <LiveStatus milestone="busy-0">Generating performance… 0%</LiveStatus>,
    );

    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Generating performance… 0%');

    // Intermediate ticks within the same milestone do not update the live region
    rerender(<LiveStatus milestone="busy-0">Generating performance… 12%</LiveStatus>);
    expect(region).toHaveTextContent('Generating performance… 0%');

    rerender(<LiveStatus milestone="busy-0">Generating performance… 24%</LiveStatus>);
    expect(region).toHaveTextContent('Generating performance… 0%');

    // Crossing into the next milestone updates the announcement
    rerender(<LiveStatus milestone="busy-25">Generating performance… 25%</LiveStatus>);
    expect(region).toHaveTextContent('Generating performance… 25%');

    // Clearing to empty resets the live region immediately
    rerender(<LiveStatus milestone="busy-25">{''}</LiveStatus>);
    expect(region).toHaveTextContent('');
  });

  it('throttles rapid updates by throttleMs interval with leading and trailing delivery', () => {
    vi.useFakeTimers();

    const { rerender } = render(<LiveStatus throttleMs={500} message="" />);
    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('');

    // Leading update emits immediately
    rerender(<LiveStatus throttleMs={500} message="Step 1" />);
    expect(region).toHaveTextContent('Step 1');

    // Rapid intermediate updates within 500ms are coalesced
    act(() => {
      vi.advanceTimersByTime(100);
    });
    rerender(<LiveStatus throttleMs={500} message="Step 2" />);
    expect(region).toHaveTextContent('Step 1');

    act(() => {
      vi.advanceTimersByTime(150);
    });
    rerender(<LiveStatus throttleMs={500} message="Step 3" />);
    expect(region).toHaveTextContent('Step 1');

    // Trailing update flushes once the interval elapses
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(region).toHaveTextContent('Step 3');

    // Clearing cancels any pending trailing timer and clears immediately
    rerender(<LiveStatus throttleMs={500} message="Step 4" />);
    rerender(<LiveStatus throttleMs={500} message="" />);
    expect(region).toHaveTextContent('');
  });
});
