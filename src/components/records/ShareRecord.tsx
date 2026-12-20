import { albums, currentTime, seconds } from '../../store/recordPlayer';
import { publicRecord } from '../../store/listeningHistory';
import { t } from '../../i18n';
import { SharePopover } from '../music/SharePopover';

export function ShareRecord({ index }: { index: number }) {
  const album = albums[index];
  return (
    <SharePopover
      title={t(album.title)}
      subtitle={`${album.artist} · ${album.opus}`}
      getTime={currentTime}
      duration={seconds(index)}
      buildUrl={({ time }) => publicRecord(index, time)}
    />
  );
}
