import { expect, expectDesignSystemControlsOnly, expectNoHorizontalOverflow, test } from './fixtures';

test.describe('Navigation, layout frame & performance invariants', () => {
  test('Discover initial load never fetches albums.json or openings.json and has zero overflow', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/');
    await expect(page.locator('header.record-header')).toBeVisible();
    await expect(page.locator('#main-content, main')).toBeVisible();

    // Primary navigation landmarks remain reachable on both desktop and mobile viewports
    const nav = page.locator('header.record-header nav').first();
    await expect(nav.getByRole('link', { name: '发现' })).toBeVisible();
    await expect(nav.getByRole('link', { name: '曲库' })).toBeVisible();
    await expect(nav.getByRole('link', { name: '我的音乐' })).toBeVisible();

    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // Performance budget rule: Discover initial load must not fetch heavy secondary catalog indexes
    const forbidden = requestedUrls.filter((u) => /(?:^|\/)(?:albums|openings|playlists)\.json(?:$|\?)/.test(u));
    expect(forbidden, 'Discover initial load fetched forbidden heavy catalog JSON').toEqual([]);
  });

  test('Primary browsing routes keep zero horizontal overflow and consistent navigation', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const routes = ['/browse', '/playlists', '/composers', '/albums', '/works', '/records', '/picks', '/about'];

    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('header.record-header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectDesignSystemControlsOnly(page);

      const nav = page.locator('header.record-header nav').first();
      await expect(nav.getByRole('link', { name: '发现' })).toBeVisible();
      await expect(nav.getByRole('link', { name: '曲库' })).toBeVisible();
      await expect(nav.getByRole('link', { name: '我的音乐' })).toBeVisible();
    }
  });

  test('Legacy hash URLs redirect cleanly to canonical History API paths', async ({ page, pageErrors }) => {
    void pageErrors;
    await page.goto('/#about');
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/#records');
    await expect(page).toHaveURL(/\/records$/);
  });

  test('Curated preset playlists load from server API, filter by category, search, and open detail tracklists', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const playlistRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/catalog/playlists')) playlistRequests.push(req.url());
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: '精选播放列表' })).toBeVisible();
    await expect(page.locator('.discover-playlist-card')).toHaveCount(6);
    await expect
      .poll(() => playlistRequests.some((u) => u.includes('/api/catalog/playlists?featured=1')))
      .toBe(true);

    await page.goto('/playlists');
    await expect(page.getByRole('heading', { name: '精选播放列表' })).toBeVisible();
    await expect(page.locator('.playlist-card')).toHaveCount(16);
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // Filter by category via server query
    await page.getByRole('button', { name: /场景心境/ }).click();
    await expect(page.locator('.playlist-card')).toHaveCount(6);

    // Return to all and test server search + empty state reset
    await page.getByRole('button', { name: /全部/ }).click();
    await expect(page.locator('.playlist-card')).toHaveCount(16);

    const search = page.locator('.record-search input').first();
    if (await search.isVisible()) {
      await search.fill('周杰伦');
      await expect(page.locator('.playlist-card')).toHaveCount(1);
      await search.fill('不存在的冷门关键词xyz');
      await expect(page.getByText('暂无匹配的播放列表')).toBeVisible();
      await page.getByRole('button', { name: '查看全部播放列表' }).click();
      await expect(page.locator('.playlist-card')).toHaveCount(16);
    }

    await page.locator('#playlist-midnight-sleep').click();
    await expect(page).toHaveURL(/\/playlists\/midnight-sleep$/);
    await expect(page.getByRole('heading', { name: '深夜助眠 · 静谧夜曲' })).toBeVisible();
    await expect(page.locator('.playlist-tracks li')).toHaveCount(16);
    await expect
      .poll(() => playlistRequests.some((u) => u.endsWith('/api/catalog/playlists/midnight-sleep')))
      .toBe(true);
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);
  });

  test('Desktop overflow menu hides mobile-only duplicates already visible in wide header', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(!viewport || viewport.width < 1024, 'Desktop-only header deduplication check');

    await page.goto('/');
    const moreBtn = page.getByRole('button', { name: '更多操作' });
    await moreBtn.click();
    const menu = page.locator('.record-menu').last();
    await expect(menu).toBeVisible();

    // Mobile-only links (e.g. identify/transcribe/composers) must not be duplicated in wide desktop overflow menu
    await expect(menu.locator('.menu-mobile-only:visible')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });
});
