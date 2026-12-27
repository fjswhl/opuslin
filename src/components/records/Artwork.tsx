import { memo, useState, type ReactNode } from 'react';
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

const samples = previews as Record<
  string,
  Required<Omit<JacketProps, 'id' | 'scoreId' | 'priority'>>
>;
const local = {
  albumId: 'short_etude',
  title: 'Opuslin',
  subtitle: 'Lune Miniature',
  art: undefined,
};
const xml = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function svgStr(node: ReactNode): string {
  if (!node || typeof node !== 'object') return '';
  if (Array.isArray(node)) return node.map(svgStr).join('');
  const { type, props } = node as { type?: unknown; props?: Record<string, unknown> };
  if (!type || !props) return '';
  if (typeof type !== 'string')
    return svgStr(typeof type === 'function' ? type(props) : (props.children as ReactNode));
  let a = '';
  for (const k in props) {
    const v = props[k];
    if (k !== 'children' && v != null && v !== false)
      a += ` ${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${v}"`;
  }
  const c = svgStr(props.children as ReactNode);
  return c ? `<${type}${a}>${c}</${type}>` : `<${type}${a}/>`;
}

function caption(text: string) {
  let width = 0;
  const chars = Array.from(text);
  for (const [i, ch] of chars.entries()) {
    width += /[\u2e80-\u9fff]/.test(ch) ? 1 : /[il. ·,]/.test(ch) ? 0.26 : 0.56;
    if (width > 18) return chars.slice(0, i).join('').trimEnd() + '…';
  }
  return text;
}

export const Jacket = memo(function Jacket({
  id = 0,
  albumId,
  scoreId,
  art,
  title,
  subtitle,
  priority = false,
}: JacketProps) {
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
  if (piece === 'jingle_bells_romantic' || key === 'christmas-2026') {
    return (
      <span className="jacket" data-sleeve="christmas-2026" data-scene="holiday" aria-hidden="true">
        <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect width="300" height="300" fill="#153f35" />
          <g fill="#f6e7c3" fontFamily="Baskerville, Times New Roman, Songti SC, serif">
            <text x="16" y="50" fontSize="46" letterSpacing="-.04em">
              Noël
            </text>
            <text x="18" y="75" fontSize="14" fontStyle="italic">
              Jingle Bells · D♭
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
              OP · 1225
            </text>
          </g>
          <rect x="0" y="88" width="300" height="212" fill="#0d2923" />
          <circle cx="150" cy="212" r="76" fill="none" stroke="#2c6656" strokeWidth="1.4" />
          <circle
            cx="150"
            cy="212"
            r="54"
            fill="none"
            stroke="#c99c4e"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path d="M150 118 L188 184 L112 184 Z" fill="#1e594a" />
          <path d="M150 146 L202 224 L98 224 Z" fill="#2a725e" />
          <path d="M150 176 L216 262 L84 262 Z" fill="#194a3e" />
          <rect x="145" y="262" width="10" height="22" rx="1.5" fill="#c99c4e" />
          <path
            d="M150 100 L153.5 110.5 L164 114 L153.5 117.5 L150 128 L146.5 117.5 L136 114 L146.5 110.5 Z"
            fill="#f7cf79"
          />
          <circle cx="150" cy="206" r="10.5" fill="#e14821" />
          <circle cx="122" cy="236" r="4.5" fill="#f7cf79" />
          <circle cx="178" cy="236" r="4.5" fill="#f7cf79" />
          <circle cx="150" cy="172" r="3.5" fill="#f6e7c3" />
        </svg>
      </span>
    );
  }
  const d = coverDesign(key, work, art ?? (key === sample.albumId ? sample.art : undefined));
  const length = Array.from(name).length;
  const size = Math.min(47, Math.floor(430 / length));
  const src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="300" fill="${d.ground}"/>${svgStr(Print({ design: d }))}<rect width="300" height="84" fill="${d.ground}"/><g fill="${d.type}" font-family="Baskerville, Times New Roman, Songti SC, serif"><text x="16" y="50" font-size="${size}" letter-spacing="${length > 12 ? '-.015em' : '-.052em'}">${xml(name)}</text><text x="18" y="77" font-size="14" font-style="italic">${xml(caption(work))}</text><text x="283" y="21" font-size="8.5" text-anchor="end" font-family="ui-monospace, monospace" font-weight="600" letter-spacing=".8">OP · ${d.serial}</text></g></svg>`,
    );
  return (
    <span
      className="jacket"
      data-sleeve={key}
      data-scene={d.scene}
      data-frame={d.frame}
      aria-hidden="true"
    >
      <img
        src={src}
        width={300}
        height={300}
        alt=""
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
      />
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
