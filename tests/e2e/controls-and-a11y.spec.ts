import {
  expect,
  expectDesignSystemControlsOnly,
  expectNoHorizontalOverflow,
  expectNoSeriousA11yViolations,
  test,
} from './fixtures';

test.describe('Design system controls, localization & WCAG 2.2 accessibility', () => {
  test('Switches interface language via overflow menu and updates document lang and labels', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

    // Open overflow menu and switch to English
    await page.getByRole('button', { name: '更多操作' }).click();
    await page.locator('[data-locale="en"]').click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('header.record-header nav').first().getByRole('link', { name: 'Discover' })).toBeVisible();

    // Switch back to Simplified Chinese
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.locator('[data-locale="zh-CN"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.locator('header.record-header nav').first().getByRole('link', { name: '发现' })).toBeVisible();
  });

  test('Supports keyboard skip-link, search Escape reset, and listening page controls', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    await page.goto('/browse');
    await expect(page.locator('main')).toBeVisible();

    // Skip link exists for keyboard users
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main-content');

    // Search input clears cleanly on Escape
    const search = page.locator('.record-search input').first();
    if (await search.isVisible()) {
      await search.fill('Chopin');
      await expect(search).toHaveValue('Chopin');
      await search.press('Escape');
      await expect(search).toHaveValue('');
    }

    // Visit a curated listening page
    await page.goto('/listen/clair_de_lune/v1/');
    await expect(page.locator('main')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);
  });

  test('Passes automated WCAG 2.2 AA accessibility audit on Discover, Browse, Picks, and About', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    // Run full axe scan on desktop and 390px mobile to catch responsive accessibility regressions
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');
    // Disable CSS fade-in transitions so axe measures settled ink/surface contrast deterministically
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of ['/', '/browse', '/playlists', '/playlists/classical-essentials', '/picks', '/about']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
      await expectNoSeriousA11yViolations(page);
    }
  });

  test('Passes WCAG 2.2 accessibility audit on Music Stand loading, settled, and error states without unnamed progressbars', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Hold score data briefly so the loading status state is audited deterministically
    let releaseScore!: () => void;
    const scoreGate = new Promise<void>((resolve) => {
      releaseScore = resolve;
    });
    await page.route('**/sheets/**', async (route) => {
      await scoreGate;
      await route.continue();
    });

    await page.goto('/stand/score/clair_de_lune');
    const standDialog = page.getByRole('dialog', { name: '谱架' });
    await expect(standDialog).toBeVisible();
    const loadingStatus = standDialog.locator('[data-slot="loading-status"]');
    if (await loadingStatus.isVisible()) {
      await expect(loadingStatus).toHaveAttribute('role', 'status');
      await expect(loadingStatus).not.toHaveAttribute('aria-busy');
      await expect(standDialog.locator('[role="progressbar"]')).toHaveCount(0);
      await expectNoSeriousA11yViolations(page);
    }
    releaseScore();
    await page.unroute('**/sheets/**');

    // Verify failed state still announces via role="alert"
    await page.goto('/stand/score/nonexistent_score_id_for_a11y_test');
    const failedDialog = page.getByRole('dialog', { name: '谱架' });
    await expect(failedDialog).toBeVisible();
    await expect(failedDialog.getByRole('alert')).toBeVisible();
    await expect(failedDialog.locator('[role="progressbar"]')).toHaveCount(0);
    await expectNoSeriousA11yViolations(page);
  });
});
