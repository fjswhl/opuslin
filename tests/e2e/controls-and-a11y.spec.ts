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

  test('Guards Spacebar on interactive controls on / and /identify and persists global disable toggle', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;

    // 1. Verify interactive HTML elements and ARIA widget roles are not hijacked on / and /identify
    for (const route of ['/', '/identify']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();

      const results = await page.evaluate(() => {
        const host = document.createElement('div');
        host.id = 'space-guard-probe';
        host.innerHTML = `
          <select id="probe-select"><option value="1">One</option></select>
          <details><summary id="probe-summary">More</summary></details>
          <div id="probe-ce" contenteditable="true">Editable</div>
          <div id="probe-role-button" role="button" tabindex="0">Btn</div>
          <div id="probe-role-checkbox" role="checkbox" aria-checked="false" tabindex="0">Chk</div>
          <div id="probe-role-switch" role="switch" aria-checked="false" tabindex="0">Sw</div>
          <div id="probe-role-slider" role="slider" aria-valuenow="50" tabindex="0">Sl</div>
          <div id="probe-role-tab" role="tab" aria-selected="false" tabindex="0">Tab</div>
          <div id="probe-role-menuitem" role="menuitem" tabindex="0">Item</div>
          <div id="probe-role-listbox" role="listbox" tabindex="0"><div id="probe-role-option" role="option" tabindex="0">Opt</div></div>
        `;
        document.body.appendChild(host);

        const ids = [
          'probe-select',
          'probe-summary',
          'probe-ce',
          'probe-role-button',
          'probe-role-checkbox',
          'probe-role-switch',
          'probe-role-slider',
          'probe-role-tab',
          'probe-role-menuitem',
          'probe-role-listbox',
          'probe-role-option',
        ];
        const prevented: string[] = [];
        for (const id of ids) {
          const el = document.getElementById(id)!;
          el.focus();
          const ev = new KeyboardEvent('keydown', {
            code: 'Space',
            key: ' ',
            bubbles: true,
            cancelable: true,
          });
          el.dispatchEvent(ev);
          if (ev.defaultPrevented) prevented.push(id);
        }
        host.remove();
        return prevented;
      });

      expect(results, `Space should not be prevented on interactive targets at ${route}`).toEqual([]);
    }

    // 2. Verify global header menu toggle disables Spacebar shortcut immediately and persists across reload
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();

    await page.getByRole('button', { name: '更多操作' }).click();
    const toggle = page.locator('[data-shortcut-toggle="single-key"]');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    // Turn off single-key shortcuts
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');

    // Bare Space on document.body is no longer prevented when disabled
    const preventedWhenOff = await page.evaluate(() => {
      const ev = new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(preventedWhenOff).toBe(false);

    // Reload and verify preference persists on both / and /identify
    await page.reload();
    await expect(page.locator('main')).toBeVisible();
    await page.getByRole('button', { name: '更多操作' }).click();
    await expect(page.locator('[data-shortcut-toggle="single-key"]')).toHaveAttribute('aria-pressed', 'false');

    await page.goto('/identify');
    await expect(page.locator('main')).toBeVisible();
    const preventedOnIdentifyWhenOff = await page.evaluate(() => {
      const ev = new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(preventedOnIdentifyWhenOff).toBe(false);
  });
});
