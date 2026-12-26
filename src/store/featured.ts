// Each selection is a complete edition, shared by the renderer and Discover.
export const albums = [
  {
    score: 'bach_wtc1_prelude1', title: 'C 大调前奏曲', titleEn: 'Prelude in C Major', artist: 'J. S. Bach', composer: '巴赫', composerSlug: 'Bach', opus: 'BWV 846',
    note: '听左手的低音怎样在重复的分解和弦里缓缓移动。',
    credit: 'Shay Rojansky, Han-Wen Nienhuys, Tobias Erbsland & Javier Ruiz-Alma',
  },
  {
    score: 'mozart_sonata_k545_1', title: 'C 大调钢琴奏鸣曲', titleEn: 'Piano Sonata in C Major', artist: 'W. A. Mozart', composer: '莫扎特', composerSlug: 'Mozart', opus: 'K. 545 · I. Allegro',
    note: '记住开头的三个音，听它们怎样在 F 大调里重现。',
    credit: 'Alejandro Sierra', shareAlike: '3.0',
  },
  {
    score: 'chopin_op9_2', title: '降 E 大调夜曲', titleEn: 'Nocturne in E-flat Major', artist: 'F. Chopin', composer: '肖邦', composerSlug: 'Chopin', opus: 'Op. 9 No. 2',
    note: '同一句旋律每次回来，肖邦都添了哪些装饰音？',
    credit: 'Renato Biolcati Rinaldi', shareAlike: '3.0',
  },
  {
    score: 'clair_de_lune', title: '月光', titleEn: 'Clair de lune', artist: 'Claude Debussy', composer: '德彪西', composerSlug: 'Debussy', opus: 'L. 75',
    note: '听中段流动的琶音，怎样托起开头那段安静的旋律。',
    credit: 'Keith OHara',
  },
  {
    score: 'satie_gymnopedie_1', title: '第一号裸体舞曲', titleEn: 'Gymnopédie No. 1', artist: 'Erik Satie', composer: '萨蒂', composerSlug: 'Satie', opus: 'Gymnopédie No. 1',
    note: '留意低音和第二拍的和弦之间，空出了多少时间。',
    credit: 'Evin Robertson',
  },
  {
    score: 'ks_chopin_etude_op25_no1', title: '练习曲「竖琴」', titleEn: 'Étude “Aeolian Harp”', artist: 'F. Chopin', composer: '肖邦', composerSlug: 'Chopin', opus: 'Op. 25 No. 1',
    note: '跟着右手最高的音，听琶音里藏着的旋律。',
    credit: 'Knute Snortum', shareAlike: '4.0', source: 'https://github.com/ksnortum/chopin-opus-25/releases/tag/v0.2',
  },
] as const;
