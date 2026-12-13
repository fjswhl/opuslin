import { memo } from 'react';
const nums = (n: number) => Array.from({ length: n }, (_, i) => i);
export const Jacket = memo(function Jacket({
  id = 0,
  title,
  subtitle,
}: {
  id?: number;
  title?: string;
  subtitle?: string;
}) {
  const colors = [
    ['#d54a26', '#f9e8c0', '#172836'],
    ['#164339', '#eedac0', '#ee8a73'],
    ['#e9ba51', '#283b5b', '#f9ecca'],
    ['#3c628f', '#ffca91', '#162934'],
    ['#523847', '#f1c6b5', '#f7ac63'],
  ][id];
  const [bg, fg, ink] = colors;
  return (
    <span className={'jacket j' + id} aria-hidden="true">
      <svg viewBox="0 0 300 300">
        <rect width="300" height="300" fill={bg} />
        {id === 0 && (
          <>
            <circle cx="205" cy="166" r="92" fill="#efaf61" />
            <g transform="translate(-18 163) rotate(-11 132 154)">
              {nums(14).map((i) => (
                <g key={i} transform={'translate(' + i * 25 + ' ' + (i % 7 < 4 ? 20 * i : 16 * i) + ')'}>
                  <path
                    d={
                      'M0 ' +
                      (-i * 18 + 56 * Math.sin(i * 0.48)) +
                      ' v310 H24 V' +
                      (-i * 18 + 56 * Math.sin(i * 0.48)) +
                      'Z'
                    }
                    fill={fg}
                  />
                  {![2, 6].includes(i % 7) && (
                    <path
                      d={'M15 ' + (-i * 18 + 56 * Math.sin(i * 0.48)) + ' h16 v84 l-3 5 h-13Z'}
                      fill={ink}
                    />
                  )}
                </g>
              ))}
            </g>
            <path d="M-10 173 Q68 248 157 169 T326 62 V338 H-10Z" fill={ink} />
            {nums(14).map((k) => (
              <path
                key={k}
                d={
                  'M-12 ' +
                  (196 + k * 8) +
                  ' Q68 ' +
                  (268 + k * 8) +
                  ' 157 ' +
                  (190 + k * 8) +
                  ' T330 ' +
                  (86 + k * 8)
                }
                stroke={fg}
                strokeWidth={1.05}
                fill="none"
              />
            ))}
          </>
        )}
        {id === 1 && (
          <>
            <circle cx="202" cy="135" r="57" fill={ink} />
            <path d="M0 205Q60 95 180 183T300 121V310H0Z" fill="#8caa84" />
            <path d="M0 154Q104 198 138 228T300 135V310H0Z" fill="#226558" />
            {nums(27).map((i) => (
              <path
                key={i}
                d={
                  'M-8 ' +
                  (174 + i * 5) +
                  'Q122 ' +
                  (180 + i * 6) +
                  ' 144 ' +
                  (196 + i * 6) +
                  'T311 ' +
                  (155 + i * 6)
                }
                stroke={fg}
                fill="none"
                strokeWidth="1.5"
              />
            ))}
          </>
        )}
        {id === 2 && (
          <>
            {nums(6).map((i) => (
              <g key={i} transform={'translate(' + i * 60 + ' 98)'}>
                <path d="M0 205V60Q0 0 60 0V205Z" fill={fg} />
                <path d="M13 205V89Q13 36 60 36V205Z" fill={ink} />
                <path d="M26 205V103Q26 68 60 68V205Z" fill="#b0442c" />
              </g>
            ))}
            <circle cx="250" cy="104" r="28" fill="#b0442c" />
          </>
        )}
        {id === 3 && (
          <g transform="translate(145 200) rotate(-26)">
            {nums(17).map((i) => (
              <ellipse
                key={i}
                cx={i * 7 - 60}
                cy="0"
                rx="59"
                ry={86 + i * 1.5}
                fill="none"
                stroke={i < 9 ? ink : fg}
                strokeWidth="4"
              />
            ))}
          </g>
        )}
        {id === 4 && (
          <>
            <circle cx="150" cy="181" r="96" fill={ink} />
            <circle cx="186" cy="156" r="90" fill={bg} />
            {nums(30).map((i) => (
              <rect key={i} x={i * 10} y={226 + Math.sin(i / 4) * 12} width="6" height="96" fill={fg} />
            ))}
          </>
        )}
        <g fill={fg} fontFamily="Baskerville, Times New Roman, serif">
          <text x="17" y="57" fontSize={Math.min(id === 4 ? 39 : 49, 460 / (title?.length || 1))}
            letterSpacing={title && title.length > 12 ? '-.02em' : '-2.5'}>
            {title ?? ['Bach', 'Satie', 'Mozart', 'Bach', 'Pianora'][id]}
          </text>
          <text x="20" y="77" fontSize="11.5" fontStyle="italic">
            {subtitle ??
              [
                'Prélude in C major',
                'Trois Gymnopédies',
                'Piano Sonata in C',
                'Inventions à deux voix',
                'Lune Miniature',
              ][id]}
          </text>
          <text
            x="282"
            y="26"
            textAnchor="end"
            fontFamily="var(--font)"
            fontSize="8"
            fontWeight="700"
            letterSpacing="1.6"
          >
            PN · 0{id + 1}
          </text>
        </g>
      </svg>
    </span>
  );
});
export function Vinyl({ id = 0, title, subtitle }: { id?: number; title?: string; subtitle?: string }) {
  return (
    <span className="vinyl" aria-hidden="true">
      <span className="record">
        <span className="disc-sticker">
          <b>pianora.</b>
          <span>STEREO</span>
        </span>
      </span>
      <Jacket id={id} title={title} subtitle={subtitle} />
    </span>
  );
}
