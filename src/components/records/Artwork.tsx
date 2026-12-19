import { memo, useState } from 'react';
import previews from '../../../catalog/works/sample-openings.json';
import { albums } from '../../store/recordPlayer';
import { coverDesign, type EditionArt } from './coverDesign';
import { Print } from './Print';
import bachPrelude from '../../assets/records/bwv846.webp';
import needle from '../../assets/brand/needle.svg';

interface JacketProps {
  id?: number;
  albumId?: string;
  scoreId?: string;
  art?: EditionArt;
  title?: string;
  subtitle?: string;
  priority?: boolean;
}

const samples = previews as Record<string, Required<Omit<JacketProps, 'id' | 'scoreId' | 'priority'>>>;
const local = { albumId: 'short_etude', title: 'Opuslin', subtitle: 'Lune Miniature', art: undefined };

function caption(text: string) {
  let width = 0;
  const chars = Array.from(text);
  for (const [i, ch] of chars.entries()) {
    width += /[\u2e80-\u9fff]/.test(ch) ? 1 : /[il. ·,]/.test(ch) ? 0.26 : 0.56;
    if (width > 18) return chars.slice(0, i).join('').trimEnd() + '…';
  }
  return text;
}

export const Jacket = memo(function Jacket({ id = 0, albumId, scoreId, art, title, subtitle, priority = false }: JacketProps) {
  const [missingArt, setMissingArt] = useState(false);
  const sample = samples[albums[id]?.score] ?? local;
  const name = title ?? sample.title;
  const work = subtitle ?? sample.subtitle;
  const key = albumId ?? (title || subtitle ? name + '/' + work : sample.albumId);
  // The single names BWV 846. Other pieces and the complete WTC volume keep the album sleeve.
  const piece = scoreId ?? (!albumId && !title && !subtitle ? albums[id]?.score : undefined);
  if (piece === 'bach_wtc1_prelude1' && !missingArt) {
    return (
      <span className="jacket single-sleeve" data-sleeve={key} aria-hidden="true">
        <img
          src={bachPrelude}
          width="768"
          height="768"
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          onError={() => setMissingArt(true)}
        />
      </span>
    );
  }
  const d = coverDesign(key, work, art ?? (key === sample.albumId ? sample.art : undefined));
  const length = Array.from(name).length;
  const size = Math.min(47, Math.floor(430 / length));
  return (
    <span className="jacket" data-sleeve={key} data-scene={d.scene} data-frame={d.frame} aria-hidden="true">
      <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
        <rect width="300" height="300" fill={d.ground} />
        <Print design={d} />
        <rect width="300" height="84" fill={d.ground} />
        <g fill={d.type} fontFamily="Baskerville, Times New Roman, Songti SC, serif">
          <text x="16" y="50" fontSize={size} letterSpacing={length > 12 ? '-.015em' : '-.052em'}>
            {name}
          </text>
          <text x="18" y="77" fontSize="14" fontStyle="italic">
            {caption(work)}
          </text>
          <text
            x="283"
            y="21"
            fontSize="8.5"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
            fontWeight="600"
            letterSpacing=".8"
          >
            OP · {d.serial}
          </text>
        </g>
      </svg>
    </span>
  );
});

export function Vinyl(props: JacketProps) {
  return (
    <span className="vinyl" aria-hidden="true">
      <span className="record">
        <span className="disc-sticker">
          <img src={needle} width={100} height={100} decoding="async" alt="" />
        </span>
      </span>
      <Jacket {...props} />
    </span>
  );
}
