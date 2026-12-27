import { useEffect, useState } from 'react';
import { localizeCatalogText } from '../../../catalog/composerLocales';
import { isChineseLocale, type Locale } from '../../i18n';
import { useScoreStore } from '../../store/useScoreStore';
import type { Album, AlbumIndex, Edition, Track } from './albumIndex';

function isZh(localeOrFlag: Locale | boolean): boolean {
  return typeof localeOrFlag === 'boolean' ? localeOrFlag : isChineseLocale(localeOrFlag);
}

function localizedZh(text: string, localeOrFlag: Locale | boolean): string {
  return typeof localeOrFlag === 'string' ? localizeCatalogText(text, localeOrFlag) : text;
}

export function albumArt(album: Pick<Album, 'id' | 'art' | 'composer' | 'en' | 'name'>, scoreId?: string) {
  return { scoreId, albumId: album.id, art: album.art, title: album.composer, subtitle: album.en || album.name };
}

export function albumTitle(album: Pick<Album, 'name' | 'en'>, locale: Locale | boolean) {
  return isZh(locale) || !album.en ? localizedZh(album.name, locale) : album.en;
}

export function scoreTitle(score: Edition, locale: Locale | boolean) {
  return isZh(locale) || !score[2] ? localizedZh(score[1], locale) : score[2];
}

export function trackTitle(track: Track, locale: Locale | boolean) {
  if (isZh(locale) && track.scores[0]?.[0] === 'mutopia_509') return localizedZh('E 小调第 19 夜曲', locale);
  if (isZh(locale) && track.scores[0]?.[0] === 'schumann_traumerei') return localizedZh('梦幻曲', locale);
  if (track.name) return isZh(locale) ? localizedZh(track.name, locale) : track.en || track.name;
  return scoreTitle(track.scores[0], locale);
}

let cachedIndex: AlbumIndex | undefined;

export function useLazyAlbumIndex(enabled = true) {
  const [index, setIndex] = useState(cachedIndex);
  useEffect(() => {
    if (!enabled || index) return;
    if (cachedIndex) {
      setIndex(cachedIndex);
      return;
    }
    let active = true;
    void import('./albumIndex')
      .then((m) => m.loadAlbumIndex())
      .then((data) => {
        cachedIndex = data;
        if (active) setIndex(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [enabled, index]);
  return { index };
}

export function useScoreArtwork(pieceId?: string) {
  const { index } = useLazyAlbumIndex(!!pieceId && pieceId !== 'jingle_bells_romantic');
  const queue = useScoreStore((s) => (s.selectedPresetId === pieceId ? s.albumPlayback?.albumId : undefined));
  if (pieceId === 'jingle_bells_romantic' && !queue) {
    return {
      scoreId: 'jingle_bells_romantic',
      albumId: 'christmas-2026',
      title: 'Noël',
      subtitle: 'Jingle Bells · D♭',
    };
  }
  const album = queue ? index?.byId.get(queue) : pieceId && index?.byScore.get(pieceId);
  return album ? albumArt(album, pieceId) : undefined;
}
