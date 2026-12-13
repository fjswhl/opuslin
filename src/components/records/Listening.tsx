import { useEffect, useRef, useState } from 'react';
import { Midi } from '@tonejs/midi';
import { PlaybackKeyboard } from '../music/PlaybackKeyboard';
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  SlidersHorizontal,
  AudioLines,
  BookOpen,
  ChevronDown,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { Popover } from 'radix-ui';
import positions from '../../assets/records/positions.json';
import { getLocale, t } from '../../i18n';
import { composerHref, type ReturnPage } from '../../navigation';
import { useAlbumIndex } from '../repertoire/albumIndex';
import {
  albumIndex,
  albumInfo,
  albums,
  audioTime,
  excerpt,
  mountAudio,
  previewAudio,
  scoreTime,
  togglePreview,
  useRecords,
  variants,
} from '../../store/recordPlayer';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Jacket, Vinyl } from './Artwork';
import { Caption, FavoriteButton } from './Collection';

const scores = import.meta.glob<string>('../../assets/records/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const downloads = import.meta.glob<string>('../../assets/records/*.mid', {
  eager: true,
  query: '?url',
  import: 'default',
});
const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export function PreviewAudio() {
  return (
    <audio
      ref={mountAudio}
      preload="none"
      onEnded={() => useRecords.getState().pause()}
      onPlay={(event) => {
        if (event.currentTarget.paused) return;
        if (useRecords.getState().studio) event.currentTarget.pause();
        else useRecords.setState({ playing: true, failed: false });
      }}
      onPause={(e) => {
        if (e.currentTarget.paused && e.currentTarget.dataset.clip === useRecords.getState().clip)
          useRecords.setState({ playing: false });
      }}
      onError={() => useRecords.setState({ playing: false, failed: true })}
    />
  );
}
function PreviewButton() {
  const playing = useRecords((s) => s.playing);
  return (
    <Button
      className="sample-play"
      size="icon"
      aria-label={playing ? t('暂停') : t('播放')}
      onClick={() => togglePreview()}
    >
      {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
    </Button>
  );
}
function Progress() {
  const clip = useRecords((s) => s.clip);
  const initial = albums[albumIndex(clip)].seconds;
  const slider = useRef<HTMLInputElement>(null);
  const now = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const audio = previewAudio();
    if (!audio) return;
    const update = () => {
      const length = Number.isFinite(audio.duration) ? audio.duration : initial;
      if (!slider.current || !now.current || !end.current) return;
      slider.current.max = String(length);
      slider.current.value = String(audio.currentTime);
      slider.current.style.setProperty('--played', (audio.currentTime / length) * 100 + '%');
      now.current.textContent = clock(audio.currentTime);
      end.current.textContent = clock(length);
    };
    const events = ['loadedmetadata', 'timeupdate', 'seeked', 'emptied'];
    events.forEach((name) => audio.addEventListener(name, update));
    update();
    return () => events.forEach((name) => audio.removeEventListener(name, update));
  }, [initial, clip]);
  return (
    <div className="sample-progress">
      <span ref={now}>0:00</span>
      <Slider
        aria-label={t('播放位置')}
        ref={slider}
        min={0}
        max={initial}
        step={0.01}
        defaultValue={0}
        onChange={(e) => useRecords.getState().seek(e.currentTarget.valueAsNumber)}
      />
      <span ref={end}>{clock(initial)}</span>
    </div>
  );
}
function VersionChoices() {
  const clip = useRecords((s) => s.clip);
  const selected = clip.startsWith('bwv846-')
    ? Number(clip.at(-1))
    : clip.endsWith('rit')
      ? 2
      : clip.endsWith('lastbeat')
        ? 1
        : 0;
  return (
    <div className="version-choices" role="group" aria-label={t('演奏版本')}>
      {variants.map((variant, i) => (
        <Button
          variant="outline"
          aria-pressed={selected === i}
          key={variant}
          onClick={() => useRecords.getState().compare(i)}
        >
          {t(variant)}
        </Button>
      ))}
    </div>
  );
}

export function RecordBar({ expanded, returnTo }: { expanded: boolean; returnTo: ReturnPage }) {
  const id = useRecords((s) => albumIndex(s.clip));
  const failed = useRecords((s) => s.failed);
  const link = expanded ? '#' + returnTo : '#listen';
  function next(direction: number) {
    useRecords.getState().play(albums[(id + direction + albums.length) % albums.length].sample, 0);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.defaultPrevented && e.target === document.body) {
        e.preventDefault();
        togglePreview();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <div className="record-bar" role="region" aria-label={t('唱片试听')}>
      {failed && (
        <p className="sample-error" role="alert">
          {t('片段未能播放，请再试一次。')}
        </p>
      )}
      <div className="sample-title">
        <a href={link} aria-label={expanded ? t('收起播放器') : t('展开播放器')}>
          <Jacket id={id} />
          <Caption index={id} />
        </a>
        <FavoriteButton score={albumInfo(id)} />
      </div>
      <div className="preview-controls">
        <Button size="icon" variant="ghost" aria-label={t('上一首')} onClick={() => next(-1)}>
          <SkipBack fill="currentColor" />
        </Button>
        <PreviewButton />
        <Button size="icon" variant="ghost" aria-label={t('下一首')} onClick={() => next(1)}>
          <SkipForward fill="currentColor" />
        </Button>
      </div>
      <Progress />
      <div className="player-more">
        {id === 0 && !expanded && (
          <Popover.Root>
            <Popover.Trigger asChild>
              <Button variant="ghost" size="icon" aria-label={t('演奏版本')}>
                <SlidersHorizontal />
              </Button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                className="record-menu version-picker"
                sideOffset={20}
                collisionPadding={12}
                align="end"
                aria-label={t('演奏版本')}
              >
                <p>{t('演奏版本')}</p>
                <VersionChoices />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        )}
        <Button asChild className="player-open" variant="ghost" size="icon">
          <a href={link} aria-label={expanded ? t('收起播放器') : t('展开播放器')}>
            {expanded ? <ChevronDown /> : <ListMusic />}
          </a>
        </Button>
      </div>
    </div>
  );
}
// HTMLMediaElement rounds seek positions to microseconds. Round the
// inverse timing map at note boundaries before choosing the previous note.
function activeNote(clip: string) {
  const time = scoreTime(previewAudio()?.currentTime ?? 0, clip);
  return Math.min(63, Math.floor(time * 4 + 0.0001));
}

async function readPreviewKeys(clip: string) {
  const response = await fetch(downloads['../../assets/records/' + clip + '.mid']);
  const midi = new Midi(await response.arrayBuffer());
  const notes = midi.tracks.flatMap(track => track.notes.map(n => ({
    p: n.midi, s: n.time, d: n.duration, v: Math.round(n.velocity * 127),
  })));
  return { clip, midi, notes };
}

const previewTime = () => previewAudio()?.currentTime ?? 0;

function PreviewSheet({ clip }: { clip: string }) {
  const [keys, setKeys] = useState<Awaited<ReturnType<typeof readPreviewKeys>>>();
  useEffect(() => {
    let mounted = true;
    if (clip.startsWith('bwv846-')) {
      readPreviewKeys(clip).then(data => { if (mounted) setKeys(data); }).catch(() => {
        // A missing optional MIDI must not interrupt the recorded audio.
      });
    }
    return () => { mounted = false; };
  }, [clip]);
  const [n, count] = useState(() => (window.innerWidth <= 700 ? 1 : 2));
  const [note, show] = useState(() => activeNote(clip));
  useEffect(() => {
    const resize = () => count(window.innerWidth <= 700 ? 1 : 2);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    const audio = previewAudio();
    if (!audio) return;
    let frame = 0;
    const update = () => {
      const next = activeNote(clip);
      show(next);
    };
    function tick() {
      update();
      frame = requestAnimationFrame(tick);
    }
    const run = () => {
      cancelAnimationFrame(frame);
      if (!audio.paused) tick();
      else update();
    };
    const events = ['playing', 'pause', 'seeking', 'seeked', 'loadedmetadata'];
    events.forEach((name) => audio.addEventListener(name, run));
    run();
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((name) => audio.removeEventListener(name, run));
    };
  }, [clip]);
  const row = Math.floor(note / (16 * n)) * n;
  const key = (n + '-' + row) as keyof typeof positions;
  const xs = positions[key];
  const min = clip.includes('-3-4-') ? 32 : 0;
  const max = clip.includes('-1-2-') ? 31 : 63;
  function seek(index: number) {
    useRecords.getState().seek(audioTime(Math.min(max, Math.max(min, index)) / 4, clip));
  }
  return (
    <div className="stage-paper">
      <Button
        variant="ghost"
        className="sample-staff"
        aria-label={t('点击音符可定位播放')}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            seek(activeNote(clip) + (e.key === 'ArrowLeft' ? -1 : 1));
          }
        }}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - box.left) / box.width) * 100;
          const nearest = xs.reduce(
            (best, value, i) => (Math.abs(value - x) < Math.abs(xs[best] - x) ? i : best),
            0,
          );
          seek(row * 16 + (e.detail ? nearest : 0));
        }}
      >
        <img src={scores['../../assets/records/bwv846-' + key + '.svg']} alt="" draggable={false} />
        <i style={{ left: xs[note - row * 16] + '%' }} />
      </Button>
      {keys?.clip === clip && <PlaybackKeyboard midi={keys.midi} notes={keys.notes} clock={previewTime} />}
    </div>
  );
}

export function Listening({
  openScore,
  returnTo,
}: {
  openScore: (id: string) => void;
  returnTo: ReturnPage;
}) {
  const clip = useRecords((s) => s.clip);
  const id = albumIndex(clip);
  const album = albums[id];
  const [sheet, setSheet] = useState(true);
  const composer = useAlbumIndex().index?.byScore.get(album.score)?.composer;
  const credit = album.artist + (getLocale() === 'zh-CN' ? '　·　' + t(album.composer) : '');
  return (
    <section className="listening-view">
      <div className="listen-nav">
        <Button variant="ghost" asChild>
          <a href={'#' + returnTo}>
            <ArrowLeft />
            {t(returnTo === 'library' ? '返回唱片馆' : returnTo === 'records' ? '我的音乐' : returnTo === 'works' ? '作品目录' : returnTo === 'albums' ? '作品集' : returnTo === 'composers' ? '作曲家目录' : '作品')}
          </a>
        </Button>
        {clip.startsWith('bwv846-') && (
          <Button variant="ghost" asChild>
            <a href={downloads['../../assets/records/' + clip + '.mid']} download={clip + '.mid'}>
              <Download />
              {t('导出片段 MIDI')}
            </a>
          </Button>
        )}
      </div>
      <div className="listening-record">
        <Vinyl id={id} />
        <div className="record-info">
          <div className="kicker">
            <AudioLines />
            {excerpt(clip)}　/　{album.opus}
          </div>
          <h1>{t(album.title)}</h1>
          <p>{composer ? <a className="composer-link" href={composerHref(composer)}>{credit}</a> : credit}</p>
          {id === 0 && <VersionChoices />}
          <div className="album-actions">
            <PreviewButton />
            <FavoriteButton score={albumInfo(id)} />
            {id === 0 && (
              <Button variant="ghost" aria-pressed={sheet} onClick={() => setSheet(!sheet)}>
                <BookOpen />
                {t('随奏谱')}
              </Button>
            )}
            <Button variant="outline" onClick={() => openScore(album.score)}>
              {t('打开全曲')}
              <ArrowUpRight />
            </Button>
          </div>
        </div>
      </div>
      {id === 0 && sheet && <PreviewSheet clip={clip} />}
      <p className="record-credit">
        {id === 0 ? (
          'Mutopia · Shay Rojansky, Han-Wen Nienhuys, Tobias Erbsland & Javier Ruiz-Alma'
        ) : id === 1 ? (
          'Mutopia · Evin Robertson'
        ) : id === 4 ? (
          'Pianora'
        ) : (
          <>
            Mutopia · {id === 2 ? 'Alejandro Sierra' : 'Jeff Covey'} ·{' '}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
              CC BY-SA 3.0
            </a>
          </>
        )}
      </p>
    </section>
  );
}
