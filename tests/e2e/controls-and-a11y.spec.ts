import AxeBuilder from '@axe-core/playwright';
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

  test('Passes automated WCAG 2.2 AA accessibility audit on Discover, Browse, Listening, Picks, and About', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    // Run full axe scan on desktop and 390px mobile to catch responsive accessibility regressions
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');
    // Disable CSS fade-in transitions so axe measures settled ink/surface contrast deterministically
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of [
      '/',
      '/browse',
      '/browse/scores',
      '/listen/clair_de_lune/v1/',
      '/playlists',
      '/playlists/classical-essentials',
      '/picks',
      '/about',
    ]) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
      await expectNoSeriousA11yViolations(page);
    }

    // Verify listening note uses h2 under h1 with zero heading-order violations
    await page.goto('/listen/clair_de_lune/v1/');
    await expect(page.locator('main h1')).toBeVisible();
    const listeningNoteHeading = page.locator('section.piece-listening-note h2.piece-listening-note-title');
    await expect(listeningNoteHeading).toBeVisible();
    await expect(page.locator('section.piece-listening-note h3')).toHaveCount(0);
    const headingId = await listeningNoteHeading.getAttribute('id');
    expect(headingId).toBeTruthy();
    await expect(page.locator('section.piece-listening-note')).toHaveAttribute('aria-labelledby', headingId!);
    const headingOrderReport = await new AxeBuilder({ page })
      .withRules(['heading-order', 'landmark-unique'])
      .analyze();
    expect(headingOrderReport.violations).toEqual([]);

    // Verify score catalog cards contain zero nested headings or paragraphs inside buttons
    await page.goto('/browse/scores');
    await expect(page.locator('button.score-card').first()).toBeVisible();
    await expect(page.locator('button.score-card h1, button.score-card h2, button.score-card h3, button.score-card p')).toHaveCount(0);
    await expect(page.locator('button.score-card .score-card-title').first()).toBeVisible();

    // Verify header popover nav landmarks have unique localized aria-labels
    await page.getByRole('button', { name: '更多操作' }).click();
    await expect(page.locator('.record-menu nav[aria-label="更多操作"]')).toBeVisible();
    await page.keyboard.press('Escape');
    const toolsTrigger = page.getByRole('button', { name: '工具' });
    if (await toolsTrigger.isVisible()) {
      await toolsTrigger.click();
      await expect(page.locator('.tools-menu nav[aria-label="音乐工具"]')).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });
});
