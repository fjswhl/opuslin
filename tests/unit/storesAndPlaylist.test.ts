import { readFileSync } from 'node:fs';
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURATED_PLAYLISTS } from '../../catalog/curatedPlaylists';
import {
  buildCuratedPlaylistQueue,
  localizePlaylistText,
  type CuratedPlaylist,
} from '@/components/repertoire/playlistCatalog';
import { modes, type KeyChoice, type Mode } from '@/engine/modes';
import {
  buildOrderedPlaylist,
  buildShuffledPlaylist,
  ensureShuffleOrder,
  nextPlaybackMode,
  resolveAdjacentTrack,
  type PlaylistCandidate,
} from '@/engine/playlist';
import { albums } from '@/store/featured';
import { readStageView, saveStageView } from '@/store/useScoreStore';
import { isPlayer, publicRecord, readRecent, recordHref, recordRoute, saveRecent, seconds } from '@/store/listeningHistory';
import {
  keyVersion,
  rememberedShift,
  rememberShift,
  scoreIdentity,
  sharedKey,
  shareKey,
  validShift,
  versionLabel,
} from '@/store/scoreKeys';

function installMemoryStorage() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(i: number) {
      return [...map.keys()][i] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('location', { origin: 'https://opuslin.uk' });
  return map;
}

describe('scoreKeys', () => {
  beforeEach(() => {
    installMemoryStorage();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates semitone shift bounds strictly to integers in [-12, 12]', () => {
    expect(validShift(-12)).toBe(true);
    expect(validShift(0)).toBe(true);
    expect(validShift(12)).toBe(true);
    expect(validShift(13)).toBe(false);
    expect(validShift(-13)).toBe(false);
    expect(validShift(1.5)).toBe(false);
    expect(validShift('2')).toBe(false);
  });

  it('computes deterministic catalog and SHA-256 file identities', async () => {
    const file = new File(['\\score { { c4 } }'], 'study.ly');
    expect(await scoreIdentity(file, 'chopin_op9_2')).toBe('catalog:chopin_op9_2');
    const fileId = await scoreIdentity(file);
    expect(fileId).toMatch(/^file:[a-f0-9]{64}$/);
    expect(await scoreIdentity(new File(['\\score { { c4 } }'], 'other.ly'))).toBe(fileId);
  });

  it('roundtrips arbitrary KeyChoice values through shareKey/sharedKey, versionLabel/keyVersion, and localStorage', () => {
    const allModes = Object.keys(modes) as Mode[];
    const choiceArb: fc.Arbitrary<KeyChoice> = fc.record({
      semitones: fc.integer({ min: -12, max: 12 }),
      arrangement: fc.option(
        fc.record({
          mode: fc.constantFrom(...allModes),
          smart: fc.boolean(),
        }),
        { nil: undefined },
      ),
    });

    fc.assert(
      fc.property(choiceArb, (choice) => {
        const href = shareKey('chopin_op9_2', choice, 42.9);
        const url = new URL(href);
        expect(url.searchParams.get('t')).toBe('42');
        expect(sharedKey(url.pathname)).toEqual({ id: 'chopin_op9_2', choice });

        const label = versionLabel({ ...choice, identity: 'catalog:chopin_op9_2', name: 'D minor' });
        expect(keyVersion(label)).toEqual({ ...choice, identity: 'catalog:chopin_op9_2', name: 'D minor' });

        rememberShift('catalog:chopin_op9_2', choice);
        expect(rememberedShift('catalog:chopin_op9_2')).toEqual(choice);
      }),
    );
  });

  it('rejects tampered version labels and unsafe public IDs', () => {
    expect(shareKey('../evil', { semitones: 2 })).toBe('');
    expect(sharedKey('/key/chopin_op9_2/99')).toBeUndefined();
    expect(sharedKey('/key/chopin_op9_2/2/unknownMode/smart')).toBeUndefined();
    // v1 cannot carry arrangement; v2 must carry arrangement
    expect(keyVersion('key-v1|2/dorian/smart|catalog:chopin_op9_2|Test')).toBeNull();
    expect(keyVersion('key-v2|2|catalog:chopin_op9_2|Test')).toBeNull();
  });
});

describe('listeningHistory', () => {
  beforeEach(() => {
    installMemoryStorage();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('parses valid listening routes and rejects out-of-range timestamps', () => {
    const href = recordHref(0);
    const dur = seconds(0);
    expect(isPlayer(href)).toBe(true);
    expect(isPlayer('/browse')).toBe(false);

    const url = new URL(publicRecord(0, 15.8));
    expect(recordRoute(url.pathname, url.search)).toEqual({ index: 0, time: 15 });
    // Timestamp >= track duration must be ignored
    expect(recordRoute(href, `?t=${Math.ceil(dur) + 10}`)).toEqual({ index: 0, time: undefined });
    // Unknown score
    expect(recordRoute('/listen/nonexistent_score/v1/', '?t=5')).toEqual({ index: -1, time: undefined });
  });

  it('persists valid bookmarks and filters out corrupted or out-of-bounds entries', () => {
    saveRecent([
      { index: 0, time: 12 },
      { index: 1, time: 20 },
    ]);
    expect(readRecent()).toEqual([
      { index: 0, time: 12 },
      { index: 1, time: 20 },
    ]);

    // Corrupt localStorage with invalid entries
    localStorage.setItem(
      'opuslin.listening.v1',
      JSON.stringify([
        { score: albums[0].score, time: -5 },
        { score: albums[0].score, time: seconds(0) + 100 },
        { score: 'unknown_piece', time: 10 },
        { score: albums[1].score, time: 5 },
      ]),
    );
    expect(readRecent()).toEqual([{ index: 1, time: 5 }]);

    saveRecent([]);
    expect(readRecent()).toEqual([]);
  });
});

describe('playlist', () => {
  const pool: PlaylistCandidate[] = [
    { id: 'b1', title: 'Prelude 1', composer: 'Bach' },
    { id: 'b2', title: 'Invention 1', composer: 'Bach' },
    { id: 'b3', title: 'Goldberg Aria', composer: 'Bach' },
    { id: 'c1', title: 'Nocturne 1', composer: 'Chopin' },
    { id: 'c2', title: 'Nocturne 2', composer: 'Chopin' },
    { id: 'c3', title: 'Waltz 1', composer: 'Chopin' },
    { id: 'd1', title: 'Clair de Lune', composer: 'Debussy' },
    { id: 'd2', title: 'Arabesque 1', composer: 'Debussy' },
    { id: 'd3', title: 'Arabesque 2', composer: 'Debussy' },
  ];

  it('cycles playback modes sequentially -> shuffle -> repeat-one -> sequential', () => {
    expect(nextPlaybackMode('sequential')).toBe('shuffle');
    expect(nextPlaybackMode('shuffle')).toBe('repeat-one');
    expect(nextPlaybackMode('repeat-one')).toBe('sequential');
  });

  it('persists stageView in localStorage and falls back safely to score on invalid or blocked storage', () => {
    installMemoryStorage();
    expect(readStageView()).toBe('score');
    saveStageView('waterfall');
    expect(readStageView()).toBe('waterfall');
    saveStageView('grand');
    expect(readStageView()).toBe('grand');

    localStorage.setItem('opuslin.stageView', 'invalid-view');
    expect(readStageView()).toBe('score');

    vi.stubGlobal('localStorage', {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    });
    expect(() => saveStageView('waterfall')).not.toThrow();
    expect(readStageView()).toBe('score');
    vi.unstubAllGlobals();
  });

  it('diversifies consecutive composers in shuffled playlists and deduplicates input IDs', () => {
    const result = buildShuffledPlaylist([...pool, pool[0]], {
      title: 'Radio',
      diversifyComposers: true,
      startId: 'c2',
    })!;
    expect(result).not.toBeNull();
    expect(result.startId).toBe('c2');
    expect(result.ids[0]).toBe('c2');
    expect(new Set(result.ids).size).toBe(pool.length);

    // Because each of the 3 composers has equal counts (3 each), round-robin avoids
    // almost all back-to-back composer repeats (at most 1 if startId promotion collides).
    const composers = result.ids.map((id) => pool.find((p) => p.id === id)!.composer);
    let adjacentSame = 0;
    for (let i = 1; i < composers.length; i++) {
      if (composers[i] === composers[i - 1]) adjacentSame++;
    }
    expect(adjacentSame).toBeLessThanOrEqual(1);
  });

  it('centers ordered playlist window around startId when pool exceeds maxSize', () => {
    const ordered = buildOrderedPlaylist(pool, { title: 'Selected', maxSize: 4, startId: 'c2' })!;
    expect(ordered.ids).toHaveLength(4);
    expect(ordered.startId).toBe('c2');
    expect(ordered.ids).toContain('c2');
    expect(ordered.mode).toBe('sequential');
  });

  it('resolves adjacent tracks in sequential, daCapo, and shuffle modes without repeating current track on cycle wrap', () => {
    const ids = ['a', 'b', 'c', 'd'];
    expect(resolveAdjacentTrack(ids, 'a', 1, 'sequential')).toEqual({ nextId: 'b' });
    expect(resolveAdjacentTrack(ids, 'd', 1, 'sequential', { daCapo: true })).toEqual({
      nextId: 'a',
      returning: true,
    });
    expect(resolveAdjacentTrack(ids, 'a', -1, 'sequential')).toEqual({ nextId: 'd' });

    const existingOrder = ['b', 'd', 'a', 'c'];
    expect(ensureShuffleOrder(ids, 'b', existingOrder)).toEqual(existingOrder);
    // At end of shuffle cycle ('c'), reshuffle must never pick 'c' immediately next
    for (let i = 0; i < 20; i++) {
      const wrapped = resolveAdjacentTrack(ids, 'c', 1, 'shuffle', { shuffleOrder: existingOrder });
      expect(wrapped.nextId).not.toBe('c');
      expect(wrapped.shuffleOrder).toHaveLength(4);
    }
  });
});

describe('curated preset playlists integrity', () => {
  const albums = JSON.parse(readFileSync('catalog/works/albums.json', 'utf8')) as {
    id: string;
    tracks: { scores: [string, ...string[]][] }[];
  }[];
  const seed = JSON.parse(readFileSync('catalog/seed/manifest.json', 'utf8')) as {
    scores: { id: string }[];
  };
  const playlists = JSON.parse(readFileSync('catalog/works/playlists.json', 'utf8')) as CuratedPlaylist[];
  const showcase = JSON.parse(readFileSync('catalog/works/discover-showcase.json', 'utf8')) as {
    stats: { playlists: number };
    playlists: { id: string; trackCount: number; covers: unknown[] }[];
  };

  const validScoreIds = new Set<string>(seed.scores.map((s) => s.id));
  for (const album of albums) {
    for (const track of album.tracks) {
      for (const [id] of track.scores) validScoreIds.add(id);
    }
  }

  it('keeps playlists.json synchronized with curatedPlaylists.ts and valid catalog score IDs', () => {
    expect(playlists.length).toBe(CURATED_PLAYLISTS.length);
    expect(playlists.length).toBeGreaterThanOrEqual(16);
    expect(showcase.stats.playlists).toBe(playlists.length);
    expect(showcase.playlists.length).toBe(6);

    const seenIds = new Set<string>();
    for (const pl of playlists) {
      expect(seenIds.has(pl.id), `duplicate playlist id ${pl.id}`).toBe(false);
      seenIds.add(pl.id);
      expect(pl.tracks.length).toBe(pl.trackCount);
      expect(pl.tracks.length).toBeGreaterThanOrEqual(9);
      expect(pl.covers).toHaveLength(3);
      expect(pl.estimatedMinutes).toBeGreaterThanOrEqual(5);

      const seenTracks = new Set<string>();
      for (const tr of pl.tracks) {
        expect(validScoreIds.has(tr.id), `unknown score ${tr.id} in ${pl.id}`).toBe(true);
        expect(seenTracks.has(tr.id), `duplicate score ${tr.id} in ${pl.id}`).toBe(false);
        seenTracks.add(tr.id);
        expect(tr.titleZh.trim().length).toBeGreaterThan(0);
        expect(tr.titleEn.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('builds valid sequential and composer-diversified shuffled queues from curated playlists', () => {
    const essentials = playlists.find((p) => p.id === 'classical-essentials')!;
    const ordered = buildCuratedPlaylistQueue(essentials, 'zh-CN', {
      shuffle: false,
      startId: essentials.tracks[2].id,
    })!;
    expect(ordered).not.toBeNull();
    expect(ordered.startId).toBe(essentials.tracks[2].id);
    expect(ordered.playback.ids).toHaveLength(essentials.tracks.length);
    expect(ordered.playback.playlistHref).toBe('/playlists/classical-essentials');
    expect(ordered.playback.continuous).toBe(true);
    expect(ordered.playback.mode).toBe('sequential');

    const shuffled = buildCuratedPlaylistQueue(essentials, 'en', { shuffle: true })!;
    expect(shuffled).not.toBeNull();
    expect(shuffled.playback.ids).toHaveLength(essentials.tracks.length);
    expect(shuffled.playback.mode).toBe('shuffle');
    expect(shuffled.playback.shuffleOrder).toHaveLength(essentials.tracks.length);
  });

  it('prefers server-delivered i18n copy for admin-created playlists without static frontend keys', () => {
    const dynamicPlaylist = {
      title: '冬夜壁炉钢琴',
      tagline: '只存在于服务端的动态歌单',
      description: '无需重新发布前端即可多语种展示',
      i18n: {
        en: { title: 'Winter Hearth Piano', tagline: 'Server-driven playlist' },
        ja: { title: '冬の暖炉ピアノ' },
      },
    };
    expect(localizePlaylistText(dynamicPlaylist, 'title', 'zh-CN')).toBe('冬夜壁炉钢琴');
    expect(localizePlaylistText(dynamicPlaylist, 'title', 'en')).toBe('Winter Hearth Piano');
    expect(localizePlaylistText(dynamicPlaylist, 'title', 'ja')).toBe('冬の暖炉ピアノ');
    // Falls back to English server translation when a locale is not explicitly provided
    expect(localizePlaylistText(dynamicPlaylist, 'title', 'de')).toBe('Winter Hearth Piano');
    // Converts Simplified Chinese cleanly when zh-TW is not explicitly provided
    expect(localizePlaylistText(dynamicPlaylist, 'title', 'zh-TW')).toBe('冬夜壁爐鋼琴');
  });
});
