import { CURATED_GUIDES, CURATED_SETS } from '../../catalog/curatedEditorial';
import { CURATED_PLAYLISTS } from '../../catalog/curatedPlaylists';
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
    const forbidden = requestedUrls.filter((u) =>
      /(?:^|\/)(?:albums|openings|playlists|sets|guides)\.json(?:$|\?)/.test(u),
    );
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

    const expectedTotal = CURATED_PLAYLISTS.length;
    const expectedFeatured = CURATED_PLAYLISTS.filter((p) => p.featured).length;
    const expectedMood = CURATED_PLAYLISTS.filter((p) => p.category === 'mood').length;
    expect(expectedTotal).toBe(64);
    expect(expectedFeatured).toBe(6);
    expect(expectedMood).toBe(16);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: '精选播放列表' })).toBeVisible();
    await expect(page.locator('.discover-playlist-card')).toHaveCount(expectedFeatured);
    await expect
      .poll(() => playlistRequests.some((u) => u.includes('/api/catalog/playlists?featured=1')))
      .toBe(true);

    await page.goto('/playlists');
    await expect(page.getByRole('heading', { name: '精选播放列表' })).toBeVisible();
    await expect(page.locator('.playlist-card')).toHaveCount(24);
    await expect(page.getByRole('button', { name: `加载更多 · ${expectedTotal - 24}` })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // Filter by category via server query
    await page.getByRole('button', { name: /场景心境/ }).click();
    await expect(page.locator('.playlist-card')).toHaveCount(expectedMood);

    // Return to all and verify batch resets to 24
    await page.getByRole('button', { name: /全部/ }).click();
    await expect(page.locator('.playlist-card')).toHaveCount(24);

    // Test server search + empty state reset (expand collapsed mobile search bar if needed)
    const searchToggle = page.locator('header.record-header button.search-toggle');
    if (await searchToggle.isVisible()) {
      await searchToggle.click();
    }
    const search = page.locator('.record-search input').first();
    await expect(search).toBeVisible();
    await search.fill('周杰伦');
    await expect(page.locator('.playlist-card')).toHaveCount(1);
    await search.fill('不存在的冷门关键词xyz');
    await expect(page.getByText('暂无匹配的播放列表')).toBeVisible();
    await page.getByRole('button', { name: '查看全部播放列表' }).click();
    await expect(page.locator('.playlist-card')).toHaveCount(24);

    // Expand batch to 48, open a playlist detail, and verify Back restores 48 cards
    await page.getByRole('button', { name: `加载更多 · ${expectedTotal - 24}` }).click();
    await expect(page.locator('.playlist-card')).toHaveCount(48);
    await expect(page.getByRole('button', { name: `加载更多 · ${expectedTotal - 48}` })).toBeVisible();

    const midnightCard = page.locator('#playlist-midnight-sleep');
    if ((await midnightCard.count()) === 0) {
      await page.getByRole('button', { name: `加载更多 · ${expectedTotal - 48}` }).click();
    }
    const countBeforeDetail = await page.locator('.playlist-card').count();
    await midnightCard.click();
    await expect(page).toHaveURL(/\/playlists\/midnight-sleep$/);
    await expect(page.getByRole('heading', { name: '深夜助眠 · 静谧夜曲' })).toBeVisible();
    await expect(page.locator('.playlist-tracks li')).toHaveCount(16);
    await expect
      .poll(() => playlistRequests.some((u) => u.endsWith('/api/catalog/playlists/midnight-sleep')))
      .toBe(true);
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    await page.goBack();
    await expect(page).toHaveURL(/\/playlists$/);
    await expect(page.locator('.playlist-card')).toHaveCount(countBeforeDetail);
  });

  test('Mobile catalog routes collapse header search to 101px and keep /playlists tabs single-row above the fold', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(!viewport || viewport.width > 760, 'Mobile-only header height and fold check');

    const catalogRoutes = [
      '/browse',
      '/browse/sets',
      '/browse/themes',
      '/browse/scores',
      '/playlists',
      '/albums',
      '/composers',
      '/works',
    ];

    for (const route of catalogRoutes) {
      await page.goto(route);
      const header = page.locator('header.record-header');
      await expect(header, route).toBeVisible();
      const box = await header.boundingBox();
      expect(box, `${route} header box`).not.toBeNull();
      expect(Math.round(box!.height), `${route} collapsed header height`).toBe(101);
      await expect(header.locator('button.search-toggle'), route).toBeVisible();
      await expect(header.locator('button.search-toggle'), route).toHaveAttribute('aria-expanded', 'false');
      await expect(header.locator('form.record-search'), route).toBeHidden();
    }

    // Verify /playlists horizontal pill rail, above-the-fold first card, and touch targets >= 44px
    await page.goto('/playlists');
    await expect(page.locator('.playlist-card:not(.playlist-skeleton-card)').first()).toBeVisible();
    await expect(page.locator('.playlist-tabs button').first()).toBeVisible();
    await expect(page.locator('.playlists-hero .kicker')).toBeHidden();

    const tabs = page.locator('.playlist-tabs');
    const tabButtons = tabs.locator('button');
    const tabCount = await tabButtons.count();
    expect(tabCount).toBeGreaterThan(2);
    const firstTabBox = await tabButtons.first().boundingBox();
    const lastTabBox = await tabButtons.last().boundingBox();
    expect(firstTabBox).not.toBeNull();
    expect(lastTabBox).not.toBeNull();
    expect(Math.abs(firstTabBox!.y - lastTabBox!.y), '.playlist-tabs should not wrap vertically').toBeLessThan(2);
    expect(firstTabBox!.height, 'category pill touch target').toBeGreaterThanOrEqual(44);

    const firstCardBox = await page.locator('.playlist-card:not(.playlist-skeleton-card)').first().boundingBox();
    expect(firstCardBox).not.toBeNull();
    expect(firstCardBox!.y, 'first .playlist-card should start above 320x568 fold (< 474px)').toBeLessThan(474);

    const loadMoreBox = await page.locator('.playlist-more').boundingBox();
    expect(loadMoreBox).not.toBeNull();
    expect(loadMoreBox!.height, 'Load more touch target').toBeGreaterThanOrEqual(44);

    // Tapping .search-toggle opens and focuses .record-search, and active query keeps it open
    const toggle = page.locator('header.record-header button.search-toggle');
    const toggleBox = await toggle.boundingBox();
    expect(toggleBox!.height, '.search-toggle touch target').toBeGreaterThanOrEqual(44);
    await toggle.click();
    const input = page.locator('header.record-header form.record-search input');
    await expect(input).toBeVisible();
    await expect(input).toBeFocused();
    await input.fill('chopin');
    await expect(page.locator('header.record-header form.record-search')).toBeVisible();
    await toggle.click();
    await expect(page.locator('header.record-header form.record-search')).toBeHidden();
  });

  test('Curated complete sets and listening guides hydrate from server API across Discover and Browse with zero overflow', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const editorialRequests: string[] = [];
    page.on('request', (req) => {
      if (
        req.url().includes('/api/catalog/sets') ||
        req.url().includes('/api/catalog/guides')
      ) {
        editorialRequests.push(req.url());
      }
    });

    const expectedTotalSets = CURATED_SETS.length;
    const expectedFeaturedSets = CURATED_SETS.filter((s) => s.featured).length;
    const expectedTotalGuides = CURATED_GUIDES.length;
    const expectedFeaturedGuides = CURATED_GUIDES.filter((g) => g.featured).length;
    expect(expectedTotalSets).toBe(24);
    expect(expectedFeaturedSets).toBe(8);
    expect(expectedTotalGuides).toBe(20);
    expect(expectedFeaturedGuides).toBe(8);

    // 1. Discover hydrates 8 featured sets & 8 featured guides from server APIs
    await page.goto('/');
    await expect(page.locator('.discover-cycles .cycle-card')).toHaveCount(expectedFeaturedSets);
    await expect(page.locator('.discover-guides .guide-card')).toHaveCount(expectedFeaturedGuides);
    await expect
      .poll(() => editorialRequests.some((u) => u.includes('/api/catalog/sets?featured=1')))
      .toBe(true);
    await expect
      .poll(() => editorialRequests.some((u) => u.includes('/api/catalog/guides?featured=1')))
      .toBe(true);
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // 2. /browse overview symmetrically pairs 8 sets & 8 guides in .browse-columns
    await page.goto('/browse');
    await expect(page.locator('.browse-columns [data-curated-set]')).toHaveCount(
      expectedFeaturedSets,
    );
    await expect(page.locator('.browse-columns [data-curated-guide]')).toHaveCount(
      expectedFeaturedGuides,
    );
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // 3. /browse/sets renders all 24 server-delivered curated sets above the complete catalog grid
    await page.goto('/browse/sets');
    await expect(page.locator('.curated-sets-section [data-curated-set]')).toHaveCount(
      expectedTotalSets,
    );
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // 4. /browse/themes renders all 20 server-delivered listening guides
    await page.goto('/browse/themes');
    await expect(page.locator('[data-curated-guide]')).toHaveCount(expectedTotalGuides);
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

  test('Unified mobile header grid renders across all routes without menu wrapping in zh-CN and en', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(!viewport || viewport.width > 760, 'Mobile header grid check applies to viewports <= 760px');

    const routes = [
      '/',
      '/browse',
      '/browse/scores',
      '/records',
      '/editor',
      '/transcribe',
      '/identify',
      '/about',
      '/composers/Scarlatti',
      '/albums/chopin-nocturnes-op-9',
    ];

    const localeConfigs = [
      { locale: 'zh-CN', labels: ['发现', '曲库', '我的音乐'] },
      { locale: 'en', labels: ['Discover', 'Library', 'My music'] },
    ] as const;

    await page.goto('/');
    for (const { locale, labels } of localeConfigs) {
      await page.evaluate((loc) => {
        window.localStorage.setItem('pianora.locale', loc);
      }, locale);

      for (const route of routes) {
        await page.goto(route);
        const header = page.locator('header.record-header');
        await expect(header).toBeVisible();
        await expectNoHorizontalOverflow(page);

        const display = await header.evaluate((el) => getComputedStyle(el).display);
        expect(display, `${route} (${locale}) header should use CSS grid`).toBe('grid');

        const nav = header.locator('nav').first();
        await expect(nav).toBeVisible();
        for (const label of labels) {
          const link = nav.getByRole('link', { name: label });
          await expect(link, `${route} (${locale}) missing primary link ${label}`).toBeVisible();
          const linkBox = await link.boundingBox();
          expect(linkBox, `${route} (${locale}) missing bounding box for ${label}`).not.toBeNull();
          expect(linkBox!.height, `${route} (${locale}) tap target height for ${label}`).toBeGreaterThanOrEqual(44);
        }

        const menuTrigger = header.locator('.menu-trigger');
        await expect(menuTrigger).toBeVisible();
        const menuBox = await menuTrigger.boundingBox();
        expect(menuBox, `${route} (${locale}) menu trigger bounding box`).not.toBeNull();
        expect(menuBox!.y, `${route} (${locale}) menu trigger wrapped below top row`).toBeLessThan(56);
      }
    }
  });

  test('/browse/scores highlights Library without activating Tools across viewports and keeps clean keyboard tab order', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;

    await page.goto('/browse/scores');
    const header = page.locator('header.record-header');
    await expect(header).toBeVisible();

    const libraryLink = header.locator('nav a.library-nav');
    await expect(libraryLink).toBeVisible();
    await expect(libraryLink).toHaveAttribute('aria-current', 'page');

    const toolsTrigger = header.locator('.nav-tools-trigger');
    await expect(toolsTrigger).not.toHaveAttribute('data-active', /.+/);

    // Verify clean keyboard tab order: skip link -> brand -> primary nav -> header tools -> main content
    const visited: string[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const section = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return 'none';
        if (el.classList.contains('skip-link')) return 'skip';
        if (el.classList.contains('wordmark')) return 'brand';
        if (el.closest('header.record-header nav')) return 'nav';
        if (el.closest('header.record-header .header-tools')) return 'tools';
        if (el.closest('header.record-header .record-search')) return 'search';
        if (el.closest('main, #main-content')) return 'main';
        return 'other';
      });
      if (visited[visited.length - 1] !== section) visited.push(section);
      if (section === 'main') break;
    }

    expect(visited.slice(0, 4)).toEqual(['skip', 'brand', 'nav', 'tools']);
    expect(visited).toContain('main');
  });

  test('Cold loads of /listen/*, /editor/*, /studio, and /records never fetch albums.json or openings.json', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const isFullIndex = (url: string) => /(?:^|\/)(?:albums|openings)(?:-[A-Za-z0-9_-]+)?\.(?:json|js)(?:$|\?)/.test(url);
    const isAlbumShard = (url: string) => /\/(?:s[0-9a-f]{2}|a[0-9a-f]{2}|cycles)(?:-[A-Za-z0-9_-]+)?\.json(?:$|\?)/.test(url);

    // 1. /listen/chopin_op9_2/v1/ renders unified editor with 0 full-index requests and < 35 kB shards
    const listenUrls: string[] = [];
    let listenShardBytes = 0;
    const onListenReq = (req: { url(): string }) => listenUrls.push(req.url());
    const onListenRes = async (res: { url(): string; body(): Promise<Buffer> }) => {
      if (isAlbumShard(res.url())) {
        try {
          listenShardBytes += (await res.body()).byteLength;
        } catch { /* ignore aborted responses */ }
      }
    };
    page.on('request', onListenReq);
    page.on('response', onListenRes);
    await page.goto('/listen/chopin_op9_2/v1/');
    await expect(page.locator('a.composer-link')).toHaveAttribute('href', '/composers/Chopin');
    await page.waitForTimeout(300);
    page.off('request', onListenReq);
    page.off('response', onListenRes);
    expect(listenUrls.filter(isFullIndex), '/listen/* fetched full album index').toEqual([]);
    expect(listenShardBytes).toBeLessThan(35 * 1024);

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

  test('Desktop player bar widens title column and mobile Discover wraps Shuffle banner without orphan hero slashes', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    await page.goto('/');
    await expect(page.locator('.featured-record')).toBeVisible();

    if (viewport && viewport.width >= 1024) {
      const recordBar = page.locator('.record-bar').first();
      await expect(recordBar).toBeVisible();
      const firstColWidth = await recordBar.evaluate((el) => {
        const cols = getComputedStyle(el).gridTemplateColumns.split(/\s+/);
        return parseFloat(cols[0] || '0');
      });
      expect(firstColWidth, 'Desktop .record-bar first column should exceed old 260px cap').toBeGreaterThanOrEqual(280);
    } else if (viewport && viewport.width <= 760) {
      const roamHeading = page.locator('.roam-card .resume-body strong').first();
      await expect(roamHeading).toBeVisible();
      const roamStyles = await roamHeading.evaluate((el) => {
        const cs = getComputedStyle(el);
        return {
          whiteSpace: cs.whiteSpace,
          lineClamp: cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp'),
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        };
      });
      expect(roamStyles.whiteSpace).toBe('normal');
      expect(roamStyles.lineClamp).not.toBe('2');
      expect(roamStyles.scrollHeight).toBeLessThanOrEqual(roamStyles.clientHeight);

      const heroMeta = page.locator('.featured-intro > p').first();
      await expect(heroMeta).toBeVisible();
      const hasStandaloneSlash = await heroMeta.evaluate((el) => {
        const directSpans = Array.from(el.children).filter((child) => child.tagName === 'SPAN');
        return directSpans.some((span) => !span.classList.contains('daily-opus') && span.textContent?.trim() === '/');
      });
      expect(hasStandaloneSlash, 'Hero metadata must attach / inside .daily-opus tokens').toBe(false);

      const lineEndsWithSlash = await heroMeta.evaluate((el) => {
        const range = document.createRange();
        const rectsByLine = new Map<number, string[]>();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const text = node.textContent || '';
          for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (!ch.trim()) continue;
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const rect = range.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            const y = Math.round(rect.top / 4) * 4;
            const bucket = rectsByLine.get(y) ?? [];
            bucket.push(ch);
            rectsByLine.set(y, bucket);
          }
        }
        return Array.from(rectsByLine.values()).some((chars) => chars[chars.length - 1] === '/');
      });
      expect(lineEndsWithSlash, 'Mobile hero metadata line should never end with an orphan slash').toBe(false);
    }
  });
});
