import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { allComposerSearchAliases, localizedComposerName } from '../../catalog/composerLocales';
import { indexAlbums, matchAlbums, type Album } from '@/components/repertoire/albumIndex';

const rawAlbums = JSON.parse(
  readFileSync(join(process.cwd(), 'catalog/works/albums.json'), 'utf8'),
) as Album[];

function buildCatalogIndex() {
  return indexAlbums(structuredClone(rawAlbums), {});
}

describe('album search alias and ordinal recall', () => {
  it('matches Chinese alternate composer spellings without changing displayed labels', () => {
    expect(localizedComposerName('Szymanowski', 'zh-CN')).toBe('卡罗尔·席曼诺夫斯基');
    expect(allComposerSearchAliases('Szymanowski')).toContain('希曼诺夫斯基');
    expect(allComposerSearchAliases('Szymanowski')).toContain('希曼諾夫斯基');

    const index = buildCatalogIndex();
    const variantHits = matchAlbums(index, '希曼诺夫斯基 Op. 1', '').map((a) => a.id);
    const traditionalHits = matchAlbums(index, '希曼諾夫斯基 Op. 1', '').map((a) => a.id);
    const canonicalHits = matchAlbums(index, '席曼诺夫斯基 Op. 1', '').map((a) => a.id);

    expect(variantHits).toEqual(['szymanowski-1ca5c490dc41']);
    expect(traditionalHits).toEqual(['szymanowski-1ca5c490dc41']);
    expect(canonicalHits).toEqual(['szymanowski-1ca5c490dc41']);
  });

  it('matches Chinese ordinal queries against Arabic-numbered album titles without cycle expansion', () => {
    const index = buildCatalogIndex();

    const partita2 = matchAlbums(index, '巴赫 第二帕蒂塔', '').map((a) => a.id);
    expect(partita2).toEqual(['bach-0d619b1b0aca']);

    const partita1 = matchAlbums(index, '巴赫 第一帕蒂塔', '').map((a) => a.id);
    expect(partita1).toEqual(['bach-91e0456c79e1']);

    const french5 = matchAlbums(index, '巴赫 第五法国组曲', '').map((a) => a.id);
    expect(french5).toContain('bach-2353de1d7f28');

    const sonata14 = matchAlbums(index, '贝多芬 第十四钢琴奏鸣曲', '').map((a) => a.id);
    expect(sonata14).toContain('beethoven-moonlight');

    const wtc2 = matchAlbums(index, '平均律 第二册', '').map((a) => a.id);
    expect(wtc2[0]).toBe('bach-wtc-2');
  });

  it('indexes searchAliases and non-ID aliases while keeping legacy redirect IDs out of numeric search', () => {
    const index = indexAlbums(
      [
        {
          id: 'bach-0d619b1b0aca',
          composer: 'Bach',
          name: '帕蒂塔第 2 号 · BWV 826',
          en: 'Partita No. 2 in C minor, BWV 826',
          tracked: true,
          aliases: ['bach-1af892317972', '古组曲第二号'],
          searchAliases: ['巴赫第二帕蒂塔 · Clavier-Übung'],
          tracks: [
            { name: '交响曲', en: 'Sinfonia', scores: [['score_826_1', '交响曲', 'Sinfonia']] },
          ],
        },
      ],
      {},
    );

    expect(index.byId.get('bach-1af892317972')?.id).toBe('bach-0d619b1b0aca');
    expect(matchAlbums(index, 'clavier ubung', '').map((a) => a.id)).toEqual(['bach-0d619b1b0aca']);
    expect(matchAlbums(index, '古组曲', '').map((a) => a.id)).toEqual(['bach-0d619b1b0aca']);
    // Legacy redirect ID "bach-1af892317972" must not leak token "1" into search.
    expect(matchAlbums(index, '巴赫 1', '')).toEqual([]);
  });

  it('does not regress existing opus boundary, WTC, and cycle searches', () => {
    const index = buildCatalogIndex();

    const op9 = matchAlbums(index, '肖邦 Op. 9', '').map((a) => a.id);
    expect(op9).toContain('chopin-nocturnes-op-9');
    expect(op9).not.toContain('chopin-etudes-10');

    const partitasCycle = matchAlbums(index, '巴赫 六首帕蒂塔', '').map((a) => a.id);
    expect(partitasCycle[0]).toBe('bach-partitas');

    const partitasLegacy = index.byId.get('bach-1af892317972');
    expect(partitasLegacy?.id).toBe('bach-0d619b1b0aca');
  });

  it('finds Batch 8D composers, Paradies/Paradisi unification, and single-work searchAliases', () => {
    const index = buildCatalogIndex();

    expect(localizedComposerName('Paradies', 'zh-CN')).toBe('彼得罗·多梅尼科·帕拉迪西');
    expect(matchAlbums(index, 'Paradisi Toccata', '').map((a) => a.id)).toEqual([
      'paradies-69a0098e98ca',
    ]);
    expect(matchAlbums(index, '帕拉迪西 托卡塔', '').map((a) => a.id)).toEqual([
      'paradies-69a0098e98ca',
    ]);
    expect(matchAlbums(index, 'Paradies', '').map((a) => a.id)).toEqual([
      'paradies-69a0098e98ca',
      'paradies-eb19e7a441b8',
    ]);
    expect(matchAlbums(index, '布索尼 BV 289', '').map((a) => a.id)).toEqual([
      'busoni-3fb12c684714',
    ]);
    expect(matchAlbums(index, '加卢皮 T. 27', '').map((a) => a.id)).toEqual([
      'galuppi-76085fecad76',
    ]);
    expect(matchAlbums(index, '斯韦林克 半音幻想曲', '').map((a) => a.id)).toEqual([
      'sweelinck-dfa7a5ae7c3c',
    ]);
    expect(matchAlbums(index, '布克斯特胡德 BuxWV 225', '').map((a) => a.id)).toEqual([
      'buxtehude-0c9d1eb7f9ba',
    ]);
    expect(matchAlbums(index, '巴赫 BWV 998', '').map((a) => a.id)).toEqual(['bach-c21387768e8c']);
    expect(matchAlbums(index, '基特尔 BWV 898', '').map((a) => a.id)).toEqual([
      'bach-e13c92546ff7',
    ]);
    expect(matchAlbums(index, 'Solfeggietto', '').map((a) => a.id)).toEqual([
      'c-p-e-bach-b53e2cc151e0',
    ]);
    expect(matchAlbums(index, '格林卡 1828 夜曲', '').map((a) => a.id)).toEqual([
      'glinka-368fbe131ad7',
    ]);
    expect(matchAlbums(index, '克拉拉·舒曼 音乐晚会', '').map((a) => a.id)).toEqual([
      'clara-schumann-57dda7e3a319',
    ]);
    expect(matchAlbums(index, '赋格的艺术', '').map((a) => a.id)).toContain('bach-e3506914453d');
  });

  it('finds Batch 8E composers, keeps Carl/Ludolf Nielsen distinct, and preserves BuxWV 250 numeric order', () => {
    const index = buildCatalogIndex();

    expect(localizedComposerName('Carl Nielsen', 'zh-CN')).toBe('卡尔·尼尔森');
    expect(matchAlbums(index, '卡尔·尼尔森 CNW 85', '').map((a) => a.id)).toEqual([
      'carl-nielsen-939814907397',
    ]);
    expect(matchAlbums(index, '达坎 杜鹃', '').map((a) => a.id)).toEqual(['daquin-7598371f86ba']);
    expect(matchAlbums(index, '雷斯皮基', '').map((a) => a.id)).toEqual(['respighi-87457c9dd1c5']);
    expect(matchAlbums(index, '科森科 Op. 19', '').map((a) => a.id)).toEqual([
      'kosenko-2320fd465045',
    ]);
    expect(matchAlbums(index, '布卢门费尔德 Op. 23', '').map((a) => a.id)).toEqual([
      'blumenfeld-b25d42be6786',
    ]);
    expect(matchAlbums(index, '法朗克 Op. 50', '').map((a) => a.id)).toEqual([
      'farrenc-9b02b1dd0640',
    ]);
    expect(matchAlbums(index, '赖因贝格尔 Op. 14', '').map((a) => a.id)).toEqual([
      'rheinberger-ec4acee3dac0',
    ]);
    expect(matchAlbums(index, '弗雷斯科巴尔迪', '').map((a) => a.id)).toContain(
      'frescobaldi-a3c069bf9258',
    );
    expect(matchAlbums(index, '弗罗伯格', '').map((a) => a.id)).toContain('froberger-906c90465541');
    expect(matchAlbums(index, '塞萨斯 托卡塔', '').map((a) => a.id)).toEqual([
      'seixas-2651b1fd6b9e',
    ]);
    expect(matchAlbums(index, '戈多夫斯基 左手', '').map((a) => a.id)).toEqual([
      'godowsky-d316854d594f',
    ]);
    expect(matchAlbums(index, '雅凯 1687', '').map((a) => a.id)).toEqual([
      'jacquet-de-la-guerre-ee844255d742',
    ]);

    const bux = index.byId.get('buxtehude-488f4961c82b')!;
    expect(bux.tracks).toHaveLength(30);
    expect(bux.tracks[0].scores[0][0]).toBe('pdmx_5791456');
    expect(bux.tracks[1].scores[0][1]).toContain('变奏 2');
    expect(bux.tracks[9].scores[0][1]).toContain('变奏 10');
    expect(bux.tracks[10].scores[0][1]).toContain('变奏 13');
    expect(bux.tracks[29].scores[0][1]).toContain('变奏 32');

    const jacquet = index.byId.get('jacquet-de-la-guerre-ee844255d742')!;
    expect(jacquet.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_5960244',
      'pdmx_5948737',
      'pdmx_5949997',
      'pdmx_5951126',
      'pdmx_5951987',
      'pdmx_5953288',
      'pdmx_5954695',
    ]);
  });

  it('finds Batch 8F Gottschalk debut and preserves ordered tracks for Haydn Hob. XVI:34, Kosenko, Blumenfeld, and Liszt', () => {
    const index = buildCatalogIndex();

    expect(localizedComposerName('Gottschalk', 'zh-CN')).toBe('路易·莫罗·戈特沙尔克');
    expect(matchAlbums(index, '戈特沙尔克 Op. 69', '').map((a) => a.id)).toEqual([
      'gottschalk-72eff7e5e832',
    ]);

    const haydn = index.byId.get('haydn-4fc48c11506f')!;
    expect(haydn.tracked).toBe(true);
    expect(haydn.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6112463',
      'pdmx_5310389_02',
      'pdmx_5310389_03',
    ]);

    const kosenko = index.byId.get('kosenko-2320fd465045')!;
    expect(kosenko.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6114103',
      'pdmx_6114129',
      'pdmx_6119664',
      'pdmx_6119666',
      'pdmx_6119786',
    ]);

    const blumenfeld = index.byId.get('blumenfeld-b25d42be6786')!;
    expect(blumenfeld.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6253463',
      'pdmx_6210150',
      'pdmx_6258536',
    ]);

    const hr = index.byId.get('liszt-4a2d15f2ce3b')!;
    expect(hr.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6401484',
      'pdmx_6095381',
      'pdmx_5859408',
      'pdmx_5965664',
    ]);

    const s140 = index.byId.get('liszt-c2add0502766')!;
    expect(s140.tracks.map((t) => t.scores[0][0])).toEqual(['pdmx_5985882', 'pdmx_5976041']);
  });

  it('orders Scarlatti K. 1–400 albums strictly by numeric K. number (completing K. 381–400 and K. 204a/b)', () => {
    const index = buildCatalogIndex();

    expect(index.byId.get('scarlatti-40f4d29f8282')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'scarlatti_k21',
      'scarlatti_k22',
      'pdmx_1887836',
      'scarlatti_k24',
      'scarlatti_k25',
      'scarlatti_k26',
      'pdmx_2180221',
      'scarlatti_k28',
      'scarlatti_k29',
      'lib_9329a5325ada36',
    ]);
    expect(index.byId.get('scarlatti-f782e8fffbef')!.tracks.map((t) => t.scores[0][0])).toEqual(
      Array.from({ length: 10 }, (_, i) => `scarlatti_k${41 + i}`),
    );
    expect(index.byId.get('scarlatti-662c59dc0f99')!.tracks.map((t) => t.scores[0][0])).toEqual(
      Array.from({ length: 10 }, (_, i) => `scarlatti_k${71 + i}`),
    );
    expect(index.byId.get('scarlatti-c6b82d361b4f')!.tracks.map((t) => t.scores[0][0])).toEqual(
      Array.from({ length: 10 }, (_, i) => `scarlatti_k${91 + i}`),
    );
    expect(index.byId.get('scarlatti-26507c06e1b4')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'scarlatti_k201',
      'scarlatti_k202',
      'scarlatti_k203',
      'scarlatti_k204a',
      'scarlatti_k204b',
      'scarlatti_k205',
      'scarlatti_k206',
      'scarlatti_k207',
      'scarlatti_k208',
      'scarlatti_k209',
      'scarlatti_k210',
    ]);
    expect(index.byId.get('scarlatti-df603e895514')!.tracks.map((t) => t.scores[0][0])).toEqual(
      Array.from({ length: 10 }, (_, i) => `scarlatti_k${381 + i}`),
    );
    expect(index.byId.get('scarlatti-df60864004fe')!.tracks.map((t) => t.scores[0][0])).toEqual(
      Array.from({ length: 10 }, (_, i) => `scarlatti_k${391 + i}`),
    );
  });

  it('finds Wave 9B/9C Couperin, Handel HWV 430d, and C. P. E. Bach Wq. albums in exact musical order', () => {
    const index = buildCatalogIndex();

    expect(localizedComposerName('Couperin', 'zh-CN')).toBe('库普兰');
    expect(matchAlbums(index, '库普兰 触键', '').map((a) => a.id)).toEqual([
      'couperin-0f3d73eeeca0',
    ]);
    expect(index.byId.get('couperin-0f3d73eeeca0')!.tracks).toHaveLength(9);

    expect(index.byId.get('handel-2aa286d2c0e4')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'handel_hwv430d_aria',
      'handel_hwv430d_var1',
      'handel_hwv430d_var2',
      'handel_hwv430d_var3',
      'handel_hwv430d_var4',
      'handel_hwv430d_var5',
    ]);

    expect(index.byId.get('c-p-e-bach-c52e50965be4')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'cpe_bach_wq56n01',
      'cpe_bach_wq56n03',
      'cpe_bach_wq56n05',
    ]);
    expect(index.byId.get('c-p-e-bach-f4913a260121')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'cpe_bach_wq57n01',
      'cpe_bach_wq57n03',
      'cpe_bach_wq57n05',
    ]);
    expect(index.byId.get('c-p-e-bach-2ef39cb21518')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'cpe_bach_wq112n02',
      'cpe_bach_wq112n08',
      'cpe_bach_wq112n15',
      'cpe_bach_wq114n07',
      'cpe_bach_wq117n11',
      'cpe_bach_wq117n12',
      'cpe_bach_wq117n13',
      'cpe_bach_wq117n14',
      'cpe_bach_wq119n07',
    ]);
  });

  it('finds Wave 9D + 10B Frescobaldi Fiori Musicali (31 scores across 4 ordered albums)', () => {
    const index = buildCatalogIndex();

    expect(
      matchAlbums(index, '弗雷斯科巴尔迪 音乐之花', '')
        .map((a) => a.id)
        .sort(),
    ).toEqual([
      'frescobaldi-4662814c44f2',
      'frescobaldi-7a4fcac56186',
      'frescobaldi-86cff8a09683',
      'frescobaldi-a7d008d07850',
    ]);
    expect(index.byId.get('frescobaldi-4662814c44f2')!.tracks).toHaveLength(16);
    expect(index.byId.get('frescobaldi-7a4fcac56186')!.tracks).toHaveLength(12);
    expect(index.byId.get('frescobaldi-a7d008d07850')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'frescobaldi_f12_46',
      'frescobaldi_f12_47',
    ]);
  });

  it('orders Wave 9E Haydn Hob. XVI:12/14/20/51/52 and Scarlatti K. > 400 merges cleanly', () => {
    const index = buildCatalogIndex();

    expect(index.byId.get('haydn-35d95745e11f')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6135332',
      'haydn_hob16_20_3',
    ]);
    expect(index.byId.get('haydn-952b35bff8fe')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'haydn_hob16_12_1',
      'haydn_hob16_12_2',
      'haydn_hob16_12_3',
    ]);
    expect(index.byId.get('haydn-e3397a218c4b')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'haydn_hob16_14_1',
      'haydn_hob16_14_2',
      'haydn_hob16_14_3',
    ]);
    expect(index.byId.get('haydn-032d9d03cdca')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'haydn_hob16_51_1',
      'haydn_hob16_51_2',
    ]);
    expect(index.byId.get('haydn-4cef39d9a72b')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'haydn_hob16_52_1',
      'haydn_hob16_52_2',
      'haydn_hob16_52_3',
    ]);

    expect(index.byId.get('scarlatti-633e5d65ca1b')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'scarlatti_k461',
      'lib_0553ac887a6f3a',
      'scarlatti_k470',
    ]);
    expect(index.byId.get('scarlatti-a96ff58397b2')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'lib_7c112e56884c56',
      'scarlatti_k492',
      'scarlatti_k498',
    ]);
    expect(index.byId.get('scarlatti-0ce3c049c96d')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'scarlatti_k525',
      'pdmx_3779791',
    ]);
    expect(index.byId.get('scarlatti-6fdd375e58b0')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_2149496',
      'pdmx_3779901',
      'scarlatti_k534',
    ]);
  });

  it('orders Wave 9F Alkan Op. 31, Froberger FbWV 607, Bach BWV 974, and Rameau/Godowsky Renaissance No. 3', () => {
    const index = buildCatalogIndex();

    expect(localizedComposerName('Alkan', 'zh-CN')).toBe('阿尔康');
    expect(matchAlbums(index, '阿尔坎 Op. 31', '').map((a) => a.id)).toEqual([
      'alkan-c4b49f44cec1',
    ]);
    expect(matchAlbums(index, '阿爾坎 Op. 31', '').map((a) => a.id)).toEqual([
      'alkan-c4b49f44cec1',
    ]);
    expect(index.byId.get('alkan-c4b49f44cec1')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'mutopia_1731',
      'mutopia_1742',
      'mutopia_2232',
      'pdmx_5980004',
      'pdmx_2558661',
    ]);
    expect(index.byId.get('froberger-d07996566fef')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'froberger_fbwv607_1_allemande',
      'froberger_fbwv607_2_gigue',
      'froberger_fbwv607_3_courante',
      'froberger_fbwv607_4_sarabande',
    ]);
    expect(index.byId.get('bach-dc4e09b28252')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_5361595_01',
      'pdmx_5361595_02',
      'pdmx_5361595_03',
    ]);
    expect(index.byId.get('rameau-35921e2f1529')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6387080',
    ]);
  });

  it('orders Wave 10A Granados Valses poéticos (Intro -> 1..7 -> Coda), Schumann Op. 9/12 & Op. 12/1, and Frescobaldi F 2.03', () => {
    const index = buildCatalogIndex();

    expect(index.byId.get('granados-8d54eb269ea3')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_5402615',
      'pdmx_5402631',
      'pdmx_5402632',
      'pdmx_5402634',
      'pdmx_5402637',
      'pdmx_5367167',
      'pdmx_5402641',
      'pdmx_5368220',
      'pdmx_5379928',
    ]);
    expect(index.byId.get('schumann-405c5e22017b')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'schumann_op9_01_preambule',
      'schumann_op9_02_pierrot',
      'schumann_op9_03_arlequin',
      'schumann_op9_04_valse_noble',
      'schumann_op9_05_eusebius',
      'schumann_op9_06_florestan',
      'schumann_op9_07_coquette',
      'schumann_op9_08_replique',
      'schumann_op9_09_papillons',
      'schumann_op9_10_lettres_dansantes',
      'schumann_op9_11_chiarina',
      'pdmx_1116201',
      'schumann_op9_13_estrella',
      'schumann_op9_14_reconnaissance',
      'schumann_op9_15_pantalon_et_colombine',
      'schumann_op9_16_valse_allemande',
      'schumann_op9_17_paganini',
      'schumann_op9_18_aveu',
      'schumann_op9_19_promenade',
      'pdmx_5461563',
      'schumann_op9_21_marche',
    ]);
    expect(index.byId.get('schumann-52f1878a32ec')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6371395',
      'schumann_op12_2_aufschwung',
      'schumann_op12_3_warum',
      'schumann_op12_4_grillen',
      'schumann_op12_5_in_der_nacht',
      'schumann_op12_6_fabel',
      'schumann_op12_7_traumes_wirren',
      'schumann_op12_8_ende_vom_lied',
    ]);
    expect(index.byId.get('frescobaldi-a3c069bf9258')!.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_5702951',
      'pdmx_4803757',
    ]);
  });

  it('includes Wave 10B Schubert D. 960 III, Frescobaldi F 12.14, and restored PDMX badges/titles', () => {
    const index = buildCatalogIndex();

    const d960 = index.byId.get('schubert-06a20e26c1af')!;
    expect(d960.tracks.map((t) => t.scores[0][0])).toEqual(['schubert_d960_3_scherzo']);
    expect(d960.tracks[0].notices?.schubert_d960_3_scherzo).toEqual(['Opuslin', 'CC BY-SA 3.0']);

    const f1214 = index.byId.get('frescobaldi-86cff8a09683')!;
    expect(f1214.tracks.map((t) => t.scores[0][0])).toEqual(['pdmx_4712961']);
    expect(f1214.tracks[0].notices?.pdmx_4712961).toEqual(['PDMX', 'CC0 1.0']);

    const carnaval = index.byId.get('schumann-405c5e22017b')!;
    expect(carnaval.tracks[11].scores[0][1]).toBe('第 12 首 · 肖邦 · 狂欢节 · Op. 9');
    expect(carnaval.tracks[11].notices?.pdmx_1116201).toEqual(['PDMX', 'CC0 1.0']);
    expect(carnaval.tracks[19].scores[0][1]).toBe('第 20 首 · 休止 · 狂欢节 · Op. 9');
    expect(carnaval.tracks[19].notices?.pdmx_5461563).toEqual(['PDMX', 'CC0 1.0']);
    expect(carnaval.tracks[0].notices?.schumann_op9_01_preambule).toEqual([
      'Opuslin',
      'Public Domain',
    ]);
    expect(carnaval.tracks[20].notices?.schumann_op9_21_marche).toEqual([
      'Opuslin',
      'Public Domain',
    ]);
    for (const query of [
      '前奏',
      'Préambule',
      '欧塞比乌斯',
      'Eusebius',
      '舞动的字母',
      'Lettres dansantes',
      '帕格尼尼',
      'Paganini',
      '大卫同盟进行曲',
      'Davidsbündler',
    ]) {
      expect(matchAlbums(index, query, '').map((a) => a.id)).toContain('schumann-405c5e22017b');
    }

    const granados = index.byId.get('granados-8d54eb269ea3')!;
    expect(granados.tracks.every((t) => t.notices?.[t.scores[0][0]]?.[0] === 'PDMX')).toBe(true);
  });

  it('completes Wave 10C Ravel Miroirs 5/5 in order with Public Domain badge on V', () => {
    const index = buildCatalogIndex();
    const miroirs = index.byId.get('ravel-943caae4e052')!;
    expect(miroirs.tracks.map((t) => t.scores[0][0])).toEqual([
      'ravel_miroirs_1',
      'ravel_miroirs_2',
      'ravel_miroirs_3',
      'ravel_miroirs_4',
      'ravel_miroirs_5',
    ]);
    expect(miroirs.tracks[4].notices?.ravel_miroirs_5).toEqual(['Opuslin', 'Public Domain']);
  });

  it('indexes Wave 10D Mozart K. 475 and K. 511 standalone albums with Public Domain badges', () => {
    const index = buildCatalogIndex();
    const k475 = index.byId.get('mozart-d15196fa1201')!;
    const k511 = index.byId.get('mozart-2f897aa6109c')!;
    expect(k475.tracks.map((t) => t.scores[0][0])).toEqual(['mozart_k475']);
    expect(k475.tracks[0].notices?.mozart_k475).toEqual(['Opuslin', 'Public Domain']);
    expect(k511.tracks.map((t) => t.scores[0][0])).toEqual(['mozart_k511']);
    expect(k511.tracks[0].notices?.mozart_k511).toEqual(['Opuslin', 'Public Domain']);
    expect(matchAlbums(index, 'K. 475', '').map((a) => a.id)).toContain('mozart-d15196fa1201');
    expect(matchAlbums(index, 'K. 511', '').map((a) => a.id)).toContain('mozart-2f897aa6109c');
  });

  it('indexes Wave 11A/12B Brahms Op. 5 (5/5) and merges Schumann Op. 26 II before IV in schumann-72050c12eee1', () => {
    const index = buildCatalogIndex();
    const brahms = index.byId.get('brahms-47527a31bf97')!;
    expect(brahms.name).toBe('F 小调第三钢琴奏鸣曲 · Op. 5');
    expect(brahms.en).toBe('Piano Sonata No. 3 in F minor, Op. 5');
    expect(brahms.tracks.map((t) => t.scores[0][0])).toEqual([
      'brahms_op5_1_allegro',
      'brahms_op5_2_andante',
      'brahms_op5_3_scherzo',
      'brahms_op5_4_intermezzo',
      'brahms_op5_5_finale',
    ]);
    expect(brahms.tracks[0].scores[0][1]).toContain('第一乐章 庄严的快板');
    expect(brahms.tracks[1].scores[0][1]).toContain('第二乐章 富有表情的行板');
    expect(brahms.tracks[2].scores[0][1]).toContain('第三乐章 谐谑曲');
    expect(brahms.tracks[3].scores[0][1]).toContain('第四乐章 间奏曲');
    expect(brahms.tracks[4].scores[0][1]).toContain('第五乐章 终曲');
    for (const [i, id] of [
      'brahms_op5_1_allegro',
      'brahms_op5_2_andante',
      'brahms_op5_3_scherzo',
      'brahms_op5_4_intermezzo',
      'brahms_op5_5_finale',
    ].entries()) {
      expect(brahms.tracks[i].notices?.[id]).toEqual(['Opuslin', 'Public Domain']);
    }
    expect(matchAlbums(index, 'Op. 5', '').map((a) => a.id)).toContain('brahms-47527a31bf97');
    expect(matchAlbums(index, 'Allegro maestoso', '').map((a) => a.id)).toContain(
      'brahms-47527a31bf97',
    );
    expect(matchAlbums(index, 'Andante espressivo', '').map((a) => a.id)).toContain(
      'brahms-47527a31bf97',
    );
    expect(matchAlbums(index, 'Rückblick', '').map((a) => a.id)).toContain('brahms-47527a31bf97');
    expect(matchAlbums(index, '谐谑曲', '').map((a) => a.id)).toContain('brahms-47527a31bf97');
    expect(matchAlbums(index, '庄严的快板', '').map((a) => a.id)).toContain('brahms-47527a31bf97');
    expect(matchAlbums(index, '富有表情的行板', '').map((a) => a.id)).toContain(
      'brahms-47527a31bf97',
    );
    expect(matchAlbums(index, '终曲', '').map((a) => a.id)).toContain('brahms-47527a31bf97');

    const schumann = index.byId.get('schumann-72050c12eee1')!;
    expect(schumann.name).toBe('维也纳狂欢节 · Op. 26');
    expect(schumann.en).toBe('Faschingsschwank aus Wien, Op. 26');
    expect(schumann.tracks.map((t) => t.scores[0][0])).toEqual([
      'schumann_op26_1_allegro',
      'schumann_op26_2_romanze',
      'schumann_op26_3_scherzino',
      'lib_cc3cb88051e620',
      'schumann_op26_5_finale',
    ]);
    expect(schumann.tracks[0].scores[0][1]).toContain('第 1 首 · 快板');
    expect(schumann.tracks[1].scores[0][1]).toContain('第 2 首 · 浪漫曲');
    expect(schumann.tracks[2].scores[0][1]).toContain('第 3 首 · 谐谑小曲');
    expect(schumann.tracks[3].scores[0][1]).toContain('第 4 首 · 间奏曲');
    expect(schumann.tracks[4].scores[0][1]).toContain('第 5 首 · 终曲');
    expect(schumann.tracks[0].notices?.schumann_op26_1_allegro).toEqual([
      'Opuslin',
      'Public Domain',
    ]);
    expect(schumann.tracks[1].notices?.schumann_op26_2_romanze).toEqual([
      'Opuslin',
      'Public Domain',
    ]);
    expect(schumann.tracks[2].notices?.schumann_op26_3_scherzino).toEqual([
      'Opuslin',
      'Public Domain',
    ]);
    expect(schumann.tracks[4].notices?.schumann_op26_5_finale).toEqual([
      'Opuslin',
      'Public Domain',
    ]);
    expect(matchAlbums(index, '维也纳狂欢节', '').map((a) => a.id)).toContain(
      'schumann-72050c12eee1',
    );
    expect(matchAlbums(index, 'Faschingsschwank', '').map((a) => a.id)).toContain(
      'schumann-72050c12eee1',
    );
  });

  it('completes Wave 12A Schumann Op. 12 in schumann-52f1878a32ec in 1→8 order with PD badges', () => {
    const index = buildCatalogIndex();
    const op12 = index.byId.get('schumann-52f1878a32ec')!;
    expect(op12.name).toBe('幻想曲集 · Fantasiestücke, Op. 12');
    expect(op12.en).toBe('Fantasiestücke, Op. 12');
    expect(op12.tracks.map((t) => t.scores[0][0])).toEqual([
      'pdmx_6371395',
      'schumann_op12_2_aufschwung',
      'schumann_op12_3_warum',
      'schumann_op12_4_grillen',
      'schumann_op12_5_in_der_nacht',
      'schumann_op12_6_fabel',
      'schumann_op12_7_traumes_wirren',
      'schumann_op12_8_ende_vom_lied',
    ]);
    expect(op12.tracks[1].scores[0][1]).toContain('第 2 首 · 飞翔');
    expect(op12.tracks[2].scores[0][1]).toContain('第 3 首 · 为什么？');
    expect(op12.tracks[3].scores[0][1]).toContain('第 4 首 · 异想天开');
    expect(op12.tracks[4].scores[0][1]).toContain('第 5 首 · 夜晚');
    expect(op12.tracks[5].scores[0][1]).toContain('第 6 首 · 寓言');
    expect(op12.tracks[6].scores[0][1]).toContain('第 7 首 · 梦幻的纠缠');
    expect(op12.tracks[7].scores[0][1]).toContain('第 8 首 · 歌的结尾');
    for (const track of op12.tracks.slice(1)) {
      const sid = track.scores[0][0];
      expect(track.notices?.[sid]).toEqual(['Opuslin', 'Public Domain']);
    }
    for (const query of [
      '飞翔',
      'Aufschwung',
      '为什么',
      'Grillen',
      '夜晚',
      'In der Nacht',
      '寓言',
      'Fabel',
      '梦幻的纠缠',
      'Traumes Wirren',
      '歌的结尾',
      'Ende vom Lied',
    ]) {
      expect(matchAlbums(index, query, '').map((a) => a.id)).toContain('schumann-52f1878a32ec');
    }
    expect(matchAlbums(index, 'Scherzino', '').map((a) => a.id)).toContain('schumann-72050c12eee1');
  });

  it('indexes Wave 11C Mozart K. 396 standalone album and Schumann Op. 26 V Finale', () => {
    const index = buildCatalogIndex();
    const k396 = index.byId.get('mozart-ae52a49f808f')!;
    expect(k396.name).toBe('C 小调幻想曲 · K. 396');
    expect(k396.en).toBe('Fantasia in C minor, K. 396');
    expect(k396.tracks.map((t) => t.scores[0][0])).toEqual(['mozart_k396']);
    expect(k396.tracks[0].notices?.mozart_k396).toEqual(['Opuslin', 'Public Domain']);
    expect(matchAlbums(index, 'K. 396', '').map((a) => a.id)).toContain('mozart-ae52a49f808f');
    expect(matchAlbums(index, 'Finale', '').map((a) => a.id)).toContain('schumann-72050c12eee1');
  });

  it('indexes Wave 11F Mozart K. 394 standalone album (completes U.E. 238 7/7)', () => {
    const index = buildCatalogIndex();
    const k394 = index.byId.get('mozart-1f06ca761568')!;
    expect(k394.name).toBe('C 大调幻想曲与赋格 · K. 394');
    expect(k394.en).toBe('Fantasia and Fugue in C major, K. 394');
    expect(k394.tracks.map((t) => t.scores[0][0])).toEqual(['mozart_k394']);
    expect(k394.tracks[0].notices?.mozart_k394).toEqual(['Opuslin', 'Public Domain']);
    expect(matchAlbums(index, 'K. 394', '').map((a) => a.id)).toContain('mozart-1f06ca761568');
  });

  it('indexes Wave 14 Schumann Kreisleriana Op. 16 (8/8 complete in order)', () => {
    const index = buildCatalogIndex();
    const op16 = index.byId.get('schumann-68fc9d11e69c')!;
    expect(op16.name).toBe('克莱斯勒偶记 · Op. 16');
    expect(op16.tracks.map((t) => t.scores[0][0])).toEqual([
      'schumann_op16_01_aeusserst_bewegt',
      'schumann_op16_02_sehr_innig',
      'schumann_op16_03_sehr_aufgeregt',
      'schumann_op16_04_sehr_langsam',
      'schumann_op16_05_sehr_lebhaft',
      'schumann_op16_06_sehr_langsam',
      'schumann_op16_07_sehr_rasch',
      'schumann_op16_08_schnell_und_spielend',
    ]);
    for (const track of op16.tracks) {
      const sid = track.scores[0][0];
      expect(track.notices?.[sid]).toEqual(['Opuslin', 'Public Domain']);
    }
    for (const query of [
      '克莱斯勒偶记',
      'Kreisleriana',
      'Äusserst bewegt',
      'Sehr innig',
      'Sehr aufgeregt',
      'Sehr langsam',
      'Sehr lebhaft',
      'Sehr rasch',
      'Schnell und spielend',
    ]) {
      expect(matchAlbums(index, query, '').map((a) => a.id)).toContain('schumann-68fc9d11e69c');
    }
  });

  it('indexes Wave 15 Schumann Davidsbündlertänze Op. 6 (18/18 complete in order)', () => {
    const index = buildCatalogIndex();
    const op6 = index.byId.get('schumann-96cd5845d330')!;
    expect(op6.name).toBe('大卫同盟舞曲 · Op. 6');
    expect(op6.tracks.map((t) => t.scores[0][0])).toEqual([
      'schumann_op6_01_lebhaft',
      'schumann_op6_02_innig',
      'schumann_op6_03_mit_humor',
      'schumann_op6_04_ungeduldig',
      'schumann_op6_05_einfach',
      'schumann_op6_06_sehr_rasch',
      'schumann_op6_07_nicht_schnell',
      'schumann_op6_08_frisch',
      'schumann_op6_09_lebhaft',
      'schumann_op6_10_balladenmaessig',
      'schumann_op6_11_einfach',
      'schumann_op6_12_mit_humor',
      'schumann_op6_13_wild_und_lustig',
      'schumann_op6_14_zart_und_singend',
      'schumann_op6_15_frisch',
      'schumann_op6_16_mit_gutem_humor',
      'schumann_op6_17_wie_aus_der_ferne',
      'schumann_op6_18_nicht_schnell',
    ]);
    for (const track of op6.tracks) {
      const sid = track.scores[0][0];
      expect(track.notices?.[sid]).toEqual(['Opuslin', 'Public Domain']);
    }
    for (const query of [
      '大卫同盟舞曲',
      'Davidsbündlertänze',
      'Lebhaft',
      'Balladenmässig',
      'Wild und lustig',
      'Zart und singend',
      'Wie aus der Ferne',
    ]) {
      expect(matchAlbums(index, query, '').map((a) => a.id)).toContain('schumann-96cd5845d330');
    }
  });

  it('indexes Wave 16-17B Schumann Novelletten Op. 21 Nos. 1-7 (7/8 in order)', () => {
    const index = buildCatalogIndex();
    const op21 = index.byId.get('schumann-7638523b7bac')!;
    expect(op21.name).toBe('新事曲 · Op. 21');
    expect(op21.tracks.map((t) => t.scores[0][0])).toEqual([
      'schumann_op21_01_markirt_und_kraeftig',
      'schumann_op21_02_aeusserst_rasch',
      'schumann_op21_03_leicht_und_mit_humor',
      'schumann_op21_04_ballmaessig',
      'schumann_op21_05_rauschend_und_festlich',
      'schumann_op21_06_sehr_lebhaft',
      'schumann_op21_07_aeusserst_rasch',
    ]);
    for (const track of op21.tracks) {
      const sid = track.scores[0][0];
      expect(track.notices?.[sid]).toEqual(['Opuslin', 'Public Domain']);
    }
    for (const query of [
      '新事曲',
      'Novelletten',
      'Markirt und kräftig',
      'Äusserst rasch und mit Bravour',
      'Leicht und mit Humor',
      'Ballmässig',
      'Rauschend und festlich',
      'Sehr lebhaft, mit vielem Humor',
      'Äusserst rasch',
    ]) {
      expect(matchAlbums(index, query, '').map((a) => a.id)).toContain('schumann-7638523b7bac');
    }
  });
});
