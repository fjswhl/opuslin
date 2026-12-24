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

  test('Passes automated WCAG 2.2 AA accessibility audit on Discover, Browse, Listening, Picks, Transcribe, and About', async ({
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
      '/transcribe',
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

  test('Stand enforces modified fullscreen shortcut, skip link, main landmark, and h1 across states', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // 1. Error state (/stand without a score id)
    await page.goto('/stand');
    const standLayer = page.locator('.stand-layer');
    await expect(standLayer.locator('main#stand-main.stand-status')).toBeVisible();
    await expect(standLayer.locator('[role="alert"]')).toBeVisible();
    await expect(page.locator('.shell')).toHaveAttribute('inert', '');
    await expect(page.locator('.shell')).toHaveAttribute('aria-hidden', 'true');
    await expect(standLayer.locator('h1')).toHaveCount(1);
    await expect(standLayer.locator('h1')).toBeVisible();
    await expect(standLayer.locator('main#stand-main')).toHaveCount(1);

    // First Tab stop focuses the stand skip link and Enter moves focus to #stand-main
    await page.keyboard.press('Tab');
    const errorSkipLink = standLayer.locator('a.skip-link');
    await expect(errorSkipLink).toBeFocused();
    await expect(errorSkipLink).toHaveAttribute('href', '#stand-main');
    await page.keyboard.press('Enter');
    await expect(standLayer.locator('main#stand-main')).toBeFocused();

    if (!viewport || viewport.width >= 360) {
      await expectNoSeriousA11yViolations(page);
    }

    // 2. Loading state (hold Stand chunk to observe Suspense fallback with h1 and #stand-main)
    let releaseStandChunk!: () => void;
    const standChunkHeld = new Promise<void>((resolve) => {
      releaseStandChunk = resolve;
    });
    await page.route('**/assets/Stand-*.js', async (route) => {
      await standChunkHeld;
      await route.continue();
    });

    const gotoPromise = page.goto('/stand/score/clair_de_lune', { waitUntil: 'domcontentloaded' });
    await expect(standLayer.locator('main#stand-main.stand-status')).toBeVisible();
    await expect(standLayer.locator('[role="progressbar"]')).toBeVisible();
    await expect(standLayer.locator('h1')).toHaveCount(1);
    await expect(standLayer.locator('h1')).toBeVisible();
    releaseStandChunk();
    await page.unroute('**/assets/Stand-*.js');
    await gotoPromise;

    // 3. Loaded state (/stand/score/clair_de_lune)
    const standPage = standLayer.locator('.stand-page');
    await expect(standPage).toBeVisible({ timeout: 30_000 });
    await expect(standLayer.locator('main#stand-main.stand-rack')).toBeVisible();
    await expect(standLayer.locator('main#stand-main')).toHaveCount(1);
    await expect(standLayer.locator('h1')).toHaveCount(1);
    await expect(standLayer.locator('h1')).toBeVisible();
    await expect(page.locator('.shell')).toHaveAttribute('inert', '');
    await expect(page.locator('.shell')).toHaveAttribute('aria-hidden', 'true');

    // First Tab stop focuses the stand skip link and Enter moves focus to #stand-main
    await page.keyboard.press('Tab');
    const loadedSkipLink = standLayer.locator('a.skip-link');
    await expect(loadedSkipLink).toBeFocused();
    await expect(loadedSkipLink).toHaveAttribute('href', '#stand-main');
    await page.keyboard.press('Enter');
    await expect(standLayer.locator('main#stand-main')).toBeFocused();

    // Bare 'f' and 'F' must not toggle fullscreen (WCAG 2.2 SC 2.1.4)
    await expect(standPage).toHaveAttribute('data-quiet', 'false');
    await page.keyboard.press('f');
    await expect(standPage).toHaveAttribute('data-quiet', 'false');
    await page.keyboard.press('Shift+F');
    await expect(standPage).toHaveAttribute('data-quiet', 'false');

    // Alt+Shift+F toggles fullscreen on and off
    await page.keyboard.press('Alt+Shift+KeyF');
    await expect(standPage).toHaveAttribute('data-quiet', 'true');
    await page.keyboard.press('Alt+Shift+KeyF');
    await expect(standPage).toHaveAttribute('data-quiet', 'false');

    if (!viewport || viewport.width >= 360) {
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
