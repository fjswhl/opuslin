import type { Interval } from '../../engine/transpose';

// Keep both tonics on one treble staff, crossing C in the chosen direction.
export function staffDegree(by: Interval) {
  if (!by.known) return 0;
  const letter = 'CDEFGAB'.indexOf(by.tonic[0]);
  return ((letter - by.steps + 14) % 7) + by.steps;
}

export function Signature({
  by,
  highlight = false,
  raised = staffDegree(by) < 0,
}: {
  by: Interval;
  highlight?: boolean;
  raised?: boolean;
}) {
  const flat = by.key < 0;
  const marks = flat ? [32, 20, 36, 24, 40, 28, 44] : [16, 28, 12, 24, 36, 20, 32];
  const y = 56 - (staffDegree(by) + (raised ? 7 : 0)) * 4;
  const x = Math.abs(by.key) > 5 ? 110 : 97;
  return (
    <svg className="key-staff" viewBox="0 0 126 68" aria-hidden>
      <path d="M3 16H123 M3 24H123 M3 32H123 M3 40H123 M3 48H123" stroke="var(--ink-3)" strokeWidth=".85" />
      <text x="9" y="48">
        &#xe050;
      </text>
      {by.known &&
        marks.slice(0, Math.abs(by.key)).map((pos, i) => (
          <text key={i} x={36 + i * 8.5} y={pos + 16}>
            {flat ? '\ue260' : '\ue262'}
          </text>
        ))}
      {by.known && (
        <g color={highlight ? 'var(--red)' : 'var(--ink)'}>
          {y <= 8 && <path d={'M' + (x - 9) + ' 8h18'} stroke="var(--ink)" strokeWidth="1.2" />}
          {y === 56 && <path d={'M' + (x - 9) + ' 56h18'} stroke="var(--ink)" strokeWidth="1.2" />}
          <ellipse fill="currentColor" cx={x} cy={y} rx="5.7" ry="3.75" transform={'rotate(-21 ' + x + ' ' + y + ')'} />
          <path
            d={y >= 36 ? 'M' + (x + 5) + ' ' + (y - 1) + 'v-26' : 'M' + (x - 5) + ' ' + (y + 1) + 'v26'}
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </g>
      )}
    </svg>
  );
}
