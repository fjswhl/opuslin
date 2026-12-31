import seed from '../../../catalog/seed/manifest.json';
import { publicComposer } from '../../../catalog/composers';
import { allComposerSearchAliases, localizeCatalogText } from '../../../catalog/composerLocales';
import { genresFor, periods } from '../../../catalog/classification';
import { facets } from '../../../catalog/discovery';
import { composerName } from '../../engine/presets';
import { albums as recordings } from '../../store/featured';
import type { Locale, MessageKey } from '../../i18n/catalog';
import { isChineseLocale, t } from '../../i18n';
import type { Work } from './types';
import {
  albumHref, albumSearchTerms, albumSize, albumTitle, matchAlbums, searchable, songTracks, trackTitle,
  type Album, type AlbumIndex, type Track,
} from './albumIndex';

export const genres: Record<string, MessageKey> = {
  nocturne: '体裁：夜曲', sonata: '奏鸣曲', study: '练习曲', prelude: '前奏曲', waltz: '圆舞曲',
  variation: '变奏曲', suite: '组曲', impromptu: '即兴曲', mazurka: '玛祖卡', polonaise: '波兰舞曲',
  ballade: '叙事曲', fugue: '赋格与创意曲', fantasy: '幻想曲与即兴曲', dance: '舞曲',
  song: '流行歌曲', other: '其他体裁',
} as const;
export const eras: Record<string, MessageKey> = facets.period;

export const cycles = [
  ['chopin-nocturnes', 'nocturne'],
  ['beethoven-sonatas', 'sonata'],
  ['mozart-sonatas', 'sonata'],
  ['schubert-impromptus', 'impromptu'],
  ['rachmaninoff-preludes', 'prelude'],
  ['mendelssohn-songs-without-words', 'other'],
  ['grieg-lyric-pieces', 'other'],
  ['brahms-late-pieces', 'other'],
  ['bach-french-suites', 'suite'],
  ['bach-partitas', 'suite'],
  ['bach-english-suites', 'suite'],
  ['burgmuller-etudes', 'study'],
  ['medtner-skazki', 'other'],
  ['jc-bach-sonatas', 'sonata'],
  ['kuhlau-op55', 'sonata'],
  ['kuhlau-op20', 'sonata'],
] as const;

// A programme's sources may be distant from each other on the album shelf.
// Sort the matching volumes by the reviewed sequence, keeping movements stable.
export function inCycleOrder<T extends {id: string; album?: Album}>(pieces: T[], genre: string) {
  const series: string[] = cycles.filter(([,key]) => key === genre).map(([id]) => id);
  if (!series.length) return pieces;
  function order(piece: T) {
    const album = piece.album;
    if (album?.cycle) {
      const index = series.indexOf(album.cycle.id);
      const member = album.cycle.members.findIndex(({position}) =>
        album.tracks[position - 1].scores.some(([id]) => id === piece.id));
      if (index >= 0 && member >= 0) return [index, album.cycle.order, member];
    }
    return [series.length, 0, 0];
  }
  const ranks = new Map(pieces.map(p => [p, order(p)]));
  return pieces.sort((a,b) => {
    const x = ranks.get(a)!;
    const y = ranks.get(b)!;
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  });
}

export const themes = [
  ['bach_invention_01', '听两只手如何对话', '左手接过开头的短句时，右手在弹什么？'],
  ['bach_goldberg_aria', '从咏叹调到三十个变奏', '记住开头的低音线，听它怎样支撑后面的变奏。'],
  ['chopin_op9_2', '听旋律怎样一次次回来', recordings[2].note],
  ['schumann_traumerei', '从《梦幻曲》听回《童年情景》', '听开头的上行旋律，留意它在不同声部里的回声。'],
  ['clair_de_lune', '听琶音托起旋律', recordings[3].note],
  ['ks_chopin_etude_op25_no1', '从琶音里找到歌声', recordings[5].note],
] as const;

export const leads: Record<string, readonly [string, MessageKey]> = {
  nocturne: ['chopin_op9_2', recordings[2].note],
  sonata: ['mozart_sonata_k545_1', recordings[1].note],
  prelude: ['bach_wtc1_prelude1', recordings[0].note],
  study: ['ks_chopin_etude_op25_no1', recordings[5].note],
  waltz: ['nifc_f78f427c05d6e8', '留意左手的三拍子，听右手的旋律怎样绕着它打转。'],
  variation: ['bach_goldberg_aria', themes[1][2]],
  suite: ['clair_de_lune', recordings[3].note],
  fugue: ['bach_invention_01', themes[0][2]],
  mazurka: ['ks_chopin_mazurka_op17_no1', '数着三拍，听重音怎样从第一拍移开。'],
  polonaise: ['pdmx_1800506', '留意左手反复的八度，听它怎样推动旋律。'],
  ballade: ['pdmx_2182146', '记住引子后的第一段旋律，听它回来时力度有什么变化。'],
  fantasy: ['mozart_fantasia_k397', '留意乐句间的停顿，听小调怎样转入明亮的大调。'],
  dance: ['nifc_f78f427c05d6e8', '留意左手的三拍子，听右手的旋律怎样绕着它打转。'],
  impromptu: ['mutopia_1192', '开头的单音旋律再出现时，听一听伴奏的变化。'],
};

export type Piece = {
  id: string;
  composer: string;
  name: string;
  subtitle: string;
  album?: Album;
  position: number;
  cue?: { href: string; at?: number };
  genres: string[];
  periods: string[];
};

const styles: Record<string, string> = {
  Baroque: 'baroque', Classical: 'classical', Romantic: 'romantic', 'Early 20th century': 'modern',
};
const names: Record<string, string> = {
  lib_c5f4493be31132: '降 E 大调夜曲 · H. 24',
  bach_invention_01: '二部创意曲第 1 首',
  bach_goldberg_aria: '哥德堡变奏曲 · 咏叹调',
  pdmx_5459867: '降 D 大调夜曲',
};
export function trackGenres(album: Album, track: Track) {
  const title = [track.name, track.en, ...track.scores.flatMap(s => s.slice(1))].join(' ');
  return genresFor(album.composer, title, album.name + ' ' + album.en);
}

export function piecesFor(index: AlbumIndex, locale: Locale) {
  const chinese = isChineseLocale(locale);
  const pieces: Piece[] = [];
  const byScore = new Map<string, Piece>();
  const genreCounts = new Map<string, number>();
  const periodCounts = new Map<string, number>();
  const seedEntries: { piece: Piece; text: string }[] = [];
  const seedTextById = new Map<string, string>();
  function countPiece(piece: Piece) {
    for (const g of piece.genres) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
    for (const p of piece.periods) periodCounts.set(p, (periodCounts.get(p) ?? 0) + 1);
  }
  for (const {album} of index.entries) {
    const {composer} = album;
    album.tracks.forEach((track, i) => {
      if (!track.scores.length) return;
      const id = track.scores[0][0];
      const recording = recordings.find(r => r.score === id);
      const title = albumTitle(album, locale);
      const name = recording ? t(recording.title) : (chinese && names[id] ? localizeCatalogText(names[id], locale) : trackTitle(track, locale));
      const piece = {
        id, composer, name, album, position: i + 1, genres: trackGenres(album, track),
        subtitle: recording?.opus || (name === title ? '' : title),
        periods: periods(composer, [album.name, album.en, name].join(' '), styles[track.style ?? '']),
      };
      pieces.push(piece);
      countPiece(piece);
      for (const [key] of track.scores) byScore.set(key, piece);
    });
  }
  // Public originals and arrangements are playable without an IMSLP work or an album.
  for (const score of seed.scores) {
    const {id, composer, collection} = score;
    if (index.byScore.has(id) || !['原创钢琴小品', '流行钢琴改编', '圣诞特别改编'].includes(collection)) continue;
    const rawName = (!chinese && (score.displayNameEn || score.nameEn)) || score.displayName || score.name;
    const name = chinese ? localizeCatalogText(rawName, locale) : rawName;
    const piece = {id, composer, name, subtitle: '', position: 1,
      periods: periods(composer, name), genres: genresFor(composer, [score.name, score.nameEn].join(' '), collection)};
    pieces.push(piece);
    countPiece(piece);
    byScore.set(id, piece);
    const text = searchable([
      score.composer,
      composerName(score.composer),
      score.name,
      score.nameEn,
      score.displayName,
      score.displayNameEn,
      score.collection,
      score.credit,
      score.creditEn,
    ]);
    seedEntries.push({ piece, text });
    seedTextById.set(id, text);
  }
  const sets = index.entries.map(e => e.album)
    .filter(a => a.tracked && a.tracks.length > 1 && albumSize(a) === a.tracks.length);
  const composerEntries = [...new Set(pieces.map(p => p.composer))].map(composer => ({
    composer,
    text: searchable([publicComposer(composer), ...allComposerSearchAliases(composer), composerName(composer)]),
  }));
  return { pieces, byScore, sets, index, genreCounts, periodCounts, seedEntries, seedTextById, composerEntries };
}

export type Catalogue = ReturnType<typeof piecesFor>;

export function pieceMatchesQuery(piece: Piece, words: readonly string[], data: Catalogue): boolean {
  if (!words.length) return true;
  if (piece.album) {
    const entry = data.index.entryByAlbum.get(piece.album);
    if (entry) {
      const trackText = piece.position > 0 ? (entry.tracks[piece.position - 1] ?? '') : '';
      return words.every((w) => entry.head.includes(w) || trackText.includes(w));
    }
  }
  const seedText = data.seedTextById.get(piece.id);
  if (seedText) return words.every((w) => seedText.includes(w));
  const fallback = searchable([
    piece.composer,
    ...allComposerSearchAliases(piece.composer),
    composerName(piece.composer),
    piece.name,
    piece.subtitle,
  ]);
  return words.every((w) => fallback.includes(w));
}

const songs = 'mendelssohn-songs-without-words';

// Before all eight books were complete, track numbers counted only the
// available editions. Resolve those bookmarks by score ID in the new order.
const oldSongTracks = new Map([
  ['mendelssohn-ce8f9a2c55af/2', 'pdmx_5361920'],
  ['mendelssohn-ce8f9a2c55af/3', 'mutopia_1679'],
  ['mendelssohn-470eee7307ff/1', 'lib_d9098b99da4711'],
  ['mendelssohn-f8482b5ac5a4/2', 'mutopia_1741'],
  ['mendelssohn-b4b91bc9af93/1', 'mutopia_592'],
  ['mendelssohn-a6b6f3246755/1', 'mutopia_589'],
]);

export function albumPart(album: Album, id: string, query: URLSearchParams) {
  const track = Number(query.get('track'));
  if (album.cycle?.id !== songs) return track;
  // The retired one-piece album linked to No. 5 even without a query.
  const legacy = id !== album.id && !query.has('track') ? 1 : track;
  const score = query.get('score') ?? oldSongTracks.get(id + '/' + legacy);
  return score ? album.tracks.findIndex(t => t.scores.some(([key]) => key === score)) + 1 : track;
}

export function pieceHref(piece: Piece) {
  if (piece.cue) return piece.cue.href;
  if (!piece.album) return;
  const href = albumHref(piece.album);
  if (!piece.position) return href;
  return href + (piece.album.cycle?.id === songs ? '?score=' + encodeURIComponent(piece.id) : '?track=' + piece.position);
}

export function searchCatalogue(data: Catalogue, term: string, rows: Work[], locale: Locale) {
  const chinese = isChineseLocale(locale);
  const {index, byScore} = data;
  const words = albumSearchTerms(term);
  const movement = /乐章|樂章|楽章|악장|movement|\bsatz\b|mouvement/i.test(term);
  const albums = movement ? [] : matchAlbums(index, term, '');
  const series = albums.filter(a => index.cycles.has(a.id));
  const artist = series.length === 1 ? searchable([series[0].composer, ...allComposerSearchAliases(series[0].composer)]) : '';
  const exactSeries = artist && words.some(w => artist.includes(w)) && words.some(w => !artist.includes(w));
  const results = new Map<string, Piece>();
  function addAlbum(album: Album, track?: Piece) {
    const songs = songTracks(album, term);
    if (!songs || songs.length === album.tracks.length) return addRow(album, songs ? undefined : track);
    // A shared title can name two pieces in the same book.
    for (const song of songs) {
      const piece = byScore.get(song.scores[0][0]);
      if (piece) addRow(album, piece, piece.id);
    }
  }
  const [sonataPre, sonataPost = ''] = t('共 {0} 个乐章', '\0').split('\0');
  const [playablePre, playablePost = ''] = t('{0} 首可听', '\0').split('\0');
  function addRow(album: Album, track?: Piece, key = album.id) {
    const first = track ?? byScore.get(album.tracks.find(t => t.scores.length)?.scores[0][0] ?? '');
    if (!first) return;
    if (!track && album.tracks.length <= 1) {
      results.set(key, first);
      return;
    }
    const title = albumTitle(album, locale);
    const subtitle = track && album.tracks.length > 1
      ? [title, !/乐章|樂章|楽章|악장|movement|\bsatz\b|mouvement/i.test(track.name) && t('第 {0} 首', track.position)].filter(Boolean).join(' · ') : first.subtitle;
    const size = !track ? albumSize(album) : 0;
    const result = track ? {...track, subtitle} :
      {...first, position: 0, name: title, subtitle: album.cycle?.id.endsWith('-sonatas') ? sonataPre + size + sonataPost : playablePre + size + playablePost};
    results.set(key, result);
  }
  // For an exact cycle search, show its pieces in musical order. Do not repeat
  // the ten source volumes of Chopin's nocturnes below the same 21 pieces.
  if (exactSeries) {
    const cycle = series[0];
    for (const track of cycle.tracks) {
      const piece = byScore.get(track.scores[0][0]);
      if (!piece || !track.source) continue;
      if (cycle.id.endsWith('-sonatas')) addAlbum(track.source);
      else results.set(piece.id, piece);
    }
    return {series, composers: [], results: [...results.values()]};
  }
  for (const work of rows) {
    const part = work.matchedPart;
    const id = part && !work.cues ? work.links[part-1]?.[0] : work.scores[0]?.[0];
    if (!id) continue;
    const album = index.byScore.get(id);
    if (!album || results.has(album.id)) continue;
    const track = byScore.get(id);
    if (work.cues && track) {
      const name = part && (chinese && work.partNames[part-1] ? localizeCatalogText(work.partNames[part-1], locale) : work.parts[part-1]);
      const href = '/works/' + work.id + (part ? '?part=' + part : '');
      results.set(album.id, {...track, name: name || track.name, subtitle: name ? track.name : track.subtitle,
        cue: {href, at: part ? work.cues[part-1]?.at : undefined}});
      continue;
    }
    const separate = album.tracks.some(t => t.page !== work.id);
    addAlbum(album, part || separate ? track : undefined);
  }
  for (const album of albums) {
    if (index.cycles.has(album.id) || results.has(album.id)) continue;
    const entry = index.entryByAlbum.get(album);
    if (!entry) continue;
    const rest = words.filter(word => !entry.head.includes(word));
    const matches = rest.length ? album.tracks.filter((_, i) => rest.every(w => entry.tracks[i].includes(w))) : [];
    addAlbum(album, matches.length === 1 ? byScore.get(matches[0].scores[0]?.[0]) : undefined);
  }
  if (words.length) {
    for (const { piece, text } of data.seedEntries) {
      if (words.every(w => text.includes(w))) results.set(piece.id, piece);
    }
  }
  const composers = words.length
    ? data.composerEntries.filter(({ text }) => words.every(w => text.includes(w))).map(({ composer }) => composer)
    : [];
  return { series, composers, results: [...results.values()] };
}
