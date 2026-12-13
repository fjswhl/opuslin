import { useScoreArtwork } from '../repertoire/albumIndex';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Download, Pause, Play, RotateCcw } from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { measureGrid, type MeasureTime } from '../../engine/scoreStructure';
import { display, t } from '../../i18n';
import { fmtTime, useStudioStore } from '../../store/useStudioStore';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { Vinyl } from '../records/Artwork';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony } from '../HarmonyAnalysis';
import { atTime } from '../../engine/followScore';
import { PlaybackKeyboard } from './PlaybackKeyboard';
import type { useAlbumTracks } from './useAlbumTracks';

export function MusicDesk({
  title,
  artist,
  album,
  queue,
  tracks,
  cover,
  actions,
  footer,
  studio = false,
}: {
  title: string;
  artist: ReactNode;
  album?: ReactNode;
  queue?: ReactNode;
  tracks?: ReturnType<typeof useAlbumTracks>;
  cover: number;
  actions?: ReactNode;
  footer?: ReactNode;
  studio?: boolean;
}) {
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
  const strikes = track === 'score' || !take?.midi
    ? notes
    : track === 'pianoflow_raw' ? take.midi.raw : take.midi.restored;
  const clock = track === 'final_restored' && take.scoreClock ? take.scoreClock : notes;
  const harmony = useHarmony(false);
  const [layout, printed] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => printed({ clock, bars }), [clock]);
  const bars = useMemo(
    () => measureGrid(midi, clock, duration, layout?.clock === clock ? layout.bars : undefined),
    [midi, clock, duration, layout],
  );
  const [position, move] = useState(0);
  const [isStart, atStart] = useState(true);
  const disabled = busy || !ready;
  const count = bars.length;
  const idx = Math.min(count - 1, Math.max(0, position));
  useEffect(() => {
    function update() {
      const now = pianoPlayer.getCurrentTime();
      move(Math.max(0, atTime(bars, now)));
      atStart(now < 0.08);
    }
    update();
    const timer = window.setInterval(update, 130);
    return () => clearInterval(timer);
  }, [bars]);
  function navigate(by: number) {
    // Another tap or a note seek can precede the next display refresh.
    const current = Math.max(0, atTime(bars, pianoPlayer.getCurrentTime()));
    const bar = bars[current + by];
    if (!bar) return;
    useStudioStore.getState().seekTo(bar.start);
    move(current + by);
    atStart(bar.start < 0.08);
  }
  if (!count) return <p role="alert">{t('这份乐谱没有可跟随的小节。')}</p>;
  return (
    <section className={'music-desk' + (studio ? ' desk-studio' : '')}>
      {!studio && (
        <div className="piece-identity">
          <div className="piece-art">
            <Vinyl {...(artwork ?? { id: cover, subtitle: cover === 4 ? 'Piano music' : undefined })} />
          </div>
          <div className="piece-name">
            <p>{artist}</p>
            <h1>
              {title.split(' · ').map((part, i) => (
                <span className="title-part" key={i}>
                  {i > 0 ? ' · ' : ''}
                  {part}
                </span>
              ))}
            </h1>
            <span>
              {fmtTime(duration)} · {t('{0} 小节', count)}
            </span>
          </div>
          {album && <div className="piece-album">{album}{tracks?.picker}</div>}
          <div className="piece-play" data-album={!!tracks}>
            {tracks?.previous}
            <Button size="lg" disabled={disabled} onClick={() => useStudioStore.getState().togglePlay()}>
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              <span>{playing ? t('暂停') : !ready ? t('准备音色…') : isStart ? t('播放全曲') : t('继续听')}</span>
            </Button>
            {tracks?.next}
            {!isStart && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('从头听')}
                onClick={() => useStudioStore.getState().playFrom(0)}
              >
                <RotateCcw />
              </Button>
            )}
            {actions}
          </div>
          {queue}
          {!ready && (
            <div className="muted" role="status">
              {display(status)}
              {!loading && (
                <Button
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
          <div className="piece-options">
            <Button variant="outline" onClick={() => useStudioStore.getState().downloadMidi()}>
              <Download />
              {t('下载 MIDI')}
            </Button>
            {footer}
          </div>
        </div>
      )}
      <div className="desk-reader">
        <div className="desk-header">
          {!studio && take.scoreBytes ? (
            <Select
              id="listeningVersion"
              aria-label={t('演奏版本')}
              size="sm"
              disabled={busy}
              value={track === 'score' ? 'score' : 'virtuosonet'}
              onValueChange={value => useStudioStore.getState().selectTrack(
                value === 'score' ? 'score' : 'final_restored',
              )}
            >
              <SelectOption value="virtuosonet">VirtuosoNet</SelectOption>
              <SelectOption value="score">{t('原谱演奏')}</SelectOption>
            </Select>
          ) : <h2>{t('跟着谱子听')}</h2>}
          <small>{t('点击音符可定位播放')}</small>
          <div className="page-turn">
            <Button
              size="icon"
              variant="ghost"
              disabled={idx <= 0}
              aria-label={t('上一小节')}
              onClick={() => navigate(-1)}
            >
              <ChevronLeft />
            </Button>
            <span>
              {idx + 1} / {count}
            </span>
            <Button
              size="icon"
              variant="ghost"
              disabled={idx >= count - 1}
              aria-label={t('下一小节')}
              onClick={() => navigate(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
        <div className="score-stage">
          <FollowScorePanel harmony={harmony} degrees={false} onTimeline={receive} />
          <PlaybackKeyboard midi={midi} notes={strikes} />
        </div>
      </div>
    </section>
  );
}
