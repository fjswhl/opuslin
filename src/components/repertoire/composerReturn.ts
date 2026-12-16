import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';

interface ComposerView {
  id: string;
  albumLimit: number;
  trackLimit: number;
  query: string;
  genre: string;
  x: number;
  y: number;
  focus?: string;
}

interface AlbumOrigin {
  album: string;
  composer: string;
  href: string;
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function useComposerAlbums(id: string) {
  const [saved] = useState(() => {
    const view: ComposerView | undefined = history.state?.composerView;
    return view?.id === id ? view : undefined;
  });
  const [albumLimit, expand] = useState(saved?.albumLimit ?? 5);
  const [trackLimit, extend] = useState(saved?.trackLimit ?? 12);
  const [genre, setGenre] = useState(saved?.genre ?? '');
  const [query, search] = useState(saved?.query ?? '');
  const shelf = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!saved) return;
    if (shelf.current) shelf.current.scrollLeft = saved.x;
    if (saved.focus) document.getElementById(saved.focus)?.focus({ preventScroll: true });
    window.scrollTo(0, saved.y);
  }, [saved]);

  function openAlbum(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event) || !location.hash.startsWith('#composers/')) return;
    const link = event.currentTarget;
    const composerView: ComposerView = {
      id, albumLimit, trackLimit, query, genre, x: shelf.current?.scrollLeft ?? 0, y: window.scrollY,
      focus: event.detail === 0 ? link.id : undefined,
    };
    const albumOrigin: AlbumOrigin = { album: link.hash, composer: id, href: location.hash };
    // The hash creates the normal browser history entry and fires hashchange.
    // Keep the return path on that entry only, so sharing the URL stays neutral.
    history.replaceState({ ...history.state, composerView }, '');
    event.preventDefault();
    location.hash = link.hash;
    history.replaceState({ ...history.state, albumOrigin }, '');
  }

  return { albumLimit, expand, trackLimit, extend, query, search, genre, setGenre, shelf, openAlbum };
}

export function albumOrigin(id: string) {
  const origin: AlbumOrigin | undefined = history.state?.albumOrigin;
  return origin?.album === '#albums/' + id ? origin : undefined;
}

export function returnToComposer(event: MouseEvent<HTMLAnchorElement>) {
  if (!isPlainClick(event) || history.length < 2) return;
  event.preventDefault();
  if (history.state?.albumOrigin?.href === event.currentTarget.hash) history.back();
}
