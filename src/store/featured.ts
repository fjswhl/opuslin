// Each selection is a complete edition, shared by the renderer and Discover.
export const albums = [
  {
    score: 'bach_wtc1_prelude1', title: 'C 大调前奏曲', artist: 'J. S. Bach', composer: '巴赫', opus: 'BWV 846',
    note: '听左手的低音怎样在重复的分解和弦里缓缓移动。',
    credit: 'Shay Rojansky, Han-Wen Nienhuys, Tobias Erbsland & Javier Ruiz-Alma',
  },
  {
    score: 'beethoven_fur_elise', title: '致爱丽丝', artist: 'L. van Beethoven', composer: '贝多芬', opus: 'WoO 59',
    note: '每当开头那两个音回来，听听左手怎样接住旋律。',
    credit: 'Stelios Samelis',
  },
  {
    score: 'chopin_op9_2', title: '降 E 大调夜曲', artist: 'F. Chopin', composer: '肖邦', opus: 'Op. 9 No. 2',
    note: '同一句旋律每次回来，肖邦都添了哪些装饰音？',
    credit: 'Renato Biolcati Rinaldi', shareAlike: '3.0',
  },
  {
    score: 'clair_de_lune', title: '月光', artist: 'Claude Debussy', composer: '德彪西', opus: 'L. 75',
    note: '听中段流动的琶音，怎样托起开头那段安静的旋律。',
    credit: 'Keith OHara',
  },
  {
    score: 'satie_gymnopedie_1', title: '第一号裸体舞曲', artist: 'Erik Satie', composer: '萨蒂', opus: 'Gymnopédie No. 1',
    note: '留意低音和第二拍的和弦之间，空出了多少时间。',
    credit: 'Evin Robertson',
  },
  {
    score: 'ks_chopin_etude_op25_no1', title: '练习曲「竖琴」', artist: 'F. Chopin', composer: '肖邦', opus: 'Op. 25 No. 1',
    note: '跟着右手最高的音，听琶音里藏着的旋律。',
    credit: 'Knute Snortum', shareAlike: '4.0', source: 'https://github.com/ksnortum/chopin-opus-25/releases/tag/v0.2',
  },
] as const;
