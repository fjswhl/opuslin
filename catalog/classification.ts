const baroque = new Set([
  'Bach',
  'Couperin',
  'Scarlatti',
  'Handel',
  'Vivaldi',
  'Pachelbel',
  'Rameau',
  'J. C. F. Fischer',
  'Buxtehude',
  'Sweelinck',
  'Galuppi',
  'Paradies',
  'Daquin',
  'Frescobaldi',
  'Froberger',
  'Jacquet de La Guerre',
  'Seixas',
]);
const classical = new Set(['Mozart', 'Haydn', 'Clementi', 'Hoffmeister', 'Pleyel', 'Koželuch']);
const romantic = new Set([
  'Chopin',
  'Liszt',
  'Schumann',
  'Brahms',
  'Schubert',
  'Tchaikovsky',
  'Mendelssohn',
  'Burgmüller',
  'Czerny',
  'Alkan',
  'Moniuszko',
  'Field',
  'Glinka',
  'Borodin',
  'Bizet',
  'Wagner',
  'Smetana',
  'Johann Strauss II',
  'Henryk Wieniawski',
  'Szymanowska',
  'Lemoine',
  'Dobrzyński',
  'Zarębski',
  'Bądarzewska',
  'Józef Stefani',
  'Apolinary Kątski',
  'Antoni Kątski',
  'Mirecki',
  'Nowakowski',
  'Ogiński',
  'Blumenfeld',
  'Farrenc',
  'Godowsky',
  'Gottschalk',
  'Rheinberger',
]);
const contemporary = new Set(['Pianora', '周杰伦', '林俊杰', 'Szymanowski', 'Gershwin', 'Busoni', 'Carl Nielsen', 'Kosenko', 'Respighi']);
export function periods(composer: string, title: string, style?: string): string[] {
  if (composer === 'Beethoven') {
    // Late Beethoven is accessible from both sides of the Classical–Romantic transition.
    return /op\.?\s*(90|10[0169]|110|111|119|120|12[3456])\b/i.test(title)
      ? ['classical', 'romantic']
      : ['classical'];
  }
  if (composer === 'Debussy') {
    if (/贝加马斯克|bergamasque|clair de lune/i.test(title)) return ['romantic', 'modern'];
    if (/阿拉伯|arabesque|reverie|rêverie/i.test(title)) return ['romantic'];
    if (/前奏曲集|儿童园地|意象集|古代墓志铭|为钢琴而作/.test(title)) return ['modern'];
  }
  if (composer === 'Satie') {
    if (/裸体歌舞|玄秘曲|尖拱曲/.test(title)) return ['romantic'];
    if (/chapitres|croquis|enfantillages|valses distingu/i.test(title)) return ['modern'];
  }
  if (composer === 'Scriabin' || composer === 'Rachmaninoff') {
    const op = Number(/op\.?\s*(\d+)/i.exec(title)?.[1]);
    if (Number.isFinite(op)) return [op < (composer === 'Scriabin' ? 30 : 18) ? 'romantic' : 'modern'];
  }
  if (composer === 'Albéniz' && /伊比利亚|iberia/i.test(title)) return ['modern'];
  if (composer === 'Ravel' && /鹅妈妈|仿作两首/.test(title)) return ['modern'];
  if (style) return [style];
  if (baroque.has(composer)) return ['baroque'];
  if (classical.has(composer)) return ['classical'];
  if (romantic.has(composer)) return ['romantic'];
  if (contemporary.has(composer)) return ['modern'];
  return ['unknown'];
}
const genrePatterns: Record<string, RegExp> = {
  prelude: /前奏曲|\bprelud|\bpraelud|\bpralud/,
  fugue: /赋格|创意曲|\bfug[au]|\binven[tz]/,
  sonata: /奏鸣曲|\bsonat/,
  study: /练习曲|钢琴练习|\betud|\bstud(y|ies|i|e)|\bubung|\bcwiczen/,
  dance:
    /舞曲|圆舞|\bwalt[sz]|\bwalc|\bvalse|\bmazur|\bpolon(aise|ez)|\bpolka|\bminuet|\bmenuet|\btarantel|\bgavot|\bgigue|\bsaraband|\bcourant|\ballemand/,
  nocturne: /(?<!小)夜曲|\bnocturn|\bnokturn/,
  waltz: /圆舞曲|\bwalt[sz]|\bvalse|\bwalc/,
  suite: /组曲|\bsuites?\b|\bpartita/,
  mazurka: /玛祖卡|马祖卡|\bmazur/,
  polonaise: /波兰舞曲|\bpolon(aise|ez)/,
  impromptu: /即兴曲|\bimpromptu|\bimprowiz/,
  variation: /变奏|\bvariat|\bwariac/,
  ballade: /叙事曲|\bballad/,
  fantasy: /幻想曲|即兴曲|\bfanta[iys]|\bimpromptu|\bimprowiz/,
};

// A collection can mix unrelated forms (e.g. the march and écossaises
// alongside Chopin's Op. 72 nocturne). Only inherit unambiguous titles.
export function genresFor(composer: string, title: string, collection: string) {
  if (composer === '周杰伦' || composer === '林俊杰') return ['song'];
  const mixed = /及其他|进行曲与圆舞曲|miscellaneous|marches and waltzes/i.test(collection);
  const text = (mixed ? title : title + ' ' + collection).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const matches = Object.keys(genrePatterns).filter(genre => genrePatterns[genre].test(text));
  return matches.length ? matches : ['other'];
}
