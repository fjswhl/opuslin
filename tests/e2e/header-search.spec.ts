import {
  expect,
  expectDesignSystemControlsOnly,
  expectNoHorizontalOverflow,
  test,
} from './fixtures';

test.describe('URL-synced header search & unified composer filter', () => {
  test('Detail pages keep route while typing and navigate only on submit', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;

    // 1. Album detail: typing 'n' stays on /albums/chopin-nocturnes until Enter
    await page.goto('/albums/chopin-nocturnes');
    await expect(page.locator('header.record-header')).toHaveAttribute(
      'data-compact-search',
      'true',
    );
    const toggle = page.locator('header.record-header button.search-toggle');
    await expect(toggle).toBeVisible();
    await expect(page.locator('header.record-header form.record-search')).toBeHidden();

    await toggle.click();
    const input = page.locator('header.record-header form.record-search input');
    await expect(input).toBeVisible();
    await input.fill('n');
    await expect(page).toHaveURL(/\/albums\/chopin-nocturnes$/);

    await input.press('Enter');
    await expect(page).toHaveURL(/\/browse\?q=n$/);
    await expect(page.locator('main h1')).toContainText('n');

    // 2. Composer detail: single in-page .composer-search + collapsed header icon; typing 'b' stays on /composers/Chopin
    await page.goto('/composers/Chopin');
    await expect(page.locator('header.record-header')).toHaveAttribute(
      'data-compact-search',
      'true',
    );
    await expect(page.locator('header.record-header button.search-toggle')).toBeVisible();
    await expect(page.locator('header.record-header form.record-search')).toBeHidden();
    await expect(page.locator('.composer-search input')).toBeVisible();
    await expect(page.locator('input:not([type="range"]):visible')).toHaveCount(1);

    await page.locator('header.record-header button.search-toggle').click();
    await expect(input).toBeVisible();
    await input.fill('b');
    await expect(page).toHaveURL(/\/composers\/Chopin$/);

    await input.press('Enter');
    await expect(page).toHaveURL(/\/browse\?q=b$/);

    // 3. Playlist detail submits to /playlists?q=<query>
    await page.goto('/playlists/midnight-sleep');
    await page.locator('header.record-header button.search-toggle').click();
    await input.fill('chopin');
    await expect(page).toHaveURL(/\/playlists\/midnight-sleep$/);
    await input.press('Enter');
    await expect(page).toHaveURL(/\/playlists\?q=chopin$/);
  });

  test('Discover search navigates to /browse?q=chopin with h1, supports reload and Back', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;

    await page.goto('/');
    await expect(page.locator('main h1')).toBeVisible();

    const toggle = page.locator('header.record-header button.search-toggle');
    if (await toggle.isVisible()) {
      await toggle.click();
    }
    const input = page.locator('header.record-header form.record-search input');
    await expect(input).toBeVisible();

    // Typing on Discover does not swap the page or change URL before submit
    await input.fill('chopin');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.featured-record')).toBeVisible();

    // Submitting navigates to /browse?q=chopin and renders an h1 heading
    await input.press('Enter');
    await expect(page).toHaveURL(/\/browse\?q=chopin$/);
    await expect(page.locator('main h1')).toContainText('chopin');
    await expect(page.locator('.browse-results')).toHaveAttribute('data-query', 'chopin');
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // Reloading /browse?q=chopin restores the same query and results
    await page.reload();
    await expect(page).toHaveURL(/\/browse\?q=chopin$/);
    await expect(page.locator('header.record-header form.record-search input')).toHaveValue(
      'chopin',
    );
    await expect(page.locator('main h1')).toContainText('chopin');

    // Going back returns to Discover with the featured hero restored
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.featured-record')).toBeVisible();
  });

  test('All eight non-catalog routes render a working compact header search trigger', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;

    const routes = [
      '/listen',
      '/editor/chopin_op9_1',
      '/studio',
      '/transcribe',
      '/identify',
      '/profile',
      '/picks',
      '/about',
    ];

    for (const route of routes) {
      await page.goto(route);
      const header = page.locator('header.record-header');
      await expect(header, `route ${route}`).toBeVisible();
      await expect(header, `route ${route}`).toHaveAttribute('data-compact-search', 'true');
      const toggle = header.locator('button.search-toggle');
      await expect(toggle, `route ${route}`).toBeVisible();
      await expect(header.locator('form.record-search'), `route ${route}`).toBeHidden();
      await expectNoHorizontalOverflow(page);
    }

    // Expanding and submitting from /about navigates cleanly to /browse?q=bach
    await page.locator('header.record-header button.search-toggle').click();
    const input = page.locator('header.record-header form.record-search input');
    await expect(input).toBeVisible();
    await input.fill('bach');
    await expect(page).toHaveURL(/\/about$/);
    await input.press('Enter');
    await expect(page).toHaveURL(/\/browse\?q=bach$/);
    await expect(page.locator('main h1')).toContainText('bach');
  });
});
