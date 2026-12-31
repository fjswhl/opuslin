import { Jacket } from '../records/Artwork';
import { albumArt, type Album } from './albumIndex';

export function AlbumCover({ album }: { album: Album }) {
  const front = <Jacket {...albumArt(album)} />;
  const last = album.tracks.at(-1)?.source;
  if (!last) return front;
  const middle = album.tracks[Math.floor(album.tracks.length / 2)].source;
  return (
    <span className="series-cover" aria-hidden="true">
      {front}
      {middle && <Jacket {...albumArt(middle)} />}
      <Jacket {...albumArt(last)} />
    </span>
  );
}
