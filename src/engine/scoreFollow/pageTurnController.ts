/**
 * Automatic Page-Turn State Machine for Opuslin Stand (谱架).
 *
 * Engineered specifically around Opuslin's half-page pre-turn architecture (`half` mode):
 *   - Displays `[first, second]` = two groups (left/right in landscape spread, top/bottom in portrait).
 *   - While playing the leading group (`base`), the trailing group (`base + 1`) is already visible,
 *     so NO page turn is needed until the pianist enters `base + 1` and approaches its end.
 *   - When entering the lookahead zone of `base + 1` (dynamically 1.8–2.5s remaining at live tempo,
 *     or the last 1–2 measures), triggers a half-page pre-turn (`preview = true`), flipping the
 *     *already finished* leading half (`base`) to `base + 2` ("下一段") while `base + 1` stays rock-steady!
 *   - When the pianist moves into `base + 2` and reaches its lookahead zone, flips `base + 1` to `base + 3`.
 *
 * Four guardrails prevent jitter / false turns:
 *   1. Confidence gate (`confidence >= MIN_TURN_CONFIDENCE`)
 *   2. Sustained confirmation window (`>= 320 ms` continuously inside the trigger zone)
 *   3. Post-turn cooldown (`>= 1.4 s`)
 *   4. Manual-override lockout (when user taps to turn manually, pause auto-turns briefly)
 */

import type {
  CompiledScore,
  FollowEstimate,
  FollowJumpKind,
  PageTurnDecision,
  StandLayoutSnapshot,
  TurnTimingMode,
} from './types';

const MIN_TURN_CONFIDENCE = 0.42;
const CONFIRM_HOLD_SEC = 0.24;
const TURN_COOLDOWN_SEC = 1.3;
const REPEAT_HOLD_SEC = 0.14;
const LOCAL_RETRY_HOLD_SEC = 0.22;
const LOCAL_RETRY_COOLDOWN_SEC = 0.75;
const SINGLE_RETRY_GUARD_SEC = 10.0;
const DRILL_MODE_WINDOW_SEC = 25.0;
const MANUAL_LOCKOUT_SEC = 1.5;

export class PageTurnController {
  private lastTurnTime = -10;
  private lastForwardFromGroup = -1;
  private previewFirstEnterTime = -1;
  private lastJumpTime = -10;
  private retryTimes: number[] = [];
  private manualLockUntil = -10;
  private zoneEnterTime = -1;
  private zoneTargetKey = '';
  private offPageEnterTime = -1;
  private offPageTargetGroup = -1;
  private offPageKind: FollowJumpKind = 'none';
  private lastSeenTimelineIndex = -1;
  private lastVisibleTimelineIndex = -1;
  private turnTiming: TurnTimingMode;

  constructor(turnTiming: TurnTimingMode = 'smart') {
    this.turnTiming = turnTiming;
  }

  reset(): void {
    this.lastTurnTime = -10;
    this.lastForwardFromGroup = -1;
    this.previewFirstEnterTime = -1;
    this.lastJumpTime = -10;
    this.retryTimes = [];
    this.manualLockUntil = -10;
    this.zoneEnterTime = -1;
    this.zoneTargetKey = '';
    this.offPageEnterTime = -1;
    this.offPageTargetGroup = -1;
    this.offPageKind = 'none';
    this.lastSeenTimelineIndex = -1;
    this.lastVisibleTimelineIndex = -1;
  }

  /** Call whenever the user manually taps or uses a pedal to turn/jump pages. */
  notifyManualAction(nowSec: number): void {
    this.manualLockUntil = nowSec + MANUAL_LOCKOUT_SEC;
    this.lastForwardFromGroup = -1;
    this.previewFirstEnterTime = -1;
    this.retryTimes = [];
    this.zoneEnterTime = -1;
    this.zoneTargetKey = '';
    this.offPageEnterTime = -1;
    this.offPageTargetGroup = -1;
    this.offPageKind = 'none';
    this.lastVisibleTimelineIndex = -1;
  }

  private lookaheadSeconds(): number {
    if (this.turnTiming === 'early') return 3.8;
    if (this.turnTiming === 'end') return 1.1;
    return 2.6; // 'smart': smooth 2.0-3.2s visual buffer regardless of tempo
  }

  private lookaheadBars(): number {
    if (this.turnTiming === 'early') return 1.8;
    if (this.turnTiming === 'end') return 0.7;
    return 1.0;
  }

  /** Find which layout group (0..groupCount-1) contains the given row index. */
  private groupForRow(layout: StandLayoutSnapshot, rowIndex: number): number {
    if (layout.groupCount <= 0) return 0;
    const g = Math.floor(rowIndex / Math.max(1, layout.systemsPerGroup));
    return Math.max(0, Math.min(layout.groupCount - 1, g));
  }

  /** Compute remaining real seconds until the end of the given layout group. */
  private remainingTimeInGroup(
    score: CompiledScore,
    est: FollowEstimate,
    layout: StandLayoutSnapshot,
    groupIdx: number,
  ): {
    remainingSec: number;
    remainingBars: number;
    groupProgress: number;
    endsAtRepeatSign: boolean;
  } {
    const lastRow = layout.groupLastRow[groupIdx] ?? 0;
    const firstRow = layout.groupFirstRow[groupIdx] ?? 0;

    // Locate the first and last bar on this group around `est.timelineIndex`.
    // Keep scanning monotonically within `[firstRow, lastRow]` without stopping prematurely at
    // double-bar pass increments, while stopping immediately at an active repeat-back sign (`:|`).
    let firstBarIdx = est.timelineIndex;
    while (
      firstBarIdx > 0 &&
      score.bars[firstBarIdx - 1].rowIndex >= firstRow &&
      score.bars[firstBarIdx - 1].rowIndex <= score.bars[firstBarIdx].rowIndex &&
      score.bars[firstBarIdx - 1].repeatBackToBarIndex === undefined
    ) {
      firstBarIdx--;
    }
    let lastBarIdx = est.timelineIndex;
    while (
      lastBarIdx + 1 < score.bars.length &&
      score.bars[lastBarIdx].repeatBackToBarIndex === undefined &&
      score.bars[lastBarIdx + 1].rowIndex <= lastRow &&
      score.bars[lastBarIdx + 1].rowIndex >= score.bars[lastBarIdx].rowIndex
    ) {
      lastBarIdx++;
    }

    const curBar = score.bars[est.timelineIndex];
    const endBar = score.bars[lastBarIdx];
    const startBar = score.bars[firstBarIdx];
    if (!curBar || !endBar || !startBar) {
      return { remainingSec: 99, remainingBars: 99, groupProgress: 0, endsAtRepeatSign: false };
    }

    const scoreRemaining = Math.max(0, endBar.scoreEnd - est.scoreTime);
    const tempo = Math.max(0.25, Math.min(2.2, est.tempoRatio));
    const remainingSec = scoreRemaining / tempo;

    const curBarLen = Math.max(0.05, curBar.scoreEnd - curBar.scoreStart);
    const fracInCurBar = Math.max(0, Math.min(1, (est.scoreTime - curBar.scoreStart) / curBarLen));
    const remainingBars = lastBarIdx - est.timelineIndex + (1 - fracInCurBar);

    const spanSec = Math.max(0.1, endBar.scoreEnd - startBar.scoreStart);
    const groupProgress = Math.max(0, Math.min(1, (est.scoreTime - startBar.scoreStart) / spanSec));
    const endsAtRepeatSign = endBar.repeatBackToBarIndex !== undefined;

    return { remainingSec, remainingBars, groupProgress, endsAtRepeatSign };
  }

  evaluate(
    score: CompiledScore,
    est: FollowEstimate,
    layout: StandLayoutSnapshot,
  ): PageTurnDecision {
    const now = est.timeSec;
    const prevTimeline = this.lastSeenTimelineIndex;
    this.lastSeenTimelineIndex = est.timelineIndex;

    if (layout.groupCount <= 1) return { action: 'none' };
    if (now < this.manualLockUntil) return { action: 'none' };
    // Track recent backward retries inside the page (excluding written repeat signs `:|` and
    // verified cross-page phrase relocations) to detect Practice Drill Mode.
    const steppedBackInPractice =
      est.jumpKind === 'local_retry' ||
      (prevTimeline >= 0 &&
        est.timelineIndex < prevTimeline &&
        est.jumpKind !== 'repeat' &&
        est.jumpKind !== 'phrase_reloc' &&
        score.bars[prevTimeline]?.repeatBackToBarIndex !== est.timelineIndex);
    if (steppedBackInPractice) {
      if (
        this.retryTimes.length === 0 ||
        now - this.retryTimes[this.retryTimes.length - 1] >= 0.4
      ) {
        this.retryTimes.push(now);
      }
    }
    while (this.retryTimes.length > 0 && now - this.retryTimes[0] > DRILL_MODE_WINDOW_SEC) {
      this.retryTimes.shift();
    }
    if (est.confidence < MIN_TURN_CONFIDENCE) {
      this.zoneEnterTime = -1;
      this.offPageEnterTime = -1;
      this.offPageKind = 'none';
      return { action: 'none' };
    }

    const activeGroup = this.groupForRow(layout, est.rowIndex);
    const isVisible = activeGroup === layout.first || activeGroup === layout.second;
    const prevBar = prevTimeline >= 0 ? score.bars[prevTimeline] : undefined;
    const crossedRepeat =
      est.jumpKind === 'repeat' ||
      (prevBar !== undefined &&
        (prevBar.repeatBackToBarIndex === est.timelineIndex ||
          prevBar.repeatSkipToBarIndex === est.timelineIndex));

    // Case 1: Tracker moved to a group that is NOT currently visible
    // (written repeat back to page 1, local practice retry on an earlier page, or global relocalization)
    if (!isVisible) {
      this.zoneEnterTime = -1;

      // 1a. Forward by exactly 1 step from current view: handle as clean `turn_next`!
      const nextExpectedGroup = layout.half
        ? layout.preview
          ? layout.first + 1
          : layout.second + 1
        : layout.base + 2;

      if (activeGroup === nextExpectedGroup && activeGroup < layout.groupCount) {
        if (!crossedRepeat && now - this.lastTurnTime < TURN_COOLDOWN_SEC) {
          return { action: 'none' };
        }
        const key = `adv:${layout.first}:${layout.second}:${layout.preview}`;
        const advHold = layout.half ? 0.14 : 0.06;
        if (this.zoneTargetKey !== key) {
          this.zoneTargetKey = key;
          this.zoneEnterTime = now;
        } else if (now - this.zoneEnterTime >= advHold) {
          this.lastTurnTime = now;
          this.lastForwardFromGroup = layout.half
            ? layout.preview
              ? layout.first
              : layout.second
            : Math.min(layout.second, layout.groupCount - 1);
          this.previewFirstEnterTime = -1;
          this.retryTimes = []; // Cleanly advanced to next page -> exit Practice Drill Mode!
          this.zoneEnterTime = -1;
          return { action: 'turn_next', reason: `entered_next_group_${activeGroup}` };
        }
        return { action: 'none' };
      }

      // Post-forward-turn ping-pong guard: if we just turned forward from `lastForwardFromGroup`
      // (e.g., whole-page turn near barline or brief barline tail), never snap backward to it!
      if (
        !crossedRepeat &&
        est.jumpKind !== 'phrase_reloc' &&
        this.lastForwardFromGroup >= 0 &&
        activeGroup === this.lastForwardFromGroup &&
        now - this.lastTurnTime < 2.8
      ) {
        this.offPageEnterTime = -1;
        this.offPageTargetGroup = -1;
        this.offPageKind = 'none';
        return { action: 'none' };
      }

      // Classify why we are off-page (preserve `'repeat'` / `'phrase_reloc'` / `'local_retry'`)
      const minVis = Math.min(layout.first, layout.second);
      const isLocallyBehind = activeGroup < minVis && activeGroup >= minVis - 4;
      const incomingKind: FollowJumpKind = crossedRepeat
        ? 'repeat'
        : est.jumpKind === 'phrase_reloc'
          ? 'phrase_reloc'
          : est.jumpKind === 'local_retry' || isLocallyBehind
            ? 'local_retry'
            : 'global';

      if (this.offPageTargetGroup !== activeGroup) {
        this.offPageTargetGroup = activeGroup;
        this.offPageEnterTime = now;
        this.offPageKind = incomingKind;
      } else if (
        incomingKind === 'repeat' ||
        incomingKind === 'phrase_reloc' ||
        (incomingKind === 'local_retry' && this.offPageKind === 'global')
      ) {
        this.offPageKind = incomingKind;
      }

      // Viewport Gravity + Verified Shadow Phrase Relocalization in PageTurnController:
      //   - Written repeat (`:|`): fast 0.14s return to repeat start, bypassing forward-turn cooldown
      //   - Verified cross-page phrase reloc (`phrase_reloc`): already multi-note & Top-1/Top-2 verified
      //     by the Background Shadow Retriever over 1.0–2.2s -> immediate crisp page jump!
      //   - Adjacent local retry (1 group back across a page boundary): 0.22s turn back
      //   - Unverified distant multi-page `global` teleport: NEVER hijack the user's open spread!
      const kind = this.offPageKind;
      if (kind === 'global') {
        this.offPageEnterTime = -1;
        this.offPageTargetGroup = -1;
        this.offPageKind = 'none';
        return { action: 'none' };
      }
      // Adjacent local retry to `minVis - 1`: only allow turning back across the left margin if
      // the pianist was actually near the start of `minVis` (not jumping 8+ bars backward from
      // deep inside the spread — those cross-page jumps are verified by `phrase_reloc`!).
      const minVisFirstBar = layout.groupFirstBar[minVis] ?? 1;
      const lastVisBar =
        this.lastVisibleTimelineIndex >= 0 ? score.bars[this.lastVisibleTimelineIndex] : prevBar;
      const wasNearLeftMargin =
        lastVisBar === undefined ||
        lastVisBar.measureNumber <= minVisFirstBar + 2 ||
        Math.abs(est.measureNumber - lastVisBar.measureNumber) <= 2;

      const canJump =
        kind === 'repeat'
          ? est.confidence >= 0.44
          : kind === 'phrase_reloc'
            ? est.listeningActive && est.confidence >= 0.5
            : activeGroup >= minVis - 1 &&
              wasNearLeftMargin &&
              est.listeningActive &&
              est.confidence >= 0.52 &&
              now - this.lastJumpTime >= LOCAL_RETRY_COOLDOWN_SEC;
      const requiredHold =
        kind === 'phrase_reloc' ? 0 : kind === 'repeat' ? REPEAT_HOLD_SEC : LOCAL_RETRY_HOLD_SEC;

      if (canJump) {
        if (now - this.offPageEnterTime >= requiredHold) {
          this.lastTurnTime = now;
          this.lastJumpTime = now;
          if (kind === 'phrase_reloc') {
            this.retryTimes = [];
            this.lastForwardFromGroup = -1;
            this.previewFirstEnterTime = -1;
          }
          this.offPageEnterTime = -1;
          this.offPageTargetGroup = -1;
          this.offPageKind = 'none';
          this.lastVisibleTimelineIndex = -1;
          return {
            action: 'jump_bar',
            targetBar: est.measureNumber,
            targetPreview: false,
            reason: `${kind}_group_${activeGroup}`,
          };
        }
      } else {
        this.offPageEnterTime = now;
      }
      return { action: 'none' };
    }

    this.lastVisibleTimelineIndex = est.timelineIndex;
    this.offPageEnterTime = -1;
    this.offPageTargetGroup = -1;
    this.offPageKind = 'none';
    if (now - this.lastTurnTime < TURN_COOLDOWN_SEC) return { action: 'none' };

    // Determine which visible group is the "trailing" group whose completion requires turning the OTHER half/page.
    // In half-page mode:
    //   - Normal view (`preview = false`): `[first=base, second=base+1]`.
    //     While in `base`, `base+1` is already visible -> no turn!
    //     When approaching end of `base+1` (and `base+2` exists), trigger `turn_next` -> flips `base` to `base+2` (`preview=true`).
    //   - Preview view (`preview = true`): `[first=base+2, second=base+1]`.
    //     While finishing `base+1`, `base+2` is already pre-loaded -> no turn!
    //     Once pianist crosses into `base+2` and approaches end of `base+2` (and `base+3` exists),
    //     trigger `turn_next` -> flips `base+1` to `base+3` (`preview=false`, new `base=base+2`)!
    // In whole-page mode (`!half`):
    //   - Both `base` and `base+1` are shown. Only turn when approaching the end of `base+1` (and `base+2` exists).

    let triggerGroup: number;
    let hasMoreAfter: boolean;

    if (layout.half) {
      if (!layout.preview) {
        triggerGroup = layout.second;
        hasMoreAfter = layout.base + 2 < layout.groupCount;
      } else {
        triggerGroup = layout.first; // which is base + 2
        // Even on the final odd group (`first === groupCount - 1`), allow one calm settle turn
        // (`preview -> false`, revealing the clean `曲终` panel instead of leaving the finished
        // previous page dimmed on the right half).
        hasMoreAfter = layout.first < layout.groupCount;
      }
    } else {
      triggerGroup = Math.min(layout.second, layout.groupCount - 1);
      hasMoreAfter = layout.base + 2 < layout.groupCount;
    }

    if (!hasMoreAfter || activeGroup !== triggerGroup) {
      if (!layout.preview) this.previewFirstEnterTime = -1;
      this.zoneEnterTime = -1;
      this.zoneTargetKey = '';
      return { action: 'none' };
    }

    // Track when the pianist crosses onto the pre-turned leading page (`layout.preview === true`)
    // so we can quietly refresh the dimmed finished trailing page once they are settled on Left/Top.
    if (layout.half && layout.preview) {
      if (this.previewFirstEnterTime < 0) this.previewFirstEnterTime = now;
    } else {
      this.previewFirstEnterTime = -1;
    }

    const { remainingSec, remainingBars, groupProgress, endsAtRepeatSign } =
      this.remainingTimeInGroup(score, est, layout, triggerGroup);

    // If this group ends at a written repeat sign (`:|`, e.g. K.545 m28 -> m1), do NOT blindly pre-turn
    // forward past the repeat sign! Wait for the pianist's actual next note to either flip cleanly back
    // to the repeat start (`repeat_group_0`) or advance forward if they chose to skip the repeat.
    if (endsAtRepeatSign) {
      this.zoneEnterTime = -1;
      this.zoneTargetKey = '';
      return { action: 'none' };
    }

    // Practice Drill Mode Guard:
    //   - Single backward retry -> suppress speculative pre-turn for 10s
    //   - Repeated retries (>= 2 within 25s) -> lock page against speculative pre-turn until
    //     the pianist finishes the drill and crosses cleanly into `nextExpectedGroup`!
    const lastRetryAt =
      this.retryTimes.length > 0 ? this.retryTimes[this.retryTimes.length - 1] : -100;
    const inDrillMode = this.retryTimes.length >= 2 || now - lastRetryAt < SINGLE_RETRY_GUARD_SEC;
    if (inDrillMode) {
      this.zoneEnterTime = -1;
      this.zoneTargetKey = '';
      return { action: 'none' };
    }

    let inTriggerZone: boolean;
    if (!layout.half) {
      // Whole-page mode replaces BOTH visible halves simultaneously, so NEVER pre-turn seconds early
      // and erase the measure the pianist is still reading! Flip right at the final beat or on page entry.
      inTriggerZone = remainingSec <= 0.42 && remainingBars <= 0.35 && groupProgress >= 0.6;
    } else if (layout.preview) {
      // Alternating pre-turn phase 2: Left/Top (`base+2`) is live and Right/Bottom (`base+1`) is already
      // finished & softly dimmed. Refresh the finished side slightly earlier (~4.2s lead, once settled
      // >= 1.5s and >= 35% into the live half) to restore natural L->R / Top->Bottom reading order calmly!
      // On the final odd group (`first === groupCount - 1`), use standard lookahead (2.6s) so turning
      // away the dimmed page to `曲终` stays well within the final measure even under heavy ritardando.
      const isFinalOddGroup = layout.first === layout.groupCount - 1;
      const settledOnLeading =
        this.previewFirstEnterTime >= 0 && now - this.previewFirstEnterTime >= 1.5;
      const previewLeadSec = isFinalOddGroup
        ? this.lookaheadSeconds()
        : Math.max(this.lookaheadSeconds(), 4.2);
      const earlyRestore =
        settledOnLeading && groupProgress >= 0.35 && remainingSec <= previewLeadSec;
      const endLookahead =
        (remainingSec <= this.lookaheadSeconds() ||
          (remainingBars <= this.lookaheadBars() &&
            remainingSec <= this.lookaheadSeconds() * 1.65)) &&
        (groupProgress >= 0.35 || remainingBars <= 0.85);
      inTriggerZone = earlyRestore || endLookahead;
    } else {
      // Alternating pre-turn phase 1: Pianist is on Right/Bottom (`base+1`); flip ONLY the finished
      // Left/Top half (`base`) to `base+2` with 2.0–3.2s visual buffer while keeping `base+1` motionless!
      const maxLeadSec = this.lookaheadSeconds() * 1.65;
      const timeTrigger = remainingSec <= this.lookaheadSeconds();
      const barTrigger = remainingBars <= this.lookaheadBars() && remainingSec <= maxLeadSec;
      inTriggerZone =
        (timeTrigger || barTrigger) && (groupProgress >= 0.35 || remainingBars <= 0.85);
    }

    if (!inTriggerZone) {
      this.zoneEnterTime = -1;
      this.zoneTargetKey = '';
      return { action: 'none' };
    }

    const key = `turn:${layout.first}:${layout.second}:${layout.preview}:${triggerGroup}`;
    if (this.zoneTargetKey !== key) {
      this.zoneTargetKey = key;
      this.zoneEnterTime = now;
      return { action: 'none' };
    }

    // Phrase / breath-point preference (Eye-Hand Span + Rubato musical phraseBreath):
    // Prefer landing the turn at a genuine musical phrase breath, barline, or long note (>= 0.32s);
    // if mid-phrase inside a dense 16th-note run (< 0.18s) with ample buffer (> 1.4s), gently wait
    // for a natural breath, while guaranteeing a prompt turn once remainingSec <= 1.4s.
    const curEv = score.events[est.eventIndex];
    const tempo = Math.max(0.25, Math.min(2.2, est.tempoRatio));
    const curDurSec = curEv ? curEv.duration / tempo : 0.3;
    const breathStrength = curEv?.phraseBreath ?? 0;
    const atStrongBreath = breathStrength >= 0.6;
    const atNaturalBreath =
      breathStrength >= 0.42 || Boolean(curEv?.isBarStart) || curDurSec >= 0.32;
    const midDenseRun = !atNaturalBreath && curDurSec < 0.18 && remainingSec > 1.4;
    const requiredHold =
      remainingSec < 0.75
        ? 0.14
        : atStrongBreath
          ? 0.15
          : atNaturalBreath
            ? 0.18
            : midDenseRun
              ? 0.4
              : CONFIRM_HOLD_SEC;
    if (now - this.zoneEnterTime >= requiredHold) {
      this.lastTurnTime = now;
      this.lastForwardFromGroup = triggerGroup;
      this.previewFirstEnterTime = -1;
      this.zoneEnterTime = -1;
      this.zoneTargetKey = '';
      return {
        action: 'turn_next',
        reason: `lookahead_rem=${remainingSec.toFixed(2)}s_bars=${remainingBars.toFixed(2)}`,
      };
    }

    return { action: 'none' };
  }
}
