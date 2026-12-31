import { expect, test } from './fixtures';
import { expectNoHorizontalOverflow } from './fixtures';

test.describe('Unified Listening & Study shell', () => {
  test('renders unified /editor/<id> shell with source selector, single transport bar, and Studio settings drawer', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    await page.goto('/editor/chopin_op9_2');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('main h1')).toBeVisible();

    // Only one persistent bottom transport bar is mounted at any time.
    const transportBars = page.locator('.record-bar, .player');
    await expect(transportBars).toHaveCount(1);

    // Inline performance source selector has 3 options for featured recordings.
    const sourceSwitch = page.locator('.performance-source-switch');
    await expect(sourceSwitch).toBeVisible();
    await expect(sourceSwitch.getByRole('button')).toHaveCount(3);

    // Zero horizontal overflow before opening drawer.
    await expectNoHorizontalOverflow(page);

    // Open Studio settings drawer via the calm action row.
    const drawerTrigger = page.locator('.studio-settings-trigger');
    await expect(drawerTrigger).toBeVisible();
    await drawerTrigger.click();

    const drawer = page.getByTestId('studio-settings-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawerTrigger).toHaveAttribute('aria-pressed', 'true');
    await expect(drawer.locator('a[href="/studio"]')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Close drawer with Escape.
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(drawerTrigger).toHaveAttribute('aria-pressed', 'false');

    // Navigating to Browse keeps the persistent transport bar and routes now-playing to /editor/chopin_op9_2.
    await page.goto('/browse');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('.record-bar, .player')).toHaveCount(1);
    const nowPlayingLink = page.locator('.player-now, .sample-title a').first();
    if (await nowPlayingLink.isVisible()) {
      const href = await nowPlayingLink.getAttribute('href');
      expect(href).not.toContain('/studio');
    }

    // Tools menu exposes /studio for power users (desktop Tools button; mobile overflow menu).
    const toolsBtn = page.getByRole('button', { name: viewport && viewport.width <= 760 ? /更多操作|More tools/ : /^工具$|^Tools$/ });
    await expect(toolsBtn).toBeVisible();
    await toolsBtn.click();
    await expect(page.locator('.record-menu a[href="/studio"]')).toBeVisible();
    await page.keyboard.press('Escape');

    expect(pageErrors).toEqual([]);
  });

  test('keeps /listen/<slug>/v1/ bookmarks working inside the unified shell', async ({
    page,
    pageErrors,
  }) => {
    await page.goto('/listen/chopin_op9_2/v1/');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('.performance-source-switch')).toBeVisible();
    await expect(page.locator('.record-bar, .player')).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
    expect(pageErrors).toEqual([]);
  });
});
