// Paper, type, deep ink, highlight, mid-tone, light ink. Each row is a limited
// set of printing inks. Type is always set directly on the unprinted paper.
const inks = {
  midnight: '192644 ffe4ac 0a1429 ffba58 405d93 ffe4ac',
  marine: '275680 fce4b2 102d52 f38c59 73a3b7 ffe3a5',
  petal: 'f3c5b4 46213c 492942 d44439 92658a fdebc4',
  cypress: '12483e f6e8be 082f31 f5794b 619c86 ffe2a1',
  dusk: '4d3954 fde3bd 201d36 f79467 846887 ffe4b7',
  parchment: 'f4dfb1 222a40 222a40 c54727 567b92 fff7dc',
  saffron: 'ecb645 212741 192a49 bd3525 357a81 ffe7ad',
  lagoon: '9dcac1 173837 123d44 cb452c 397685 fbeecc',
  oxblood: '732e39 ffe2b3 2b1d32 ed8059 b05146 ffe6b1',
  paprika: 'e26439 120f1a 24223a ffd374 a83129 f9e5c2',
  azure: '203e76 f9e9c4 0c2141 fb754e 4489af f6dc9f',
  lemon: 'ebcc72 2a2823 253a37 ce5137 478473 fcf4d6',
  shadow: '193b3f f5eac6 081f2c e5ae57 427878 f4e7c1',
  vermilion: 'af372b fff0cf 272239 fbc052 dd6c3c fff2d6',
  mint: 'c6d7b3 1c3d37 1b3835 e86843 649a76 fff5d8',
  indigo: '363167 ffe0ba 211c43 f4755d 736bb5 fce3ad',
  apricot: 'f0955e 332032 352036 b13e37 865571 f9e4b4',
  plum: '542b47 ffdfb1 30192b f5995c ac5364 fbdba4',
  sky: '9abbd2 122942 213960 c74d39 446f99 f9edcd',
  olive: '51532f fff2cd 2c301f f49540 a5a663 f7e7b6',
  lavender: 'c5b7d1 31243c 302046 c04636 7a659d fff1c8',
  sand: 'e4cca7 233339 263335 b2462c 46887e fcf1cf',
  forest: '285942 f7e9c3 142c2a f7ac52 74a778 fce4ae',
  coal: '29272e ffe3b2 101324 e85938 656373 f4ddb8',
};
type Paper = keyof typeof inks;
const papers = Object.keys(inks) as Paper[];
const scenes = [
  'night',
  'arcade',
  'garden',
  'mobile',
  'peaks',
  'ribbons',
  'fan',
  'bloom',
  'rosette',
  'stairs',
  'collage',
  'hills',
  'orbit',
  'keys',
] as const;
export type Scene = (typeof scenes)[number];

// Direct just the subject and inks of the opening shelf. The score still
// determines the contours, spacing and details of these illustrations.
const commissions: Record<string, [Scene, Paper]> = {
  'chopin-nocturnes-op-9': ['night', 'midnight'],
  'bach-wtc-1': ['arcade', 'marine'],
  'debussy-suite-bergamasque': ['garden', 'petal'],
  'schumann-kinderszenen': ['mobile', 'cypress'],
  'beethoven-moonlight': ['peaks', 'dusk'],
  'bach-wtc-2': ['arcade', 'parchment'],
  'chopin-preludes': ['fan', 'saffron'],
  'debussy-preludes-1': ['hills', 'lagoon'],
  'bach-goldberg': ['rosette', 'oxblood'],
  'burgmuller-op-100': ['stairs', 'paprika'],
  'chopin-etudes-10': ['ribbons', 'azure'],
  'chopin-etudes-25': ['orbit', 'lemon'],
  'debussy-preludes-2': ['bloom', 'shadow'],
  'bach-inventions': ['keys', 'vermilion'],
  'bach-sinfonias': ['ribbons', 'mint'],
  'joplin-ragtime': ['collage', 'saffron'],
  'mozart-730674284269': ['fan', 'lemon'],
  'satie-87e7d12023ed': ['hills', 'cypress'],
  'christmas-2026': ['night', 'forest'],
  short_etude: ['night', 'dusk'],
};

const subjects: [RegExp, Scene[]][] = [
  [/nocturne|夜曲|moonlight|月光/i, ['night', 'peaks']],
  [/études?|studies|练习曲/i, ['keys', 'stairs', 'fan', 'collage']],
  [/waltz|valse|mazur|圆舞曲|玛祖卡/i, ['orbit', 'mobile', 'rosette', 'bloom']],
  [/invention|fugue|赋格|创意曲/i, ['arcade', 'ribbons', 'rosette']],
];

// An independent draw per parameter keeps a new detail from reshuffling the
// whole design. There is no clock, list position, locale or random state.
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function variation(id: string, opening?: number[]) {
  const seed = hash(id + '/' + (opening?.join(',') ?? ''));
  return (n: number) => {
    let h = seed + Math.imul(n, 0x9e3779b9);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}

const frames = ['bleed', 'disc', 'windows', 'folio'] as const;
const night: Paper[] = [
  'midnight',
  'dusk',
  'indigo',
  'marine',
  'plum',
  'coal',
  'shadow',
  'azure',
  'oxblood',
  'cypress',
  'forest',
  'olive',
];
type Layout = { scene: Scene; paper: Paper; frame: (typeof frames)[number] };
export type EditionArt = Layout & { notes: number[] };

function initial(id: string, name: string, notes?: number[]): Layout {
  const [subject, stock] = commissions[id] ?? [];
  if (subject && stock) return { scene: subject, paper: stock, frame: 'bleed' };
  const draw = variation(id, notes);
  const choices = subjects.find(([re]) => re.test(name))?.[1] ?? scenes;
  const scene = choices[Math.floor(draw(1) * choices.length)];
  const pool = scene === 'night' ? night : papers;
  return {
    scene,
    paper: pool[Math.floor(draw(2) * pool.length)],
    frame: frames[Math.floor(draw(8) * frames.length)],
  };
}

// Called offline by scripts/index-album-openings.py. Never reassign a
// published design just because a new record sorts ahead of it.
export function planCovers(
  albums: { id: string; name: string; composer: string; notes: number[] }[],
  previous: Record<string, EditionArt>,
) {
  const result: Record<string, EditionArt> = {};
  const used = new Set<string>(),
    byComposer = new Set<string>();
  const rank = (id: string) => (previous[id] ? 0 : commissions[id] ? 1 : 2);
  const sorted = albums.toSorted(
    (a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id, 'en'),
  );
  for (const { id, name, composer, notes } of sorted) {
    const choice = previous[id] ?? initial(id, name, notes);
    let selected: Layout = choice;
    // Try a different ink or frame before reusing the same combination.
    const alternatives =
      choice.scene === 'night'
        ? [choice.scene, 'peaks' as const, ...scenes]
        : [choice.scene, ...scenes];
    find: for (const scene of alternatives) {
      const pool = scene === 'night' ? night : papers;
      const start = Math.max(0, pool.indexOf(choice.paper));
      for (let k = 0; k < frames.length; k++) {
        const frame = frames[(frames.indexOf(choice.frame) + k) % frames.length];
        for (let i = 0; i < pool.length; i++) {
          const paper = pool[(start + i) % pool.length];
          const pair = scene + '/' + paper;
          if (byComposer.has(composer + '/' + pair) || used.has(pair + '/' + frame)) continue;
          selected = { scene, paper, frame };
          break find;
        }
      }
    }
    result[id] = { ...selected, notes };
    used.add(selected.scene + '/' + selected.paper + '/' + selected.frame);
    byComposer.add(composer + '/' + selected.scene + '/' + selected.paper);
  }
  return result;
}

export function coverDesign(id: string, name: string, print?: EditionArt) {
  const opening = print?.notes;
  const identity = hash(id);
  const draw = variation(id, opening);
  const { scene, paper, frame } = print ?? initial(id, name);
  const [ground, type, deep, accent, mid, light] = inks[paper].split(' ').map((c) => '#' + c);
  // A neutral, reproducible fallback covers imports and newly catalogued sets
  // that haven't gone through the score reader yet.
  const size = opening ? opening.length / 2 : 12;
  const pitches = Array.from({ length: size }, (_, i) =>
    opening ? opening[i * 2] : 52 + draw(i + 9) * 22,
  );
  const low = Math.min(...pitches);
  const span = Math.max(5, Math.max(...pitches) - low);
  const pitch = (i: number) => (pitches[i % size] - low) / span;
  const gaps = Array.from({ length: size }, (_, i) =>
    opening ? Math.sqrt(opening[i * 2 + 1]) : 1,
  );
  const mean = gaps.reduce((a, b) => a + b, 0) / size;
  const beat = (i: number) => gaps[i % size] / mean;
  const positions = [0];
  for (let i = 0; i < size; i++) positions.push(positions[i] + beat(i) / size);
  const at = (i: number) => positions[i % size] + Math.floor(i / size);
  return {
    scene,
    frame,
    ground,
    type,
    deep,
    accent,
    mid,
    light,
    draw,
    pitch,
    beat,
    at,
    size,
    serial: identity.toString(36).toUpperCase().padStart(5, '0').slice(-5),
  };
}
export type Design = ReturnType<typeof coverDesign>;
