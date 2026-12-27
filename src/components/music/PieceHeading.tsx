import type { ReactNode } from 'react';
import { Vinyl } from '../records/Artwork';
import type { useScoreArtwork } from '../repertoire/albumLookup';

export function PieceHeading({
  artwork,
  cover,
  artist,
  title,
  priority,
  children,
}: {
  artwork?: ReturnType<typeof useScoreArtwork>;
  cover: number;
  artist: ReactNode;
  title: string;
  priority?: boolean;
  children?: ReactNode;
}) {
  const parts = title
    .split(' · ')
    .map((s) => s.trim())
    .filter(Boolean);
  const mainTitle = parts[0] ?? title;
  const subTitle = parts.slice(1).join(' · ');
  return (
    <>
      <div className="piece-art">
        <Vinyl
          {...(artwork ?? { id: cover, subtitle: cover === 4 ? 'Piano music' : undefined })}
          priority={priority}
        />
      </div>
      <div className="piece-name">
        <p className="piece-byline">{artist}</p>
        <div className="piece-title-stack" title={title}>
          <h1>{mainTitle}</h1>
          {subTitle && <p className="piece-subtitle">{subTitle}</p>}
        </div>
        {children}
      </div>
    </>
  );
}
