import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import enDict from 'virtual:i18n-locale/en';
import { PlayerBar } from '@/components/PlayerBar';
import { setLocale } from '@/i18n';
import { registerLocale } from '@/i18n/catalog';
import { usePlaybackStore } from '@/store/playbackStore';

registerLocale('en', enDict);

describe('PlayerBar activeView and returnHref contracts', () => {
  const originalPath = location.pathname + location.search;

  beforeEach(() => {
    setLocale('en');
    usePlaybackStore.setState({
      activePiece: {
        scoreId: 'beethoven_fur_elise',
        title: 'Für Elise',
        artist: 'Beethoven',
        href: '/editor/beethoven_fur_elise',
        source: 'catalog',
      },
      backend: 'cache',
      playing: false,
      waiting: false,
      failed: false,
      duration: 180,
      queue: {
        playlistTitle: 'Classical Essentials',
        playlistHref: '/playlists/classical-essentials',
        ids: ['beethoven_fur_elise', 'chopin_op9_1'],
        tracks: [],
        continuous: true,
      },
    });
  });

  afterEach(() => {
    history.replaceState(null, '', originalPath);
    usePlaybackStore.setState({
      activePiece: null,
      backend: 'none',
      playing: false,
      waiting: false,
      failed: false,
      queue: null,
    });
    setLocale('zh-CN');
  });

  it('uses returnHref for Collapse player on an active editor route when it points to a different route', () => {
    history.replaceState(null, '', '/editor/beethoven_fur_elise');
    const { container } = render(
      <PlayerBar activeView returnHref="/playlists/classical-essentials" />,
    );
    const bar = container.querySelector('.player');
    const link = container.querySelector('a.player-now');
    expect(bar).toHaveAttribute('data-active-view', 'true');
    expect(bar).toHaveAttribute('data-tracks', 'true');
    expect(link).toHaveAttribute('href', '/playlists/classical-essentials');
  });

  it('falls back to / when returnHref matches the current path so Collapse player is never a self-link', () => {
    history.replaceState(null, '', '/editor/beethoven_fur_elise');
    const { container } = render(
      <PlayerBar activeView returnHref="/editor/beethoven_fur_elise" />,
    );
    const link = container.querySelector('a.player-now');
    expect(link).toHaveAttribute('href', '/');
  });

  it('omits data-active-view and keeps canonical piece href when activeView is false', () => {
    history.replaceState(null, '', '/studio');
    const { container } = render(
      <PlayerBar activeView={false} returnHref="/playlists/classical-essentials" />,
    );
    const bar = container.querySelector('.player');
    const link = container.querySelector('a.player-now');
    expect(bar).not.toHaveAttribute('data-active-view');
    expect(link).toHaveAttribute('href', '/editor/beethoven_fur_elise');
  });
});
