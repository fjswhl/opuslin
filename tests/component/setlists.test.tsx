import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setLocale } from '@/i18n';
import enDict from 'virtual:i18n-locale/en';
import { registerLocale, type MessageKey } from '@/i18n/catalog';
import { useRecords } from '@/store/recordPlayer';
import { SETLISTS_STORAGE_KEY, useSetlists } from '@/store/setlists';
import { Collection } from '@/components/records/Collection';
import MyPerformances from '@/components/records/MyPerformances';
import Playlists from '@/components/repertoire/Playlists';
import Stand from '@/components/music/Stand';
import { clearPlaylistClientCache } from '@/components/repertoire/playlistCatalog';

vi.mock('@/store/localRecords', () => ({
  listRecords: vi.fn(async () => [
    { id: 'rec-1', title: 'Studio Take 1', created: 1700000000000, pieceId: 'beethoven_moonlight_1', work: 'Moonlight Sonata' },
  ]),
  readRecord: vi.fn(async () => ({ bytes: new Uint8Array([1, 2, 3]) })),
  removeRecord: vi.fn(async () => {}),
}));

vi.mock('@/store/generationHistory', () => ({
  listGenerations: vi.fn(async () => []),
}));

vi.mock('@/components/music/standBook', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/standBook')>();
  return {
    ...actual,
    openBook: vi.fn(() => new Promise(() => {})),
  };
});

describe('custom setlists UI, curated playlist cloning, and Stand program nav', () => {
  beforeEach(() => {
    registerLocale('en', enDict as Partial<Record<MessageKey, string>>);
    setLocale('en');
    localStorage.clear();
    history.replaceState(null, '', '/records');
    useSetlists.setState({ setlists: [], storageError: false, createOpen: false });
    useRecords.setState({
      favorites: [
        { id: 'debussy_clair_de_lune', name: '月光', nameEn: 'Clair de lune', composer: 'Debussy' },
        { id: 'chopin_op9_2', name: '降E大调夜曲', nameEn: 'Nocturne in E-flat, Op. 9 No. 2', composer: 'Chopin' },
      ],
      recent: [],
    });
    clearPlaylistClientCache();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('creates, renames, adds pieces, reorders via buttons and drag-and-drop, plays in order/shuffle, opens in Stand, and deletes with confirmation', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();

    render(
      <Collection>
        <MyPerformances search="" openScore={openScore} />
      </Collection>,
    );

    // Click "+ New setlist" in the Collection header banner
    const newButtons = screen.getAllByRole('button', { name: /New setlist/i });
    await user.click(newButtons[0]);

    const nameInput = screen.getByLabelText('Setlist name');
    await user.type(nameInput, 'Spring Recital');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(screen.getByRole('heading', { level: 3, name: 'Spring Recital' })).toBeInTheDocument();

    // Open inline piece picker and add two catalog scores + one local recording
    await user.click(screen.getByRole('button', { name: /Add pieces from My music or Library/i }));
    const addButtons = screen.getAllByRole('button', { name: /^Add$/ });
    expect(addButtons.length).toBeGreaterThanOrEqual(2);
    await user.click(addButtons[0]);
    await user.click(screen.getAllByRole('button', { name: /^Add$/ })[0]);

    // Verify 2 pieces are in the setlist
    const getTitles = () =>
      Array.from(document.querySelectorAll('.setlist-row-title')).map((el) => el.textContent);
    expect(getTitles()).toEqual(['Clair de lune', 'Nocturne in E-flat, Op. 9 No. 2']);

    // Reorder via accessible Move down button on first row
    await user.click(screen.getByRole('button', { name: 'Move "Clair de lune" down' }));
    expect(getTitles()).toEqual(['Nocturne in E-flat, Op. 9 No. 2', 'Clair de lune']);

    // Reorder via drag-and-drop back to original order
    const rows = document.querySelectorAll('.setlist-program-row');
    const dataTransfer = {
      data: {} as Record<string, string>,
      effectAllowed: 'move',
      dropEffect: 'move',
      setData(k: string, v: string) {
        this.data[k] = v;
      },
      getData(k: string) {
        return this.data[k] ?? '';
      },
    };
    fireEvent.dragStart(rows[1], { dataTransfer });
    fireEvent.dragOver(rows[0], { dataTransfer });
    fireEvent.drop(rows[0], { dataTransfer });
    fireEvent.dragEnd(rows[1], { dataTransfer });
    expect(getTitles()).toEqual(['Clair de lune', 'Nocturne in E-flat, Op. 9 No. 2']);

    // Play in order & Shuffle
    await user.click(screen.getByRole('button', { name: 'Play in order' }));
    expect(openScore).toHaveBeenCalledWith(
      'debussy_clair_de_lune',
      true,
      expect.objectContaining({
        playlistTitle: 'Spring Recital',
        mode: 'sequential',
        ids: ['debussy_clair_de_lune', 'chopin_op9_2'],
      }),
    );

    openScore.mockClear();
    await user.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(openScore).toHaveBeenCalledWith(
      expect.any(String),
      true,
      expect.objectContaining({
        playlistTitle: 'Spring Recital',
        mode: 'shuffle',
      }),
    );

    // Open in Stand navigates to /stand/score/<first>?setlist=<id>
    const activeId = useSetlists.getState().setlists[0].id;
    await user.click(screen.getByRole('button', { name: 'Open in Stand' }));
    expect(location.pathname).toBe('/stand/score/debussy_clair_de_lune');
    expect(location.search).toBe(`?setlist=${encodeURIComponent(activeId)}`);

    // Rename setlist
    await user.click(screen.getByRole('button', { name: 'Rename setlist' }));
    const renameInput = screen.getByLabelText('Rename setlist');
    await user.clear(renameInput);
    await user.type(renameInput, 'Summer Recital');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('heading', { level: 3, name: 'Summer Recital' })).toBeInTheDocument();

    // Delete with inline confirmation
    await user.click(screen.getByRole('button', { name: 'Delete setlist' }));
    expect(screen.getByText('Delete setlist "Summer Recital"?')).toBeInTheDocument();
    const deleteButtons = screen.getAllByRole('button', { name: 'Delete setlist' });
    await user.click(deleteButtons[deleteButtons.length - 1]);
    expect(useSetlists.getState().setlists).toEqual([]);
  });

  it('displays an inline alert without crashing when browser storage is blocked', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    render(
      <Collection>
        <MyPerformances search="" openScore={vi.fn()} />
      </Collection>,
    );

    await user.click(screen.getAllByRole('button', { name: /New setlist/i })[0]);
    await user.type(screen.getByLabelText('Setlist name'), 'Blocked List');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    expect(
      screen.getByText(/Could not save setlists\. Browser storage may be full or blocked/i),
    ).toBeInTheDocument();
  });

  it('clones a curated playlist via Save as setlist on /playlists/:id', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'late-night-nocturnes',
          category: 'mood',
          title: '深夜夜曲',
          tagline: '温柔夜色',
          description: '适合夜间聆听的夜曲精选',
          accent: '#8a5a3b',
          trackCount: 2,
          estimatedMinutes: 9,
          composerCount: 2,
          covers: [],
          tracks: [
            { id: 'chopin_op9_2', titleZh: '降E大调夜曲', titleEn: 'Nocturne Op. 9 No. 2', composer: 'Chopin', seconds: 272 },
            { id: 'debussy_clair_de_lune', titleZh: '月光', titleEn: 'Clair de lune', composer: 'Debussy', seconds: 245 },
          ],
          related: [],
          i18n: { en: { title: 'Late Night Nocturnes', tagline: 'Calm night pieces', description: 'Selected nocturnes' } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<Playlists id="late-night-nocturnes" search="" clearSearch={vi.fn()} openScore={vi.fn()} />);

    const saveBtn = await screen.findByRole('button', { name: 'Save as setlist' });
    await user.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Saved as setlist' })).toBeInTheDocument();
    });
    const stored = JSON.parse(localStorage.getItem(SETLISTS_STORAGE_KEY) || '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0].name).toBe('Late Night Nocturnes');
    expect(stored[0].items.map((x: { id: string }) => x.id)).toEqual(['chopin_op9_2', 'debussy_clair_de_lune']);

    const openLink = screen.getByRole('link', { name: 'Open in My music' });
    expect(openLink.getAttribute('href')).toBe(`/records?setlist=${encodeURIComponent(stored[0].id)}`);
  });

  it('shows setlist program position and Previous/Next piece navigation in Stand top bar', async () => {
    const user = userEvent.setup();
    const created = useSetlists.getState().createSetlist('Spring Recital', [
      { kind: 'score', id: 'piece_1', title: 'Piece 1' },
      { kind: 'score', id: 'piece_2', title: 'Piece 2' },
      { kind: 'score', id: 'piece_3', title: 'Piece 3' },
    ])!;

    render(
      <Stand
        request={{ mode: 'score', id: 'piece_2', setlistId: created.id }}
        direct={false}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );

    expect(screen.getByText('2 of 3')).toBeInTheDocument();
    const prevBtn = screen.getByRole('button', { name: 'Previous piece' });
    const nextBtn = screen.getByRole('button', { name: 'Next piece' });
    expect(prevBtn).toBeEnabled();
    expect(nextBtn).toBeEnabled();

    await user.click(nextBtn);
    expect(location.pathname).toBe('/stand/score/piece_3');
    expect(location.search).toBe(`?setlist=${encodeURIComponent(created.id)}`);
  });
});
