import { Suspense, useRef, type DependencyList, type ReactNode } from 'react';
import type { Midi } from '@tonejs/midi';
import { Expand, Shrink } from 'lucide-react';
import type { SimpleNote } from '../../engine/arpeggio';
import { t } from '../../i18n';
import { GrandPianoStage, PianoRoll } from '../../routes';
import { useScoreStore } from '../../store/useScoreStore';
import { Button } from '../ui/button';
import { HarmonyReadout, type Harmony } from '../HarmonyAnalysis';
import { BarTurnControl } from './BarTurnControl';
import { PlaybackKeyboard } from './PlaybackKeyboard';
import { useReaderFullscreen } from './useReaderFullscreen';
import { useReaderTopOffset } from './useReaderTopOffset';

export interface ScoreReaderHarmonyProps {
  enabled: boolean;
  degrees: boolean;
  onToggleHarmony: () => void;
  onToggleDegrees: () => void;
  data: Harmony;
}

export interface ScoreReaderAnnotationsProps {
  enabled: boolean;
  onToggle: () => void;
}

export interface ScoreReaderShellProps {
  headerLeading: ReactNode;
  bars: { start: number }[];
  getTime: () => number;
  onSeek: (time: number) => void;
  playing: boolean;
  subscribe?: (listener: () => void) => () => void;
  midi?: Midi;
  notes?: SimpleNote[];
  bookTitle: ReactNode;
  bookKey?: ReactNode;
  harmony?: ScoreReaderHarmonyProps;
  annotations?: ScoreReaderAnnotationsProps;
  scorePanel?: ReactNode;
  scoreFallback?: ReactNode;
  waterfallFallback?: ReactNode;
  grandFallback?: ReactNode;
  measureOffset?: boolean;
  measureDeps?: DependencyList;
}

export function ScoreReaderShell({
  headerLeading,
  bars,
  getTime,
  onSeek,
  playing,
  subscribe,
  midi,
  notes,
  bookTitle,
  bookKey,
  harmony,
  annotations,
  scorePanel,
  scoreFallback,
  waterfallFallback,
  grandFallback,
  measureOffset = true,
  measureDeps = [],
}: ScoreReaderShellProps) {
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const stageView = useScoreStore((s) => s.stageView);
  const setStageView = useScoreStore((s) => s.setStageView);
  const reader = useRef<HTMLDivElement>(null);

  useReaderTopOffset(reader, measureOffset && !expanded, measureDeps);

  return (
    <div
      className="desk-reader"
      ref={reader}
      data-expanded={expanded}
      data-harmony={harmony?.enabled ? 'true' : undefined}
      data-keys={stageView === 'score'}
      data-playing={playing}
      data-view={stageView}
    >
      <div className="desk-header">
        {headerLeading}
        <BarTurnControl
          bars={bars}
          getTime={getTime}
          onSeek={onSeek}
          playing={playing}
          subscribe={subscribe}
        />
        <div className="desk-tools">
          <div className="seg seg-sm desk-view-switch" role="group" aria-label={t('视图切换')}>
            <button type="button" aria-pressed={stageView === 'score'} onClick={() => setStageView('score')}>
              {t('曲谱')}
            </button>
            <button
              type="button"
              aria-pressed={stageView === 'split'}
              onPointerEnter={() => void PianoRoll.preload()}
              onClick={() => setStageView('split')}
            >
              {t('分屏')}
            </button>
            <button
              type="button"
              aria-pressed={stageView === 'waterfall'}
              onPointerEnter={() => void PianoRoll.preload()}
              onClick={() => setStageView('waterfall')}
            >
              {t('瀑布')}
            </button>
            <button
              type="button"
              aria-pressed={stageView === 'grand'}
              onPointerEnter={() => void GrandPianoStage.preload()}
              onClick={() => setStageView('grand')}
            >
              {t('钢琴')}
            </button>
          </div>
          {harmony && (stageView === 'score' || stageView === 'split') && (
            <div className="desk-harmony-tools" role="group" aria-label={t('和声分析')}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="desk-harmony-pill"
                aria-pressed={harmony.enabled}
                title={harmony.enabled ? t('隐藏和声') : t('显示和声')}
                onClick={harmony.onToggleHarmony}
              >
                {t('和声')}
              </Button>
              {harmony.enabled && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="desk-harmony-pill desk-degrees-pill"
                  aria-pressed={harmony.degrees}
                  title={t('显示级数')}
                  onClick={harmony.onToggleDegrees}
                >
                  {t('级数')}
                </Button>
              )}
            </div>
          )}
          {annotations && stageView === 'score' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="desk-harmony-pill"
              aria-pressed={annotations.enabled}
              title={annotations.enabled ? t('隐藏标注') : t('显示标注')}
              onClick={annotations.onToggle}
            >
              {t('标注')}
            </Button>
          )}
          <Button
            className="desk-expand"
            ref={trigger}
            size="icon"
            variant="ghost"
            aria-label={expanded ? t('退出全屏') : t('全屏看谱')}
            title={expanded ? t('退出全屏') : t('全屏看谱')}
            onClick={toggle}
          >
            {expanded ? <Shrink /> : <Expand />}
          </Button>
        </div>
      </div>
      <div className="score-stage">
        {stageView === 'waterfall' ? (
          midi && notes ? (
            <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备钢琴瀑布…')}</div>}>
              <PianoRoll
                midi={midi}
                notes={notes}
                clock={getTime}
                playing={playing}
                subscribe={subscribe}
                showCues={false}
                className="desk-roll"
              />
            </Suspense>
          ) : (
            waterfallFallback ?? <div className="desk-roll-wait" role="status">{t('正在准备钢琴瀑布…')}</div>
          )
        ) : stageView === 'grand' ? (
          midi && notes ? (
            <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备 3D 施坦威钢琴…')}</div>}>
              <GrandPianoStage
                midi={midi}
                notes={notes}
                clock={getTime}
                playing={playing}
                subscribe={subscribe}
                onFallbackView={() => setStageView('score')}
                className="desk-grand"
              />
            </Suspense>
          ) : (
            grandFallback ?? <div className="desk-roll-wait" role="status">{t('正在准备 3D 施坦威钢琴…')}</div>
          )
        ) : (
          <>
            {stageView === 'split' && (
              midi && notes ? (
                <Suspense fallback={<div className="desk-roll-wait desk-roll-wait-split" role="status">{t('正在准备钢琴瀑布…')}</div>}>
                  <PianoRoll
                    midi={midi}
                    notes={notes}
                    clock={getTime}
                    playing={playing}
                    subscribe={subscribe}
                    showCues={false}
                    className="desk-roll desk-roll-split"
                  />
                </Suspense>
              ) : (
                waterfallFallback ?? <div className="desk-roll-wait desk-roll-wait-split" role="status">{t('正在准备钢琴瀑布…')}</div>
              )
            )}
            <div className="score-book">
              <div className="score-binding" aria-hidden="true" />
              <div className="score-ribbon" aria-hidden="true" />
              <div className="score-book-heading" aria-hidden="true">
                <span className="score-book-caption">
                  <span className="score-book-title">{bookTitle}</span>
                  {bookKey && (
                    <span className="score-book-key">{bookKey}</span>
                  )}
                </span>
              </div>
              <div>
                {scorePanel ?? scoreFallback}
              </div>
              {harmony?.enabled && scorePanel && (
                <div className="score-book-harmony-foot">
                  <HarmonyReadout harmony={harmony.data} degrees={harmony.degrees} />
                </div>
              )}
            </div>
            {stageView === 'score' && midi && notes && (
              <PlaybackKeyboard
                midi={midi}
                notes={notes}
                clock={getTime}
                playing={playing}
                subscribe={subscribe}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
