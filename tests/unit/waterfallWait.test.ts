import { describe, expect, it } from 'vitest';
import type { RollBar } from '@/components/pianoRollScene';
import {
  buildWaitGroups,
  CHORD_WINDOW_SEC,
  formatWaitingPitches,
  WaterfallWaitController,
} from '@/engine/waterfallWait';

function bar(p: number, s: number, hand: 'left' | 'right', d = 0.4, v = 90): RollBar {
  return {
    n: { p, s, d, v },
    start: s * 2,
    end: (s + d) * 2,
    hold: d,
    latest: s + d,
    hand,
  };
}

describe('WaterfallWaitController', () => {
  it('groups simultaneous onsets within the 35 ms chord window and formats waiting pitch labels', () => {
    const bars: RollBar[] = [
      bar(48, 0.5, 'left'),
      bar(60, 0.515, 'right'),
      bar(64, 0.532, 'right'), // within 35 ms of 0.500 -> same chord
      bar(67, 0.54, 'right'),  // 40 ms after 0.500 -> next onset group
    ];

    const groups = buildWaitGroups(bars, 'both');
    expect(CHORD_WINDOW_SEC).toBe(0.035);
    expect(groups).toHaveLength(2);
    expect(groups[0].time).toBe(0.5);
    expect([...groups[0].pitches].sort((a, b) => a - b)).toEqual([48, 60, 64]);
    expect(groups[0].hands.get(48)).toBe('left');
    expect(groups[0].hands.get(64)).toBe('right');
    expect(groups[1].time).toBe(0.54);
    expect([...groups[1].pitches]).toEqual([67]);

    expect(formatWaitingPitches([67, 60, 64])).toBe('C4 · E4 · G4');
  });

  it('pauses on a chord, tracks wrong keys without advancing, and resumes once all target pitches are struck', () => {
    const ctrl = new WaterfallWaitController();
    ctrl.setBars(
      [
        bar(60, 1.0, 'right'),
        bar(64, 1.02, 'right'),
        bar(67, 2.0, 'right'),
      ],
      0,
    );

    // Before first onset
    expect(ctrl.evaluatePlayback(0.5)).toBeNull();
    expect(ctrl.isWaiting).toBe(false);

    // Reaches first chord at t=1.0
    const gate = ctrl.evaluatePlayback(1.0);
    expect(gate).not.toBeNull();
    expect(ctrl.isWaiting).toBe(true);
    expect(ctrl.getWaitingLabel()).toBe('C4 · E4');

    // Wrong key (61 = C#4) highlights as wrong and does NOT advance playback
    const wrongRes = ctrl.handleMidiNote({ timeSec: 1.1, pitch: 61, velocity: 85, isNoteOn: true });
    expect(wrongRes.resumedAt).toBeUndefined();
    expect(wrongRes.dirty).toBe(true);
    expect(ctrl.isWaiting).toBe(true);
    expect(ctrl.getLiveOverlay(100).wrongPressed?.has(61)).toBe(true);

    // Release wrong key
    ctrl.handleMidiNote({ timeSec: 1.2, pitch: 61, velocity: 0, isNoteOn: false });
    expect(ctrl.getLiveOverlay(120).wrongPressed).toBeUndefined();

    // First target pitch (60 = C4) matches; still waiting for E4
    const firstHit = ctrl.handleMidiNote({ timeSec: 1.3, pitch: 60, velocity: 96, isNoteOn: true });
    expect(firstHit.resumedAt).toBeUndefined();
    expect(ctrl.isWaiting).toBe(true);
    expect(ctrl.getWaitingLabel()).toBe('E4');

    // Second target pitch (64 = E4) completes the chord -> resumes at 1.0
    const secondHit = ctrl.handleMidiNote({ timeSec: 1.4, pitch: 64, velocity: 100, isNoteOn: true });
    expect(secondHit.resumedAt).toBe(1.0);
    expect(ctrl.isWaiting).toBe(false);
    expect(ctrl.getWaitingLabel()).toBe('');

    // Does not re-trigger on 1.0; next gate is at 2.0 (G4)
    expect(ctrl.evaluatePlayback(1.5)).toBeNull();
    const secondGate = ctrl.evaluatePlayback(2.0);
    expect(secondGate?.time).toBe(2.0);
    expect(ctrl.getWaitingLabel()).toBe('G4');
  });

  it('filters onset groups by hand (both, right, left)', () => {
    const ctrl = new WaterfallWaitController();
    const bars = [
      bar(48, 0.5, 'left'),
      bar(67, 1.0, 'right'),
      bar(52, 1.5, 'left'),
      bar(72, 2.0, 'right'),
    ];
    ctrl.setBars(bars, 0);
    expect(ctrl.groupCount).toBe(4);

    ctrl.setHandFilter('right', 0);
    expect(ctrl.groupCount).toBe(2);
    expect(ctrl.evaluatePlayback(0.5)).toBeNull(); // left hand skipped
    expect(ctrl.evaluatePlayback(1.0)?.time).toBe(1.0);
    expect(ctrl.getWaitingLabel()).toBe('G4');

    ctrl.setHandFilter('left', 0);
    expect(ctrl.groupCount).toBe(2);
    expect(ctrl.evaluatePlayback(0.5)?.time).toBe(0.5);
    expect(ctrl.getWaitingLabel()).toBe('C3');
  });

  it('resets pending target to the next onset at or after a seek timestamp', () => {
    const ctrl = new WaterfallWaitController();
    ctrl.setBars(
      [
        bar(60, 1.0, 'right'),
        bar(64, 2.0, 'right'),
        bar(67, 3.0, 'right'),
      ],
      0,
    );

    ctrl.evaluatePlayback(1.0);
    expect(ctrl.isWaiting).toBe(true);

    // Seek forward past 2.0 -> next target should be 3.0 (G4)
    ctrl.seek(2.5);
    expect(ctrl.isWaiting).toBe(false);
    expect(ctrl.nextGroup?.time).toBe(3.0);
    expect(ctrl.evaluatePlayback(2.8)).toBeNull();
    expect(ctrl.evaluatePlayback(3.0)?.time).toBe(3.0);

    // Seek backward to 1.0 -> next target resets to 1.0 (C4)
    ctrl.seek(1.0);
    expect(ctrl.isWaiting).toBe(false);
    expect(ctrl.nextGroup?.time).toBe(1.0);
  });

  it('illuminates live MIDI key presses even when not waiting', () => {
    const ctrl = new WaterfallWaitController();
    const onRes = ctrl.handleMidiNote({ timeSec: 0.1, pitch: 67, velocity: 110, isNoteOn: true });
    expect(onRes.dirty).toBe(true);
    expect(ctrl.getLiveOverlay(0).userPressed.get(67)).toBe(110);

    const offRes = ctrl.handleMidiNote({ timeSec: 0.3, pitch: 67, velocity: 0, isNoteOn: false });
    expect(offRes.dirty).toBe(true);
    expect(ctrl.getLiveOverlay(0).userPressed.size).toBe(0);
  });
});
