import { TransposeTools, type KeyProps, type Panel } from './TransposeTools';
import { keyLabel } from './keyLabels';
import { KeyName } from './KeySignature';
import { SharePopover } from './SharePopover';
import { SoundPopover } from './SoundPopover';
import { StandLink } from './StandLink';
import { useScoreArtwork } from '../repertoire/scoreArtwork';
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Download, Expand, Shrink } from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { changedKey } from '../../engine/modes';
import { measureGrid, type MeasureTime } from '../../engine/scoreStructure';
import { display, t } from '../../i18n';
import { publicEditorUrl } from '../../navigation';
import { shareKey } from '../../store/scoreKeys';
import { fmtTime, useStudioStore } from '../../store/useStudioStore';
import { useScoreStore } from '../../store/useScoreStore';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony } from '../HarmonyAnalysis';
import { formatTakeModelLabel, getRubatoStyle } from '../../engine/performance/rubatoStyles';
import { BarTurnControl } from './BarTurnControl';
import { GrandPianoStage, PianoRoll } from '../../routes';
import { PlaybackKeyboard } from './PlaybackKeyboard';
import { PieceHeading } from './PieceHeading';
import { useReaderFullscreen } from './useReaderFullscreen';
import type { useAlbumTracks } from './useAlbumTracks';

export { PieceHeading };

export function MusicDesk({
  title,
  scoreTitle,
  artist,
  album,
  queue,
  tracks,
  cover,
  transpose,
  share,
  footer,
  below,
  studio = false,
}: {
  title: string;
  scoreTitle?: string;
  artist: ReactNode;
  album?: ReactNode;
  queue?: ReactNode;
  tracks?: ReturnType<typeof useAlbumTracks>;
  cover: number;
  transpose?: KeyProps;
  share?: { id: string; subtitle?: string };
  footer?: ReactNode;
  below?: ReactNode;
  studio?: boolean;
}) {
  const [panel, showPanel] = useState<Panel>(transpose?.startOpen ? 'key' : null);
  const shift = transpose?.state.semitones ?? 0;
  const transposed = Boolean(transpose && changedKey(transpose.state));
  const name = transpose && (shift || transpose.state.arrangement) ? keyLabel(transpose.state) : '';
  const midi = useStudioStore((s) => s.scoreMidi)!;
  const takes = useStudioStore((s) => s.takes);
  const active = useStudioStore((s) => s.activeTakeId);
  const take = takes.find((item) => item.id === active) ?? takes[0];
  const track = useStudioStore((s) => s.activeTrack);
  const pieceId = useStudioStore((s) => s.pieceId);
  const artwork = useScoreArtwork(pieceId);
  const playing = useStudioStore((s) => s.isPlaying);
  const busy = useStudioStore((s) => s.busy);
  const ready = useStudioStore((s) => s.pianoReady);
  const loading = useStudioStore((s) => s.pianoLoading);
  const status = useStudioStore((s) => s.pianoStatus);
  const data = useStudioStore.getState().getActiveTrackData();
  const { notes, duration } = data;
  // Archived takes also retain the original key releases in their MIDI events.
  const strikes = track === 'score' || !take?.midi ? notes : take.midi.restored;
  const clock = track === 'final_restored' && take.scoreClock ? take.scoreClock : notes;
  const harmony = useHarmony(false);
  const [layout, printed] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => printed({ clock, bars }), [clock]);
  const bars = useMemo(
    () => measureGrid(midi, clock, duration, layout?.clock === clock ? layout.bars : undefined),
    [midi, clock, duration, layout],
  );
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const stageView = useScoreStore((s) => s.stageView);
  const setStageView = useScoreStore((s) => s.setStageView);
  const reader = useRef<HTMLDivElement>(null);
  const count = bars.length;
  // Measure score reader offset on narrow viewports so the score fits cleanly.
  useLayoutEffect(() => {
    const element = reader.current;
    const desk = element?.parentElement;
    if (!element || !desk || studio || expanded) return;
    const measure = () => {
      if (!window.matchMedia('(min-width: 881px) and (min-height: 501px)').matches) {
        const top = element.getBoundingClientRect().top + window.scrollY;
        element.style.setProperty('--reader-top', Math.round(top) + 'px');
      }
    };
    const observer = new ResizeObserver(measure);
    if (desk.parentElement) observer.observe(desk.parentElement);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [studio, expanded, !!count, !!queue, ready]);
  const getPianoTime = useCallback(() => pianoPlayer.getCurrentTime(), []);
  const seekPiano = useCallback((time: number) => useStudioStore.getState().seekTo(time), []);
  const subscribePiano = useCallback((listener: () => void) => pianoPlayer.subscribeClock(listener), []);
  if (!count) return <p role="alert">{t('这份乐谱没有可跟随的小节。')}</p>;
  return (
    <section className={'music-desk' + (transpose ? ' has-key-tools' : '') + (studio ? ' desk-studio' : '')}>
      {!studio && (
        <div className="piece-identity">
          <PieceHeading artwork={artwork} cover={cover} artist={<>{artist}{queue}</>} title={title}>
            <div className="piece-meta">
              <span>{fmtTime(duration)} · {t('{0} 小节', count)}</span>
              {transpose && (
                <Button variant="ghost" disabled={busy} className="key-badge" data-active={!!name}
                  onClick={() => showPanel('key')} aria-expanded={panel === 'key'} aria-haspopup="dialog"
                  aria-label={name ? t('移调，当前为 {0}', name) : t('移调')}>
                  <span className="key-badge-pill">
                    {name ? <KeyName text={name} /> : t('移调')}
                    <ChevronDown aria-hidden />
                  </span>
                </Button>
              )}
            </div>
          </PieceHeading>
          {(tracks?.playlistLink || album || tracks?.picker) && (
            <div className="piece-album">{tracks?.playlistLink ?? album}{tracks?.picker}</div>
          )}
          {!ready && (
            <div className="desk-status muted" role="status">
              <span>{display(status)}</span>
              {!loading && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const st = useStudioStore.getState();
                    void st.switchTimbre(st.activeTimbreId);
                  }}
                >
                  {t('重试')}
                </Button>
              )}
            </div>
          )}
          <div className="piece-options" role="group" aria-label={t('演奏工具')}>
            <StandLink id={pieceId} mode="track" />
            <SoundPopover disabled={busy} />
            {transpose ? <TransposeTools {...transpose} panel={panel} show={showPanel} disabled={busy} title={title} /> :
            <Button variant="ghost" onClick={() => useStudioStore.getState().downloadMidi()}>
              <Download aria-hidden />
              <span>{t('下载 MIDI')}</span>
            </Button>}
            {footer}
            {share && (
              <SharePopover
                title={title}
                subtitle={share.subtitle}
                getTime={() => pianoPlayer.getCurrentTime()}
                duration={duration}
                keyOptionLabel={transposed && transpose ? t('打开时使用 {0}', keyLabel(transpose.state)) : undefined}
                buildUrl={({ time, includeKey }) =>
                  transposed && includeKey && transpose
                    ? shareKey(share.id, transpose.state, time) || publicEditorUrl(share.id, time)
                    : publicEditorUrl(share.id, time)
                }
              />
            )}
          </div>
          {below && <div className="piece-below">{below}</div>}
        </div>
      )}
      <div
        className="desk-reader"
        ref={reader}
        data-expanded={expanded}
        data-keys="true"
        data-playing={playing}
        data-view={stageView}
      >
        <div className="desk-header">
          {!studio && take.scoreBytes ? (
            <Select
              id="listeningVersion"
              aria-label={t('演奏版本')}
              size="sm"
              disabled={busy}
              wrapperClassName="max-w-full"
              value={track === 'score' ? 'score' : take.model}
              onValueChange={value => useStudioStore.getState().selectTrack(
                value === 'score' ? 'score' : 'final_restored',
              )}
            >
              <SelectOption value={take.model}>
                {take.model === 'rubato'
                  ? t(getRubatoStyle(take.rubatoStyleId).shortKey)
                  : formatTakeModelLabel(take.model, take.rubatoStyleId, t)}
              </SelectOption>
              <SelectOption value="score">{t('原谱演奏')}</SelectOption>
            </Select>
          ) : <h2>{t('跟着谱子听')}</h2>}
          <BarTurnControl
            bars={bars}
            getTime={getPianoTime}
            onSeek={seekPiano}
            playing={playing}
            subscribe={subscribePiano}
          />
          <div className="desk-tools">
            <div className="seg seg-sm desk-view-switch" role="group" aria-label={t('视图切换')}>
              <button type="button" aria-pressed={stageView === 'score'} onClick={() => setStageView('score')}>
                {t('曲谱')}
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
            <Button className="desk-expand" ref={trigger} size="icon" variant="ghost"
              aria-label={expanded ? t('退出全屏') : t('全屏看谱')}
              title={expanded ? t('退出全屏') : t('全屏看谱')} onClick={toggle}>
              {expanded ? <Shrink /> : <Expand />}
            </Button>
          </div>
        </div>
        <div className="score-stage">
          {stageView === 'waterfall' ? (
            <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备钢琴瀑布…')}</div>}>
              <PianoRoll
                midi={midi}
                notes={strikes}
                clock={getPianoTime}
                playing={playing}
                subscribe={subscribePiano}
                showCues={false}
                className="desk-roll"
              />
            </Suspense>
          ) : stageView === 'grand' ? (
            <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备 3D 施坦威钢琴…')}</div>}>
              <GrandPianoStage
                midi={midi}
                notes={strikes}
                clock={getPianoTime}
                playing={playing}
                subscribe={subscribePiano}
                onFallbackView={() => setStageView('score')}
                className="desk-grand"
              />
            </Suspense>
          ) : (
            <>
              <div className="score-book">
                <div className="score-binding" aria-hidden="true" />
                <div className="score-ribbon" aria-hidden="true" />
                <div className="score-book-heading" aria-hidden="true">
                  <span className="score-book-caption">
                    <span className="score-book-title">{scoreTitle || title}</span>
                    {name && (
                      <span className="score-book-key">
                        <KeyName text={name} />
                      </span>
                    )}
                  </span>
                </div>
                <div>
                  <FollowScorePanel harmony={harmony} degrees={false} onTimeline={receive} />
                </div>
              </div>
              <PlaybackKeyboard midi={midi} notes={strikes} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
