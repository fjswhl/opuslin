import { memo } from 'react';
import previews from '../../../catalog/works/sample-openings.json';
import { albums } from '../../store/recordPlayer';
import { coverDesign, type EditionArt } from './coverDesign';
import { Print } from './Print';

interface JacketProps {
  id?: number;
  albumId?: string;
  art?: EditionArt;
  title?: string;
  subtitle?: string;
}

const samples = previews as Record<string, Required<Omit<JacketProps, 'id'>>>;
const local = { albumId: 'short_etude', title: 'Pianora', subtitle: 'Lune Miniature', art: undefined };

function caption(text: string) {
  let width = 0;
  const chars = Array.from(text);
  for (const [i, ch] of chars.entries()) {
    width += /[\u2e80-\u9fff]/.test(ch) ? 1 : /[il. ·,]/.test(ch) ? 0.26 : 0.56;
    if (width > 18) return chars.slice(0, i).join('').trimEnd() + '…';
  }
  return text;
}

export const Jacket = memo(function Jacket({ id = 0, albumId, art, title, subtitle }: JacketProps) {
  const sample = samples[albums[id]?.score] ?? local;
  const name = title ?? sample.title;
  const work = subtitle ?? sample.subtitle;
  const key = albumId ?? (title || subtitle ? name + '/' + work : sample.albumId);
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
            PN · {d.serial}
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
          <b>pianora.</b>
          <span>STEREO</span>
        </span>
      </span>
      <Jacket {...props} />
    </span>
  );
}
