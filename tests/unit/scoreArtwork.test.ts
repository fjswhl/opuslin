import { describe, expect, it } from 'vitest';
import * as albumIndex from '@/components/repertoire/albumIndex';
import * as scoreArtwork from '@/components/repertoire/scoreArtwork';

describe('scoreArtwork shared helper consolidation', () => {
  it('re-exports albumArt, albumTitle, scoreTitle, and trackTitle from scoreArtwork without duplicating useScoreArtwork', () => {
    expect(albumIndex.albumArt).toBe(scoreArtwork.albumArt);
    expect(albumIndex.albumTitle).toBe(scoreArtwork.albumTitle);
    expect(albumIndex.scoreTitle).toBe(scoreArtwork.scoreTitle);
    expect(albumIndex.trackTitle).toBe(scoreArtwork.trackTitle);
    expect('useScoreArtwork' in albumIndex).toBe(false);
    expect(typeof scoreArtwork.useScoreArtwork).toBe('function');
  });

  it('formats album titles with structural Pick<Album, name | en> inputs', () => {
    const album = { name: '夜曲', en: 'Nocturnes' };
    expect(scoreArtwork.albumTitle(album, 'zh-CN')).toBe('夜曲');
    expect(scoreArtwork.albumTitle(album, 'en')).toBe('Nocturnes');
    expect(scoreArtwork.albumTitle(album, true)).toBe('夜曲');
    expect(scoreArtwork.albumTitle(album, false)).toBe('Nocturnes');
    expect(scoreArtwork.albumTitle({ name: '夜曲', en: '' }, 'en')).toBe('夜曲');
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

    expect(scoreArtwork.trackTitle(mutopiaTrack, 'zh-CN')).toBe('E 小调第 19 夜曲');
    expect(scoreArtwork.trackTitle(mutopiaTrack, 'en')).toBe('Nocturne Op. 72 No. 1');
    expect(scoreArtwork.trackTitle(traumereiTrack, 'zh-CN')).toBe('梦幻曲');
    expect(scoreArtwork.trackTitle(traumereiTrack, 'en')).toBe('Träumerei');
  });
});
