import { useCallback, useEffect, useMemo, useRef } from 'react';
import { ArrowUpRight, ListMusic, SkipBack, SkipForward } from 'lucide-react';
import { isCacheEligibleWithStoredPrefs } from '../../engine/audioCache';
import { ensureShuffleOrder, resolveAdjacentTrack } from '../../engine/playlist';
import { unlockPlayback } from '../../engine/playbackContext';
import { t, useLocale } from '../../i18n';
import {
  queueFromAlbumPlayback,
  usePlaybackStore,
  type PlaybackQueue,
} from '../../store/playbackStore';
import { rememberedShift } from '../../store/scoreKeys';
import { useScoreStore, type AlbumPlayback } from '../../store/useScoreStore';
import { albumTitle, trackTitle, useScoreAlbum } from '../repertoire/albumLookup';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';

interface ResolvedTrack {
  id: string;
  title: string;
  subtitle?: string;
  number: number;
}

function AlbumSkipButton({
  direction,
  ids,
  id,
  tracks,
  shuffleOrder,
  daCapo,
  busy,
  ready,
  playTrack,
}: {
  direction: -1 | 1;
  ids: string[];
  id: string;
  tracks: ResolvedTrack[];
  shuffleOrder?: string[];
  daCapo: boolean;
  busy: boolean;
  ready: boolean;
  playTrack: (nextId: string, origin: string, opts?: { returning?: boolean; shuffleOrder?: string[] }) => void;
}) {
  const mode = useScoreStore((s) => s.playbackMode);
  const step = resolveAdjacentTrack(ids, id, direction, mode, {
    shuffleOrder,
    daCapo,
  });
  const nextTrack = step.nextId ? tracks.find((item) => item.id === step.nextId) : undefined;
  const buttonId = direction < 0 ? 'albumPrevious' : 'albumNext';
  const label = t(direction < 0 ? '上一首' : '下一首');
  const Icon = direction < 0 ? SkipBack : SkipForward;
  return (
    <Button
      id={buttonId}
      className="album-skip"
      size="icon"
      variant="ghost"
      disabled={busy || !ready || !nextTrack}
      aria-label={label}
      title={nextTrack ? `${label} · ${nextTrack.title}` : label}
      onClick={(event) => {
        if (!nextTrack) return;
        playTrack(nextTrack.id, event.detail ? '' : buttonId, {
          returning: step.returning,
          shuffleOrder: step.shuffleOrder,
        });
      }}
    >
      <Icon aria-hidden fill="currentColor" />
    </Button>
  );
}

export function useAlbumTracks(id: string | undefined, ready: boolean, busy: boolean) {
  const locale = useLocale();
  const playback = useScoreStore((s) => s.albumPlayback);
  const isPlaylist = Boolean(playback?.playlistTitle && playback.tracks && playback.tracks.length >= 2);
  const album = useScoreAlbum(
    !isPlaylist ? id : undefined,
    !isPlaylist ? playback?.albumId : undefined,
  );

  const tracks = useMemo<ResolvedTrack[]>(() => {
    if (isPlaylist && playback?.tracks) {
      return playback.tracks.map((track, i) => ({
        id: track.id,
        title: track.title,
        subtitle: track.subtitle,
        number: i + 1,
      }));
    }
    const chosen = new Set(playback?.ids);
    return (
      album?.tracks.flatMap((track, i) => {
        const score = track.scores.find((s) => s[0] === id || chosen.has(s[0])) ?? track.scores[0];
        return score
          ? [{
              id: score[0],
              title: [track.label, trackTitle(track, locale)].filter(Boolean).join(' '),
              number: i + 1,
            }]
          : [];
      }) ?? []
    );
  }, [id, album, locale, playback, isPlaylist]);

  const ids = useMemo(() => tracks.map((track) => track.id), [tracks]);
  const position = id ? tracks.findIndex((s) => s.id === id) : -1;
  const focus = useRef('');

  useEffect(() => {
    if (!ready || !focus.current) return;
    const target = document.getElementById(focus.current);
    if (document.activeElement === document.body) {
      (target?.matches(':enabled') ? target : document.getElementById('albumTrack'))?.focus({
        preventScroll: true,
      });
    }
    focus.current = '';
  }, [ready]);

  const buildNextQueue = useCallback(
    (nextId: string, opts?: { returning?: boolean; shuffleOrder?: string[] }): AlbumPlayback => {
      const returning = !!opts?.returning;
      const mode = useScoreStore.getState().playbackMode;
      const order =
        opts?.shuffleOrder ??
        (mode === 'shuffle' ? ensureShuffleOrder(ids, nextId, playback?.shuffleOrder) : playback?.shuffleOrder);
      return {
        albumId: isPlaylist ? undefined : (playback?.albumId ?? album?.id),
        playlistTitle: isPlaylist ? playback?.playlistTitle : undefined,
        playlistHref: isPlaylist ? playback?.playlistHref : undefined,
        tracks: isPlaylist ? playback?.tracks : undefined,
        ids,
        continuous: !returning,
        shuffleOrder: order,
        daCapo: !isPlaylist && Boolean(playback?.daCapo ?? album?.daCapo) && !returning,
      };
    },
    [album?.daCapo, album?.id, ids, isPlaylist, playback?.albumId, playback?.daCapo, playback?.playlistHref, playback?.playlistTitle, playback?.shuffleOrder, playback?.tracks],
  );

  const playTrack = useCallback(
    (nextId: string, origin: string, opts?: { returning?: boolean; shuffleOrder?: string[] }) => {
      if (busy || !ready || !nextId || nextId === id) return;
      unlockPlayback();
      focus.current = origin;
      const nextAlbumPlayback = buildNextQueue(nextId, opts);
      const shift = rememberedShift('catalog:' + nextId);
      const canStartCacheNow = isCacheEligibleWithStoredPrefs(nextId, {
        semitones: shift.semitones,
        hasArrangement: Boolean(shift.arrangement),
      });
      if (canStartCacheNow) {
        usePlaybackStore.getState().playPiece(nextId, {
          queue: queueFromAlbumPlayback(nextAlbumPlayback),
        });
      }
      void useScoreStore.getState().selectPreset(nextId, !canStartCacheNow, nextAlbumPlayback);
    },
    [busy, ready, id, buildNextQueue],
  );

  const advance = useCallback(() => {
    if (!id || tracks.length < 2) return false;
    const activeMode = useScoreStore.getState().playbackMode;
    if (activeMode === 'repeat-one') return false;
    const step = resolveAdjacentTrack(ids, id, 1, activeMode, {
      shuffleOrder: playback?.shuffleOrder,
      daCapo: !isPlaylist && Boolean(playback?.daCapo ?? album?.daCapo),
      automatic: true,
    });
    if (!step.nextId || step.nextId === id) return false;
    const nextAlbumPlayback = buildNextQueue(step.nextId, {
      returning: step.returning,
      shuffleOrder: step.shuffleOrder,
    });
    const shift = rememberedShift('catalog:' + step.nextId);
    const canStartCacheNow = isCacheEligibleWithStoredPrefs(step.nextId, {
      semitones: shift.semitones,
      hasArrangement: Boolean(shift.arrangement),
    });
    if (canStartCacheNow) {
      usePlaybackStore.getState().playPiece(step.nextId, {
        queue: queueFromAlbumPlayback(nextAlbumPlayback),
      });
    }
    void useScoreStore.getState().selectPreset(step.nextId, !canStartCacheNow, nextAlbumPlayback);
    return true;
  }, [album?.daCapo, buildNextQueue, id, ids, isPlaylist, playback?.daCapo, playback?.shuffleOrder, tracks.length]);

  const daCapo = !isPlaylist && Boolean(playback?.daCapo ?? album?.daCapo);
  const albumId = isPlaylist ? undefined : (playback?.albumId ?? album?.id);
  const playlistTitle = isPlaylist ? playback?.playlistTitle : undefined;
  const playlistHref = isPlaylist ? playback?.playlistHref : undefined;
  const continuous = Boolean(playback?.continuous ?? true);
  const shuffleOrder = playback?.shuffleOrder;
  const playbackTracks = isPlaylist ? playback?.tracks : undefined;

  const queue = useMemo<PlaybackQueue | undefined>(() => {
    if (!id || position < 0 || tracks.length < 2) return undefined;
    return {
      albumId,
      playlistTitle,
      playlistHref,
      tracks: isPlaylist
        ? playbackTracks
        : tracks.map((tr) => ({ id: tr.id, title: tr.title, subtitle: tr.subtitle })),
      ids,
      continuous,
      shuffleOrder,
      daCapo,
    };
  }, [
    id,
    position,
    tracks,
    isPlaylist,
    albumId,
    playlistTitle,
    playlistHref,
    playbackTracks,
    ids,
    continuous,
    shuffleOrder,
    daCapo,
  ]);

  if (!id || position < 0 || tracks.length < 2 || !queue) return;

  const skip = (direction: -1 | 1) => (
    <AlbumSkipButton
      direction={direction}
      ids={ids}
      id={id}
      tracks={tracks}
      shuffleOrder={playback?.shuffleOrder}
      daCapo={daCapo}
      busy={busy}
      ready={ready}
      playTrack={playTrack}
    />
  );

  const totalCount = isPlaylist ? tracks.length : (album?.tracks.length ?? tracks.length);
  const padWidth = totalCount >= 100 ? 3 : 2;
  const pad = (n: number) => String(n).padStart(padWidth, '0');
  const current = tracks[position];
  const picker = (
    <Select
      id="albumTrack"
      aria-label={isPlaylist ? t('切换播放列表曲目') : t('切换作品集曲目')}
      title={isPlaylist ? t('切换播放列表曲目') : t('切换作品集曲目')}
      value={id}
      disabled={busy}
      wrapperClassName="album-picker"
      onValueChange={(value) => playTrack(value, 'albumTrack')}
      valueLabel={`${pad(current.number)} / ${pad(totalCount)}`}
    >
      {tracks.map((track) => (
        <SelectOption value={track.id} key={track.id}>
          {pad(track.number)}　{track.title}{track.subtitle ? ` · ${track.subtitle}` : ''}
        </SelectOption>
      ))}
    </Select>
  );

  const playlistLink = isPlaylist && playback?.playlistTitle ? (
    playback.playlistHref ? (
      <Button asChild variant="ghost" className="album-link">
        <a href={playback.playlistHref}>
          <ListMusic aria-hidden />
          <span>{t('播放列表 · {0}', playback.playlistTitle)}</span>
          <ArrowUpRight aria-hidden />
        </a>
      </Button>
    ) : (
      <span className="playlist-label">
        <ListMusic aria-hidden />
        <span>{t('播放列表 · {0}', playback.playlistTitle)}</span>
      </span>
    )
  ) : undefined;

  const nextStep = resolveAdjacentTrack(ids, id, 1, useScoreStore.getState().playbackMode, {
    shuffleOrder: playback?.shuffleOrder,
    daCapo,
  });
  const nextTrackId = nextStep.nextId && nextStep.nextId !== id ? nextStep.nextId : undefined;
  const albumName = isPlaylist ? playback?.playlistTitle : (album ? albumTitle(album, locale) : undefined);

  return {
    previous: skip(-1),
    next: skip(1),
    picker,
    playlistLink,
    isPlaylist,
    advance,
    nextTrackId,
    albumName,
    queue,
  };
}
