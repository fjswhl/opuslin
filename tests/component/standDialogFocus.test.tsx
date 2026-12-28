import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StandFollowSettings from '@/components/music/StandFollowSettings';
import AlbumBrowser from '@/components/repertoire/AlbumBrowser';
import type { FollowInputSource } from '@/engine/scoreFollow/types';

const mockUseAlbumIndex = vi.fn();
vi.mock('@/components/repertoire/albumIndex', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/albumIndex')>();
  return {
    ...actual,
    useAlbumIndex: () => mockUseAlbumIndex(),
  };
});

afterEach(() => {
  mockUseAlbumIndex.mockReset();
  window.history.replaceState({}, '', '/');
});

function StandFollowSettingsHarness({
  initialOpen = false,
  followOn = true,
}: {
  initialOpen?: boolean;
  followOn?: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  const [source, setSource] = useState<FollowInputSource>('mic');
  return (
    <div>
      <button type="button" data-testid="bg-action">
        Background Action
      </button>
      <button
        type="button"
        className="stand-follow-gear"
        aria-pressed={open}
        onClick={() => setOpen((v) => !v)}
      >
        翻谱设置
      </button>
      <StandFollowSettings
        open={open}
        onOpenChange={setOpen}
        midiSupported
        systemAudioSupported
        followOn={followOn}
        followPhase={followOn ? 'active' : 'off'}
        followSource={source}
        followEst={null}
        onSourceChange={setSource}
        onStartReanchor={() => setOpen(false)}
      />
    </div>
  );
}

describe('StandFollowSettings Radix Dialog accessibility & focus management', () => {
  it('exposes role="dialog", aria-modal="true", aria-labelledby, traps Tab/Shift+Tab, and restores trigger focus on Escape', async () => {
    const user = userEvent.setup();
    render(<StandFollowSettingsHarness />);

    const gear = screen.getByRole('button', { name: '翻谱设置' });
    const bgAction = screen.getByTestId('bg-action');

    await user.click(gear);

    const dialog = await screen.findByRole('dialog', { name: '翻谱设置' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    const titleEl = document.getElementById(labelledBy!);
    expect(titleEl).toHaveTextContent('翻谱设置');

    // Background sibling container is hidden from assistive technologies while dialog is open
    expect(bgAction.closest('[aria-hidden="true"]')).not.toBeNull();

    // Repeated Tab and Shift+Tab keep focus strictly inside the dialog
    for (let i = 0; i < 8; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    for (let i = 0; i < 8; i++) {
      await user.tab({ shift: true });
      expect(dialog.contains(document.activeElement)).toBe(true);
    }

    // Pressing Escape closes the dialog and returns focus to the trigger button
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '翻谱设置' })).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(gear);
  });

  it('closes an open Select listbox on first Escape and closes the dialog on second Escape', async () => {
    const user = userEvent.setup();
    render(<StandFollowSettingsHarness />);

    const gear = screen.getByRole('button', { name: '翻谱设置' });
    await user.click(gear);

    const dialog = await screen.findByRole('dialog', { name: '翻谱设置' });
    const selectTrigger = screen.getByRole('combobox', { name: '输入' });

    await user.click(selectTrigger);
    const listbox = await screen.findByRole('listbox');
    expect(listbox).toBeInTheDocument();

    // First Escape closes only the Select listbox; dialog remains open
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(dialog).toBeInTheDocument();

    // Second Escape closes the dialog and restores focus to gear
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '翻谱设置' })).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(gear);
  });
});

describe('AlbumBrowser stable keying across Stand navigation', () => {
  it('keeps AlbumPage and activating StandLink mounted when location changes to /stand/...', () => {
    const album = {
      id: 'debussy-suite-bergamasque',
      composer: 'Claude Debussy',
      title: '贝加马斯克组曲',
      titleEn: 'Suite bergamasque',
      opus: 'L. 75',
      tracks: [
        {
          n: 3,
          title: '月光',
          titleEn: 'Clair de lune',
          scores: [['clair_de_lune', 'Clair de lune', '月光']],
        },
      ],
    };

    mockUseAlbumIndex.mockReturnValue({
      index: {
        byId: new Map([[album.id, album]]),
        composers: new Map([['Claude Debussy', 1]]),
        entries: [album],
        albums: [album],
      },
      failed: false,
      retry: vi.fn(),
    });

    window.history.replaceState({}, '', '/albums/debussy-suite-bergamasque');
    const { rerender } = render(
      <AlbumBrowser
        id="debussy-suite-bergamasque"
        search=""
        routeUrl="/albums/debussy-suite-bergamasque"
        changeSearch={vi.fn()}
        preview={false}
        openScore={vi.fn()}
      />,
    );

    const standLink = document.querySelector<HTMLAnchorElement>(
      'a[href="/stand/score/clair_de_lune"]',
    );
    expect(standLink).not.toBeNull();
    expect(standLink!.isConnected).toBe(true);

    // Simulate Stand opening: live location changes, but frozen routeUrl stays at the album route
    window.history.pushState({}, '', '/stand/score/clair_de_lune');
    rerender(
      <AlbumBrowser
        id="debussy-suite-bergamasque"
        search=""
        routeUrl="/albums/debussy-suite-bergamasque"
        changeSearch={vi.fn()}
        preview={false}
        openScore={vi.fn()}
      />,
    );

    const standLinkAfter = document.querySelector<HTMLAnchorElement>(
      'a[href="/stand/score/clair_de_lune"]',
    );
    expect(standLinkAfter).toBe(standLink);
    expect(standLink!.isConnected).toBe(true);
  });
});
