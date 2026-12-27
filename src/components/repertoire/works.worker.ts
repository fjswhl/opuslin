import { albums } from '../../store/featured';
import { allComposerSearchAliases, composerNamesByLocale } from '../../../catalog/composerLocales';
import { editionSearchNames, ensureScoreTitles, matchSong } from '../../../catalog/search';
import indexUrl from '../../../catalog/works/index.json.gz?url&no-inline';
import { availability, type Work, type WorkQuery, type Result } from './types';

const genres: Record<string, string> = {
  小奏鸣曲: 'sonatin',
  小奏鳴曲: 'sonatin',
  钢琴奏鸣曲: 'sonata',
  鋼琴奏鳴曲: 'sonata',
  奏鸣曲: 'sonata',
  奏鳴曲: 'sonata',
  小夜曲: 'serenad',
  夜曲: 'nocturne',
  练习曲: 'etude',
  練習曲: 'etude',
  前奏曲: 'prelude',
  赋格: 'fug',
  賦格: 'fug',
  圆舞曲: 'waltz',
  圓舞曲: 'waltz',
  华尔兹: 'waltz',
  華爾滋: 'waltz',
  玛祖卡: 'mazurka',
  瑪祖卡: 'mazurka',
  叙事曲: 'ballade',
  敘事曲: 'ballade',
  协奏曲: 'concerto',
  協奏曲: 'concerto',
  变奏曲: 'variation',
  變奏曲: 'variation',
  波兰舞曲: 'polonaise',
  波蘭舞曲: 'polonaise',
  谐谑曲: 'scherzo',
  諧謔曲: 'scherzo',
  即兴曲: 'impromptu',
  即興曲: 'impromptu',
  幻想曲: 'fantas',
  小步舞曲: 'minuet',
  组曲: 'suite',
  組曲: 'suite',
  創意曲: 'invention',
  创意曲: 'invention',
  // Japanese
  ノクターン: 'nocturne',
  ピアノソナタ: 'sonata',
  ソナタ: 'sonata',
  プレリュード: 'prelude',
  エチュード: 'etude',
  ワルツ: 'waltz',
  マズルカ: 'mazurka',
  ポロネーズ: 'polonaise',
  バラード: 'ballade',
  スケルツォ: 'scherzo',
  フーガ: 'fug',
  インヴェンション: 'invention',
  変奏曲: 'variation',
  月の光: 'clair de lune',
  トロイメライ: 'traumerei',
  ゴルトベルク: 'goldberg',
  エリーゼのために: 'fur elise',
  ジムノペディ: 'gymnopedie',
  悲愴: 'pathetique',
  幻想即興曲: 'fantaisie impromptu',
  無言歌: 'songs without words',
  // Korean
  녹턴: 'nocturne',
  소나타: 'sonata',
  전주곡: 'prelude',
  프렐류드: 'prelude',
  에튀드: 'etude',
  연습곡: 'etude',
  왈츠: 'waltz',
  마주르카: 'mazurka',
  폴로네이즈: 'polonaise',
  발라드: 'ballade',
  스케르초: 'scherzo',
  즉흥곡: 'impromptu',
  변주곡: 'variation',
  모음곡: 'suite',
  푸가: 'fug',
  인벤션: 'invention',
  월광: 'moonlight',
  달빛: 'clair de lune',
  비창: 'pathetique',
  트로이메라이: 'traumerei',
  골드베르크: 'goldberg',
  짐노페디: 'gymnopedie',
  환상즉흥곡: 'fantaisie impromptu',
  // German & French aliases
  mondschein: 'moonlight',
  klaviersonate: 'sonata',
  walzer: 'waltz',
  praludium: 'prelude',
  sonate: 'sonata',
  valse: 'waltz',
};

const composerAliasMap = (() => {
  const map = new Map<string, string>();
  for (const table of Object.values(composerNamesByLocale)) {
    for (const [id, name] of Object.entries(table)) {
      const surname = id.split(' ').at(-1) ?? id;
      map.set(name.toLowerCase(), surname);
    }
  }
  return [...map.entries()].sort((a, b) => b[0].length - a[0].length);
})();

function fold(value: string) {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Script=Latin}+/gu, (word) => word.normalize('NFKD').replace(/\p{M}/gu, ''))
    .replaceAll('ł', 'l')
    .replace(/♭|-flat/g, ' flat ')
    .replace(/♯|#|-sharp/g, ' sharp ')
    .replace(/(\d+)/g, ' $1 ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function movementNumber(value: string) {
  if (/^\d+$/.test(value)) return Number(value);
  const digits = '零一二三四五六七八九';
  const [tens, units] = value.split('十');
  if (units === undefined) return digits.indexOf(value);
  return (tens ? digits.indexOf(tens) : 1) * 10 + (units ? digits.indexOf(units) : 0);
}

function query(text: string, authors: RegExp, surnames: Set<string>) {
  // K. 626b/16 has its own work page. Keep the complete Köchel number
  // together so /1 cannot match /16. K. 545/2 still requests movement 2.
  const item = text.match(/\bKV?[ .]*626b\s*\/\s*(\d+)\b/i);
  const rest = item ? text.replace(item[0], ' ') : text;
  const match = rest.match(
    /(?:第\s*(\d+|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])\s*(?:乐章|樂章|楽章|首|(?=夜曲))|(\d+)\s*악장|(?:\/|\bno\.?|movement|satz|mouvement)\s*(\d+)\s*$)/i,
  );
  const part = match ? movementNumber(match[1] || match[2] || match[3]) : 0;
  let value = (match ? rest.replace(match[0], ' ') : rest)
    .replace(
      /(降|升)\s*([a-g])\s*(大调|小调|大調|小調)/gi,
      (_, sign, key, mode) =>
        ' ' +
        key +
        (sign === '降' ? ' flat' : ' sharp') +
        (mode.startsWith('大') ? ' major ' : ' minor '),
    )
    .replace(
      /([a-g])\s*(大调|小调|大調|小調|長調|短調|장조|단조)/gi,
      (_, key, mode) => ' ' + key + (/[大長장]/.test(mode) ? ' major ' : ' minor '),
    )
    .replace(
      /\b([a-g])\s*-\s*(dur|moll)\b/gi,
      (_, key, mode) => ' ' + key + (mode.toLowerCase() === 'dur' ? ' major ' : ' minor '),
    )
    .replace(/\b(majeur|mineur)\b/gi, (_, mode) =>
      mode.toLowerCase() === 'majeur' ? ' major ' : ' minor ',
    )
    .replace(/opus/gi, 'op')
    .replace(/KV(?=[ .]*\d)/gi, 'K')
    .replace(authors, ' $& ');
  const lowerValue = value.toLowerCase();
  for (const [alias, surname] of composerAliasMap) {
    if (lowerValue.includes(alias)) value = value.replaceAll(alias, ' ' + surname + ' ');
  }
  for (const [termKey, en] of Object.entries(genres)) {
    value = value.replace(
      new RegExp(termKey.replace(/[.*+?^$()|[\]\\]/g, '\\$&'), 'gi'),
      ' ' + en + ' ',
    );
  }
  const cleaned = fold(value);
  const number = item
    ? fold('K 626b/' + item[1])
    : cleaned.match(/\b(op|bwv|hwv|k|s|d|woo|cd|hob|l) (\d+)\b/)?.[0];
  const key = cleaned.match(/\b[a-g] (?:flat |sharp )?(?:minor|major)\b/)?.[0];
  const words = cleaned
    .replace(key || '', '')
    .split(' ')
    .filter(Boolean);
  const author = words.find((word) => surnames.has(word));
  return {
    part,
    words,
    number,
    key,
    author,
    explicitMovement: /乐章|樂章|楽章|악장|movement|\bsatz\b|mouvement/i.test(text),
  };
}

async function load() {
  const [response] = await Promise.all([
    fetch(indexUrl),
    ensureScoreTitles().catch(() => undefined),
  ]);
  if (!response.ok) throw Error('Index unavailable');
  const data = new Uint8Array(await response.arrayBuffer());
  const bytes = new Blob([data]).stream();
  const source =
    data[0] === 31 && data[1] === 139 ? bytes.pipeThrough(new DecompressionStream('gzip')) : bytes;
  const works: Work[] = await new Response(source).json();
  const surnames = new Set(works.filter((w) => w.zh).map((w) => fold(w.author.split(',')[0])));
  const zh = [...new Set(works.map((w) => w.zh).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  const authors = new RegExp(zh.map((s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|'), 'g');
  // A library preview shows only three works. Keep exact edition names ahead
  // of matches assembled from unrelated words in different movements.
  const namedScores = new Map<string, Set<string>>();
  for (const w of works) {
    for (const score of w.scores) {
      for (const label of editionSearchNames(score)) {
        if (!label) continue;
        for (const value of label.split(' · ')) {
          const name = fold(value);
          if (!name || !/\p{L}/u.test(name)) continue;
          const ids = namedScores.get(name) ?? new Set<string>();
          ids.add(score[0]);
          namedScores.set(name, ids);
        }
      }
    }
  }
  // Precompute once off the main thread. Numeric tokens must end exactly (Op. 9 vs Op. 90).
  const entries = works.map((w) => {
    const surnameRaw = w.author.split(',')[0];
    const head = fold(
      [
        w.author,
        w.zh,
        ...allComposerSearchAliases(surnameRaw),
        w.title,
        w.cn,
        w.opus,
        w.aliases,
        w.key,
      ].join(' '),
    );
    const body = fold(
      [
        ...w.parts,
        ...w.partNames,
        ...(w.supplement ?? []),
        ...w.scores.flatMap(editionSearchNames),
      ].join(' '),
    );
    return {
      w,
      head: ' ' + head + ' ',
      body: ' ' + body + ' ',
      state: availability(w),
      surname: fold(surnameRaw),
    };
  });
  const featured = new Set<string>(albums.map((album) => album.score));
  const playable = works
    .filter((w) => w.scores.length)
    .map((w) => ({
      work: w,
      score: w.scores.find((score) => featured.has(score[0])) ?? w.scores[0],
    }));
  function suggest(missing: Work) {
    const genre = (s: string) =>
      fold(s).match(
        /\b(sonata|nocturne|prelude|etude|waltz|mazurka|concerto|ballade|polonaise|fugue|scherzo|impromptu|variation|minuet|suite)s?\b/,
      )?.[1];
    const form = genre(missing.title);
    const ranked = playable
      .map(({ work, score }) => {
        const rank =
          (missing.author === work.author ? 64 : 0) +
          (form && genre(work.title) === form ? 16 : 0) +
          (missing.style && work.style === missing.style ? 8 : 0) +
          (work.groups.some((group) => missing.groups.includes(group)) ? 4 : 0) +
          (missing.key && work.key === missing.key ? 2 : 0) +
          Number(featured.has(score[0]));
        return { work, score, rank };
      })
      .sort((a, b) => b.rank - a.rank);
    const seen = new Set<string>();
    return ranked
      .filter(({ score }) => {
        if (seen.has(score[0])) return false;
        seen.add(score[0]);
        return true;
      })
      .slice(0, 3)
      .map(({ work: { id, author, zh }, score }) => ({ id, author, zh, score }));
  }
  return (request: WorkQuery): Result => {
    const { term, group, state, offset, limit, id } = request;
    const { words, part, number, key, author, explicitMovement } = query(term, authors, surnames);
    const song = matchSong(term);
    function songParts(w: Work) {
      if (!song || !w.links.length || !w.scores.some(([id]) => song(id) !== undefined)) return;
      return w.links.flatMap((group, i) => (group.some(song) ? [i + 1] : []));
    }
    const named = term && !explicitMovement ? namedScores.get(fold(term)) : undefined;
    // Only inspect the visible page. Show the matching movement even when the
    // parent suite is known by a different name, e.g. Clair de lune.
    function matchedPart(w: Work) {
      if (!term || !w.parts.length) return 0;
      const selected = songParts(w);
      if (selected) return selected.length === 1 ? selected[0] : 0;
      if (named) {
        // A named edition can use a different numbering from the collected
        // works. Only follow it if it identifies a single reviewed position.
        const hits = w.links.flatMap((group, i) =>
          group.some((id) => named.has(id)) ? [i + 1] : [],
        );
        if (hits.length === 1) return hits[0];
      }
      if (part) {
        if (!explicitMovement && (' ' + fold(w.title) + ' ').includes(' no ' + part + ' '))
          return 0;
        return part <= w.parts.length ? part : 0;
      }
      const title = fold([w.author, w.zh, w.title, w.cn, w.opus, w.aliases].join(' '));
      const keywords = words.filter((word) => !title.includes(word));
      if (key) keywords.push(key);
      if (!keywords.length) return 0;
      // A nickname can belong to one edition of a movement. Restrict the
      // match to its assigned position, even when a work has several scores.
      const aliases = new Map(
        w.scores.map((score) => [score[0], editionSearchNames(score).join(' ')]),
      );
      const hits = w.parts
        .map((name, i) =>
          fold(
            [
              name,
              w.partNames[i],
              w.cues?.[i]?.aliases,
              ...(w.links[i] ?? []).map((id) => aliases.get(id)),
            ].join(' '),
          ),
        )
        .flatMap((name, i) => (keywords.every((k) => name.includes(k)) ? [i + 1] : []));
      return hits.length === 1 ? hits[0] : 0;
    }
    if (id) {
      const work = works.find((w) => w.id === id);
      return {
        rows: work ? [work] : [],
        suggestions: work && !work.scores.length ? suggest(work) : undefined,
        total: work ? 1 : 0,
        part: work ? matchedPart(work) : 0,
      };
    }
    const matches: Work[][] = [[], [], [], [], []];
    for (const { w, state: status, head, body, surname } of entries) {
      if (request.author && w.author !== request.author) continue;
      if (group && !w.groups.includes(group)) continue;
      if (state && (state === 'available' ? !w.scores.length : status !== state)) continue;
      const selected = songParts(w);
      if (selected) {
        if (selected.length) matches[0].push(w);
        continue;
      }
      // A title may name another composer (Le tombeau de Couperin) or
      // count pieces across books. Keep exact reviewed names in either case.
      const exact = named && w.scores.some(([id]) => named.has(id));
      if (!exact && author && surname !== author) continue;
      if (number && !head.includes(' ' + number + ' ')) continue;
      if (key && !head.includes(' ' + key + ' ') && !body.includes(' ' + key + ' ')) continue;
      if (!exact && part && part > w.parts.length && !head.includes(' no ' + part + ' ')) continue;
      let secondary = false;
      if (
        !words.every((word) => {
          const needle = /^\d+$/.test(word) ? ' ' + word + ' ' : word;
          if (head.includes(needle)) return true;
          secondary = true;
          return body.includes(needle);
        })
      )
        continue;
      // A movement number qualifies the named work. A match elsewhere in a
      // volume must not make its unrelated third piece a search result.
      if (explicitMovement && part && secondary) continue;
      const rank = !term || exact ? 0 : (w.scores.length ? 1 : 3) + Number(secondary);
      matches[rank].push(w);
    }
    const result = matches.flat();
    return {
      rows: result
        .slice(offset, offset + limit)
        .map((w) => ({ ...w, matchedPart: matchedPart(w) })),
      total: result.length,
      part,
    };
  };
}

let index: ReturnType<typeof load> | undefined;
let current = 0;
self.onmessage = async (event: MessageEvent<WorkQuery & { serial: number }>) => {
  const { serial } = event.data;
  current = serial;
  try {
    if (!index) index = load();
    const search = await index;
    if (current === serial) self.postMessage({ serial, ...search(event.data) });
  } catch {
    index = undefined;
    if (current === serial) self.postMessage({ serial, error: true, rows: [], total: 0, part: 0 });
  }
};
