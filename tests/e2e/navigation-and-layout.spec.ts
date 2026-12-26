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

  test('SEO endpoints (sitemaps, robots, help hreflang) and dynamic head metadata stay valid across routes', async ({
    page,
    request,
    pageErrors,
  }) => {
    void pageErrors;

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap: https://opuslin.uk/sitemap.xml');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('https://opuslin.uk/sitemaps/core.xml');
    expect(sitemapXml).toContain('https://opuslin.uk/sitemaps/works.xml');

    const coreRes = await request.get('/sitemaps/core.xml');
    expect(coreRes.status()).toBe(200);
    expect(await coreRes.text()).toContain('https://opuslin.uk/listen/chopin_op9_2/v1/');

    const helpRes = await request.get('/help/en/');
    expect(helpRes.status()).toBe(200);
    const helpHtml = await helpRes.text();
    expect(helpHtml).toContain('<link rel="canonical" href="https://opuslin.uk/help/en/">');
    expect(helpHtml).toContain('<link rel="alternate" hreflang="zh-CN" href="https://opuslin.uk/help/">');
    expect(helpHtml).toContain('<link rel="alternate" hreflang="x-default" href="https://opuslin.uk/help/en/">');

    // Static listening page carries pre-rendered canonical, OG, and MusicRecording JSON-LD
    await page.goto('/listen/chopin_op9_2/v1/');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://opuslin.uk/listen/chopin_op9_2/v1/',
    );
    const listenLd = await page.locator('script#opuslin-ld-json').textContent();
    expect(listenLd).toBeTruthy();
    expect(JSON.parse(listenLd!)['@graph'].some((n: { '@type': string }) => n['@type'] === 'MusicRecording')).toBe(
      true,
    );

    // Dynamic detail route updates title, canonical, og:type, and JSON-LD
    await page.goto('/playlists/midnight-sleep');
    await expect(page.getByRole('heading', { name: '深夜助眠 · 静谧夜曲' })).toBeVisible();
    await expect(page).toHaveTitle(/深夜助眠 · 静谧夜曲/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://opuslin.uk/playlists/midnight-sleep',
    );
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'music.playlist');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');

    // Personal route switches robots meta to noindex
    await page.goto('/records');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://opuslin.uk/records');
  });

  test('Cold loads of /listen/*, /editor/*, /studio, and /records never fetch albums.json or openings.json', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const isFullIndex = (url: string) => /(?:^|\/)(?:albums|openings)(?:-[A-Za-z0-9_-]+)?\.(?:json|js)(?:$|\?)/.test(url);
    const isAlbumShard = (url: string) => /\/(?:s[0-9a-f]{2}|a[0-9a-f]{2}|cycles)(?:-[A-Za-z0-9_-]+)?\.json(?:$|\?)/.test(url);

    // 1. /listen/chopin_op9_2/v1/ makes 0 requests for albums.json, openings.json, or shards and renders composer link
    const listenUrls: string[] = [];
    const onListenReq = (req: { url(): string }) => listenUrls.push(req.url());
    page.on('request', onListenReq);
    await page.goto('/listen/chopin_op9_2/v1/');
    await expect(page.locator('a.composer-link')).toHaveAttribute('href', '/composers/Chopin');
    page.off('request', onListenReq);
    expect(listenUrls.filter(isFullIndex), '/listen/* fetched full album index').toEqual([]);
    expect(listenUrls.filter(isAlbumShard), '/listen/* fetched album lookup shard').toEqual([]);

    // 2. /editor/chopin_op9_2 uses only static shards (< 35 kB) and makes 0 requests for full index
    const editorUrls: string[] = [];
    let editorShardBytes = 0;
    const onEditorReq = (req: { url(): string }) => editorUrls.push(req.url());
    const onEditorRes = async (res: { url(): string; body(): Promise<Buffer> }) => {
      if (isAlbumShard(res.url())) {
        try {
          editorShardBytes += (await res.body()).byteLength;
        } catch { /* ignore aborted responses */ }
      }
    };
    page.on('request', onEditorReq);
    page.on('response', onEditorRes);
    await page.goto('/editor/chopin_op9_2');
    await expect(page.locator('main')).toBeVisible();
    await expect.poll(() => editorUrls.some(isAlbumShard)).toBe(true);
    // Allow shard responses to finish settling
    await page.waitForTimeout(300);
    page.off('request', onEditorReq);
    page.off('response', onEditorRes);
    expect(editorUrls.filter(isFullIndex), '/editor/* fetched full album index').toEqual([]);
    expect(editorShardBytes).toBeGreaterThan(0);
    expect(editorShardBytes).toBeLessThan(35 * 1024);

    // 3. /studio makes 0 requests for full index and stays under 35 kB for album metadata
    const studioUrls: string[] = [];
    let studioShardBytes = 0;
    const onStudioReq = (req: { url(): string }) => studioUrls.push(req.url());
    const onStudioRes = async (res: { url(): string; body(): Promise<Buffer> }) => {
      if (isAlbumShard(res.url())) {
        try {
          studioShardBytes += (await res.body()).byteLength;
        } catch { /* ignore aborted responses */ }
      }
    };
    page.on('request', onStudioReq);
    page.on('response', onStudioRes);
    await page.goto('/studio');
    await expect(page.locator('main')).toBeVisible();
    await page.waitForTimeout(300);
    page.off('request', onStudioReq);
    page.off('response', onStudioRes);
    expect(studioUrls.filter(isFullIndex), '/studio fetched full album index').toEqual([]);
    expect(studioShardBytes).toBeLessThan(35 * 1024);

    // 4. /records with a saved favorite loads only matching shards and never fetches full index
    await page.addInitScript(() => {
      localStorage.setItem(
        'pianora.favoriteScores.v1',
        JSON.stringify([
          {
            id: 'chopin_op9_2',
            name: '降 E 大调夜曲 · Op. 9 No. 2',
            composer: 'Chopin',
          },
        ]),
      );
    });
    const recordsUrls: string[] = [];
    let recordsShardBytes = 0;
    const onRecordsReq = (req: { url(): string }) => recordsUrls.push(req.url());
    const onRecordsRes = async (res: { url(): string; body(): Promise<Buffer> }) => {
      if (isAlbumShard(res.url())) {
        try {
          recordsShardBytes += (await res.body()).byteLength;
        } catch { /* ignore aborted responses */ }
      }
    };
    page.on('request', onRecordsReq);
    page.on('response', onRecordsRes);
    await page.goto('/records');
    await expect(page.locator('.music-group')).toHaveCount(1);
    await expect.poll(() => recordsUrls.some(isAlbumShard)).toBe(true);
    await page.waitForTimeout(300);
    page.off('request', onRecordsReq);
    page.off('response', onRecordsRes);
    expect(recordsUrls.filter(isFullIndex), '/records fetched full album index').toEqual([]);
    expect(recordsShardBytes).toBeGreaterThan(0);
    expect(recordsShardBytes).toBeLessThan(35 * 1024);
  });
});
