import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { currentUrl, linkUrl, navigate } from '../../navigation';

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
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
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
    if (!isPlainClick(event) || !location.pathname.startsWith('/composers/')) return;
    const link = event.currentTarget;
    const to = linkUrl(link);
    const from = currentUrl();
    const composerView: ComposerView = {
      id,
      albumLimit,
      trackLimit,
      query,
      genre,
      x: shelf.current?.scrollLeft ?? 0,
      y: window.scrollY,
      focus: event.detail === 0 ? link.id : undefined,
    };
    const albumOrigin: AlbumOrigin = { album: link.pathname, composer: id, href: from };
    // Keep the return path on this history entry only, so sharing the URL stays neutral.
    history.replaceState({ ...history.state, composerView }, '');
    event.preventDefault();
    navigate(to, { state: { albumOrigin } });
  }

  return {
    albumLimit,
    expand,
    trackLimit,
    extend,
    query,
    search,
    genre,
    setGenre,
    shelf,
    openAlbum,
  };
}

export function albumOrigin(id: string) {
  const origin: AlbumOrigin | undefined = history.state?.albumOrigin;
  return origin?.album === '/albums/' + id ? origin : undefined;
}

export function returnToComposer(event: MouseEvent<HTMLAnchorElement>) {
  if (!isPlainClick(event) || history.length < 2) return;
  if (history.state?.albumOrigin?.href !== linkUrl(event.currentTarget)) return;
  event.preventDefault();
  history.back();
}
