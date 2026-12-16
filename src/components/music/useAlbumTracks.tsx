import { useEffect, useMemo, useRef } from 'react';
import { SkipBack, SkipForward } from 'lucide-react';
import { t, useLocale } from '../../i18n';
import { useScoreStore } from '../../store/useScoreStore';
import { trackTitle, useAlbumIndex } from '../repertoire/albumIndex';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';

export function useAlbumTracks(id: string | undefined, ready: boolean, busy: boolean) {
  const chinese = useLocale() === 'zh-CN';
  const { index } = useAlbumIndex(!!id);
  const playback = useScoreStore((s) => s.albumPlayback);
  const album = playback?.albumId ? index?.byId.get(playback.albumId) : id ? index?.byScore.get(id) : undefined;
  const tracks = useMemo(() => {
    const chosen = new Set(playback?.ids);
    return (
      album?.tracks.flatMap((track, i) => {
        const score = track.scores.find((s) => s[0] === id || chosen.has(s[0])) ?? track.scores[0];
        return score ? [{ id: score[0], title: [track.label, trackTitle(track, chinese)].filter(Boolean).join(' '), number: i + 1 }] : [];
      }) ?? []
    );
  }, [id, album, chinese, playback]);
  const position = tracks.findIndex((s) => s.id === id);
  const focus = useRef('');
  useEffect(() => {
    if (!ready || !focus.current) return;
    const target = document.getElementById(focus.current);
    if (document.activeElement === document.body)
      (target?.matches(':enabled') ? target : document.getElementById('albumTrack'))?.focus({
        preventScroll: true,
      });
    focus.current = '';
  }, [ready]);
  if (!id || !album || position < 0 || tracks.length < 2) return;

  function play(next: string, origin: string, returning = false) {
    if (busy || !ready || next === id) return;
    focus.current = origin;
    void useScoreStore.getState().selectPreset(next, true, {
      albumId: playback?.albumId,
      ids: tracks.map((track) => track.id),
      continuous: !!playback?.continuous && !returning,
      daCapo: playback?.daCapo && !returning,
    });
  }
  function skip(direction: -1 | 1) {
    const returning = !!playback?.continuous && playback.daCapo && position + direction === tracks.length;
    const next = tracks[returning ? 0 : position + direction];
    const buttonId = direction < 0 ? 'albumPrevious' : 'albumNext';
    const label = t(direction < 0 ? '作品集上一首' : '作品集下一首');
    const Icon = direction < 0 ? SkipBack : SkipForward;
    return (
      <Button
        id={buttonId}
        className="album-skip"
        size="icon"
        variant="ghost"
        disabled={busy || !next}
        aria-label={label}
        title={next ? label + ' · ' + next.title : label}
        onClick={(event) => play(next.id, event.detail ? '' : buttonId, returning)}
      >
        <Icon aria-hidden fill="currentColor" />
      </Button>
    );
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  const current = tracks[position];
  const picker = (
    <Select
      id="albumTrack"
      aria-label={t('切换作品集曲目')}
      title={t('切换作品集曲目')}
      value={id}
      disabled={busy}
      wrapperClassName="album-picker"
      onValueChange={(value) => play(value, 'albumTrack')}
      valueLabel={`${pad(current.number)} / ${pad(album.tracks.length)}`}
    >
      {tracks.map((track) => (
        <SelectOption value={track.id} key={track.id}>
          {pad(track.number)}　{track.title}
        </SelectOption>
      ))}
    </Select>
  );
  return { previous: skip(-1), next: skip(1), picker };
}
