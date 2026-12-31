import type { ReactNode } from 'react';
import type { Design, Scene } from './coverDesign';

const series = (n: number, render: (i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => render(i));
const round = Math.round;
const point = (x: number, y: number) => round(x) + ' ' + round(y);

// The 300 × 300 plate is cut off at the masthead. Reuse the same coordinate
// system in the catalogue, on a spinning record, and in the small player.
function Night({ pitch, beat, at, size, draw, ground, deep, mid, accent, light }: Design) {
  const moon = round(132 + draw(3) * 108);
  const r = round(33 + draw(4) * 21);
  const y = 96 + r;
  const horizon = 207 + round(draw(5) * 15);
  return (
    <>
      <circle cx={moon} cy={y} r={r} fill={light} />
      <circle cx={moon - r * 0.46} cy={y - r * 0.25} r={r * 0.94} fill={ground} />
      {series(size, (i) => {
        const x = round(at(i) * 280 + 16),
          top = round(182 - pitch(i) * 78);
        if (Math.hypot(x - moon, top - y) < r + 7) return null;
        return i % 4 ? (
          <circle key={i} cx={x} cy={top} r={1 + beat(i) * 0.55} fill={light} />
        ) : (
          <path
            key={i}
            transform={'translate(' + x + ' ' + top + ')'}
            fill={accent}
            d="M0 -8 Q.7 -1 5 0 Q.7 1 0 8 Q-.7 1 -5 0 Q-.7 -1 0 -8"
          />
        );
      })}
      <path fill={mid} d={`M0 159 Q88 ${181 + pitch(3) * 38} 150 199 T300 169 V300 H0Z`} />
      <path fill={deep} d={`M0 176 Q50 ${159 + pitch(2) * 55} 134 206 Q200 222 300 183 V300 H0Z`} />
      <path fill={mid} d={`M0 ${horizon}h300v95H0Z`} />
      {series(18, (i) => {
        const w = 25 + pitch(i) * 58,
          x = moon + (draw(i + 10) - 0.5) * 30;
        return (
          <path
            key={i}
            stroke={i % 3 === 0 ? light : accent}
            strokeWidth={1.5 + beat(i)}
            d={'M' + point(x - w / 2, horizon + i * 4.7 + 2) + 'h' + round(w)}
          />
        );
      })}
      {series(11, (i) => (
        <path
          key={i}
          fill="none"
          stroke={deep}
          strokeWidth={1 + i * 0.8}
          d={`M-10 ${horizon + 3 + i * 6} Q${moon - 91} ${horizon + 12 + i * 5} ${moon - 18 - i * 4} 313 M310 ${horizon + 15 + i * 6} Q${moon + 45} 230 ${moon + 18 + i * 5} 313`}
        />
      ))}
    </>
  );
}

function Peaks({ pitch, beat, at, size, draw, deep, mid, accent, light }: Design) {
  const x = round(80 + draw(4) * 140),
    r = round(40 + draw(5) * 23);
  const ridge = (i: number) => point(at(i) * 330 - 12, 230 - pitch(i) * 76 + draw(i + 6) * 23);
  const edge = Array.from({ length: size + 1 }, (_, i) => ridge(i)).join(' ');
  return (
    <>
      <circle cx={x} cy={100 + r} r={r} fill={light} />
      <path d={'M' + edge + 'L320 300H-12Z'} fill={mid} />
      {series(size, (i) => (
        <path
          key={i}
          d={`M${ridge(i)} L${ridge(i + 1)} ${point(at(i) * 330 - 90 * beat(i), 300)}Z`}
          fill={i % 3 === 0 ? accent : deep}
          opacity={i % 2 ? 0.55 : 0.88}
        />
      ))}
      <path d={`M0 172 Q${x - 20} 314 300 204 V300H0Z`} fill={deep} />
      {series(12, (i) => (
        <path
          key={i}
          d={`M-5 ${196 + i * 8} Q${x + 20 - i * 6} ${303 + i * 6} 315 ${210 + i * 13}`}
          fill="none"
          stroke={i % 4 === 0 ? accent : mid}
          strokeWidth={1.5}
        />
      ))}
    </>
  );
}

function Hills({ pitch, beat, at, size, draw, deep, mid, accent, light, ground }: Design) {
  const x = round(105 + draw(3) * 125);
  return (
    <>
      <circle cx={x} cy={157} r={round(36 + draw(7) * 25)} fill={accent} />
      {series(size, (i) => (
        <path
          key={i}
          fill={deep}
          transform={`translate(${point(17 + at(i) * 122, 158 - pitch(i) * 53)}) scale(${beat(i) * 0.68})`}
          d="M-9 -4Q-2 -3 0 0Q3 -5 12 -5Q3 -3 0 4Q-4 -2 -9 -4"
        />
      ))}
      {[mid, light, deep, accent, deep].map((fill, i) => {
        const y = round(142 + i * 29 + pitch(i) * 31),
          crest = round(90 + pitch(9 - i) * 118);
        const curve = `M-2 ${y} Q${crest} ${y + 54 - 102 * (i % 2)} 302 ${y + 17 - (i % 2) * 43}`;
        return (
          <g key={curve}>
            <path d={curve + 'V350H-2Z'} fill={fill} />
            {series(8, (j) => (
              <path
                key={j}
                d={curve}
                transform={'translate(0 ' + (j * 4 + 4) + ')'}
                stroke={i % 2 ? deep : ground}
                strokeWidth={0.8}
                opacity={0.8}
                fill="none"
              />
            ))}
          </g>
        );
      })}
    </>
  );
}

// Long, cut-paper leaves. The two halves are printed in different inks.
function leaf(x: number, y: number, height: number, angle: number, color: string, shade: string) {
  return (
    <g transform={`translate(${point(x, y)}) rotate(${round(angle)}) scale(${height / 100})`}>
      <path fill={color} d="M0 0Q-48 -41 0 -100Q38 -43 0 0" />
      <path fill={shade} d="M0 0Q-8 -49 0 -100Q38 -43 0 0" />
    </g>
  );
}

function Garden({ draw, pitch, beat, at, size, deep, mid, accent, light, ground }: Design) {
  const x = round(123 + draw(4) * 95);
  return (
    <>
      <circle cx={x} cy={164} r={round(45 + draw(5) * 23)} fill={light} />
      <path fill={mid} d="M0 196 Q70 181 202 200 T320 186 V310H0Z" />
      {series(21, (i) => (
        <path
          key={i}
          d={'M' + point(draw(43 + i) * 255 - 17, 199 + i * 4.6) + 'h' + round(18 + pitch(i) * 63)}
          stroke={i % 3 ? ground : light}
          strokeWidth={beat(i) * 2}
        />
      ))}
      {series(7, (i) => (
        <g key={i}>
          {leaf(
            42,
            302,
            56 + pitch(i) * 132,
            i * 22 - 36,
            i % 2 ? deep : accent,
            i % 2 ? mid : deep,
          )}
        </g>
      ))}
      {series(5, (i) => (
        <g key={i}>
          {leaf(
            265,
            316,
            55 + pitch(i + 7) * 137,
            i * 23 - 64,
            i % 2 ? mid : deep,
            i % 2 ? deep : accent,
          )}
        </g>
      ))}
      <ellipse cx={x - 15} cy={260} rx="58" ry="9" fill={deep} />
      {series(size, (i) => (
        <g key={i}>
          {leaf(
            x - 15,
            254,
            26 + pitch(i) * 21,
            at(i) * 146 - 73,
            i % 2 ? light : ground,
            i % 2 ? accent : light,
          )}
        </g>
      ))}
    </>
  );
}

function Bloom({ pitch, beat, at, size, draw, deep, mid, accent, light }: Design) {
  const x = round(88 + draw(3) * 120),
    y = round(145 + draw(5) * 42);
  return (
    <>
      <path
        stroke={light}
        strokeWidth="4"
        fill="none"
        d={`M${x} ${y} Q${x - 42} 243 ${x + 4} 311`}
      />
      {series(6, (i) => (
        <g key={i}>
          {leaf(
            x - 11,
            315 - i * 12,
            74 + pitch(i + 4) * 78,
            i % 2 ? 38 + i * 7 : -66 - i * 4,
            i % 3 ? deep : mid,
            i % 2 ? mid : light,
          )}
        </g>
      ))}
      {series(size, (i) => (
        <g key={i}>
          {leaf(
            x,
            y,
            42 + pitch(i) * 36,
            at(i) * 360 + draw(4) * 70,
            i % 3 ? accent : light,
            i % 3 ? light : mid,
          )}
        </g>
      ))}
      <circle cx={x} cy={y} r="19" fill={deep} />
      {series(size, (i) => (
        <circle
          key={i}
          cx={x + Math.cos(at(i) * 6.28) * 12}
          cy={y + Math.sin(at(i) * 6.28) * 12}
          fill={accent}
          r={1 + beat(i)}
        />
      ))}
    </>
  );
}

function Arcade({ pitch, at, beat, size, draw, deep, mid, accent, light, ground }: Design) {
  const count = 3 + Math.floor(draw(4) * 4);
  const w = 300 / count;
  const arch = (x: number, y: number, r: number) =>
    `M${point(x - r, 310)} V${y} a${r} ${r} 0 0 1 ${r * 2} 0 V310`;
  return (
    <>
      <circle cx={round(52 + draw(3) * 185)} cy="146" r="44" fill={accent} />
      {series(count, (i) => {
        const x = (i + 0.5) * w,
          y = round(144 + pitch(i) * 77);
        return (
          <g key={i}>
            <path d={arch(x, y, round(w * 0.51))} fill={i % 2 ? deep : light} />
            {series(6, (j) => (
              <path
                key={j}
                fill="none"
                stroke={i % 2 ? light : mid}
                strokeWidth={1.3}
                d={arch(x, y, round(w * 0.47 - j * w * 0.066))}
              />
            ))}
          </g>
        );
      })}
      {series(size, (i) => {
        const y = round(305 - pitch(i) * 87);
        const width = (300 / size) * beat(i);
        return (
          <rect
            key={i}
            x={at(i) * 300}
            y={y}
            width={width + 0.2}
            height={120}
            fill={[deep, accent, ground, mid][i % 4]}
          />
        );
      })}
    </>
  );
}

function Ribbons({ pitch, beat, draw, deep, mid, accent, light }: Design) {
  const bend = round(36 + draw(3) * 143);
  const orbit = round(74 + draw(4) * 157);
  return (
    <>
      <circle cx={orbit} cy="176" r={round(44 + draw(6) * 32)} fill={accent} />
      {series(3, (i) => {
        const x = round(45 + pitch(i) * 156);
        const y = round(130 + pitch(i + 4) * 80);
        return (
          <g key={i}>
            {series(14, (j) => (
              <path
                key={j}
                d={`M-10 ${110 + i * 66 + j * 4} C${bend} ${y + 184 - j * 6} ${x + i * 44} ${10 + j * 9} 310 ${y + 5 * j + i * 12}`}
                stroke={[mid, deep, light][i]}
                strokeWidth={i === 1 ? 5 : 1.1 + beat(j) * 0.64}
                fill="none"
              />
            ))}
          </g>
        );
      })}
    </>
  );
}

function Orbit({ pitch, at, size, draw, deep, mid, accent, light }: Design) {
  const cx = round(121 + draw(3) * 70),
    tilt = round(draw(6) * 130 - 65);
  return (
    <>
      <circle cx={cx - 16} cy="210" r="93" fill={deep} />
      <g transform={`translate(${cx} 203) rotate(${tilt})`}>
        {series(size * 2, (i) => (
          <ellipse
            key={i}
            cx={-60 + i * 5}
            cy={pitch(i) * 18 - 9}
            rx={36 + pitch(i) * 26}
            ry="89"
            transform={`rotate(${round(at(i) * 49)})`}
            fill="none"
            stroke={i % 4 === 0 ? accent : light}
            strokeWidth="1.8"
          />
        ))}
        <circle cx={-85 + pitch(0) * 33} cy="41" r="22" fill={accent} />
        <circle cx="95" cy="-23" r="11" fill={mid} />
      </g>
    </>
  );
}

function Rosette({ pitch, beat, draw, size, at, deep, accent, mid, light }: Design) {
  const petals = 3 + Math.floor(draw(5) * 6);
  const radius = round(63 + draw(7) * 35);
  return (
    <g transform={`translate(${round(92 + draw(3) * 111)} ${round(195 + draw(6) * 44)})`}>
      <circle r={radius + 12} fill={deep} />
      {series(size, (i) => (
        <ellipse
          key={i}
          cx="47"
          cy="0"
          rx={41 + pitch(i) * 30}
          ry={22 * beat(i)}
          transform={'rotate(' + round(at(i) * 360) + ')'}
          fill={i % 2 ? mid : accent}
        />
      ))}
      {series(46, (i) => (
        <ellipse
          key={i}
          cx="0"
          cy="0"
          rx={radius + 14}
          ry={round(17 + Math.cos((i / 46) * Math.PI * petals) ** 2 * 48)}
          transform={'rotate(' + (i * 180) / 46 + ')'}
          fill="none"
          stroke={light}
          strokeWidth="1.2"
        />
      ))}
      <circle r="17" fill={deep} />
      <circle r="10" fill={accent} />
      <circle r="3" fill={light} />
    </g>
  );
}

function Fan({ pitch, beat, draw, size, deep, mid, accent, light }: Design) {
  const x = round(65 + draw(3) * 169),
    y = round(251 + draw(4) * 65);
  const tilt = round(draw(6) * 68 - 30);
  return (
    <>
      <circle cx={x} cy={y - 45} r="93" fill={accent} />
      <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
        {series(size * 2, (i) => {
          const r = round(90 + pitch(i) * 85);
          return (
            <g key={i} transform={'rotate(' + ((i * 232) / size / 2 - 114) + ')'}>
              <path
                fill={[light, deep, mid, deep][i % 4]}
                d={`M0 0L-3 -${r}h${round(11 + beat(i) * 8)}Z`}
              />
              <path stroke={i % 2 ? light : deep} strokeWidth="1.2" d={`M0 -46L3 -${r - 5}`} />
            </g>
          );
        })}
        <circle r="34" fill={deep} />
        <circle r="20" fill={accent} />
      </g>
    </>
  );
}

function Keys({ pitch, beat, at, size, draw, deep, light, accent, mid }: Design) {
  const angle = round(12 + draw(6) * 24);
  return (
    <>
      <circle cx={round(87 + draw(5) * 124)} cy="174" r="80" fill={mid} />
      <g transform={`rotate(${angle} 150 206)`}>
        {series(size, (i) => {
          const x = round(at(i) * 398 - 49),
            y = round(123 + pitch(i) * 96);
          const w = round((beat(i) * 398) / size);
          return (
            <g key={i}>
              <rect x={x} y={y} width={w - 1} height="215" fill={i % 3 ? light : deep} />
              <path fill={i % 3 ? deep : accent} d={`M${x} ${y} v-26l${w} -9v35Z`} />
              <path d={`M${x + 4} ${y}v197`} stroke={mid} strokeWidth="1.5" />
            </g>
          );
        })}
      </g>
    </>
  );
}

function Stairs({ pitch, beat, at, size, deep, mid, draw, accent, light }: Design) {
  const slope = 9 + draw(4) * 4;
  const x = round(55 + draw(6) * 137);
  return (
    <>
      <circle cx={x} cy="161" r={round(41 + draw(3) * 21)} fill={accent} />
      {series(size, (i) => {
        const left = round(331 - at(i + 1) * 353);
        const top = round(115 + i * slope + pitch(i) * 45);
        const w = round(331 - at(i) * 353) - left;
        return (
          <g key={i} transform={`translate(${left} ${top})`}>
            <path fill={i % 2 ? mid : deep} d={`M0 0H${w + 1}V210H0Z`} />
            <path fill={light} d={`M0 0l16 -14h${w}l-16 14Z`} />
            <path stroke={light} strokeWidth="1.5" d="M3 5V210" />
            {i % 3 === 1 && (
              <circle cx={w / 2 + 7} cy={-8 - 8 * beat(i)} r={8 * beat(i)} fill={deep} />
            )}
          </g>
        );
      })}
    </>
  );
}

function Mobile({ draw, pitch, beat, deep, mid, accent, light, type }: Design) {
  const x = round(draw(5) * 49 + 118);
  const arm = (a: number, b: number, y: number) =>
    `M${a} ${y + 6} Q${(a + b) / 2} ${y - 17} ${b} ${y}`;
  return (
    <>
      <path
        d={`M${x} 84V107 ${arm(56, 228, 113)} M56 119v58 ${arm(17, 117, 176)} M228 113v28 ${arm(173, 278, 147)}`}
        fill="none"
        strokeWidth="2"
        stroke={type}
      />
      {[17, 68, 117, 173, 228, 278].map((cx, i) => {
        const cy = round(203 + pitch(i) * 61),
          r = round(13 + beat(i) * 10);
        return (
          <g key={cx}>
            <path
              d={`M${cx} ${[182, 169, 176, 153, 140, 147][i]}V${cy}`}
              stroke={type}
              fill="none"
              strokeWidth="1.4"
            />
            <g transform={`translate(${cx} ${cy}) rotate(${round(draw(6 + i) * 180)})`}>
              <circle r={r} fill={[accent, mid, light][i % 3]} />
              <path d={`M-${r} 0a${r} ${r} 0 0 0 ${r * 2} 0Z`} fill={i % 2 ? deep : accent} />
            </g>
          </g>
        );
      })}
      <path fill={mid} d={`M0 271 L${x} 300 300 276V300H0Z`} />
    </>
  );
}

function Collage({ pitch, draw, deep, mid, accent, light, ground }: Design) {
  return (
    <g transform={`translate(0 ${round(88 + draw(3) * 13)})`}>
      {series(12, (i) => {
        const color = [deep, light, accent, mid][Math.floor(draw(5 + i) * 4)];
        const edge = round(15 + pitch(i) * 22);
        return (
          <g
            key={i}
            transform={`translate(${(i % 4) * 75} ${Math.floor(i / 4) * 75}) rotate(${Math.floor(draw(i + 20) * 4) * 90} 37.5 37.5)`}
          >
            <rect width="75.5" height="75.5" fill={i % 2 ? deep : light} />
            <path fill={color} d="M0 0 A75 75 0 0 1 75 75H0Z" />
            {i % 3 === 1 ? (
              <circle cx="37" cy="37" r={edge} fill={color === accent ? light : accent} />
            ) : (
              <path
                fill="none"
                stroke={color === deep ? ground : deep}
                strokeWidth={edge / 5}
                d="M0 68Q7 7 68 0 M0 54Q10 10 54 0 M0 40Q11 11 40 0 M0 26Q11 11 26 0"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

const plates: Record<Scene, (design: Design) => ReactNode> = {
  night: Night,
  arcade: Arcade,
  garden: Garden,
  mobile: Mobile,
  peaks: Peaks,
  ribbons: Ribbons,
  fan: Fan,
  bloom: Bloom,
  rosette: Rosette,
  stairs: Stairs,
  collage: Collage,
  hills: Hills,
  orbit: Orbit,
  keys: Keys,
};

const surround = 'M-120 -120H420V420H-120Z';

export function Print({ design }: { design: Design }) {
  const { scene, frame, draw, ground, deep, accent, light, type, mid } = design;
  const Plate = plates[scene];
  const keepSky = ['garden', 'peaks', 'night', 'mobile', 'bloom'].includes(scene);
  const picture = (
    <g transform={draw(0) > 0.5 ? 'translate(300) scale(-1 1)' : undefined}>
      <Plate {...design} />
    </g>
  );
  // A paper mask instead of an SVG clipPath keeps the same plate usable
  // several times on a page without duplicate document IDs.
  if (frame === 'disc') {
    return (
      <g>
        <circle cx="150" cy="193" r="95" fill={keepSky ? ground : mid} />
        <g transform="translate(23 21) scale(.85)">{picture}</g>
        <path
          fill={ground}
          fillRule="evenodd"
          d={surround + 'M150 102a91 91 0 1 0 0 182a91 91 0 1 0 0 -182Z'}
        />
        {[95, 99, 103].map((r, i) => (
          <circle
            key={r}
            r={r}
            fill="none"
            stroke={i === 2 ? accent : type}
            strokeWidth={i === 2 ? 3 : 1}
            cx="150"
            cy="193"
          />
        ))}
        {[21, 279].map((x) => (
          <path
            key={x}
            fill={type}
            transform={'translate(' + x + ' 193)'}
            d="M-13 0Q0 -1 0 -14Q1 -1 13 0Q1 1 0 14Q0 1 -13 0"
          />
        ))}
      </g>
    );
  }
  if (frame === 'windows') {
    const heights = [0, 1, 2].map((i) => round(135 + design.pitch(i) * 38));
    const windows = heights
      .map((h, i) => `M${15 + i * 93} 287 V${h} a42 42 0 0 1 84 0 V287Z`)
      .join('');
    return (
      <g>
        <rect
          x="10"
          y="89"
          width="280"
          height="205"
          fill={keepSky ? ground : draw(9) < 0.5 ? mid : deep}
        />
        {picture}
        <path d={surround + windows} fillRule="evenodd" fill={ground} />
        <path d={windows} stroke={type} strokeWidth="1.4" fill="none" />
      </g>
    );
  }
  if (frame === 'folio') {
    const tilt = draw(9) < 0.5 ? -4 : 4;
    return (
      <g transform={`rotate(${tilt} 150 194)`}>
        <g transform="translate(22 30) scale(.85)">
          <rect x="0" y="83" width="300" height="217" fill={keepSky ? ground : light} />
          {picture}
        </g>
        <path d={surround + 'M24 103H276V282H24Z'} fillRule="evenodd" fill={ground} />
        <path d="M19 98H281V287H19Z" stroke={type} strokeWidth="1.8" fill="none" />
        <path d="M20 290H284V99" stroke={accent} strokeWidth="4" fill="none" />
      </g>
    );
  }
  return picture;
}
