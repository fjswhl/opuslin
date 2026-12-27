import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  featuredIndexForScore,
  resolveNowPlayingHref,
  resolveOfflineHref,
  useUnifiedPlayback,
} from '@/store/unifiedPlayback';
import { albums, useRecords } from '@/store/recordPlayer';

describe('unifiedPlayback routing and state helpers', () => {
  const originalRecent = useRecords.getState().recent;

  beforeEach(() => {
    localStorage.clear();
    useRecords.setState({ recent: [] });
    useUnifiedPlayback.setState({ sourceMode: 'rubato', queue: null });
  });

  afterEach(() => {
    localStorage.clear();
    useRecords.setState({ recent: originalRecent });
    useUnifiedPlayback.setState({ sourceMode: 'rubato', queue: null });
  });

  it('routes now-playing links to /editor/<id> for catalogue pieces', () => {
    expect(resolveNowPlayingHref('chopin_op9_2', '/browse')).toBe('/editor/chopin_op9_2');
    expect(resolveNowPlayingHref('bwv846', '/')).toBe('/editor/bwv846');
    expect(resolveNowPlayingHref(undefined, '/')).toBe('/editor');
  });

  it('routes now-playing links to /studio/<shareId> only for shared takes', () => {
    const shareId = '0123456789abcdef0123456789abcdef';
    expect(resolveNowPlayingHref('chopin_op9_2', `/studio/${shareId}`)).toBe(`/studio/${shareId}`);
    expect(resolveNowPlayingHref(undefined, `/studio/${shareId}`)).toBe(`/studio/${shareId}`);
    expect(resolveNowPlayingHref('chopin_op9_2', '/studio')).toBe('/editor/chopin_op9_2');
  });

  it('routes offline badge to last cached piece in /editor/<id> or /records, never /studio', () => {
    expect(resolveOfflineHref()).toBe('/records');
    expect(resolveOfflineHref()).not.toContain('/studio');

    localStorage.setItem('pianora.lastPiece', JSON.stringify({ id: 'chopin_op9_2', title: 'Nocturne' }));
    expect(resolveOfflineHref()).toBe('/editor/chopin_op9_2');
    expect(resolveOfflineHref()).not.toContain('/studio');
  });

  it('falls back to latest recent featured recording for offline href when pianora.lastPiece is absent', () => {
    useRecords.setState({ recent: [{ index: 0, at: Date.now() }] });
    expect(resolveOfflineHref()).toBe(`/editor/${albums[0].score}`);
    expect(resolveOfflineHref()).not.toContain('/studio');
  });

  it('identifies featured recordings by score id', () => {
    expect(featuredIndexForScore('chopin_op9_2')).toBeGreaterThanOrEqual(0);
    expect(featuredIndexForScore('non_existent_score_id')).toBe(-1);
    expect(featuredIndexForScore(undefined)).toBe(-1);
  });

  it('tracks sourceMode and queue in useUnifiedPlayback store', () => {
    useUnifiedPlayback.getState().setSourceMode('recording');
    expect(useUnifiedPlayback.getState().sourceMode).toBe('recording');

    const prev = () => {};
    const next = () => {};
    useUnifiedPlayback.getState().setQueue({
      hasPrevious: true,
      hasNext: false,
      previous: prev,
      next,
    });
    expect(useUnifiedPlayback.getState().queue?.hasPrevious).toBe(true);
    expect(useUnifiedPlayback.getState().queue?.hasNext).toBe(false);
  });
});
