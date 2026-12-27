import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlaybackSpeedControl } from '@/components/PlaybackSpeedControl';
import { RecordBar } from '@/components/records/Listening';
import { DEFAULT_PLAYBACK_RATE, setSharedPlaybackRate } from '@/store/playbackRate';
import { mountAudio, useRecords } from '@/store/recordPlayer';
import { useStudioStore } from '@/store/useStudioStore';

afterEach(() => {
  setSharedPlaybackRate(DEFAULT_PLAYBACK_RATE);
  mountAudio(null);
});

describe('PlaybackSpeedControl component', () => {
  it('opens popover, applies presets and 5% slider steps, and resets to 1.0x in one click', async () => {
    const onRateChange = vi.fn();
    const { rerender } = render(
      <PlaybackSpeedControl rate={1.0} onRateChange={onRateChange} />,
    );

    const trigger = screen.getByRole('button', { name: /1\.0x/ });
    expect(trigger).toBeTruthy();
    expect(trigger.getAttribute('data-active')).toBeNull();

    fireEvent.click(trigger);
    await screen.findByRole('dialog');

    // Verify all 6 quick presets exist
    for (const label of ['0.5x', '0.75x', '0.85x', '1.0x', '1.25x', '1.5x']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: '0.75x' }));
    expect(onRateChange).toHaveBeenCalledWith(0.75);

    rerender(<PlaybackSpeedControl rate={0.75} onRateChange={onRateChange} />);
    expect(trigger.getAttribute('data-active')).toBe('true');

    // Adjust slider to 60% (0.6x)
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('min')).toBe('50');
    expect(slider.getAttribute('max')).toBe('150');
    expect(slider.getAttribute('step')).toBe('5');
    fireEvent.change(slider, { target: { value: '60' } });
    expect(onRateChange).toHaveBeenCalledWith(0.6);

    // One-click reset returns to 1.0x
    const resetBtn = screen.getByRole('button', { name: /恢复默认|Reset/ });
    expect((resetBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(resetBtn);
    expect(onRateChange).toHaveBeenCalledWith(1.0);
  });

  it('disables trigger and prevents opening when disabled is true', () => {
    const onRateChange = vi.fn();
    render(<PlaybackSpeedControl rate={1.0} onRateChange={onRateChange} disabled />);
    const trigger = screen.getByRole('button', { name: /1\.0x/ }) as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);
    fireEvent.click(trigger);
    expect(screen.queryByRole('slider')).toBeNull();
  });
});

describe('RecordBar speed control integration', () => {
  it('updates useRecords, useStudioStore, and mounted HTMLAudioElement from RecordBar', async () => {
    const fakeAudio = {
      paused: true,
      ended: false,
      readyState: 4,
      duration: 180,
      currentTime: 0,
      playbackRate: 1,
      defaultPlaybackRate: 1,
      preservesPitch: false,
      webkitPreservesPitch: false,
      dataset: {} as Record<string, string>,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      pause: vi.fn(),
      removeAttribute: vi.fn(),
    } as unknown as HTMLAudioElement & {
      preservesPitch: boolean;
      webkitPreservesPitch: boolean;
    };

    mountAudio(fakeAudio);
    render(<RecordBar expanded={false} returnHref="/" />);

    fireEvent.click(screen.getByRole('button', { name: /1\.0x/ }));
    fireEvent.click(await screen.findByRole('button', { name: '0.85x' }));

    expect(useRecords.getState().playbackRate).toBe(0.85);
    expect(useStudioStore.getState().playbackRate).toBe(0.85);
    expect(fakeAudio.playbackRate).toBe(0.85);
    expect(fakeAudio.defaultPlaybackRate).toBe(0.85);
    expect(fakeAudio.preservesPitch).toBe(true);
    expect(fakeAudio.webkitPreservesPitch).toBe(true);
  });
});
