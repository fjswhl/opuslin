import type { Interval } from '../../engine/transpose';

// Keep both tonics on one treble staff, crossing C in the chosen direction.
export function staffDegree(by: Interval) {
  if (!by.known) return 0;
  const letter = 'CDEFGAB'.indexOf(by.tonic[0]);
  return ((letter - by.steps + 14) % 7) + by.steps;
}

function chordDegree(by: Interval, raised: boolean) {
  let degree = staffDegree(by) + (raised ? 7 : 0);
  while (degree < 0) degree += 7;
  while (degree > 8) degree -= 7;
  return degree;
}

// Engraved whole-note head (horizontal oval with calligraphic slanted counter).
const WHOLE_NOTE =
  'M -5.8 0 A 5.8 3.55 0 1 0 5.8 0 A 5.8 3.55 0 1 0 -5.8 0 Z ' +
  'M 3.15 1.82 A 3.64 2.48 30 1 0 -3.15 -1.82 A 3.64 2.48 30 1 0 3.15 1.82 Z';

export function KeyName({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/([♭♯])/).map((part, idx) => ({ id: `${part}-${idx}`, part }));
  return (
    <span className={className ? 'key-name ' + className : 'key-name'}>
      {parts.map(({ id, part }) =>
        part === '♭' || part === '♯' ? (
          <span key={id} className="key-acc">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}

export function Signature({
  by,
  highlight = false,
  raised = staffDegree(by) < 0,
  thirdChanged = false,
}: {
  by: Interval;
  highlight?: boolean | 'shift' | 'mode';
  raised?: boolean;
  thirdChanged?: boolean;
}) {
  const flat = by.key < 0;
  const count = by.known ? Math.abs(by.key) : 0;
  const marks = flat ? [32, 20, 36, 24, 40, 28, 44] : [16, 28, 12, 24, 36, 20, 32];
  const step = count >= 6 ? 7.2 : count === 5 ? 7.8 : 8.4;
  const sigEnd = count ? 36 + (count - 1) * step + 10 : 34;
  const x = Math.max(116, Math.min(132, Math.round((sigEnd + 150) / 2)));
  const root = chordDegree(by, raised);
  const triad = [root, root + 2, root + 4];
  const accented = highlight === 'mode' ? (thirdChanged ? 1 : 0) : highlight ? 0 : -1;
  return (
    <svg className="key-staff" viewBox="0 0 162 68" aria-hidden>
      <path
        d="M4 16V48 M4 16H158 M4 24H158 M4 32H158 M4 40H158 M4 48H158"
        stroke="var(--ink-3)"
        strokeOpacity=".58"
        strokeWidth=".8"
      />
      <text x="10" y="48">
        &#xe050;
      </text>
      {marks.slice(0, count).map((pos, i) => (
        <text key={pos} x={36 + i * step} y={pos + 16}>
          {flat ? '\ue260' : '\ue262'}
        </text>
      ))}
      {by.known && (
        <g>
          {triad.some((d) => d === 0) && (
            <path d={`M${x - 9.5} 56h19`} stroke="var(--ink-2)" strokeWidth="1" />
          )}
          {triad.some((d) => d >= 12) && (
            <path d={`M${x - 9.5} 8h19`} stroke="var(--ink-2)" strokeWidth="1" />
          )}
          {triad.map((d, i) => {
            const y = 56 - d * 4;
            return (
              <path
                key={d}
                d={WHOLE_NOTE}
                fillRule="evenodd"
                fill={i === accented ? 'var(--red)' : 'var(--ink)'}
                transform={`translate(${x} ${y})`}
              />
            );
          })}
        </g>
      )}
    </svg>
  );
}
