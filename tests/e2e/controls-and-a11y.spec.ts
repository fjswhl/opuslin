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

  test('Maintains visible 2px CSS outline focus indicators on Follow score, outline buttons, and FileUploadButton controls', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');

    async function tabToElementAndReadOutline(target: ReturnType<typeof page.locator>, maxTabs = 40) {
      for (let i = 0; i < maxTabs; i++) {
        await page.keyboard.press('Tab');
        const isTarget = await target.evaluate((el) => document.activeElement === el);
        if (isTarget) {
          return target.evaluate((el) => {
            const s = getComputedStyle(el);
            return {
              tagName: el.tagName,
              outlineStyle: s.outlineStyle,
              outlineWidth: s.outlineWidth,
              outlineOffset: s.outlineOffset,
              outlineColor: s.outlineColor,
            };
          });
        }
      }
      return null;
    }

    // 1. Homepage Follow score outline button (.featured-intro [data-variant='outline'])
    await page.goto('/');
    const followBtn = page.locator('.featured-intro button[data-variant="outline"]').first();
    await expect(followBtn).toBeVisible();
    const followFocus = await tabToElementAndReadOutline(followBtn);
    expect(followFocus).not.toBeNull();
    expect(followFocus?.tagName).toBe('BUTTON');
    expect(followFocus?.outlineStyle).toBe('solid');
    expect(followFocus?.outlineWidth).toBe('2px');
    expect(followFocus?.outlineOffset).toBe('2px');

    // 2. Transcribe page FileUploadButton lands directly on native <button>, never on 1x1px hidden <input>
    await page.goto('/transcribe');
    const transcribeUploadBtn = page.getByRole('button', { name: '选择文件' });
    await expect(transcribeUploadBtn).toBeVisible();
    const transcribeFocus = await tabToElementAndReadOutline(transcribeUploadBtn, 50);
    expect(transcribeFocus).not.toBeNull();
    expect(transcribeFocus?.tagName).toBe('BUTTON');
    expect(transcribeFocus?.outlineStyle).toBe('solid');
    expect(transcribeFocus?.outlineWidth).toBe('2px');
    expect(transcribeFocus?.outlineOffset).toBe('2px');
    const transcribeHiddenInput = page.locator('.tx-dropzone input[type="file"]');
    await expect(transcribeHiddenInput).toHaveAttribute('tabindex', '-1');
    await expect(transcribeHiddenInput).toHaveAttribute('aria-hidden', 'true');

    // 3. Editor ScoreSidebar FileUploadButton (#fileInput)
    await page.goto('/editor');
    const disclosure = page.locator('details.disclosure.edition');
    await expect(disclosure).toBeVisible();
    if (!(await disclosure.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await disclosure.locator('summary').click();
    }
    const importScoreBtn = page.getByRole('button', { name: '导入乐谱' });
    await expect(importScoreBtn).toBeVisible();
    // Focus the preceding summary and Tab into the FileUploadButton so :focus-visible activates via keyboard
    await disclosure.locator('summary').focus();
    const importFocus = await tabToElementAndReadOutline(importScoreBtn, 20);
    expect(importFocus).not.toBeNull();
    expect(importFocus?.tagName).toBe('BUTTON');
    expect(importFocus?.outlineStyle).toBe('solid');
    expect(importFocus?.outlineWidth).toBe('2px');
    expect(importFocus?.outlineOffset).toBe('2px');
    await expect(page.locator('#fileInput')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('#fileInput')).toHaveAttribute('aria-hidden', 'true');

    // 4. Listening page .music-desk / .themes outline buttons
    await page.goto('/listen/clair_de_lune/v1/');
    const deskOutlineBtn = page.locator('.music-desk button[data-variant="outline"], .themes button[data-variant="outline"]').first();
    if (await deskOutlineBtn.isVisible()) {
      const deskFocus = await tabToElementAndReadOutline(deskOutlineBtn, 60);
      expect(deskFocus).not.toBeNull();
      expect(deskFocus?.outlineStyle).toBe('solid');
      expect(deskFocus?.outlineWidth).toBe('2px');
      expect(deskFocus?.outlineOffset).toBe('2px');
    }
  });
});
