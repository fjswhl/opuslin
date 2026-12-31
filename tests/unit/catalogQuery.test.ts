import { describe, expect, it } from 'vitest';
import {
  formatAlbumsUrl,
  formatComposersUrl,
  formatScoresUrl,
  formatWorksUrl,
  parseAlbumsQuery,
  parseComposersQuery,
  parseScoresQuery,
  parseWorksQuery,
} from '@/components/repertoire/catalogQuery';

describe('catalogQuery', () => {
  describe('scores (/browse/scores)', () => {
    it('parses valid facets, composer, collection, search, and pages', () => {
      const parsed = parseScoresQuery(
        '?genre=nocturne&period=romantic&level=intro&duration=short&composer=Chopin&collection=Nocturnes&q=Op.+9&pages=3',
      );
      expect(parsed).toEqual({
        selected: {
          genre: 'nocturne',
          period: 'romantic',
          level: 'intro',
          duration: 'short',
        },
        composer: 'Chopin',
        collection: 'Nocturnes',
        term: 'Op. 9',
        pages: 3,
      });
    });

    it('falls back to defaults for invalid facet values, collection without composer, and out-of-range pages', () => {
      const parsed = parseScoresQuery(
        '?genre=invalid&period=futuristic&level=godmode&collection=Orphan&pages=-2&q=' +
          'a'.repeat(120),
      );
      expect(parsed).toEqual({
        selected: {},
        composer: '',
        collection: '',
        term: '',
        pages: 1,
      });
      expect(parseScoresQuery('?pages=999').pages).toBe(1);
      expect(parseScoresQuery('?pages=abc').pages).toBe(1);
    });

    it('formats clean URLs omitting default values', () => {
      expect(
        formatScoresUrl({ composer: '', collection: '', selected: {}, term: '', pages: 1 }),
      ).toBe('/browse/scores');
      expect(
        formatScoresUrl({
          composer: 'Chopin',
          collection: 'Nocturnes',
          selected: { genre: 'nocturne' },
          term: 'raindrop',
          pages: 2,
        }),
      ).toBe(
        '/browse/scores?genre=nocturne&composer=Chopin&collection=Nocturnes&q=raindrop&pages=2',
      );
    });
  });

  describe('albums (/albums)', () => {
    it('parses valid genre, artist, offset, and q', () => {
      expect(parseAlbumsQuery('?genre=nocturne&artist=Chopin&offset=20&q=op9')).toEqual({
        genre: 'nocturne',
        artist: 'Chopin',
        offset: 20,
        search: 'op9',
      });
    });

    it('falls back to defaults for invalid genre and offset', () => {
      expect(parseAlbumsQuery('?genre=dubstep&offset=-5')).toEqual({
        genre: '',
        artist: '',
        offset: 0,
        search: '',
      });
      expect(parseAlbumsQuery('?offset=999999').offset).toBe(0);
      expect(parseAlbumsQuery('?offset=20.5').offset).toBe(0);
    });

    it('formats clean URLs omitting defaults', () => {
      expect(formatAlbumsUrl({ genre: '', artist: '', offset: 0, search: '' })).toBe('/albums');
      expect(formatAlbumsUrl({ genre: 'nocturne', artist: 'Chopin', offset: 20, search: '' })).toBe(
        '/albums?genre=nocturne&artist=Chopin&offset=20',
      );
    });
  });

  describe('works (/works)', () => {
    it('parses valid group, state, offset, and q', () => {
      expect(
        parseWorksQuery(
          '?group=%E9%92%A2%E7%90%B4%E7%8B%AC%E5%A5%8F&state=available&offset=24&q=moonlight',
        ),
      ).toEqual({
        group: '钢琴独奏',
        state: 'available',
        offset: 24,
        search: 'moonlight',
      });
    });

    it('falls back to defaults for invalid group, state, and offset', () => {
      expect(parseWorksQuery('?group=kazoo&state=unknown&offset=notanumber')).toEqual({
        group: '',
        state: '',
        offset: 0,
        search: '',
      });
    });

    it('formats clean URLs omitting defaults', () => {
      expect(formatWorksUrl({ group: '', state: '', offset: 0, search: '' })).toBe('/works');
      expect(
        formatWorksUrl({ group: '钢琴独奏', state: 'available', offset: 24, search: '' }),
      ).toBe('/works?group=%E9%92%A2%E7%90%B4%E7%8B%AC%E5%A5%8F&state=available&offset=24');
    });
  });

  describe('composers (/composers)', () => {
    it('parses valid order, count, and q', () => {
      expect(parseComposersQuery('?order=name&count=48&q=Chopin')).toEqual({
        order: 'name',
        count: 48,
        search: 'Chopin',
      });
    });

    it('falls back to defaults for invalid order and out-of-bounds count', () => {
      expect(parseComposersQuery('?order=random&count=5')).toEqual({
        order: 'size',
        count: 24,
        search: '',
      });
      expect(parseComposersQuery('?count=50000').count).toBe(24);
    });

    it('formats clean URLs omitting defaults', () => {
      expect(formatComposersUrl({ order: 'size', count: 24, search: '' })).toBe('/composers');
      expect(formatComposersUrl({ order: 'name', count: 48, search: 'Bach' })).toBe(
        '/composers?order=name&q=Bach&count=48',
      );
    });
  });
});
