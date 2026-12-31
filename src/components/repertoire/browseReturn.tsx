import { ArrowLeft } from 'lucide-react';
import { useLayoutEffect, useState, type MouseEvent } from 'react';
import { Button } from '../ui/button';
import { t } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { canonicalPathname, currentUrl, linkUrl, navigate, searchHref } from '../../navigation';

function plain(event: MouseEvent) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

function originPath(target: string) {
  const q = target.indexOf('?');
  return canonicalPathname(q < 0 ? target : target.slice(0, q));
}

type Origin = { from: string; to: string; title: string };
export function BrowseBack({
  fallback = '/browse',
  label = '曲库',
}: {
  fallback?: string;
  label?: MessageKey;
}) {
  const saved: Origin | undefined = history.state?.browseOrigin;
  const origin =
    saved && originPath(saved.to) === canonicalPathname(location.pathname) ? saved : undefined;
  return (
    <Button asChild variant="ghost" className="set-back">
      <a
        href={origin?.from || fallback}
        onClick={(e) => {
          if (!origin || !plain(e) || history.length < 2) return;
          e.preventDefault();
          history.back();
        }}
      >
        <ArrowLeft aria-hidden />
        {origin?.title || t(label)}
      </a>
    </Button>
  );
}

// Scope state to the current history entry. A shared link always opens a clean
// list, while Back restores pagination, the filter combination and focus.
export function useBrowseReturn<T>(initial: T, title: string, ready: boolean, search: string) {
  const [saved] = useState(
    () =>
      history.state?.browseView as
        | { view: T; y: number; focus?: string; search: string }
        | undefined,
  );
  const [view, setView] = useState<T>(saved?.search === search ? saved.view : initial);
  useLayoutEffect(() => {
    if (!ready || !saved || saved.search !== search) return;
    if (saved.focus) document.getElementById(saved.focus)?.focus({ preventScroll: true });
    window.scrollTo(0, saved.y);
  }, [saved, ready, search]);
  function remember(event: MouseEvent<HTMLElement>) {
    if (!plain(event)) return;
    const control = (event.target as Element).closest<HTMLElement>('a,button');
    if (!control || control.closest('.set-back')) return;
    const browseView = {
      view,
      y: window.scrollY,
      search,
      focus: !event.detail ? control.id : undefined,
    };
    history.replaceState({ ...history.state, browseView }, '');
    if (
      !(control instanceof HTMLAnchorElement) ||
      control.origin !== location.origin ||
      !/^\/(browse|works|albums|composers|playlists)(\/|$)/.test(control.pathname)
    )
      return;
    const from = currentUrl();
    const to = linkUrl(control);
    if (to === from) return;
    event.preventDefault();
    const target =
      (control.pathname === '/works' || control.pathname === '/browse/scores') && search
        ? searchHref(control.pathname, search, control.search)
        : to;
    navigate(target, { state: { browseOrigin: { from, to: target, title } } });
  }
  return { view, setView, remember };
}
