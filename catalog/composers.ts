// Published D1 rows, saved favourites and older links use the original artist key.
export function publicComposer(id: string) {
  return id === 'Pianora' ? 'Opuslin' : id;
}
export function catalogComposer(id: string) {
  return id === 'Opuslin' ? 'Pianora' : id;
}
export function editionCredit(text: string) {
  return text.replace(/\bPianora\b/g, 'Opuslin');
}

export const chineseComposerNames: Record<string, string> = {
  Bądarzewska: '特克拉·巴达捷夫斯卡',
  MacDowell: '麦克道威尔',
  Ellmenreich: '埃尔门赖希', Oesten: '奥斯滕', Rubinstein: '安东·鲁宾斯坦',
  Wyman: '威曼', 'Lili Boulanger': '莉莉·布朗热',
  Bach: '巴赫', Mozart: '莫扎特', Beethoven: '贝多芬', Schumann: '舒曼', Liszt: '李斯特',
  'Clara Schumann': '克拉拉·舒曼',
  Debussy: '德彪西', Satie: '萨蒂', Scarlatti: '斯卡拉蒂', Chopin: '肖邦', Brahms: '勃拉姆斯',
  Tchaikovsky: '柴可夫斯基', Burgmüller: '布格缪勒', Scriabin: '斯克里亚宾', Czerny: '车尔尼',
  Diabelli: '迪亚贝利', Handel: '亨德尔', Schubert: '舒伯特', Rachmaninoff: '拉赫玛尼诺夫',
  Verdi: '威尔第', Grieg: '格里格', Ravel: '拉威尔', Mendelssohn: '门德尔松', Haydn: '海顿',
  'Rimsky-Korsakov': '里姆斯基-科萨科夫', Alkan: '阿尔康', Rameau: '拉莫', Couperin: '库普兰', Kuhlau: '库劳',
  Field: '菲尔德', 'J. C. F. Fischer': '约翰·卡斯帕·费迪南德·费舍尔', Albéniz: '阿尔贝尼兹',
  Bizet: '比才', Borodin: '鲍罗丁', Dvořák: '德沃夏克', Elgar: '埃尔加', Fauré: '福雷',
  Glinka: '格林卡', 'Johann Strauss II': '小约翰·施特劳斯', Joplin: '斯科特·乔普林',
  Price: '弗洛伦斯·普莱斯', Roncal: '西梅翁·龙卡尔',
  Foster: '斯蒂芬·福斯特', Krell: '威廉·克雷尔', Holzmann: '阿贝·霍尔茨曼', Morton: '杰利·罗尔·莫顿',
  Dussek: '扬·拉迪斯拉夫·杜塞克', Reicha: '安东·赖歇', Bruckner: '安东·布鲁克纳',
  'Arnold Mendelssohn': '阿诺德·门德尔松', Hiller: '费迪南德·希勒', 'Josephine Lang': '约瑟芬·朗',
  Mascagni: '马斯卡尼', Mussorgsky: '穆索尔斯基', Offenbach: '奥芬巴赫', Puccini: '普契尼',
  Balakirev: '巴拉基列夫', Prokofiev: '普罗科菲耶夫', Medtner: '梅特纳',
  'J. C. Bach': '约翰·克里斯蒂安·巴赫', 'W. F. Bach': '威廉·弗里德曼·巴赫',
  Rossini: '罗西尼', Smetana: '斯美塔那', Vivaldi: '维瓦尔第', Wagner: '瓦格纳',
  'C. P. E. Bach': '卡尔·菲利普·埃马努埃尔·巴赫', Pachelbel: '帕赫贝尔',
  Clementi: '克莱门蒂', Lemoine: '勒穆瓦纳', Moszkowski: '莫什科夫斯基',
  Hanon: '哈农', Beyer: '拜厄', Duvernoy: '杜维诺伊', Gershwin: '格什温', Koželuch: '科泽卢赫',
  Paderewski: '帕德雷夫斯基', Moniuszko: '莫纽什科', Szymanowska: '玛丽亚·席曼诺夫斯卡',
  Szymanowski: '卡罗尔·席曼诺夫斯基', 'Józef Wieniawski': '约瑟夫·维尼亚夫斯基',
  'Henryk Wieniawski': '亨里克·维尼亚夫斯基', 'Xaver Scharwenka': '克萨韦尔·沙尔文卡',
  'Józef Stefani': '约瑟夫·斯特法尼', 'Jan Stefani': '扬·斯特法尼', Łodwigowski: '沃德维戈夫斯基',
  Busoni: '费鲁乔·布索尼', Buxtehude: '迪特里希·布克斯特胡德',
  Galuppi: '巴尔达萨雷·加卢皮', Paradies: '彼得罗·多梅尼科·帕拉迪西',
  Sweelinck: '扬·彼得松·斯韦林克',
  Blumenfeld: '费利克斯·布卢门费尔德', 'Carl Nielsen': '卡尔·尼尔森',
  Daquin: '路易-克洛德·达坎', Farrenc: '路易丝·法朗克',
  Frescobaldi: '吉罗拉莫·弗雷斯科巴尔迪', Froberger: '约翰·雅各布·弗罗伯格',
  Godowsky: '利奥波德·戈多夫斯基', Gottschalk: '路易·莫罗·戈特沙尔克',
  'Jacquet de La Guerre': '伊丽莎白·雅凯·德·拉·盖尔',
  Kosenko: '维克托·科森科', Respighi: '奥托里诺·雷斯皮基',
  Rheinberger: '约瑟夫·赖因贝格尔', Seixas: '卡洛斯·塞萨斯',
};
