// Curated preset playlists built from Opuslin's public repertoire and popular listening scenes.
// Run `node --experimental-strip-types scripts/update-discover-showcase.mjs` after editing
// to validate every score ID and regenerate `catalog/works/playlists.json` and `discover-showcase.json`.

export type PlaylistCategoryId = 'essentials' | 'mood' | 'style' | 'learning';

export interface CuratedTrackSpec {
  /** Verified score ID from `catalog/works/albums.json` or `catalog/seed/manifest.json`. */
  id: string;
  /** Optional clean Chinese display title overriding generic movement/tempo captions. */
  titleZh?: string;
  /** Optional clean English/original display title overriding raw upload strings. */
  titleEn?: string;
  /** Optional Chinese subtitle (opus / source collection). */
  subtitleZh?: string;
  /** Optional English subtitle (opus / source collection). */
  subtitleEn?: string;
}

export interface CustomCoverSpec {
  albumId: string;
  title: string;
  subtitle: string;
  art: {
    scene:
      | 'night'
      | 'arcade'
      | 'garden'
      | 'mobile'
      | 'peaks'
      | 'ribbons'
      | 'fan'
      | 'bloom'
      | 'rosette'
      | 'stairs'
      | 'collage'
      | 'hills'
      | 'orbit'
      | 'keys';
    paper:
      | 'midnight'
      | 'marine'
      | 'petal'
      | 'cypress'
      | 'dusk'
      | 'parchment'
      | 'saffron'
      | 'lagoon'
      | 'oxblood'
      | 'paprika'
      | 'azure'
      | 'lemon'
      | 'shadow'
      | 'vermilion'
      | 'mint'
      | 'indigo'
      | 'apricot'
      | 'plum'
      | 'sky'
      | 'olive'
      | 'lavender'
      | 'sand'
      | 'forest'
      | 'coal';
    frame: 'bleed' | 'disc' | 'windows' | 'folio';
    notes: number[];
  };
}

export interface CuratedPlaylistSpec {
  id: string;
  category: PlaylistCategoryId;
  featured?: boolean;
  /** i18n MessageKey (Simplified Chinese canonical title). */
  title: string;
  /** i18n MessageKey (concise one-line tagline for cards). */
  tagline: string;
  /** i18n MessageKey (editorial listening note on the detail page). */
  description: string;
  /** Subtle top-border / badge accent color from Opuslin's printing-ink palette. */
  accent: string;
  /** Three album IDs whose covers form the playlist's stacked sleeve visual. */
  coverAlbumIds?: readonly [string, string, string];
  /** Optional bespoke procedural covers for playlists sourced from non-album collections. */
  customCovers?: readonly [CustomCoverSpec, CustomCoverSpec, CustomCoverSpec];
  tracks: readonly CuratedTrackSpec[];
}

export const PLAYLIST_CATEGORIES: readonly { id: PlaylistCategoryId; label: string }[] = [
  { id: 'essentials', label: '经典必听' },
  { id: 'mood', label: '场景心境' },
  { id: 'style', label: '风格漫游' },
  { id: 'learning', label: '学琴与亲子' },
];

export const CURATED_PLAYLISTS: readonly CuratedPlaylistSpec[] = [
  // ==================== 1. 经典必听 (Essentials) ====================
  {
    id: 'classical-essentials',
    category: 'essentials',
    featured: true,
    title: '古典钢琴必听 20 首',
    tagline: '从《致爱丽丝》到《月光》，一听就熟悉的传世旋律',
    description:
      '为第一次打开古典钢琴的听众准备的二十首代表作：跨越巴洛克、古典、浪漫与印象派，每一首都有令人过耳难忘的主题，既适合作为日常背景音乐，也适合随时点开乐谱跟着听。',
    accent: '#ab3018',
    coverAlbumIds: ['beethoven-moonlight', 'chopin-nocturnes-op-9', 'debussy-suite-bergamasque'],
    tracks: [
      { id: 'beethoven_fur_elise', titleZh: '致爱丽丝', titleEn: 'Für Elise', subtitleZh: 'WoO 59', subtitleEn: 'WoO 59' },
      { id: 'chopin_op9_2', titleZh: '降 E 大调夜曲 · Op. 9 No. 2', titleEn: 'Nocturne in E-flat Major, Op. 9 No. 2' },
      { id: 'clair_de_lune', titleZh: '月光', titleEn: 'Clair de lune', subtitleZh: '贝加马斯克组曲 · L. 75', subtitleEn: 'Suite bergamasque · L. 75' },
      { id: 'bach_wtc1_prelude1', titleZh: 'C 大调前奏曲 · BWV 846', titleEn: 'Prelude in C Major, BWV 846', subtitleZh: '平均律钢琴曲集第一册', subtitleEn: 'The Well-Tempered Clavier I' },
      { id: 'mutopia_108', titleZh: '土耳其进行曲', titleEn: 'Rondo Alla Turca', subtitleZh: '第 11 钢琴奏鸣曲 · K. 331', subtitleEn: 'Piano Sonata No. 11 · K. 331' },
      { id: 'pdmx_5300478', titleZh: '月光奏鸣曲 · 第一乐章', titleEn: 'Moonlight Sonata · I. Adagio sostenuto', subtitleZh: 'Op. 27 No. 2', subtitleEn: 'Op. 27 No. 2' },
      { id: 'pdmx_5488988', titleZh: 'D 大调卡农（钢琴版）', titleEn: 'Canon in D (Piano)', subtitleZh: '钢琴改编', subtitleEn: 'Piano Arrangement' },
      { id: 'satie_gymnopedie_1', titleZh: '第一号裸体舞曲', titleEn: 'Gymnopédie No. 1', subtitleZh: '三首裸体歌舞', subtitleEn: '3 Gymnopédies' },
      { id: 'schumann_traumerei', titleZh: '梦幻曲', titleEn: 'Träumerei', subtitleZh: '童年情景 · Op. 15 No. 7', subtitleEn: 'Kinderszenen · Op. 15 No. 7' },
      { id: 'chopin_op66', titleZh: '幻想即兴曲 · Op. 66', titleEn: 'Fantaisie-Impromptu, Op. 66' },
      { id: 'pdmx_6282292', titleZh: '爱之梦 · 第三号', titleEn: 'Liebestraum No. 3', subtitleZh: 'S. 541', subtitleEn: 'S. 541' },
      { id: 'mozart_sonata_k545_1', titleZh: 'C 大调钢琴奏鸣曲 · 第一乐章', titleEn: 'Piano Sonata in C Major, K. 545 · I. Allegro', subtitleZh: 'K. 545', subtitleEn: 'K. 545' },
      { id: 'imslp_mendelssohn-songs-without-words-op62-6', titleZh: '春之歌', titleEn: 'Spring Song', subtitleZh: '无词歌 · Op. 62 No. 6', subtitleEn: 'Songs Without Words · Op. 62 No. 6' },
      { id: 'bach_anh114', titleZh: 'G 大调小步舞曲 · BWV Anh. 114', titleEn: 'Minuet in G Major, BWV Anh. 114', subtitleZh: '安娜·玛格达莱娜笔记本', subtitleEn: 'Anna Magdalena Notebook' },
      { id: 'nifc_f78f427c05d6e8', titleZh: '小狗圆舞曲 · Op. 64 No. 1', titleEn: 'Minute Waltz, Op. 64 No. 1' },
      { id: 'beethoven_pathetique_2', titleZh: '悲怆奏鸣曲 · 第二乐章', titleEn: 'Pathétique Sonata · II. Adagio cantabile', subtitleZh: 'Op. 13', subtitleEn: 'Op. 13' },
      { id: 'nifc_05ab2b3304e990', titleZh: '少女的祈祷', titleEn: "The Maiden's Prayer", subtitleZh: 'Op. 4', subtitleEn: 'Op. 4' },
      { id: 'pdmx_5008111', titleZh: '爱的致意 · Op. 12', titleEn: "Salut d'amour, Op. 12" },
      { id: 'dvorak_op101_7', titleZh: '降 G 大调幽默曲 · Op. 101 No. 7', titleEn: 'Humoresque in G-flat Major, Op. 101 No. 7' },
      { id: 'pdmx_6177451', titleZh: '升 C 小调前奏曲 · Op. 3 No. 2', titleEn: 'Prelude in C-sharp Minor, Op. 3 No. 2' },
    ],
  },
  {
    id: 'stage-and-screen',
    category: 'essentials',
    title: '银幕与舞台名曲',
    tagline: '芭蕾舞剧、歌剧序曲与交响名段的钢琴独奏版',
    description:
      '收录《天鹅湖》《胡桃夹子》《培尔·金特》《卡门》《蓝色多瑙河》《四季》与《命运交响曲》等家喻户晓的舞台与银幕配乐旋律，在黑白琴键上重温剧场与电影里的经典画面。',
    accent: '#732e39',
    coverAlbumIds: ['tchaikovsky-621d8894c851', 'grieg-20909039167a', 'vivaldi-0716846e6040'],
    tracks: [
      { id: 'pdmx_6298718', titleZh: '天鹅湖 · 场景主题', titleEn: 'Swan Lake · Scene (Act II)', subtitleZh: 'Op. 20 · 钢琴改编', subtitleEn: 'Op. 20 · Piano' },
      { id: 'pdmx_6326853', titleZh: '天鹅湖 · 四小天鹅舞曲', titleEn: 'Swan Lake · Dance of the Little Swans', subtitleZh: 'Op. 20 · 钢琴改编', subtitleEn: 'Op. 20 · Piano' },
      { id: 'pdmx_4812602', titleZh: '培尔·金特 · 晨景', titleEn: 'Peer Gynt · Morning Mood', subtitleZh: 'Op. 46 · 钢琴改编', subtitleEn: 'Op. 46 · Piano' },
      { id: 'pdmx_6333927', titleZh: '培尔·金特 · 在山魔王的宫殿里', titleEn: 'Peer Gynt · In the Hall of the Mountain King', subtitleZh: 'Op. 46 · 钢琴改编', subtitleEn: 'Op. 46 · Piano' },
      { id: 'pdmx_6135431', titleZh: '胡桃夹子 · 进行曲', titleEn: 'The Nutcracker · March', subtitleZh: 'Op. 71 · 钢琴改编', subtitleEn: 'Op. 71 · Piano' },
      { id: 'pdmx_6159042', titleZh: '胡桃夹子 · 花之圆舞曲', titleEn: 'The Nutcracker · Waltz of the Flowers', subtitleZh: 'Op. 71 · 钢琴改编', subtitleEn: 'Op. 71 · Piano' },
      { id: 'pdmx_2473441', titleZh: '卡门 · 哈巴涅拉舞曲', titleEn: 'Carmen · Habanera', subtitleZh: '钢琴改编', subtitleEn: 'Piano Arrangement' },
      { id: 'pdmx_5141531', titleZh: '卡门 · 序曲', titleEn: 'Carmen · Overture', subtitleZh: '钢琴改编', subtitleEn: 'Piano Arrangement' },
      { id: 'pdmx_5944380', titleZh: '蓝色多瑙河 · 主题选段', titleEn: 'The Blue Danube (Selection)', subtitleZh: 'Op. 314 · 钢琴改编', subtitleEn: 'Op. 314 · Piano' },
      { id: 'pdmx_5262237', titleZh: '康康舞曲', titleEn: 'Can-Can (Orpheus in the Underworld)', subtitleZh: '钢琴改编', subtitleEn: 'Piano Arrangement' },
      { id: 'pdmx_6038688', titleZh: '婚礼进行曲', titleEn: 'Wedding March', subtitleZh: '仲夏夜之梦 · Op. 61', subtitleEn: "A Midsummer Night's Dream · Op. 61" },
      { id: 'pdmx_5868256', titleZh: '四季·春 · 第一乐章', titleEn: 'The Four Seasons: Spring · I', subtitleZh: 'Op. 8 · 钢琴改编', subtitleEn: 'Op. 8 · Piano' },
      { id: 'pdmx_1573321', titleZh: '四季·冬 · 第一乐章', titleEn: 'The Four Seasons: Winter · I', subtitleZh: 'Op. 8 · 钢琴改编', subtitleEn: 'Op. 8 · Piano' },
      { id: 'pdmx_128179', titleZh: '命运交响曲 · 第一乐章', titleEn: 'Symphony No. 5 · I. Allegro con brio', subtitleZh: 'Op. 67 · 钢琴改编', subtitleEn: 'Op. 67 · Piano' },
      { id: 'pdmx_5276550', titleZh: '波洛维茨人舞曲（选段）', titleEn: 'Polovtsian Dances (Excerpt)', subtitleZh: '伊戈尔王 · 钢琴改编', subtitleEn: 'Prince Igor · Piano' },
      { id: 'pdmx_5981050', titleZh: '谜语变奏曲 · 宁录', titleEn: 'Enigma Variations · IX. Nimrod', subtitleZh: 'Op. 36 · 钢琴改编', subtitleEn: 'Op. 36 · Piano' },
    ],
  },
  {
    id: 'three-minute-encores',
    category: 'essentials',
    title: '三分钟钢琴小品',
    tagline: '短小精致、起承转合完整的音乐会返场小曲',
    description:
      '不需要抽出整段空闲——这里精选十八首两到三分钟就能完整听完的经典钢琴小品。从巴赫、斯卡拉蒂到肖邦、舒曼、德彪西与格里格，泡一杯咖啡的时间便能收获一个完整的音乐世界。',
    accent: '#c58f24',
    coverAlbumIds: ['schumann-kinderszenen', 'grieg-b5d356ccd7f1', 'chopin-preludes'],
    tracks: [
      { id: 'bach_invention_01', titleZh: '二部创意曲第 1 首 · BWV 772', titleEn: 'Two-Part Invention No. 1, BWV 772' },
      { id: 'schumann_op15_no1', titleZh: '异国和异国的人们', titleEn: 'Of Foreign Lands and Peoples', subtitleZh: '童年情景 · Op. 15 No. 1', subtitleEn: 'Kinderszenen · Op. 15 No. 1' },
      { id: 'pdmx_5125937', titleZh: '亚麻色头发的少女', titleEn: 'La fille aux cheveux de lin', subtitleZh: '前奏曲集 I · 第 8 首', subtitleEn: 'Préludes · Book I, No. 8' },
      { id: 'pdmx_5595942', titleZh: '小咏叹调 · Op. 12 No. 1', titleEn: 'Arietta, Op. 12 No. 1', subtitleZh: '抒情小品第一册', subtitleEn: 'Lyric Pieces · Book I' },
      { id: 'ks_chopin_prelude_op28_no7', titleZh: 'A 大调前奏曲 · Op. 28 No. 7', titleEn: 'Prelude in A Major, Op. 28 No. 7' },
      { id: 'mutopia_1023', titleZh: 'F 小调音乐瞬间 · D. 780 No. 3', titleEn: 'Moment Musical in F Minor, D. 780 No. 3' },
      { id: 'pdmx_5876486', titleZh: '致野玫瑰 · Op. 51 No. 1', titleEn: 'To a Wild Rose, Op. 51 No. 1', subtitleZh: '林地素描', subtitleEn: 'Woodland Sketches' },
      { id: 'brahms_op39_15', titleZh: '降 A 大调圆舞曲 · Op. 39 No. 15', titleEn: 'Waltz in A-flat Major, Op. 39 No. 15' },
      { id: 'pdmx_5194291', titleZh: '蝴蝶 · Op. 43 No. 1', titleEn: 'Butterfly, Op. 43 No. 1', subtitleZh: '抒情小品第三册', subtitleEn: 'Lyric Pieces · Book III' },
      { id: 'bach_goldberg_aria', titleZh: '哥德堡变奏曲 · 咏叹调', titleEn: 'Goldberg Variations · Aria', subtitleZh: 'BWV 988', subtitleEn: 'BWV 988' },
      { id: 'mendelssohn_op67_4', titleZh: '纺织歌 · Op. 67 No. 4', titleEn: 'Spinning Song, Op. 67 No. 4', subtitleZh: '无词歌第六册', subtitleEn: 'Songs Without Words · Book 6' },
      { id: 'chopin_op28_4', titleZh: 'E 小调前奏曲 · Op. 28 No. 4', titleEn: 'Prelude in E Minor, Op. 28 No. 4' },
      { id: 'scarlatti_k380', titleZh: 'E 大调键盘奏鸣曲 · K. 380', titleEn: 'Keyboard Sonata in E Major, K. 380' },
      { id: 'schumann_traumerei', titleZh: '梦幻曲', titleEn: 'Träumerei', subtitleZh: '童年情景 · Op. 15 No. 7', subtitleEn: 'Kinderszenen · Op. 15 No. 7' },
      { id: 'ks_chopin_etude_op25_no9', titleZh: '蝴蝶练习曲 · Op. 25 No. 9', titleEn: 'Étude in G-flat Major, Op. 25 No. 9 “Butterfly”' },
      { id: 'grieg_op43_6', titleZh: '致春天 · Op. 43 No. 6', titleEn: 'To Spring, Op. 43 No. 6', subtitleZh: '抒情小品第三册', subtitleEn: 'Lyric Pieces · Book III' },
      { id: 'mutopia_659', titleZh: '快乐的农夫', titleEn: 'The Happy Farmer', subtitleZh: '少年曲集 · Op. 68 No. 10', subtitleEn: 'Album for the Young · Op. 68 No. 10' },
      { id: 'nifc_f78f427c05d6e8', titleZh: '小狗圆舞曲 · Op. 64 No. 1', titleEn: 'Minute Waltz, Op. 64 No. 1' },
    ],
  },
  {
    id: 'mandopop-piano',
    category: 'essentials',
    title: '华语流行钢琴改编',
    tagline: '周杰伦与林俊杰的经典旋律，回到纯粹的黑白琴键',
    description:
      '摘选 Opuslin 曲库中的华语流行钢琴独奏改编：卸去人声与配器，在纯钢琴的织体与和声里重新听见《晴天》《夜曲》《东风破》《修炼爱情》与《一千年以后》，也可以一键移调成适合自己哼唱的调性。',
    accent: '#92658a',
    customCovers: [
      {
        albumId: 'playlist-mandopop-1',
        title: 'Mandopop',
        subtitle: 'Sunny Day · Nocturne',
        art: { scene: 'night', paper: 'dusk', frame: 'bleed', notes: [64, 2, 67, 2, 71, 2, 72, 4, 71, 2, 67, 2, 69, 4, 67, 2, 64, 2, 62, 4, 64, 4, 67, 4] },
      },
      {
        albumId: 'playlist-mandopop-2',
        title: 'Piano Covers',
        subtitle: 'East Wind · Red Dust Inn',
        art: { scene: 'garden', paper: 'petal', frame: 'folio', notes: [69, 2, 72, 2, 74, 4, 76, 2, 74, 2, 72, 4, 69, 2, 67, 2, 64, 4, 67, 2, 69, 6] },
      },
      {
        albumId: 'playlist-mandopop-3',
        title: 'Ballads',
        subtitle: 'Practice Love · 1000 Years',
        art: { scene: 'orbit', paper: 'indigo', frame: 'disc', notes: [60, 2, 64, 2, 67, 4, 72, 2, 71, 2, 69, 4, 67, 2, 65, 2, 64, 4, 62, 2, 60, 6] },
      },
    ],
    tracks: [
      { id: 'sunny_day', titleZh: '晴天', titleEn: 'Sunny Day', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'practice_love', titleZh: '修炼爱情', titleEn: 'Practice Love', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'nocturne', titleZh: '夜曲', titleEn: 'Nocturne', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'a_thousand_years', titleZh: '一千年以后', titleEn: 'A Thousand Years Later', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'east_wind', titleZh: '东风破', titleEn: 'East Wind Breaks', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'back_to_back', titleZh: '背对背拥抱', titleEn: 'Back to Back', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'red_dust_inn', titleZh: '红尘客栈', titleEn: 'Red Dust Inn', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'say_goodbye', titleZh: '说了再见', titleEn: 'Saying Goodbye', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
      { id: 'cao_cao', titleZh: '曹操', titleEn: 'Cao Cao', subtitleZh: '流行钢琴改编', subtitleEn: 'Pop Piano Arrangement' },
    ],
  },

  // ==================== 2. 场景心境 (Moods & Scenes) ====================
  {
    id: 'midnight-sleep',
    category: 'mood',
    featured: true,
    title: '深夜助眠 · 静谧夜曲',
    tagline: '放慢呼吸，让夜曲、摇篮曲与轻柔的柔板陪你入梦',
    description:
      '避开骤然起伏的戏剧冲突，只留下温和的踏板共鸣与缓缓舒展的慢板旋律。从萨蒂的《裸体歌舞》、肖邦的夜曲与摇篮曲，到德彪西《月光》、李斯特《安慰曲》与勃拉姆斯晚期低语，伴你度过安静的睡前时光。',
    accent: '#192644',
    coverAlbumIds: ['chopin-nocturnes-op-9', 'satie-87e7d12023ed', 'liszt-706376fe7fcc'],
    tracks: [
      { id: 'satie_gymnopedie_1', titleZh: '第一号裸体舞曲', titleEn: 'Gymnopédie No. 1', subtitleZh: '三首裸体歌舞', subtitleEn: '3 Gymnopédies' },
      { id: 'chopin_op9_1', titleZh: '降 B 小调第一夜曲 · Op. 9 No. 1', titleEn: 'Nocturne in B-flat Minor, Op. 9 No. 1' },
      { id: 'clair_de_lune', titleZh: '月光', titleEn: 'Clair de lune', subtitleZh: '贝加马斯克组曲 · L. 75', subtitleEn: 'Suite bergamasque · L. 75' },
      { id: 'liszt_consolation_3', titleZh: '安慰曲 · 第三号', titleEn: 'Consolation No. 3 in D-flat Major', subtitleZh: 'S. 172', subtitleEn: 'S. 172' },
      { id: 'brahms_op117_1', titleZh: '降 E 大调间奏曲 · Op. 117 No. 1', titleEn: 'Intermezzo in E-flat Major, Op. 117 No. 1', subtitleZh: '苏格兰摇篮曲', subtitleEn: 'Three Intermezzi · Op. 117' },
      { id: 'pdmx_2749626', titleZh: '梦', titleEn: 'Rêverie', subtitleZh: 'L. 68', subtitleEn: 'L. 68' },
      { id: 'ks_chopin_berceuse_op57', titleZh: '摇篮曲 · Op. 57', titleEn: 'Berceuse in D-flat Major, Op. 57' },
      { id: 'satie_gymnopedie_2', titleZh: '第二号裸体舞曲', titleEn: 'Gymnopédie No. 2', subtitleZh: '三首裸体歌舞', subtitleEn: '3 Gymnopédies' },
      { id: 'schumann_op15_12', titleZh: '孩子入睡', titleEn: 'Child Falling Asleep', subtitleZh: '童年情景 · Op. 15 No. 12', subtitleEn: 'Kinderszenen · Op. 15 No. 12' },
      { id: 'pdmx_5904479', titleZh: '多莉组曲 · 摇篮曲', titleEn: 'Dolly Suite · I. Berceuse', subtitleZh: 'Op. 56', subtitleEn: 'Op. 56' },
      { id: 'mutopia_486', titleZh: '降 D 大调第八夜曲 · Op. 27 No. 2', titleEn: 'Nocturne in D-flat Major, Op. 27 No. 2' },
      { id: 'brahms_op118_2', titleZh: 'A 大调间奏曲 · Op. 118 No. 2', titleEn: 'Intermezzo in A Major, Op. 118 No. 2' },
      { id: 'lib_c5f4493be31132', titleZh: '降 E 大调第一夜曲 · H. 24', titleEn: 'Nocturne No. 1 in E-flat Major, H. 24' },
      { id: 'liszt_consolation_1', titleZh: '安慰曲 · 第一号', titleEn: 'Consolation No. 1 in E Major', subtitleZh: 'S. 172', subtitleEn: 'S. 172' },
      { id: 'debussy_l000_soirs', titleZh: '炉火映照的夜晚', titleEn: 'Les soirs illuminés par l’ardeur du charbon' },
      { id: 'satie_gymnopedie_3', titleZh: '第三号裸体舞曲', titleEn: 'Gymnopédie No. 3', subtitleZh: '三首裸体歌舞', subtitleEn: '3 Gymnopédies' },
    ],
  },
  {
    id: 'deep-focus',
    category: 'mood',
    featured: true,
    title: '专注阅读与工作',
    tagline: '清晰克制的巴洛克复调与留白织体，陪你进入心流',
    description:
      '读书、写作、编程或思考时，最需要有秩序感又不喧宾夺主的声音。本歌单以巴赫《平均律》《哥德堡》《法国组曲》为主轴，穿插斯卡拉蒂、亨德尔、萨蒂与拉威尔的克制小品，让思绪自然沉淀。',
    accent: '#275680',
    coverAlbumIds: ['bach-wtc-1', 'bach-goldberg', 'satie-43c2d079f3a9'],
    tracks: [
      { id: 'bach_wtc1_prelude1', titleZh: 'C 大调前奏曲 · BWV 846', titleEn: 'Prelude in C Major, BWV 846', subtitleZh: '平均律第一册', subtitleEn: 'Well-Tempered Clavier I' },
      { id: 'bach_goldberg_aria', titleZh: '哥德堡变奏曲 · 咏叹调', titleEn: 'Goldberg Variations · Aria', subtitleZh: 'BWV 988', subtitleEn: 'BWV 988' },
      { id: 'satie_gnossienne_1', titleZh: '第一号玄秘曲', titleEn: 'Gnossienne No. 1' },
      { id: 'pdmx_2180221', titleZh: 'B 小调键盘奏鸣曲 · K. 27', titleEn: 'Keyboard Sonata in B Minor, K. 27' },
      { id: 'mutopia_563', titleZh: '降 E 小调前奏曲 · BWV 853', titleEn: 'Prelude in E-flat Minor, BWV 853', subtitleZh: '平均律第一册', subtitleEn: 'Well-Tempered Clavier I' },
      { id: 'pdmx_4810274', titleZh: '悼念公主的帕凡舞曲 · M. 19', titleEn: 'Pavane pour une infante défunte, M. 19' },
      { id: 'lib_ec553d7fd8cbd7', titleZh: '第一帕蒂塔 · 前奏曲', titleEn: 'Partita No. 1 · Praeludium', subtitleZh: 'BWV 825', subtitleEn: 'BWV 825' },
      { id: 'pdmx_5918309', titleZh: 'D 小调咏叹调奏鸣曲 · K. 32', titleEn: 'Keyboard Sonata in D Minor, K. 32 (Aria)' },
      { id: 'wtc_prelude_881', titleZh: 'F 小调前奏曲 · BWV 881', titleEn: 'Prelude in F Minor, BWV 881', subtitleZh: '平均律第二册', subtitleEn: 'Well-Tempered Clavier II' },
      { id: 'pdmx_6400891', titleZh: 'D 小调萨拉班德 · HWV 437', titleEn: 'Sarabande in D Minor, HWV 437' },
      { id: 'lib_16a99f6da5085a', titleZh: '主啊，我呼求你 · BWV 639', titleEn: 'Ich ruf zu dir, Herr Jesu Christ, BWV 639', subtitleZh: '布索尼钢琴改编', subtitleEn: 'Arr. Busoni' },
      { id: 'mutopia_2131', titleZh: '第三号玄秘曲', titleEn: 'Gnossienne No. 3' },
      { id: 'bach_bwv816_03', titleZh: '第五法国组曲 · 萨拉班德', titleEn: 'French Suite No. 5 · Sarabande', subtitleZh: 'BWV 816', subtitleEn: 'BWV 816' },
      { id: 'scarlatti_k87', titleZh: 'B 小调键盘奏鸣曲 · K. 87', titleEn: 'Keyboard Sonata in B Minor, K. 87' },
      { id: 'lib_487617860cb8f5', titleZh: '意大利协奏曲 · 第二乐章行板', titleEn: 'Italian Concerto · II. Andante', subtitleZh: 'BWV 971', subtitleEn: 'BWV 971' },
      { id: 'lib_0553ac887a6f3a', titleZh: 'F 小调键盘奏鸣曲 · K. 466', titleEn: 'Keyboard Sonata in F Minor, K. 466' },
      { id: 'wtc_prelude_847', titleZh: 'C 小调前奏曲 · BWV 847', titleEn: 'Prelude in C Minor, BWV 847', subtitleZh: '平均律第一册', subtitleEn: 'Well-Tempered Clavier I' },
      { id: 'satie_gymnopedie_1', titleZh: '第一号裸体舞曲', titleEn: 'Gymnopédie No. 1', subtitleZh: '三首裸体歌舞', subtitleEn: '3 Gymnopédies' },
    ],
  },
  {
    id: 'morning-sunlight',
    category: 'mood',
    title: '清晨阳光 · 明朗古典',
    tagline: '推开窗的第一缕光，用清澈轻快的钢琴唤醒清晨',
    description:
      '全是大调、明亮而有呼吸感的清晨曲目：从格里格的《晨景》、门德尔松《春之歌》与德彪西《阿拉伯风格曲》启程，接上莫扎特、巴赫、维瓦尔第与海顿的轻盈乐章，为新的一天注入好心情。',
    accent: '#d08b20',
    coverAlbumIds: ['mozart-730674284269', 'debussy-13ad686391a6', 'mendelssohn-0790c35817f9'],
    tracks: [
      { id: 'pdmx_4812602', titleZh: '晨景', titleEn: 'Morning Mood', subtitleZh: '培尔·金特 · Op. 46', subtitleEn: 'Peer Gynt · Op. 46' },
      { id: 'debussy_arabesque_1', titleZh: '第一阿拉伯风格曲', titleEn: 'Arabesque No. 1 in E Major', subtitleZh: 'L. 66', subtitleEn: 'L. 66' },
      { id: 'imslp_mendelssohn-songs-without-words-op62-6', titleZh: '春之歌', titleEn: 'Spring Song', subtitleZh: '无词歌 · Op. 62 No. 6', subtitleEn: 'Songs Without Words · Op. 62 No. 6' },
      { id: 'mozart_sonata_k545_1', titleZh: 'C 大调钢琴奏鸣曲 · 第一乐章', titleEn: 'Piano Sonata in C Major, K. 545 · I. Allegro', subtitleZh: 'K. 545', subtitleEn: 'K. 545' },
      { id: 'bach_bwv971_01', titleZh: '意大利协奏曲 · 第一乐章', titleEn: 'Italian Concerto · I. Allegro', subtitleZh: 'BWV 971', subtitleEn: 'BWV 971' },
      { id: 'grieg_op43_6', titleZh: '致春天 · Op. 43 No. 6', titleEn: 'To Spring, Op. 43 No. 6', subtitleZh: '抒情小品第三册', subtitleEn: 'Lyric Pieces · Book III' },
      { id: 'pdmx_5868256', titleZh: '四季·春 · 第一乐章', titleEn: 'The Four Seasons: Spring · I', subtitleZh: 'Op. 8 · 钢琴改编', subtitleEn: 'Op. 8 · Piano' },
      { id: 'imslp_schumann-arabeske-op18', titleZh: 'C 大调阿拉伯风格曲 · Op. 18', titleEn: 'Arabeske in C Major, Op. 18' },
      { id: 'lib_1a2cbbb427c58c', titleZh: 'C 大调钢琴奏鸣曲 K. 330 · 第一乐章', titleEn: 'Piano Sonata No. 10, K. 330 · I. Allegro moderato' },
      { id: 'debussy_arabesque_2', titleZh: '第二阿拉伯风格曲', titleEn: 'Arabesque No. 2 in G Major', subtitleZh: 'L. 66', subtitleEn: 'L. 66' },
      { id: 'bach_bwv816_04', titleZh: '第五法国组曲 · 加沃特舞曲', titleEn: 'French Suite No. 5 · Gavotte', subtitleZh: 'BWV 816', subtitleEn: 'BWV 816' },
      { id: 'pdmx_5194291', titleZh: '蝴蝶 · Op. 43 No. 1', titleEn: 'Butterfly, Op. 43 No. 1' },
      { id: 'mutopia_185', titleZh: 'G 大调钢琴奏鸣曲 Hob. XVI:27 · 第一乐章', titleEn: 'Keyboard Sonata in G Major, Hob. XVI:27 · I' },
      { id: 'imslp_boulanger-dun-jardin-clair', titleZh: '明亮的花园', titleEn: "D'un Jardin Clair", subtitleZh: '三首钢琴小品', subtitleEn: 'Trois morceaux' },
      { id: 'mutopia_61', titleZh: 'F 大调二部创意曲 · BWV 779', titleEn: 'Two-Part Invention No. 8 in F Major, BWV 779' },
      { id: 'pdmx_5361920', titleZh: '猎歌 · Op. 19b No. 3', titleEn: 'Hunting Song, Op. 19b No. 3', subtitleZh: '无词歌第一册', subtitleEn: 'Songs Without Words · Book 1' },
    ],
  },
  {
    id: 'rainy-day-healing',
    category: 'mood',
    featured: true,
    title: '雨天与独处 · 温柔疗愈',
    tagline: '窗外落雨、泡一杯热茶，听见克制而深情的琴声',
    description:
      '阴雨或独处时最动人的音乐往往带着一点微凉的诗意：肖邦《雨滴》与升 C 小调遗作夜曲的绵密雨点、德彪西《雨中庭院》、柴可夫斯基《十月·秋之歌》、舒伯特的降 G 大调即兴曲与拉赫玛尼诺夫的《悲歌》，陪你慢慢松弛下来。',
    accent: '#285942',
    coverAlbumIds: ['chopin-nocturnes-posthumous', 'debussy-estampes', 'tchaikovsky-683117cbbd21'],
    tracks: [
      { id: 'ks_chopin_prelude_op28_no15', titleZh: '雨滴前奏曲 · Op. 28 No. 15', titleEn: '“Raindrop” Prelude, Op. 28 No. 15' },
      { id: 'chopin_nocturne_b49', titleZh: '升 C 小调遗作夜曲 · B. 49', titleEn: 'Nocturne in C-sharp Minor, Op. posth.' },
      { id: 'debussy_l100_03', titleZh: '雨中庭院', titleEn: 'Jardins sous la pluie', subtitleZh: '版画集 · 第 3 首', subtitleEn: 'Estampes · No. 3' },
      { id: 'pdmx_5872581', titleZh: '十月 · 秋之歌', titleEn: 'October: Autumn Song', subtitleZh: '四季 · Op. 37a', subtitleEn: 'The Seasons · Op. 37a' },
      { id: 'mutopia_1193', titleZh: '降 G 大调即兴曲 · D. 899 No. 3', titleEn: 'Impromptu in G-flat Major, D. 899 No. 3' },
      { id: 'pdmx_5045949', titleZh: '降 E 小调悲歌 · Op. 3 No. 1', titleEn: 'Élégie in E-flat Minor, Op. 3 No. 1' },
      { id: 'pdmx_5125937', titleZh: '亚麻色头发的少女', titleEn: 'La fille aux cheveux de lin', subtitleZh: '前奏曲集 I', subtitleEn: 'Préludes · Book I' },
      { id: 'brahms_op119_1', titleZh: 'B 小调间奏曲 · Op. 119 No. 1', titleEn: 'Intermezzo in B Minor, Op. 119 No. 1' },
      { id: 'mutopia_1679', titleZh: '第一威尼斯船歌 · Op. 19b No. 6', titleEn: 'Venetian Boat Song No. 1, Op. 19b No. 6', subtitleZh: '无词歌第一册', subtitleEn: 'Songs Without Words · Book 1' },
      { id: 'pdmx_6075555', titleZh: '离别曲 · Op. 10 No. 3', titleEn: 'Étude in E Major, Op. 10 No. 3 “Tristesse”' },
      { id: 'pdmx_86941', titleZh: '雪上足迹', titleEn: 'Des pas sur la neige', subtitleZh: '前奏曲集 I', subtitleEn: 'Préludes · Book I' },
      { id: 'imslp_tchaikovsky-seasons-06-june', titleZh: '六月 · 船歌', titleEn: 'June: Barcarolle', subtitleZh: '四季 · Op. 37a', subtitleEn: 'The Seasons · Op. 37a' },
      { id: 'ravel_miroirs_2', titleZh: '悲伤的鸟', titleEn: 'Oiseaux tristes', subtitleZh: '镜 · M. 43 No. 2', subtitleEn: 'Miroirs · M. 43 No. 2' },
      { id: 'pdmx_6279104', titleZh: 'D 大调前奏曲 · Op. 23 No. 4', titleEn: 'Prelude in D Major, Op. 23 No. 4' },
      { id: 'chopin_op28_4', titleZh: 'E 小调前奏曲 · Op. 28 No. 4', titleEn: 'Prelude in E Minor, Op. 28 No. 4' },
      { id: 'rosee_dargent', titleZh: '银露 · 印象派夜曲', titleEn: 'Rosée d’argent · Impressionist Nocturne', subtitleZh: 'Opuslin 原创小品', subtitleEn: 'Opuslin Original' },
    ],
  },
  {
    id: 'romantic-poetry',
    category: 'mood',
    featured: true,
    title: '浪漫情书 · 诗意旋律',
    tagline: '肖邦、李斯特、舒曼与勃拉姆斯笔下最深情的告白',
    description:
      '十九世纪的钢琴是写给挚爱的情书：李斯特的《爱之梦》与《叹息》、罗伯特与克拉拉·舒曼彼此呼应的浪漫曲、肖邦的《竖琴》与《船歌》、舒伯特《小夜曲》、埃尔加《爱的致意》与鲁宾斯坦《F 大调旋律》，每一句都在歌唱。',
    accent: '#9c3648',
    coverAlbumIds: ['liszt-c5e1c129a0d0', 'chopin-etudes-25', 'brahms-ee0003d21d61'],
    tracks: [
      { id: 'pdmx_6282292', titleZh: '爱之梦 · 第三号', titleEn: 'Liebestraum No. 3', subtitleZh: 'S. 541', subtitleEn: 'S. 541' },
      { id: 'chopin_op9_2', titleZh: '降 E 大调夜曲 · Op. 9 No. 2', titleEn: 'Nocturne in E-flat Major, Op. 9 No. 2' },
      { id: 'imslp_liszt-un-sospiro', titleZh: '叹息 · 音乐会练习曲', titleEn: 'Un sospiro · Concert Étude No. 3', subtitleZh: 'S. 144', subtitleEn: 'S. 144' },
      { id: 'mutopia_314', titleZh: '升 F 大调浪漫曲 · Op. 28 No. 2', titleEn: 'Romance in F-sharp Major, Op. 28 No. 2' },
      { id: 'clara_schumann_woo28', titleZh: 'A 小调浪漫曲 · WoO 28', titleEn: 'Romance in A Minor, WoO 28' },
      { id: 'pdmx_4907304', titleZh: '小夜曲（李斯特改编）', titleEn: 'Ständchen (arr. Liszt)', subtitleZh: '天鹅之歌 · D. 957', subtitleEn: 'Schwanengesang · D. 957' },
      { id: 'ks_chopin_etude_op25_no1', titleZh: '竖琴练习曲 · Op. 25 No. 1', titleEn: 'Étude in A-flat Major, Op. 25 No. 1 “Aeolian Harp”' },
      { id: 'brahms_op118_2', titleZh: 'A 大调间奏曲 · Op. 118 No. 2', titleEn: 'Intermezzo in A Major, Op. 118 No. 2' },
      { id: 'pdmx_5008111', titleZh: '爱的致意 · Op. 12', titleEn: "Salut d'amour, Op. 12" },
      { id: 'rubinstein_op3_1', titleZh: 'F 大调旋律 · Op. 3 No. 1', titleEn: 'Melody in F, Op. 3 No. 1' },
      { id: 'pdmx_191296', titleZh: '圣母颂 · D. 839', titleEn: 'Ave Maria, D. 839', subtitleZh: '钢琴改编', subtitleEn: 'Piano Arrangement' },
      { id: 'liszt_s161_05', titleZh: '彼特拉克十四行诗第 104 首', titleEn: 'Sonetto 104 del Petrarca', subtitleZh: '旅行岁月第二册 · S. 161', subtitleEn: 'Années de pèlerinage II · S. 161' },
      { id: 'mutopia_486', titleZh: '降 D 大调第八夜曲 · Op. 27 No. 2', titleEn: 'Nocturne in D-flat Major, Op. 27 No. 2' },
      { id: 'grieg_op43_5', titleZh: '爱之歌 · Op. 43 No. 5', titleEn: 'Erotik, Op. 43 No. 5', subtitleZh: '抒情小品第三册', subtitleEn: 'Lyric Pieces · Book III' },
      { id: 'schumann_traumerei', titleZh: '梦幻曲', titleEn: 'Träumerei', subtitleZh: '童年情景 · Op. 15 No. 7', subtitleEn: 'Kinderszenen · Op. 15 No. 7' },
      { id: 'ks_chopin_barcarolle_op60', titleZh: '升 F 大调船歌 · Op. 60', titleEn: 'Barcarolle in F-sharp Major, Op. 60' },
    ],
  },
  {
    id: 'afternoon-waltz-salon',
    category: 'mood',
    title: '优雅下午茶 · 圆舞曲与沙龙',
    tagline: '从维也纳舞厅到巴黎咖啡馆，轻盈旋转的三拍子时光',
    description:
      '三拍子天生带着轻盈的社交与微醺感：肖邦的《小狗圆舞曲》《升 C 小调圆舞曲》与《华丽大圆舞曲》、约翰·施特劳斯《蓝色多瑙河》、柴可夫斯基《花之圆舞曲》、德彪西《比慢更慢》与乔普林优雅的音乐会圆舞曲《贝蒂娜》，最适合午后佐茶。',
    accent: '#b05146',
    coverAlbumIds: ['chopin-4591f5f8f3ad', 'brahms-9a17314c5525', 'chopin-29e2300344eb'],
    tracks: [
      { id: 'pdmx_5345085', titleZh: '升 C 小调圆舞曲 · Op. 64 No. 2', titleEn: 'Waltz in C-sharp Minor, Op. 64 No. 2' },
      { id: 'nifc_f78f427c05d6e8', titleZh: '小狗圆舞曲 · Op. 64 No. 1', titleEn: 'Minute Waltz, Op. 64 No. 1' },
      { id: 'pdmx_5944380', titleZh: '蓝色多瑙河 · 主题选段', titleEn: 'The Blue Danube (Selection)' },
      { id: 'brahms_op39_15', titleZh: '降 A 大调圆舞曲 · Op. 39 No. 15', titleEn: 'Waltz in A-flat Major, Op. 39 No. 15' },
      { id: 'pdmx_5663924', titleZh: '比慢更慢圆舞曲', titleEn: 'La plus que lente', subtitleZh: 'L. 121', subtitleEn: 'L. 121' },
      { id: 'ks_chopin_waltz_op18', titleZh: '华丽大圆舞曲 · Op. 18', titleEn: 'Grande valse brillante, Op. 18' },
      { id: 'pdmx_6159042', titleZh: '花之圆舞曲', titleEn: 'Waltz of the Flowers', subtitleZh: '胡桃夹子 · 钢琴改编', subtitleEn: 'The Nutcracker · Piano' },
      { id: 'ks_chopin_waltz_op69_no1', titleZh: '告别圆舞曲 · Op. 69 No. 1', titleEn: 'Waltz in A-flat Major, Op. 69 No. 1 “L’Adieu”' },
      { id: 'joplin_bethena', titleZh: '贝蒂娜 · 音乐会圆舞曲', titleEn: 'Bethena · A Concert Waltz' },
      { id: 'pdmx_3983611', titleZh: '被遗忘的圆舞曲 · 第一号', titleEn: 'Valse oubliée No. 1, S. 215' },
      { id: 'pdmx_1518501', titleZh: '十二月 · 圣诞节圆舞曲', titleEn: 'December: Christmas', subtitleZh: '四季 · Op. 37a', subtitleEn: 'The Seasons · Op. 37a' },
      { id: 'chopin_waltz_b150', titleZh: 'A 小调圆舞曲 · B. 150', titleEn: 'Waltz in A Minor, B. 150' },
      { id: 'pdmx_5696215', titleZh: '浪漫圆舞曲', titleEn: 'Valse romantique', subtitleZh: 'L. 71', subtitleEn: 'L. 71' },
      { id: 'brahms_op39_10', titleZh: 'G 大调圆舞曲 · Op. 39 No. 10', titleEn: 'Waltz in G Major, Op. 39 No. 10' },
      { id: 'imslp_liszt-petite-valse-favorite', titleZh: '最爱的短华尔兹 · S. 212', titleEn: 'Petite valse favorite, S. 212' },
      { id: 'pdmx_2941086', titleZh: '高贵圆舞曲 · D. 969 No. 9', titleEn: 'Valse noble, D. 969 No. 9' },
    ],
  },

  // ==================== 3. 风格漫游 (Styles & Soundscapes) ====================
  {
    id: 'impressionist-watercolors',
    category: 'style',
    title: '光影与水色 · 法国印象派',
    tagline: '德彪西、拉威尔、萨蒂与福雷调出的流动色彩与朦胧月光',
    description:
      '如果钢琴可以画水彩画，就是这张歌单的声音。汇集德彪西的《月光》《水中倒影》《沉没的教堂》《焰火》，拉威尔的《水之嬉戏》《海上孤舟》《帕凡舞曲》，以及萨蒂、福雷与莉莉·布朗热的微光诗篇。',
    accent: '#397685',
    coverAlbumIds: ['debussy-preludes-1', 'debussy-0b60e7977aa1', 'ravel-943caae4e052'],
    tracks: [
      { id: 'clair_de_lune', titleZh: '月光', titleEn: 'Clair de lune', subtitleZh: '贝加马斯克组曲 · L. 75', subtitleEn: 'Suite bergamasque · L. 75' },
      { id: 'debussy_l110_01', titleZh: '水中倒影', titleEn: "Reflets dans l'eau", subtitleZh: '意象集 I', subtitleEn: 'Images · Book I' },
      { id: 'pdmx_6323707', titleZh: '水之嬉戏 · M. 30', titleEn: "Jeux d'eau, M. 30" },
      { id: 'debussy_arabesque_1', titleZh: '第一阿拉伯风格曲', titleEn: 'Arabesque No. 1 in E Major' },
      { id: 'pdmx_5125937', titleZh: '亚麻色头发的少女', titleEn: 'La fille aux cheveux de lin', subtitleZh: '前奏曲集 I', subtitleEn: 'Préludes · Book I' },
      { id: 'pdmx_4810274', titleZh: '悼念公主的帕凡舞曲 · M. 19', titleEn: 'Pavane pour une infante défunte, M. 19' },
      { id: 'pdmx_6305197', titleZh: '沉没的教堂', titleEn: 'La cathédrale engloutie', subtitleZh: '前奏曲集 I', subtitleEn: 'Préludes · Book I' },
      { id: 'satie_gymnopedie_1', titleZh: '第一号裸体舞曲', titleEn: 'Gymnopédie No. 1' },
      { id: 'ravel_miroirs_3', titleZh: '海上孤舟', titleEn: 'Une barque sur l’océan', subtitleZh: '镜 · M. 43 No. 3', subtitleEn: 'Miroirs · M. 43 No. 3' },
      { id: 'pdmx_113076', titleZh: '帆', titleEn: 'Voiles', subtitleZh: '前奏曲集 I', subtitleEn: 'Préludes · Book I' },
      { id: 'debussy_l100_01', titleZh: '塔', titleEn: 'Pagodes', subtitleZh: '版画集', subtitleEn: 'Estampes' },
      { id: 'pdmx_5994603', titleZh: '降 D 大调第六夜曲 · Op. 63', titleEn: 'Nocturne No. 6 in D-flat Major, Op. 63' },
      { id: 'imslp_boulanger-dun-vieux-jardin', titleZh: '古老的花园', titleEn: "D'un Vieux Jardin", subtitleZh: '三首钢琴小品', subtitleEn: 'Trois morceaux' },
      { id: 'pdmx_86980', titleZh: '声音和香气在晚风中飘荡', titleEn: "Les sons et les parfums tournent dans l'air du soir", subtitleZh: '前奏曲集 I', subtitleEn: 'Préludes · Book I' },
      { id: 'pdmx_6224545', titleZh: '鹅妈妈 · 仙女花园', titleEn: 'Ma mère l’Oye · Le Jardin féerique' },
      { id: 'pdmx_6177740', titleZh: '焰火', titleEn: "Feux d'artifice", subtitleZh: '前奏曲集 II', subtitleEn: 'Préludes · Book II' },
    ],
  },
  {
    id: 'storm-and-virtuoso',
    category: 'style',
    featured: true,
    title: '激情与风暴 · 炫技高燃',
    tagline: '疾风骤雨般的八度、琶音与交响气魄，一口气听过瘾',
    description:
      '集合钢琴文献中最具戏剧张力与音乐会燃点的十六部名作：贝多芬《月光》第三乐章与《热情》终曲、肖邦《革命》《冬风》《英雄波兰舞曲》、李斯特《钟》与《匈牙利狂想曲第二号》、拉赫玛尼诺夫《G 小调前奏曲》与普罗科菲耶夫《托卡塔》。',
    accent: '#af372b',
    coverAlbumIds: ['chopin-etudes-10', 'liszt-e28bd664f437', 'rachmaninoff-e3c97264d276'],
    tracks: [
      { id: 'pdmx_1864481', titleZh: '月光奏鸣曲 · 第三乐章', titleEn: 'Moonlight Sonata · III. Presto agitato', subtitleZh: 'Op. 27 No. 2', subtitleEn: 'Op. 27 No. 2' },
      { id: 'mutopia_743', titleZh: '革命练习曲 · Op. 10 No. 12', titleEn: '“Revolutionary” Étude, Op. 10 No. 12' },
      { id: 'pdmx_6225893', titleZh: '钟 · 帕格尼尼大练习曲第三号', titleEn: 'La campanella, S. 141 No. 3' },
      { id: 'mutopia_2001', titleZh: 'G 小调前奏曲 · Op. 23 No. 5', titleEn: 'Prelude in G Minor, Op. 23 No. 5' },
      { id: 'pdmx_1800506', titleZh: '英雄波兰舞曲 · Op. 53', titleEn: '“Heroic” Polonaise, Op. 53' },
      { id: 'beethoven_pathetique_1', titleZh: '悲怆奏鸣曲 · 第一乐章', titleEn: 'Pathétique Sonata · I. Grave – Allegro', subtitleZh: 'Op. 13', subtitleEn: 'Op. 13' },
      { id: 'ks_chopin_etude_op25_no11', titleZh: '冬风练习曲 · Op. 25 No. 11', titleEn: '“Winter Wind” Étude, Op. 25 No. 11' },
      { id: 'pdmx_6401484', titleZh: '匈牙利狂想曲 · 第二号', titleEn: 'Hungarian Rhapsody No. 2, S. 244' },
      { id: 'pdmx_6058350', titleZh: 'E 小调音乐瞬间 · Op. 16 No. 4', titleEn: 'Moment Musical in E Minor, Op. 16 No. 4' },
      { id: 'pdmx_2182146', titleZh: 'G 小调第一叙事曲 · Op. 23', titleEn: 'Ballade No. 1 in G Minor, Op. 23' },
      { id: 'beethoven_tempest_1', titleZh: '暴风雨奏鸣曲 · 第一乐章', titleEn: 'Tempest Sonata · I. Largo – Allegro', subtitleZh: 'Op. 31 No. 2', subtitleEn: 'Op. 31 No. 2' },
      { id: 'pdmx_6325171', titleZh: '升 D 小调练习曲 · Op. 8 No. 12', titleEn: 'Étude in D-sharp Minor, Op. 8 No. 12' },
      { id: 'ks_chopin_etude_op25_no12', titleZh: '海洋练习曲 · Op. 25 No. 12', titleEn: '“Ocean” Étude, Op. 25 No. 12' },
      { id: 'mutopia_937', titleZh: '热情奏鸣曲 · 第三乐章', titleEn: 'Appassionata Sonata · III. Allegro ma non troppo', subtitleZh: 'Op. 57', subtitleEn: 'Op. 57' },
      { id: 'liszt_s514_01', titleZh: '梅菲斯特圆舞曲 · 第一号', titleEn: 'Mephisto Waltz No. 1, S. 514' },
      { id: 'prokofiev_op11', titleZh: 'D 小调托卡塔 · Op. 11', titleEn: 'Toccata in D Minor, Op. 11' },
    ],
  },
  {
    id: 'nordic-and-slavic',
    category: 'style',
    title: '北欧与斯拉夫风情',
    tagline: '峡湾、桦林、雪橇与教堂钟声——来自北方与东欧的抒情诗',
    description:
      '格里格的挪威山谷与婚礼日、柴可夫斯基笔下的俄罗斯四季、拉赫玛尼诺夫深沉的钟声与旋律、德沃夏克的波希米亚幽默曲、斯克里亚宾的左手夜曲，以及穆索尔斯基壮阔的《基辅大门》，铺展出一幅辽阔的北方音画。',
    accent: '#203e76',
    coverAlbumIds: ['grieg-ff656b36af6b', 'tchaikovsky-683117cbbd21', 'mussorgsky-bec9d62b161e'],
    tracks: [
      { id: 'grieg_op43_6', titleZh: '致春天 · Op. 43 No. 6', titleEn: 'To Spring, Op. 43 No. 6', subtitleZh: '抒情小品第三册', subtitleEn: 'Lyric Pieces · Book III' },
      { id: 'imslp_tchaikovsky-seasons-06-june', titleZh: '六月 · 船歌', titleEn: 'June: Barcarolle', subtitleZh: '四季 · Op. 37a', subtitleEn: 'The Seasons · Op. 37a' },
      { id: 'pdmx_6177451', titleZh: '升 C 小调前奏曲 · Op. 3 No. 2', titleEn: 'Prelude in C-sharp Minor, Op. 3 No. 2' },
      { id: 'dvorak_op101_7', titleZh: '降 G 大调幽默曲 · Op. 101 No. 7', titleEn: 'Humoresque in G-flat Major, Op. 101 No. 7' },
      { id: 'lib_e2701a8ee4c4dd', titleZh: '特罗尔豪根的婚礼日 · Op. 65 No. 6', titleEn: 'Wedding Day at Troldhaugen, Op. 65 No. 6' },
      { id: 'imslp_tchaikovsky-seasons-11-november', titleZh: '十一月 · 雪橇', titleEn: 'November: Troika', subtitleZh: '四季 · Op. 37a', subtitleEn: 'The Seasons · Op. 37a' },
      { id: 'pdmx_2590311', titleZh: '降 D 大调左手夜曲 · Op. 9 No. 2', titleEn: 'Nocturne for the Left Hand, Op. 9 No. 2' },
      { id: 'grieg_op54_04', titleZh: '夜曲 · Op. 54 No. 4', titleEn: 'Notturno, Op. 54 No. 4', subtitleZh: '抒情小品第五册', subtitleEn: 'Lyric Pieces · Book V' },
      { id: 'imslp_rachmaninoff-prelude-op32-12', titleZh: '升 G 小调前奏曲 · Op. 32 No. 12', titleEn: 'Prelude in G-sharp Minor, Op. 32 No. 12' },
      { id: 'pdmx_5842273', titleZh: '图画展览会 · 漫步 I', titleEn: 'Pictures at an Exhibition · Promenade I' },
      { id: 'pdmx_3444321', titleZh: '一月 · 炉边', titleEn: 'January: By the Hearth', subtitleZh: '四季 · Op. 37a', subtitleEn: 'The Seasons · Op. 37a' },
      { id: 'pdmx_5864574', titleZh: '侏儒进行曲 · Op. 54 No. 3', titleEn: 'March of the Dwarfs, Op. 54 No. 3' },
      { id: 'lib_40a8fad35bbaf3', titleZh: '诗意音画 · 梦幻', titleEn: 'Poetic Tone Pictures · Reverie', subtitleZh: 'Op. 85 No. 6', subtitleEn: 'Op. 85 No. 6' },
      { id: 'pdmx_6279104', titleZh: 'D 大调前奏曲 · Op. 23 No. 4', titleEn: 'Prelude in D Major, Op. 23 No. 4' },
      { id: 'ks_scriabin_prelude_op11_no01', titleZh: 'C 大调前奏曲 · Op. 11 No. 1', titleEn: 'Prelude in C Major, Op. 11 No. 1' },
      { id: 'pdmx_6296555', titleZh: '图画展览会 · 基辅大门', titleEn: 'Pictures at an Exhibition · The Great Gate of Kyiv' },
    ],
  },
  {
    id: 'ragtime-and-swing',
    category: 'style',
    title: '复古拉格泰姆 · 轻松摇摆',
    tagline: '斯科特·乔普林与二十世纪初的切分节奏，瞬间点亮好心情',
    description:
      '想听一点不严肃、让人忍不住打拍子的钢琴？从电影《骗中骗》名曲《演艺人》和《枫叶拉格》出发，连同乔普林最具魅力的拉格泰姆与德彪西受爵士启发写下的《木偶的步态舞》，把客厅变成百年前的复古酒馆。',
    accent: '#c54727',
    coverAlbumIds: ['joplin-ragtime', 'joplin-rags-1900', 'debussy-9652de8287ce'],
    tracks: [
      { id: 'pdmx_1809426', titleZh: '演艺人', titleEn: 'The Entertainer' },
      { id: 'pdmx_145724', titleZh: '枫叶拉格', titleEn: 'Maple Leaf Rag' },
      { id: 'debussy_l113_06', titleZh: '木偶的步态舞', titleEn: "Golliwog's Cake-walk", subtitleZh: '儿童园地 · 第 6 首', subtitleEn: "Children's Corner · No. 6" },
      { id: 'pdmx_249321', titleZh: '轻松的赢家', titleEn: 'The Easy Winners' },
      { id: 'pdmx_332671', titleZh: '菠萝拉格', titleEn: 'Pineapple Rag' },
      { id: 'joplin_bethena', titleZh: '贝蒂娜 · 音乐会圆舞曲', titleEn: 'Bethena · A Concert Waltz' },
      { id: 'lib_4cab53b5a562c9', titleZh: '精英切分音', titleEn: 'Elite Syncopations' },
      { id: 'pdmx_94830', titleZh: '小黑人（步态舞）', titleEn: 'Le petit nègre' },
      { id: 'lib_6d24effaf86ad4', titleZh: '蜜桃拉格', titleEn: 'Peacherine Rag' },
      { id: 'lib_94923a3f39768c', titleZh: '甘蔗', titleEn: 'Sugar Cane' },
      { id: 'joplin_cascades', titleZh: '瀑布', titleEn: 'The Cascades' },
      { id: 'lib_981c7f44f6a11d', titleZh: '磁力拉格', titleEn: 'Magnetic Rag' },
      { id: 'joplin_pleasant_moments', titleZh: '欢乐时光 · 拉格圆舞曲', titleEn: 'Pleasant Moments · Ragtime Waltz' },
      { id: 'lib_f48aee6f43979e', titleZh: '华尔街拉格', titleEn: 'Wall Street Rag' },
    ],
  },

  // ==================== 4. 学琴与亲子 (Family & Learners) ====================
  {
    id: 'childhood-fairytales',
    category: 'learning',
    title: '童话与亲子时光',
    tagline: '写给孩子也写给大人的钢琴故事书，纯真、俏皮又温暖',
    description:
      '莫扎特的《小星星》变奏曲、舒曼的《童年情景》与《少年曲集》、柴可夫斯基《木偶兵进行曲》与《胡桃夹子》、德彪西《儿童园地》以及穆索尔斯基可爱的《未出壳小鸡的芭蕾》——每一首都是一个会发光的小故事。',
    accent: '#478473',
    coverAlbumIds: ['schumann-kinderszenen', 'tchaikovsky-605f5804b2a8', 'debussy-9652de8287ce'],
    tracks: [
      { id: 'pdmx_6281151', titleZh: '小星星十二变奏曲 · K. 265', titleEn: '12 Variations on “Ah, vous dirai-je, Maman”, K. 265' },
      { id: 'schumann_op15_no1', titleZh: '异国和异国的人们', titleEn: 'Of Foreign Lands and Peoples', subtitleZh: '童年情景 · Op. 15 No. 1', subtitleEn: 'Kinderszenen · Op. 15 No. 1' },
      { id: 'tchaikovsky_op39_5', titleZh: '木偶兵进行曲', titleEn: 'March of the Wooden Soldiers', subtitleZh: '儿童曲集 · Op. 39 No. 5', subtitleEn: "Children's Album · Op. 39 No. 5" },
      { id: 'pdmx_29546', titleZh: '大象的摇篮曲', titleEn: "Jimbo's Lullaby", subtitleZh: '儿童园地 · 第 2 首', subtitleEn: "Children's Corner · No. 2" },
      { id: 'mutopia_659', titleZh: '快乐的农夫', titleEn: 'The Happy Farmer', subtitleZh: '少年曲集 · Op. 68 No. 10', subtitleEn: 'Album for the Young · Op. 68 No. 10' },
      { id: 'pdmx_6147156', titleZh: '胡桃夹子 · 中国舞曲', titleEn: 'The Nutcracker · Chinese Dance (Tea)' },
      { id: 'mutopia_365', titleZh: '捉迷藏', titleEn: 'Blind Man’s Buff', subtitleZh: '童年情景 · Op. 15 No. 3', subtitleEn: 'Kinderszenen · Op. 15 No. 3' },
      { id: 'tchaikovsky_op39_3', titleZh: '骑木马', titleEn: 'Playing Hobby-Horses', subtitleZh: '儿童曲集 · Op. 39 No. 3', subtitleEn: "Children's Album · Op. 39 No. 3" },
      { id: 'debussy_l113_03', titleZh: '给洋娃娃的小夜曲', titleEn: 'Serenade for the Doll', subtitleZh: '儿童园地 · 第 3 首', subtitleEn: "Children's Corner · No. 3" },
      { id: 'pdmx_5904511', titleZh: '多莉组曲 · 小猫圆舞曲', titleEn: 'Dolly Suite · Kitty-Valse', subtitleZh: 'Op. 56 No. 4', subtitleEn: 'Op. 56 No. 4' },
      { id: 'imslp_mussorgsky-pictures-ballet-unhatched-chicks', titleZh: '未出壳小鸡的芭蕾', titleEn: 'Ballet of the Unhatched Chicks', subtitleZh: '图画展览会', subtitleEn: 'Pictures at an Exhibition' },
      { id: 'oesten_op202_4', titleZh: '洋娃娃的梦和醒', titleEn: "Dolly's Dreaming and Awakening", subtitleZh: '童年情景 · Op. 202 No. 4', subtitleEn: 'Kinderscenen · Op. 202 No. 4' },
      { id: 'debussy_l113_04', titleZh: '雪花飞舞', titleEn: 'The Snow Is Dancing', subtitleZh: '儿童园地 · 第 4 首', subtitleEn: "Children's Corner · No. 4" },
      { id: 'mutopia_655', titleZh: '勇敢的骑士', titleEn: 'The Wild Horseman', subtitleZh: '少年曲集 · Op. 68 No. 8', subtitleEn: 'Album for the Young · Op. 68 No. 8' },
      { id: 'tchaikovsky_op39_21', titleZh: '甜蜜的梦', titleEn: 'Sweet Dreams', subtitleZh: '儿童曲集 · Op. 39 No. 21', subtitleEn: "Children's Album · Op. 39 No. 21" },
      { id: 'schumann_traumerei', titleZh: '梦幻曲', titleEn: 'Träumerei', subtitleZh: '童年情景 · Op. 15 No. 7', subtitleEn: 'Kinderszenen · Op. 15 No. 7' },
    ],
  },
  {
    id: 'piano-learner-milestones',
    category: 'learning',
    title: '学琴必弹名曲 · 进阶之路',
    tagline: '从安娜笔记本、布格缪勒、小奏鸣曲到《致爱丽丝》，每一步都是练琴记忆',
    description:
      '按初学到中级循序排列的十八首练琴里程碑：巴赫小步舞曲与创意曲、布格缪勒 Op. 100、克莱门蒂与库劳小奏鸣曲、埃尔门赖希《纺织歌》、贝多芬《致爱丽丝》、莫扎特 K. 545 以及肖邦入门圆舞曲。随时切入谱架模式对照练习。',
    accent: '#e26439',
    coverAlbumIds: ['burgmuller-op-100', 'bach-inventions', 'clementi-612e2685725a'],
    tracks: [
      { id: 'bach_anh114', titleZh: 'G 大调小步舞曲 · BWV Anh. 114', titleEn: 'Minuet in G Major, BWV Anh. 114', subtitleZh: '安娜·玛格达莱娜笔记本', subtitleEn: 'Anna Magdalena Notebook' },
      { id: 'bach_anh126', titleZh: 'D 大调风笛舞曲 · BWV Anh. 126', titleEn: 'Musette in D Major, BWV Anh. 126', subtitleZh: '安娜·玛格达莱娜笔记本', subtitleEn: 'Anna Magdalena Notebook' },
      { id: 'burgmuller_op100_2', titleZh: '阿拉伯风格曲 · Op. 100 No. 2', titleEn: "L'arabesque, Op. 100 No. 2", subtitleZh: '布格缪勒 25 首练习曲', subtitleEn: '25 Progressive Studies' },
      { id: 'burgmuller_op100_3', titleZh: '牧歌 · Op. 100 No. 3', titleEn: 'La pastorale, Op. 100 No. 3', subtitleZh: '布格缪勒 25 首练习曲', subtitleEn: '25 Progressive Studies' },
      { id: 'beethoven_anh5_1_1', titleZh: 'G 大调小奏鸣曲 · 第一乐章', titleEn: 'Sonatina in G Major, Anh. 5 No. 1 · I', subtitleZh: 'Anh. 5 No. 1', subtitleEn: 'Anh. 5 No. 1' },
      { id: 'pdmx_693756', titleZh: 'C 大调小奏鸣曲 · Op. 36 No. 1 (I)', titleEn: 'Sonatina in C Major, Op. 36 No. 1 · I. Spiritoso' },
      { id: 'pdmx_6356226', titleZh: 'C 大调小前奏曲 · BWV 933', titleEn: 'Little Prelude in C Major, BWV 933' },
      { id: 'ellmenreich_op14_4', titleZh: '纺织歌 · Op. 14 No. 4', titleEn: 'Spinning Song, Op. 14 No. 4' },
      { id: 'mutopia_227', titleZh: '叙事曲 · Op. 100 No. 15', titleEn: 'Ballade, Op. 100 No. 15', subtitleZh: '布格缪勒 25 首练习曲', subtitleEn: '25 Progressive Studies' },
      { id: 'mutopia_232', titleZh: 'C 大调小奏鸣曲 · Op. 20 No. 1 (I)', titleEn: 'Sonatina in C Major, Op. 20 No. 1 · I. Allegro' },
      { id: 'imslp_clementi-op36-3-mvt1', titleZh: 'C 大调小奏鸣曲 · Op. 36 No. 3 (I)', titleEn: 'Sonatina in C Major, Op. 36 No. 3 · I. Spiritoso' },
      { id: 'imslp_burgmuller-op100-25-la-chevaleresque', titleZh: '骑士 · Op. 100 No. 25', titleEn: 'La chevaleresque, Op. 100 No. 25', subtitleZh: '布格缪勒 25 首练习曲', subtitleEn: '25 Progressive Studies' },
      { id: 'bach_invention_01', titleZh: 'C 大调二部创意曲 · BWV 772', titleEn: 'Two-Part Invention No. 1 in C Major, BWV 772' },
      { id: 'mutopia_61', titleZh: 'F 大调二部创意曲 · BWV 779', titleEn: 'Two-Part Invention No. 8 in F Major, BWV 779' },
      { id: 'beethoven_fur_elise', titleZh: '致爱丽丝 · WoO 59', titleEn: 'Für Elise, WoO 59' },
      { id: 'mozart_sonata_k545_1', titleZh: 'C 大调奏鸣曲 K. 545 · 第一乐章', titleEn: 'Piano Sonata in C Major, K. 545 · I. Allegro' },
      { id: 'chopin_waltz_b150', titleZh: 'A 小调圆舞曲 · B. 150', titleEn: 'Waltz in A Minor, B. 150' },
      { id: 'ks_chopin_prelude_op28_no15', titleZh: '雨滴前奏曲 · Op. 28 No. 15', titleEn: '“Raindrop” Prelude, Op. 28 No. 15' },
    ],
  },
];
