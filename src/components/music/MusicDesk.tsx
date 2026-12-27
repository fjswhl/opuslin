import { TransposeTools, type KeyProps, type Panel } from './TransposeTools';
import { keyLabel } from './keyLabels';
import { KeyName } from './KeySignature';
import { SharePopover } from './SharePopover';
import { SoundPopover } from './SoundPopover';
import { StandLink } from './StandLink';
import { useScoreArtwork } from '../repertoire/albumLookup';
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, ChevronDown, Download, Feather } from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { changedKey } from '../../engine/modes';
import { measureGrid, type MeasureTime } from '../../engine/scoreStructure';
import { t } from '../../i18n';
import { publicEditorUrl } from '../../navigation';
import { usePlaybackStore } from '../../store/playbackStore';
import { albums } from '../../store/recordPlayer';
import { useScoreAnnotationsStore } from '../../store/scoreAnnotations';
import { scoreIdentity, shareKey } from '../../store/scoreKeys';
import { useScoreStore } from '../../store/useScoreStore';
import { fmtTime, useStudioStore, type TrackKey } from '../../store/useStudioStore';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony, useRecordingHarmony } from '../HarmonyAnalysis';
import type { Recording } from '../ScoreNoteSeek';
import { formatTakeModelLabel, getRubatoStyle } from '../../engine/performance/rubatoStyles';
import { PieceHeading } from './PieceHeading';
import { ScoreReaderShell } from './ScoreReaderShell';
import type { useAlbumTracks } from './useAlbumTracks';
import { useHarmonyPreferences } from './useHarmonyPreferences';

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
  recording,
  onTrackChange,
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
  recording?: Recording;
  onTrackChange?: (track: TrackKey) => void;
}) {
  const [panel, showPanel] = useState<Panel>(transpose?.startOpen ? 'key' : null);
  const { showHarmony, degrees, toggleHarmony, toggleDegrees } = useHarmonyPreferences();
  const annotationsVisible = useScoreAnnotationsStore((s) => s.visible);
  const toggleAnnotationsVisible = useScoreAnnotationsStore((s) => s.toggleVisible);
  const originalFile = useScoreStore((s) => s.originalFile);
  const studioPieceId = useStudioStore((s) => s.pieceId);
  const [fileScoreKey, setFileScoreKey] = useState('');
  useEffect(() => {
    if (studioPieceId || !originalFile) {
      setFileScoreKey('');
      return;
    }
    let canceled = false;
    void scoreIdentity(originalFile).then((id) => {
      if (!canceled) setFileScoreKey(id);
    }).catch(() => {});
    return () => {
      canceled = true;
    };
  }, [studioPieceId, originalFile]);
  const annotationScoreKey = studioPieceId ? 'catalog:' + studioPieceId : fileScoreKey;
  const studioHarmony = useHarmony(showHarmony && !recording);
  const recHarmony = useRecordingHarmony(showHarmony && Boolean(recording), recording);
  const harmony = recording ? recHarmony : studioHarmony;
  const listeningNoteHeadingId = useId();
  const shift = transpose?.state.semitones ?? 0;
  const transposed = Boolean(transpose && changedKey(transpose.state));
  const name = transpose && (shift || transpose.state.arrangement) ? keyLabel(transpose.state) : '';
  const midi = useStudioStore((s) => s.scoreMidi)!;
  const takes = useStudioStore((s) => s.takes);
  const active = useStudioStore((s) => s.activeTakeId);
  const take = takes.find((item) => item.id === active) ?? takes[0];
  const track = useStudioStore((s) => s.activeTrack);
  const pieceId = useStudioStore((s) => s.pieceId);
  const featuredNote = pieceId ? albums.find((a) => a.score === pieceId)?.note : undefined;
  const artwork = useScoreArtwork(pieceId);
  const studioPlaying = useStudioStore((s) => s.isPlaying);
  const cachedPlaying = usePlaybackStore((s) => (s.activePiece?.scoreId === pieceId ? s.playing : false));
  const playing = recording ? cachedPlaying : studioPlaying;
  const busy = useStudioStore((s) => s.busy);
  const ready = useStudioStore((s) => s.pianoReady);
  const loading = useStudioStore((s) => s.pianoLoading);
  const data = useStudioStore.getState().getActiveTrackData();
  const notes = recording ? recording.notes : data.notes;
  const duration = recording ? recording.duration : data.duration;
  // Archived takes also retain the original key releases in their MIDI events.
  const strikes = recording ? recording.notes : (track === 'score' || !take?.midi ? notes : take.midi.restored);
  const clock = recording ? recording.notes : (track === 'final_restored' && take.scoreClock ? take.scoreClock : notes);
  const [layout, printed] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => printed({ clock, bars }), [clock]);
  const bars = useMemo(
    () => measureGrid(midi, clock, duration, layout?.clock === clock ? layout.bars : undefined),
    [midi, clock, duration, layout],
  );
  const count = bars.length;
  const getPianoTime = useCallback(() => (recording ? recording.time() : pianoPlayer.getCurrentTime()), [recording]);
  const seekPiano = useCallback(
    (time: number) => {
      if (recording) recording.seek(time);
      else useStudioStore.getState().seekTo(time);
    },
    [recording],
  );
  const subscribePiano = useCallback(
    (listener: () => void) => (recording?.subscribe ? recording.subscribe(listener) : pianoPlayer.subscribeClock(listener)),
    [recording],
  );
  if (!count) return <Alert variant="destructive"><AlertCircle aria-hidden /><AlertDescription>{t('这份乐谱没有可跟随的小节。')}</AlertDescription></Alert>;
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
                getTime={getPianoTime}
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
          {featuredNote && (
            <section className="piece-below piece-listening-note" aria-labelledby={listeningNoteHeadingId}>
              <h2 id={listeningNoteHeadingId} className="piece-listening-note-title">
                <Feather size={14} aria-hidden="true" />
                <span>{t('聆听导赏')}</span>
              </h2>
              <p>{t(featuredNote)}</p>
            </section>
          )}
        </div>
      )}
      <ScoreReaderShell
        headerLeading={
          !studio && take.scoreBytes ? (
            <Select
              id="listeningVersion"
              aria-label={t('演奏版本')}
              size="sm"
              disabled={busy}
              wrapperClassName="max-w-full"
              value={track === 'score' ? 'score' : take.model}
              onValueChange={(value) => {
                const nextTrack: TrackKey = value === 'score' ? 'score' : 'final_restored';
                if (onTrackChange) onTrackChange(nextTrack);
                else useStudioStore.getState().selectTrack(nextTrack);
              }}
            >
              <SelectOption value={take.model}>
                {take.model === 'rubato'
                  ? t(getRubatoStyle(take.rubatoStyleId).shortKey)
                  : formatTakeModelLabel(take.model, take.rubatoStyleId, t)}
              </SelectOption>
              <SelectOption value="score">{t('原谱演奏')}</SelectOption>
            </Select>
          ) : <h2>{t('跟着谱子听')}</h2>
        }
        bars={bars}
        getTime={getPianoTime}
        onSeek={seekPiano}
        playing={playing}
        subscribe={subscribePiano}
        midi={midi}
        notes={strikes}
        bookTitle={scoreTitle || title}
        bookKey={name ? <KeyName text={name} /> : undefined}
        harmony={{
          enabled: showHarmony,
          degrees,
          onToggleHarmony: toggleHarmony,
          onToggleDegrees: toggleDegrees,
          data: harmony,
        }}
        annotations={
          annotationScoreKey
            ? { enabled: annotationsVisible, onToggle: toggleAnnotationsVisible }
            : undefined
        }
        scorePanel={
          <FollowScorePanel
            recording={recording}
            playing={playing}
            harmony={showHarmony ? harmony : undefined}
            degrees={degrees}
            scoreKey={annotationScoreKey || undefined}
            showAnnotations={annotationsVisible}
            onTimeline={receive}
          />
        }
        measureOffset={!studio}
        measureDeps={[!!count, !!queue, ready, loading]}
      />
    </section>
  );
}
