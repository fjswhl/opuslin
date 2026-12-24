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

  test('Supports Radix Tabs keyboard switching and accessible piano-roll canvas on /transcribe', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // Every tab trigger must omit prohibited aria-pressed and link to a tabpanel via aria-controls
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await expect(tabs.nth(i)).not.toHaveAttribute('aria-pressed', /.*/);
      await expect(tabs.nth(i)).toHaveAttribute('aria-controls', /.+/);
    }

    // Mode switcher supports ArrowRight / ArrowLeft keyboard navigation
    const uploadTab = page.getByRole('tab', { name: /音频 \/ 录屏文件/ });
    const micTab = page.getByRole('tab', { name: /现场录音 \/ 内录/ });
    await expect(uploadTab).toHaveAttribute('aria-selected', 'true');
    await uploadTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(micTab).toHaveAttribute('aria-selected', 'true');
    await expect(micTab).toBeFocused();
    await expect(page.getByRole('button', { name: /开始麦克风录音/ })).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(uploadTab).toHaveAttribute('aria-selected', 'true');
    await expect(uploadTab).toBeFocused();

    // Live preview switcher supports ArrowRight / Home keyboard navigation
    const sheetTab = page.getByRole('tab', { name: /五线谱/ });
    const rollTab = page.getByRole('tab', { name: /钢琴卷帘/ });
    await expect(sheetTab).toHaveAttribute('aria-selected', 'true');
    await sheetTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(rollTab).toHaveAttribute('aria-selected', 'true');
    await expect(rollTab).toBeFocused();

    // Idle piano-roll canvas falls back to non-focusable role="img"
    const canvas = page.locator('canvas[aria-label="实时扒谱钢琴卷帘预览"]');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('role', 'img');
    await expect(canvas).not.toHaveAttribute('tabindex', /.*/);

    await page.keyboard.press('Home');
    await expect(sheetTab).toHaveAttribute('aria-selected', 'true');
  });

  test('Passes automated WCAG 2.2 AA accessibility audit on Discover, Browse, Picks, Transcribe, and About', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    // Run full axe scan on desktop and 390px mobile to catch responsive accessibility regressions
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');
    // Disable CSS fade-in transitions so axe measures settled ink/surface contrast deterministically
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of ['/', '/browse', '/playlists', '/playlists/classical-essentials', '/picks', '/transcribe', '/about']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
      await expectNoSeriousA11yViolations(page);
    }
  });
});
