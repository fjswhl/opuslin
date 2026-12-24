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

  test('Toggles TranscribePanel checkboxes via visible labels and passes axe-core in upload and mic modes', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();

    const autoOpen = page.getByRole('checkbox', { name: '完成后自动进入演奏室' });
    await expect(autoOpen).toBeVisible();
    const initialAuto = await autoOpen.getAttribute('aria-checked');
    await page.locator('label[for="transcribeAutoOpenStudio"]').click();
    await expect(autoOpen).toHaveAttribute('aria-checked', initialAuto === 'true' ? 'false' : 'true');

    const uploadLabelAudit = await new AxeBuilder({ page })
      .withRules(['button-name', 'label', 'aria-toggle-field-name', 'aria-input-field-name'])
      .analyze();
    expect(uploadLabelAudit.violations).toEqual([]);

    // Switch to microphone mode so the metronome checkbox is also audited
    await page.getByRole('tab', { name: /现场录音/ }).click();
    const metronome = page.getByRole('checkbox', { name: '录音节拍器' });
    await expect(metronome).toBeVisible();
    const initialMetro = await metronome.getAttribute('aria-checked');
    await page.locator('label[for="transcribeMetronome"]').click();
    await expect(metronome).toHaveAttribute('aria-checked', initialMetro === 'true' ? 'false' : 'true');

    const micLabelAudit = await new AxeBuilder({ page })
      .withRules(['button-name', 'label', 'aria-toggle-field-name', 'aria-input-field-name'])
      .analyze();
    expect(micLabelAudit.violations).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });
});
