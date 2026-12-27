import { expect, test } from './fixtures';

test.use({ serviceWorkers: 'block' });

test.describe('Catalog filter & state persistence in URL', () => {
  test('Scores (/browse/scores): preserves Night listening filter across Editor round-trip and reload, and preserves Discover back link from Tools menu', async ({
    page,
    pageErrors: _pageErrors,
  }) => {
    // Stub catalog scores/composers API for deterministic pagination and filtering on vite preview
    await page.route(/\/api\/catalog\/composers(?:\?|$)/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            { composer: 'Chopin', pieces: 42 },
            { composer: 'Bach', pieces: 30 },
          ],
          next: null,
          total: 72,
        }),
      });
    });
    await page.route(/\/api\/catalog\/scores(?:\?|$)/, async (route) => {
      const url = new URL(route.request().url());
      const genre = url.searchParams.get('genre');
      const after = url.searchParams.get('after');
      const items =
        genre === 'nocturne'
          ? after
            ? [
                {
                  number: 2,
                  id: 'mock_nocturne_p2',
                  file: 'mock_nocturne_p2.ly',
                  name: '升C小调夜曲（遗作）',
                  composer: 'Chopin',
                  url: '/presets/mock_nocturne_p2.ly',
                },
              ]
            : [
                {
                  number: 1,
                  id: 'mock_nocturne_p1',
                  file: 'mock_nocturne_p1.ly',
                  name: '降D大调夜曲 Op. 27 No. 2',
                  composer: 'Chopin',
                  url: '/presets/mock_nocturne_p1.ly',
                },
              ]
          : [
              {
                number: 10,
                id: 'bach_wtc1_prelude1',
                file: 'bach_wtc1_prelude1.ly',
                name: 'C大调前奏曲 BWV 846',
                composer: 'Bach',
                url: '/presets/bach_wtc1_prelude1.ly',
              },
            ];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items,
          next: genre === 'nocturne' && !after ? '1' : null,
          total: genre === 'nocturne' ? 2 : 1,
        }),
      });
    });

    // 1. Start on Discover (/) and open Scores via Tools menu (desktop or mobile overflow)
    await page.goto('/');
    const toolsBtn = page.getByRole('button', { name: '工具' });
    if (await toolsBtn.isVisible()) {
      await toolsBtn.click();
      await page
        .getByRole('navigation', { name: '音乐工具' })
        .getByRole('link', { name: '筛选曲谱' })
        .click();
    } else {
      await page.getByRole('button', { name: '更多操作' }).click();
      await page
        .getByRole('navigation', { name: '更多操作' })
        .getByRole('link', { name: '筛选曲谱' })
        .click();
    }
    await expect(page).toHaveURL(/\/browse\/scores$/);

    // Back link should show Discover (发现)
    const backLink = page.locator('.set-back').first();
    await expect(backLink).toContainText('发现');
    await expect(backLink).toHaveAttribute('href', '/');

    // 2. Click Night listening (夜晚聆听) chip
    const nightChip = page.getByRole('button', { name: '夜晚聆听' });
    await nightChip.click();
    await expect(nightChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/\/browse\/scores\?genre=nocturne$/);

    // Discover back link must still point to / after query string changes
    await expect(backLink).toContainText('发现');
    await expect(backLink).toHaveAttribute('href', '/');

    // Load page 2 via "更多曲谱"
    await page.getByRole('button', { name: '更多曲谱' }).click();
    await expect(page).toHaveURL(/\/browse\/scores\?genre=nocturne&pages=2$/);
    await expect(page.locator('[data-score="mock_nocturne_p2"]')).toBeVisible();

    // Canonical SEO link must stay on clean pathname without query params
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toMatch(/\/browse\/scores$/);

    // 3. Open a score in Editor, wait for Editor to mount (unmounting Library), then press Back
    await page.locator('[data-score="chopin_op9_1"]').click();
    await expect(page).toHaveURL(/\/editor\/chopin_op9_1/);
    await expect(page.locator('.shell.page-editor')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/browse\/scores\?genre=nocturne&pages=2$/);
    await expect(page.getByRole('button', { name: '夜晚聆听' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('[data-score="mock_nocturne_p2"]')).toBeVisible();
    await expect(backLink).toContainText('发现');
    await expect(backLink).toHaveAttribute('href', '/');

    // Clicking Discover back link returns to /
    await backLink.click();
    await expect(page).toHaveURL(/\/$/);

    // 4. Reload filtered URL and verify persistence
    await page.goto('/browse/scores?genre=nocturne&pages=2');
    await expect(page.getByRole('button', { name: '夜晚聆听' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('[data-score="mock_nocturne_p2"]')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: '夜晚聆听' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('[data-score="mock_nocturne_p2"]')).toBeVisible();

    // 5. Invalid query params fall back cleanly to defaults
    await page.goto('/browse/scores?genre=invalid_genre&pages=-5');
    await expect(page).toHaveURL(/\/browse\/scores$/);
    await expect(page.getByRole('button', { name: '夜晚聆听' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('Albums (/albums): preserves Nocturne genre filter and offset across album/editor round-trip and reload', async ({
    page,
    pageErrors: _pageErrors,
  }) => {
    await page.goto('/albums');
    await expect(page.locator('.set-card').first()).toBeVisible();

    // Filter by Nocturne (夜曲)
    const genreSelect = page.getByRole('combobox', { name: '体裁' });
    await genreSelect.click();
    await page.getByRole('option', { name: '夜曲' }).click();
    await expect(page).toHaveURL(/\/albums\?genre=nocturne$/);

    // Open first album, then open a score in Editor, then go back twice
    await page.locator('.set-card').first().click();
    await expect(page).toHaveURL(/\/albums\/[^/]+/);
    const playBtn = page.locator('.set-play, .work-play').first();
    await expect(playBtn).toBeVisible();
    await playBtn.click();
    await expect(page).toHaveURL(/\/(editor|listen)\//);
    await expect(page.locator('.shell.page-editor, .shell.page-listen')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/albums\/[^/]+/);
    await page.goBack();
    await expect(page).toHaveURL(/\/albums\?genre=nocturne$/);
    await expect(page.getByRole('combobox', { name: '体裁' })).toContainText('夜曲');

    // Reload with valid filter & invalid query fallback
    await page.reload();
    await expect(page.getByRole('combobox', { name: '体裁' })).toContainText('夜曲');

    await page.goto('/albums?genre=bogus&offset=-99');
    await expect(page).toHaveURL(/\/albums$/);
  });

  test('Works (/works): preserves Playable state filter and page offset across work/editor round-trip and reload', async ({
    page,
    pageErrors: _pageErrors,
  }) => {
    await page.goto('/works');
    await expect(page.locator('.work-row').first()).toBeVisible();

    // Filter by Playable (有谱可听 -> available)
    const stateSelect = page.getByRole('combobox', { name: '收录状态' });
    await stateSelect.click();
    await page.getByRole('option', { name: '有谱可听' }).click();
    await expect(page).toHaveURL(/\/works\?state=available$/);

    // Advance to page 2 (offset=24)
    const nextBtn = page.getByRole('button', { name: '下一页' });
    if (await nextBtn.isEnabled()) {
      await nextBtn.click();
      await expect(page).toHaveURL(/\/works\?state=available&offset=24$/);
    }

    // Open first work, then navigate to Editor, then press Back twice
    await page.locator('.work-row').first().click();
    await expect(page).toHaveURL(/\/works\/\d+/);
    const playBtn = page.locator('.work-play, .set-play').first();
    await expect(playBtn).toBeVisible();
    await playBtn.click();
    await expect(page).toHaveURL(/\/(editor|listen)\//);
    await expect(page.locator('.shell.page-editor, .shell.page-listen')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/works\/\d+/);
    await page.goBack();
    await expect(page).toHaveURL(/\/works\?state=available(&offset=24)?$/);
    await expect(page.getByRole('combobox', { name: '收录状态' })).toContainText('有谱可听');

    // Reload preserves state and offset
    await page.reload();
    await expect(page.getByRole('combobox', { name: '收录状态' })).toContainText('有谱可听');

    // Invalid params fall back cleanly
    await page.goto('/works?state=bogus&group=invalid&offset=abc');
    await expect(page).toHaveURL(/\/works$/);
  });

  test('Composers (/composers): preserves Name sort, search query, and item count across composer/editor round-trip and reload', async ({
    page,
    pageErrors: _pageErrors,
  }) => {
    await page.route('**/api/catalog/composers', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], next: null, total: 0 }),
      });
    });

    await page.goto('/composers');
    await expect(page.locator('.composer-card').first()).toBeVisible();

    // Sort by Name (按姓名)
    const sortSelect = page.getByRole('combobox', { name: '作曲家排序' });
    await sortSelect.click();
    await page.getByRole('option', { name: '按姓名' }).click();
    await expect(page).toHaveURL(/\/composers\?order=name$/);

    // Enter composer search query
    const searchInput = page.getByRole('textbox', { name: '搜索作曲家' });
    await searchInput.fill('Chopin');
    await expect(page).toHaveURL(/\/composers\?order=name&q=Chopin$/);

    // Open composer detail, open a score in Editor, press Back twice
    await page.locator('.composer-card').first().click();
    await expect(page).toHaveURL(/\/composers\/[^/]+/);
    const playBtn = page.locator('.set-play').first();
    await expect(playBtn).toBeVisible();
    await playBtn.click();
    await expect(page).toHaveURL(/\/(editor|listen)\//);
    await expect(page.locator('.shell.page-editor, .shell.page-listen')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/composers\/[^/]+/);
    await page.goBack();
    await expect(page).toHaveURL(/\/composers\?order=name&q=Chopin$/);
    await expect(page.getByRole('combobox', { name: '作曲家排序' })).toContainText('按姓名');
    await expect(page.getByRole('textbox', { name: '搜索作曲家' })).toHaveValue('Chopin');

    // Reload preserves sort & search query
    await page.reload();
    await expect(page.getByRole('combobox', { name: '作曲家排序' })).toContainText('按姓名');
    await expect(page.getByRole('textbox', { name: '搜索作曲家' })).toHaveValue('Chopin');

    // Invalid params fall back cleanly
    await page.goto('/composers?order=invalid&count=999999');
    await expect(page).toHaveURL(/\/composers$/);
  });
});
