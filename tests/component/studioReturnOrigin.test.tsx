import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioPanel } from '@/components/StudioPanel';
import enDict from 'virtual:i18n-locale/en';
import { setLocale } from '@/i18n';
import { registerLocale } from '@/i18n/catalog';
import { usePlaybackStore } from '@/store/playbackStore';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';

registerLocale('en', enDict);

vi.mock('@/components/GuestAllowance', () => ({
  useGuestAllowance: () => ({
    allow: () => true,
    hint: null,
    gate: null,
  }),
}));

vi.mock('@/components/FollowScorePanel', () => ({
  FollowScorePanel: () => <div data-testid="follow-score" />,
}));

vi.mock('@/components/HarmonyAnalysis', () => ({
  HarmonyReadout: () => null,
  useHarmony: () => null,
}));

vi.mock('@/components/TransportBar', () => ({
  SoundPanel: () => null,
}));

vi.mock('@/components/music/PlaybackKeyboard', () => ({
  PlaybackKeyboard: () => null,
}));

vi.mock('@/components/repertoire/albumLookup', () => ({
  useScoreArtwork: () => undefined,
}));

describe('StudioPanel returnOrigin back link', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    useScoreStore.setState({
      importedScore: null,
      lyCode: '',
    });
    useStudioStore.setState({
      pieceId: undefined,
      returnOrigin: null,
      performanceTitle: 'Test Piece',
      takes: [],
      activeTakeId: '',
      scoreMidi: null,
      scoreNotes: [],
      scoreDuration: 0,
      totalBars: 0,
      busy: false,
      isPlaying: false,
    });
  });

  afterEach(() => {
    setLocale('zh-CN');
    useStudioStore.setState({ returnOrigin: null, pieceId: undefined });
    useScoreStore.setState({ importedScore: null, lyCode: '' });
  });

  it('links back to /transcribe with localized Return to Transcribe label when returnOrigin is transcribe, even if Editor has a score loaded', () => {
    useScoreStore.setState({ lyCode: '\\version "2.24.0" { c\'4 }' });
    useStudioStore.setState({ returnOrigin: 'transcribe', pieceId: undefined });

    const { rerender } = render(<StudioPanel publishableKey={null} />);
    const zhBackLink = screen.getByRole('link', { name: '返回听音扒谱' });
    expect(zhBackLink).toHaveAttribute('href', '/transcribe');

    setLocale('en');
    rerender(<StudioPanel publishableKey={null} />);
    const enBackLink = screen.getByRole('link', { name: 'Return to Transcribe' });
    expect(enBackLink).toHaveAttribute('href', '/transcribe');
  });

  it('preserves /editor/{pieceId}, /editor, and /browse back links for non-transcribed Studio sessions', () => {
    // 1. No pieceId, no Editor source -> /browse
    const { rerender } = render(<StudioPanel publishableKey={null} />);
    expect(screen.getByRole('link', { name: '浏览曲库' })).toHaveAttribute('href', '/browse');

    // 2. Editor score loaded, no pieceId -> /editor
    useScoreStore.setState({ lyCode: '\\version "2.24.0" { c\'4 }' });
    rerender(<StudioPanel publishableKey={null} />);
    expect(screen.getByRole('link', { name: '返回播放页' })).toHaveAttribute('href', '/editor');

    // 3. Catalog piece -> /editor/{pieceId}
    useStudioStore.setState({ pieceId: 'chopin-nocturne-op9-2', returnOrigin: null });
    rerender(<StudioPanel publishableKey={null} />);
    expect(screen.getByRole('link', { name: '返回播放页' })).toHaveAttribute(
      'href',
      '/editor/chopin-nocturne-op9-2',
    );
  });

  it('links back to /records with localized Return to My music label when returnOrigin is records', () => {
    useStudioStore.setState({
      returnOrigin: 'records',
      suppressMissingOriginal: true,
      pieceId: 'chopin_op9_1',
    });

    const { rerender } = render(<StudioPanel publishableKey={null} />);
    expect(screen.getByRole('link', { name: '返回我的音乐' })).toHaveAttribute('href', '/records');

    setLocale('en');
    rerender(<StudioPanel publishableKey={null} />);
    expect(screen.getByRole('link', { name: 'Return to My music' })).toHaveAttribute(
      'href',
      '/records',
    );
  });

  it('preserves playback queue and canonical editorHref for public catalog pieces on /studio', () => {
    const prevPath = location.pathname + location.search;
    history.replaceState(null, '', '/studio');
    try {
      const playlistQueue = {
        playlistTitle: 'Classical Essentials',
        playlistHref: '/playlists/classical-essentials',
        ids: ['chopin_op9_1', 'beethoven_fur_elise'],
        tracks: [],
        continuous: true,
      };
      usePlaybackStore.setState({
        backend: 'live',
        playing: false,
        waiting: false,
        queue: playlistQueue,
        activePiece: {
          scoreId: 'chopin_op9_1',
          title: 'Nocturne Op. 9 No. 1',
          artist: 'Chopin',
          href: '/editor/chopin_op9_1',
          source: 'catalog',
        },
      });
      useStudioStore.setState({
        pieceId: 'chopin_op9_1',
        returnOrigin: null,
        performanceTitle: 'Nocturne Op. 9 No. 1',
      });

      render(<StudioPanel publishableKey={null} />);

      const pb = usePlaybackStore.getState();
      expect(pb.queue?.ids).toEqual(['chopin_op9_1', 'beethoven_fur_elise']);
      expect(pb.activePiece?.href).toBe('/editor/chopin_op9_1');
    } finally {
      history.replaceState(null, '', prevPath);
      usePlaybackStore.setState({
        queue: null,
        activePiece: null,
        backend: 'none',
        playing: false,
        waiting: false,
      });
    }
  });
});
