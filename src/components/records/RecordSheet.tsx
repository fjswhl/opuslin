import { useEffect, useState } from 'react';
import { Midi } from '@tonejs/midi';
import digests from '../../assets/score-playback/index.json';
import { listeningEdition } from '../../engine/listeningEdition';
import { albums, recordAudio, seconds, useRecords } from '../../store/recordPlayer';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony } from '../HarmonyAnalysis';
import type { Recording } from '../ScoreNoteSeek';
import { PlaybackKeyboard } from '../music/PlaybackKeyboard';

const assets = import.meta.glob<string>(['../../assets/records/full/*.sync.bin', '../../assets/score-playback/*.mid'], {
  eager: true, query: '?url&no-inline', import: 'default',
});

export async function loadRecording(id: number, signal: AbortSignal): Promise<Recording> {
  return {
    ...await loadScoreClock(albums[id].score, signal),
    duration: seconds(id),
    time: () => recordAudio()?.currentTime ?? 0,
    seek: useRecords.getState().seek,
  };
}

export async function loadScoreClock(score: keyof typeof digests, signal: AbortSignal,
  syncUrl = assets['../../assets/records/full/' + score + '.sync.bin'],
): Promise<Pick<Recording, 'midi' | 'notes' | 'loadPages'>> {
  const [midi, sync] = await Promise.all([
    fetch(assets['../../assets/score-playback/' + score + '.mid'], { signal }),
    fetch(syncUrl, { signal }),
  ]);
  if (!midi.ok || !sync.ok || !sync.body) throw Error('Missing score clock');
  const stream = sync.body.pipeThrough(new DecompressionStream('gzip'));
  const { digest, notes } = await new Response(stream).json();
  if (digest !== digests[score] || !notes?.length) throw Error('Mismatched recording');
  const { loadPages } = listeningEdition(score, digest, async () => { throw Error('Missing edition'); });
  return { midi: new Midi(await midi.arrayBuffer()), notes, loadPages };
}

export default function RecordSheet({ id }: { id: number }) {
  const [recording, setRecording] = useState<Recording>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const playing = useRecords(s => s.playing);
  const harmony = useHarmony(false);
  const album = albums[id];
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    loadRecording(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setRecording(data);
    }).catch(() => { if (!controller.signal.aborted) fail(true); });
    return () => controller.abort();
  }, [id, attempt]);

  return (
    <div className="stage-paper desk-reader" data-expanded="false">
      <div className="score-book">
        <div className="score-binding" aria-hidden="true" />
        <div className="score-ribbon" aria-hidden="true" />
        <div className="score-book-heading" aria-hidden="true">
          <span className="score-book-title"><span>{t(album.title)} · </span>{album.opus}</span>
        </div>
        {recording ? (
          <FollowScorePanel recording={recording} playing={playing} harmony={harmony} degrees={false} />
        ) : failed ? (
          <p role="alert">{t('随奏谱加载失败。')} <Button variant="outline" size="sm" onClick={() => retry(n => n + 1)}>{t('重试')}</Button></p>
        ) : <p role="status">{t('正在准备随奏谱…')}</p>}
      </div>
      {recording && <PlaybackKeyboard midi={recording.midi} notes={recording.notes} clock={recording.time} />}
    </div>
  );
}
