import { describe, expect, it } from 'vitest';
import * as albumIndex from '@/components/repertoire/albumIndex';
import * as albumLookup from '@/components/repertoire/albumLookup';

describe('albumLookup shared helper consolidation', () => {
  it('re-exports albumArt, albumTitle, scoreTitle, trackTitle, and useScoreArtwork from albumLookup', () => {
    expect(albumIndex.albumArt).toBe(albumLookup.albumArt);
    expect(albumIndex.albumTitle).toBe(albumLookup.albumTitle);
    expect(albumIndex.scoreTitle).toBe(albumLookup.scoreTitle);
    expect(albumIndex.trackTitle).toBe(albumLookup.trackTitle);
    expect(albumIndex.useScoreArtwork).toBe(albumLookup.useScoreArtwork);
    expect(typeof albumLookup.useScoreArtwork).toBe('function');
  });

  it('formats album titles with structural Pick<Album, name | en> inputs', () => {
    const album = { name: '夜曲', en: 'Nocturnes' };
    expect(albumLookup.albumTitle(album, 'zh-CN')).toBe('夜曲');
    expect(albumLookup.albumTitle(album, 'en')).toBe('Nocturnes');
    expect(albumLookup.albumTitle(album, true)).toBe('夜曲');
    expect(albumLookup.albumTitle(album, false)).toBe('Nocturnes');
    expect(albumLookup.albumTitle({ name: '夜曲', en: '' }, 'en')).toBe('夜曲');
  });

  it('preserves Chinese track title overrides for mutopia_509 and schumann_traumerei', () => {
    const mutopiaTrack: albumIndex.Track = {
      name: 'Nocturne Op. 72 No. 1',
      en: 'Nocturne Op. 72 No. 1',
      scores: [['mutopia_509', '夜曲', 'Nocturne']],
    };
    const traumereiTrack: albumIndex.Track = {
      name: 'Träumerei',
      en: 'Träumerei',
      scores: [['schumann_traumerei', '梦幻', 'Träumerei']],
    };

    expect(albumLookup.trackTitle(mutopiaTrack, 'zh-CN')).toBe('E 小调第 19 夜曲');
    expect(albumLookup.trackTitle(mutopiaTrack, 'en')).toBe('Nocturne Op. 72 No. 1');
    expect(albumLookup.trackTitle(traumereiTrack, 'zh-CN')).toBe('梦幻曲');
    expect(albumLookup.trackTitle(traumereiTrack, 'en')).toBe('Träumerei');
  });
});
