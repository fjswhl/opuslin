/**
 * Continuous Multi-Song Recognition State Machine for Opuslin ("连续听音识曲").
 *
 * Keeps listening continuously after locking onto a piece:
 *   - Live-updates the printed measure number as the same piece continues playing.
 *   - Auto-segments after >= 2.0 s of silence between pieces so the next piece locks in 3-5 s.
 *   - Detects zero-silence back-to-back track switches (e.g. playlist / medley cuts) using a
 *     rolling recent window (~8.5 s), flushing stale events from the previous piece cleanly.
 */

import type { AcousticObservation } from '../scoreFollow/types';
import type { ClassicalScoreIdentifier, NeuralAttackCollector } from './identifierEngine';
import type { IdentifyCandidate, IdentifyPhase } from './types';

const SILENCE_GAP_SEC = 2.0;
const ROLLING_WINDOW_SEC = 14.0;
const SWITCH_WINDOW_SEC = 6.8;

export interface TrackerState {
  phase: IdentifyPhase;
  candidates: IdentifyCandidate[];
  locked: boolean;
  matchSeq: number;
  switching: boolean;
}

export class ContinuousScoreTracker {
  private lastActiveAudioSec = -1;
  private lastQuerySec = -10;
  private lastQueryEventCount = 0;

  private lockedMatch: IdentifyCandidate | null = null;
  private displayCandidates: IdentifyCandidate[] = [];
  private matchSeq = 0;
  private switching = false;
  private mismatchStreak = 0;
  private pendingSwitchId: string | null = null;
  private pendingSwitchHits = 0;

  constructor(private readonly collector: NeuralAttackCollector) {}

  reset(): void {
    this.collector.reset();
    this.lastActiveAudioSec = -1;
    this.lastQuerySec = -10;
    this.lastQueryEventCount = 0;
    this.lockedMatch = null;
    this.displayCandidates = [];
    this.matchSeq = 0;
    this.switching = false;
    this.mismatchStreak = 0;
    this.pendingSwitchId = null;
    this.pendingSwitchHits = 0;
  }

  get state(): TrackerState {
    const locked = this.lockedMatch !== null;
    return {
      phase: locked ? 'matched' : 'listening',
      candidates: this.displayCandidates,
      locked,
      matchSeq: this.matchSeq,
      switching: this.switching,
    };
  }

  /** Feed one 23.22 ms neural acoustic frame into the collector with silence-gap segmentation. */
  pushObservation(obs: AcousticObservation): void {
    const isPiano = !obs.isSilent && obs.pianoActivity >= 0.35;
    if (isPiano) {
      if (
        this.lastActiveAudioSec >= 0 &&
        obs.timeSec - this.lastActiveAudioSec >= SILENCE_GAP_SEC
      ) {
        // Clean pause between pieces or phrases — start a fresh segment immediately!
        this.collector.clearSegment();
        this.lastQuerySec = -10;
        this.lastQueryEventCount = 0;
        this.mismatchStreak = 0;
        this.pendingSwitchId = null;
        this.pendingSwitchHits = 0;
        if (this.lockedMatch) {
          this.switching = true;
        }
      }
      this.lastActiveAudioSec = obs.timeSec;
    }

    this.collector.push(obs);

    // Keep the rolling buffer fresh so old songs never clog long listening sessions
    if (this.collector.events.length > 48) {
      this.collector.trimBefore(obs.timeSec - ROLLING_WINDOW_SEC, 28);
    }
  }

  /** Run identification when enough new piano events have arrived, handling continuous track switches. */
  maybeQuery(
    identifier: ClassicalScoreIdentifier,
    nowSec: number,
    force = false,
  ): { queried: boolean; state: TrackerState } {
    const events = this.collector.events;
    const nEvents = events.length;
    const minInterval = this.lockedMatch ? 1.05 : 0.85;
    const enoughTime = nowSec - this.lastQuerySec >= minInterval;
    const eventDelta = Math.abs(nEvents - this.lastQueryEventCount);
    const enoughNewNotes =
      nEvents >= 6 &&
      ((!this.lockedMatch && nEvents - this.lastQueryEventCount >= 3) ||
        (enoughTime &&
          (eventDelta >= 2 ||
            (this.lastActiveAudioSec >= 0 &&
              nowSec - this.lastActiveAudioSec < 1.2 &&
              nEvents >= 8))));

    if (!force && !enoughNewNotes) {
      return { queried: false, state: this.state };
    }

    this.lastQuerySec = nowSec;
    this.lastQueryEventCount = nEvents;

    // When already locked on a piece, evaluate a nimble recent ~8.5s window so zero-silence track cuts switch fast!
    let querySlice = events;
    if (this.lockedMatch && !this.switching) {
      const cutoff = nowSec - SWITCH_WINDOW_SEC;
      let startIdx = 0;
      const maxStart = Math.max(0, nEvents - 12);
      while (startIdx < maxStart && events[startIdx].timeSec < cutoff) startIdx++;
      if (nEvents - startIdx > 44) startIdx = nEvents - 44;
      querySlice = startIdx > 0 ? events.slice(startIdx) : events;
    }

    const { candidates, locked: isLocked } = identifier.identify(querySlice, 5);
    const top1 = candidates[0] ?? null;

    if (!this.lockedMatch) {
      // Initial identification (no piece locked yet)
      this.displayCandidates = candidates;
      if (isLocked && top1) {
        this.lockedMatch = top1;
        this.matchSeq++;
        this.switching = false;
        this.mismatchStreak = 0;
        this.pendingSwitchId = null;
        this.pendingSwitchHits = 0;
      }
      const timedOutNoMatch =
        !this.lockedMatch && this.collector.activeSec >= 14.0 && candidates.length === 0;
      return {
        queried: true,
        state: {
          phase: this.lockedMatch ? 'matched' : timedOutNoMatch ? 'no_match' : 'listening',
          candidates: this.displayCandidates,
          locked: this.lockedMatch !== null,
          matchSeq: this.matchSeq,
          switching: false,
        },
      };
    }

    // Continuous tracking mode (a piece is already locked)
    if (top1 && top1.id === this.lockedMatch.id) {
      // Same piece continues — smoothly update printed bar position!
      this.lockedMatch = {
        ...top1,
        confidence: Number(
          Math.max(top1.confidence, this.lockedMatch.confidence * 0.92).toFixed(3),
        ),
      };
      this.displayCandidates = [this.lockedMatch, ...candidates.slice(1)];
      this.switching = false;
      this.mismatchStreak = 0;
      this.pendingSwitchId = null;
      this.pendingSwitchHits = 0;
    } else if (top1 && top1.id !== this.lockedMatch.id) {
      if (top1.id === this.pendingSwitchId) {
        this.pendingSwitchHits++;
      } else {
        this.pendingSwitchId = top1.id;
        this.pendingSwitchHits = 1;
      }

      const decisiveSwitch =
        isLocked ||
        (this.pendingSwitchHits >= 2 && top1.confidence >= 0.42 && top1.rawScore >= 1.12) ||
        (this.switching &&
          this.pendingSwitchHits >= 2 &&
          top1.confidence >= 0.36 &&
          top1.rawScore >= 1.05);

      if (decisiveSwitch) {
        // Switched cleanly to the new classical piece!
        this.lockedMatch = top1;
        this.displayCandidates = candidates;
        this.matchSeq++;
        this.switching = false;
        this.mismatchStreak = 0;
        this.pendingSwitchId = null;
        this.pendingSwitchHits = 0;
        // Flush stale events from the previous piece
        this.collector.trimBefore(nowSec - SWITCH_WINDOW_SEC, Math.min(18, querySlice.length));
        this.lastQueryEventCount = this.collector.events.length;
      } else {
        const stillInTop3 = candidates.slice(0, 3).some((c) => c.id === this.lockedMatch!.id);
        if (stillInTop3) {
          this.mismatchStreak = 0;
        } else {
          this.mismatchStreak++;
          if (this.mismatchStreak >= 3) {
            this.switching = true;
            // Aggressively drop older half of events so the new song takes over quickly
            if (this.collector.events.length > 16) {
              this.collector.events.splice(0, Math.floor(this.collector.events.length / 2));
              this.lastQueryEventCount = this.collector.events.length;
            }
          }
        }
      }
    } else {
      // No candidates in recent window
      this.mismatchStreak++;
      if (this.mismatchStreak >= 4) {
        this.switching = true;
      }
    }

    return { queried: true, state: this.state };
  }
}
