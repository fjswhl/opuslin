import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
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
    await expect(
      page.locator('header.record-header nav').first().getByRole('link', { name: 'Discover' }),
    ).toBeVisible();

    // Switch back to Simplified Chinese
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.locator('[data-locale="zh-CN"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(
      page.locator('header.record-header nav').first().getByRole('link', { name: '发现' }),
    ).toBeVisible();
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
    const listeningNoteHeading = page.locator(
      'section.piece-listening-note h2.piece-listening-note-title',
    );
    await expect(listeningNoteHeading).toBeVisible();
    await expect(page.locator('section.piece-listening-note h3')).toHaveCount(0);
    const headingId = await listeningNoteHeading.getAttribute('id');
    expect(headingId).toBeTruthy();
    await expect(page.locator('section.piece-listening-note')).toHaveAttribute(
      'aria-labelledby',
      headingId!,
    );
    const headingOrderReport = await new AxeBuilder({ page })
      .withRules(['heading-order', 'landmark-unique'])
      .analyze();
    expect(headingOrderReport.violations).toEqual([]);

    // Verify score catalog cards contain zero nested headings or paragraphs inside buttons
    await page.goto('/browse/scores');
    await expect(page.locator('button.score-card').first()).toBeVisible();
    await expect(
      page.locator(
        'button.score-card h1, button.score-card h2, button.score-card h3, button.score-card p',
      ),
    ).toHaveCount(0);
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
    await expect(standLayer.locator('[role="status"][data-slot="loading-status"]')).toBeVisible();
    await expect(standLayer.locator('[role="progressbar"]')).toHaveCount(0);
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

  test('Tracks --player-h on :root and html scroll-padding-bottom across breakpoints and non-player routes', async ({
    page,
    pageErrors,
    viewport,
  }, testInfo) => {
    void pageErrors;
    test.skip(
      testInfo.project.name !== 'desktop',
      'Breakpoint matrix is covered under the desktop project',
    );
    void viewport;

    const breakpoints = [
      {
        label: 'default desktop',
        width: 1440,
        height: 900,
        expectedPlayerH: '88px',
        expectedPadding: '104px',
      },
      {
        label: 'compact desktop',
        width: 1280,
        height: 800,
        expectedPlayerH: '78px',
        expectedPadding: '94px',
      },
      {
        label: 'tablet',
        width: 1024,
        height: 768,
        expectedPlayerH: '88px',
        expectedPadding: '104px',
      },
      {
        label: 'mobile portrait',
        width: 390,
        height: 844,
        expectedPlayerH: '94px',
        expectedPadding: '110px',
      },
      {
        label: 'short landscape',
        width: 667,
        height: 375,
        expectedPlayerH: '52px',
        expectedPadding: '68px',
      },
    ];

    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();

    for (const bp of breakpoints) {
      await page.setViewportSize({ width: bp.width, height: bp.height });
      const metrics = await page.evaluate(() => {
        const rootStyle = getComputedStyle(document.documentElement);
        const shell = document.querySelector('.shell');
        const shellPlayerH = shell
          ? getComputedStyle(shell).getPropertyValue('--player-h').trim()
          : '';
        return {
          rootPlayerH: rootStyle.getPropertyValue('--player-h').trim(),
          shellPlayerH,
          scrollPaddingBottom: rootStyle.scrollPaddingBottom,
          scrollPaddingTop: rootStyle.scrollPaddingTop,
        };
      });
      expect(metrics.rootPlayerH, `${bp.label} :root --player-h`).toBe(bp.expectedPlayerH);
      expect(metrics.shellPlayerH, `${bp.label} .shell --player-h`).toBe(bp.expectedPlayerH);
      expect(metrics.scrollPaddingBottom, `${bp.label} html scroll-padding-bottom`).toBe(
        bp.expectedPadding,
      );
      expect(metrics.scrollPaddingTop, `${bp.label} html scroll-padding-top`).toBe('12px');
    }

    // Routes without a bottom player bar reset html scroll-padding-bottom to 12px
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('.shell')).not.toHaveClass(/has-player/);
    const transcribePadding = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollPaddingBottom,
    );
    expect(transcribePadding).toBe('12px');
  });

  const focusSweepRoutes = [
    '/',
    '/playlists',
    '/playlists/classical-essentials',
    '/browse',
    '/editor',
  ];
  const desktopSweepViewports = [
    { name: '1280x800', width: 1280, height: 800, expectedPadding: '94px' },
    { name: '1440x900', width: 1440, height: 900, expectedPadding: '104px' },
    { name: '1024x768', width: 1024, height: 768, expectedPadding: '104px' },
  ];

  async function assertZeroOccludedTabTargets(
    page: Page,
    routes: string[],
    expectedPadding: string,
  ) {
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);

      const scrollPaddingBottom = await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollPaddingBottom,
      );
      expect(scrollPaddingBottom, `${route} html scroll-padding-bottom`).toBe(expectedPadding);

      await page.evaluate(() => {
        window.scrollTo(0, 0);
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      });

      const occluded: Array<{
        route: string;
        step: number;
        tag: string;
        text: string;
        top: number;
        bottom: number;
        barTop: number;
      }> = [];
      let seenMain = false;
      let firstMainSelector: string | null = null;

      for (let step = 0; step < 180; step++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body || el === document.documentElement) {
            return { kind: 'document' as const };
          }
          if (el.closest('.record-bar, .player')) {
            return { kind: 'player' as const };
          }
          const bar = document.querySelector<HTMLElement>('.record-bar, .player');
          const rect = el.getBoundingClientRect();
          const barRect = bar ? bar.getBoundingClientRect() : null;
          const inMain = Boolean(el.closest('main, footer'));
          const key = `${el.tagName}:${el.getAttribute('href') || ''}:${el.getAttribute('aria-label') || ''}:${(el.textContent || '').trim().slice(0, 40)}`;
          return {
            kind: 'control' as const,
            inMain,
            key,
            tag: el.tagName.toLowerCase(),
            text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 60),
            width: rect.width,
            height: rect.height,
            top: rect.top,
            bottom: rect.bottom,
            barTop: barRect && barRect.height > 0 ? barRect.top : null,
          };
        });

        if (info.kind === 'document') {
          if (seenMain) break;
          continue;
        }
        if (info.kind === 'player') {
          if (seenMain) break;
          continue;
        }
        if (info.inMain) {
          if (!seenMain) {
            seenMain = true;
            firstMainSelector = info.key;
          } else if (info.key === firstMainSelector && step > 5) {
            break;
          }
        }
        if (
          info.barTop !== null &&
          info.width > 0 &&
          info.height > 0 &&
          info.top >= info.barTop - 1
        ) {
          occluded.push({
            route,
            step,
            tag: info.tag,
            text: info.text,
            top: Math.round(info.top),
            bottom: Math.round(info.bottom),
            barTop: Math.round(info.barTop),
          });
        }
      }

      expect(occluded, `Occluded focus targets on ${route}: ${JSON.stringify(occluded)}`).toEqual(
        [],
      );
    }
  }

  for (const vp of desktopSweepViewports) {
    test(`Keeps keyboard focus visible above fixed player bar at ${vp.name}`, async ({
      page,
      pageErrors,
    }, testInfo) => {
      void pageErrors;
      test.skip(
        testInfo.project.name !== 'desktop',
        'Desktop/tablet viewports run under desktop project',
      );
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await assertZeroOccludedTabTargets(page, focusSweepRoutes, vp.expectedPadding);
    });
  }

  test('Keeps keyboard focus visible above fixed player bar on 390x844 mobile', async ({
    page,
    pageErrors,
  }, testInfo) => {
    void pageErrors;
    test.skip(
      testInfo.project.name !== 'mobile-390',
      'Mobile 390x844 viewport runs under mobile-390 project',
    );
    await assertZeroOccludedTabTargets(page, focusSweepRoutes, '110px');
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
    await expect(autoOpen).toHaveAttribute(
      'aria-checked',
      initialAuto === 'true' ? 'false' : 'true',
    );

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
    await expect(metronome).toHaveAttribute(
      'aria-checked',
      initialMetro === 'true' ? 'false' : 'true',
    );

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

    async function tabToElementAndReadOutline(
      target: ReturnType<typeof page.locator>,
      maxTabs = 40,
    ) {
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
    const deskOutlineBtn = page
      .locator('.music-desk button[data-variant="outline"], .themes button[data-variant="outline"]')
      .first();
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

      expect(results, `Space should not be prevented on interactive targets at ${route}`).toEqual(
        [],
      );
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
    await expect(page.locator('[data-shortcut-toggle="single-key"]')).toHaveAttribute(
      'aria-pressed',
      'false',
    );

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

  test('Restores tokenized focus rings and WCAG 2.2 target sizes on Input, Textarea, SelectOption, Checkbox, and Slider', async ({
    page,
    pageErrors,
    isMobile,
  }) => {
    void pageErrors;
    const minTarget = isMobile ? 44 : 24;

    async function tabToElementAndReadOutline(
      target: ReturnType<typeof page.locator>,
      maxTabs = 40,
    ) {
      for (let i = 0; i < maxTabs; i++) {
        await page.keyboard.press('Tab');
        const isTarget = await target.evaluate((el) => document.activeElement === el);
        if (isTarget) {
          return target.evaluate((el) => {
            const s = getComputedStyle(el);
            return {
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

    // 1. Transcribe page: shared focus tokens, SelectOption inset focus ring, Input focus ring, Checkbox hit areas
    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Shared focus outline tokens on :root
    const focusTokens = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return {
        width: root.getPropertyValue('--focus-outline-width').trim(),
        offset: root.getPropertyValue('--focus-outline-offset').trim(),
        inset: root.getPropertyValue('--focus-outline-offset-inset').trim(),
      };
    });
    expect(focusTokens).toEqual({ width: '2px', offset: '2px', inset: '-2px' });

    // SelectOption highlighted inset focus ring
    const arrangementTrigger = page.locator('#transcribeTrackMode');
    await expect(arrangementTrigger).toBeVisible();
    await arrangementTrigger.focus();
    await page.keyboard.press('Enter');
    const listbox = page.getByRole('listbox');
    await expect(listbox).toBeVisible();
    await page.keyboard.press('ArrowDown');
    const highlightedOption = page.locator('.choice-option[data-highlighted]').first();
    await expect(highlightedOption).toBeVisible();
    await expect(highlightedOption).toHaveCSS('outline-style', 'solid');
    await expect(highlightedOption).toHaveCSS('outline-width', '2px');
    await expect(highlightedOption).toHaveCSS('outline-offset', '-2px');
    await expect(highlightedOption).toHaveCSS('outline-color', 'rgb(33, 31, 28)');

    // Forced-colors mode preserves inset 2px outline on highlighted select option
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(highlightedOption).toHaveCSS('outline-style', 'solid');
    await expect(highlightedOption).toHaveCSS('outline-width', '2px');
    await expect(highlightedOption).toHaveCSS('outline-offset', '-2px');
    await page.emulateMedia({ forcedColors: 'none' });
    await page.keyboard.press('Escape');

    // Input focus-visible ring on #transcribeBpm
    const bpmInput = page.locator('#transcribeBpm');
    await expect(bpmInput).toBeVisible();
    await arrangementTrigger.focus();
    const bpmFocus = await tabToElementAndReadOutline(bpmInput, 10);
    expect(bpmFocus).not.toBeNull();
    expect(bpmFocus?.outlineStyle).toBe('solid');
    expect(bpmFocus?.outlineWidth).toBe('2px');
    expect(bpmFocus?.outlineOffset).toBe('2px');
    expect(bpmFocus?.outlineColor).toBe('rgb(33, 31, 28)');

    // Standalone Checkbox hit targets (#transcribeAutoOpenStudio and #transcribeMetronome)
    const micTab = page.getByRole('tab', { name: /现场录音 \/ 内录/ });
    await micTab.click();
    const metronomeBox = page.locator('#transcribeMetronome');
    const autoOpenBox = page.locator('#transcribeAutoOpenStudio');
    await expect(metronomeBox).toBeVisible();
    await expect(autoOpenBox).toBeVisible();

    const metronomeRect = await metronomeBox.boundingBox();
    const autoOpenRect = await autoOpenBox.boundingBox();
    expect(metronomeRect).not.toBeNull();
    expect(autoOpenRect).not.toBeNull();
    expect(Math.round(metronomeRect!.width)).toBeGreaterThanOrEqual(minTarget);
    expect(Math.round(metronomeRect!.height)).toBeGreaterThanOrEqual(minTarget);
    expect(Math.round(autoOpenRect!.width)).toBeGreaterThanOrEqual(minTarget);
    expect(Math.round(autoOpenRect!.height)).toBeGreaterThanOrEqual(minTarget);
    // Visual inner box remains 18x18 px and adjacent checkboxes do not overlap
    const visualBoxRect = await autoOpenBox.locator('.choice-checkbox-box').boundingBox();
    expect(Math.round(visualBoxRect!.width)).toBe(18);
    expect(Math.round(visualBoxRect!.height)).toBe(18);
    expect(metronomeRect!.y + metronomeRect!.height).toBeLessThanOrEqual(autoOpenRect!.y);

    // Keyboard Tab onto Checkbox renders a visible 2px focus ring
    await metronomeBox.focus();
    const checkboxFocus = await tabToElementAndReadOutline(autoOpenBox, 5);
    expect(checkboxFocus).not.toBeNull();
    expect(checkboxFocus?.outlineStyle).toBe('solid');
    expect(checkboxFocus?.outlineWidth).toBe('2px');

    // 2. Editor page: SoundPopover non-player Slider height + 2px focus-visible ring
    await page.goto('/editor');
    const soundTrigger = page.locator('button.sound-trigger');
    await expect(soundTrigger).toBeVisible({ timeout: 15_000 });
    await expectNoHorizontalOverflow(page);

    await soundTrigger.click();
    const reverbSlider = page
      .locator('.sound-slider-grid input[type="range"][data-slot="slider"]')
      .first();
    await expect(reverbSlider).toBeVisible();
    const sliderRect = await reverbSlider.boundingBox();
    expect(sliderRect).not.toBeNull();
    expect(Math.round(sliderRect!.height)).toBeGreaterThanOrEqual(minTarget);

    await reverbSlider.focus();
    await page.keyboard.press('Shift+Tab');
    const sliderFocus = await tabToElementAndReadOutline(reverbSlider, 5);
    expect(sliderFocus).not.toBeNull();
    expect(sliderFocus?.outlineStyle).toBe('solid');
    expect(sliderFocus?.outlineWidth).toBe('2px');
    expect(sliderFocus?.outlineOffset).toBe('2px');
    await page.keyboard.press('Escape');

    // 3. Listening page: verify timeline slider override remains intact
    await page.goto('/listen/clair_de_lune/v1/');
    await expect(page.locator('main')).toBeVisible();
    const timelineSlider = page
      .locator('.sample-progress [data-slot="slider"], .player-timeline [data-slot="slider"]')
      .first();
    if (await timelineSlider.isVisible()) {
      const timelineRect = await timelineSlider.boundingBox();
      expect(timelineRect).not.toBeNull();
      expect(Math.round(timelineRect!.height)).toBe(isMobile ? 32 : 38);
    }

    // 4. Browse page: header .record-search shows tokenized pill outline when search input is focused,
    // without drawing a double outline when inner action buttons receive focus
    await page.goto('/browse');
    await expect(page.locator('main')).toBeVisible();
    const searchForm = page.locator('header.record-header form.record-search');
    const searchInput = searchForm.locator('input');
    if (await searchInput.isVisible()) {
      await searchInput.focus();
      await page.keyboard.press('Shift+Tab');
      const focusedSearch = await tabToElementAndReadOutline(searchInput, 5);
      expect(focusedSearch).not.toBeNull();
      await expect(searchForm).toHaveCSS('outline-style', 'solid');
      await expect(searchForm).toHaveCSS('outline-width', '2px');
      await expect(searchForm).toHaveCSS('outline-offset', '2px');
      await expect(searchForm).toHaveCSS('outline-color', 'rgb(33, 31, 28)');

      // Tabbing to the inner identify button moves focus off the input so the form itself drops its outline
      await page.keyboard.press('Tab');
      const identifyLink = searchForm.locator('a.search-identify');
      if (await identifyLink.isVisible()) {
        await expect(identifyLink).toBeFocused();
        await expect(searchForm).toHaveCSS('outline-style', 'none');
      }
    }
  });

  test('Preserves accessible names on album, work, and studio controls across mobile and desktop viewports', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // 1. Album page: verify .set-play buttons have accessible names and zero axe button-name/link-name violations
    await page.goto('/albums/chopin-nocturnes');
    await expect(page.locator('main')).toBeVisible();
    const albumPlayButtons = page.locator('.set-play');
    await expect(albumPlayButtons.first()).toBeVisible();
    const albumPlayCount = await albumPlayButtons.count();
    expect(albumPlayCount).toBeGreaterThan(0);
    for (let i = 0; i < Math.min(albumPlayCount, 5); i++) {
      await expect(albumPlayButtons.nth(i)).toHaveAttribute('aria-label', /.+/);
    }
    const albumAudit = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name'])
      .analyze();
    expect(albumAudit.violations).toEqual([]);

    // 2. Work page: verify .work-actions .work-play buttons have accessible names and zero axe button-name/link-name violations
    await page.goto('/works/533917');
    await expect(page.locator('main')).toBeVisible();
    const workPlayButtons = page.locator('.work-actions .work-play');
    await expect(workPlayButtons.first()).toBeVisible();
    await expect(workPlayButtons.first()).toHaveAttribute('aria-label', /.+/);
    const workAudit = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name'])
      .analyze();
    expect(workAudit.violations).toEqual([]);

    // 3. Studio page: verify zero axe button-name/link-name violations
    await page.goto('/studio');
    await expect(page.locator('main')).toBeVisible();
    const studioAudit = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name'])
      .analyze();
    expect(studioAudit.violations).toEqual([]);
  });

  test('Makes overflowing .tx-sheet-viewport on /transcribe a keyboard-focusable named region with visible focus ring', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    test.skip(Boolean(viewport && viewport.width < 360), 'Covered on desktop and 390px viewports');
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();

    const sheetViewport = page.getByRole('region', { name: '实时扒谱五线谱预览' });
    await expect(sheetViewport).toBeVisible();
    await expect(sheetViewport).toHaveClass(/tx-sheet-viewport/);
    await expect(sheetViewport).toHaveAttribute('tabindex', '0');

    // Render overflowing multi-page score images inside .tx-sheet-viewport (matching LiveSvgPage structure)
    await sheetViewport.evaluate((el) => {
      el.removeAttribute('data-empty');
      const svg = encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="460" viewBox="0 0 800 460">' +
          '<rect width="800" height="460" fill="#ffffff"/>' +
          '<g stroke="#211f1c" stroke-width="1.5">' +
          '<line x1="40" y1="80" x2="760" y2="80"/><line x1="40" y1="92" x2="760" y2="92"/>' +
          '<line x1="40" y1="104" x2="760" y2="104"/><line x1="40" y1="116" x2="760" y2="116"/>' +
          '<line x1="40" y1="128" x2="760" y2="128"/>' +
          '</g></svg>',
      );
      const src = `data:image/svg+xml;charset=utf-8,${svg}`;
      el.innerHTML = `<div class="flex flex-col gap-4">${[1, 2, 3]
        .map(
          (n) =>
            `<div class="overflow-hidden rounded bg-white"><img src="${src}" alt="乐谱预览第 ${n} 页" style="display:block;width:100%;height:460px" /></div>`,
        )
        .join('')}</div>`;
    });

    // Confirm the viewport genuinely overflows vertically
    const overflowMetrics = await sheetViewport.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    expect(overflowMetrics.scrollHeight).toBeGreaterThan(overflowMetrics.clientHeight);

    // Tab from the sheet tab trigger to .tx-sheet-viewport and verify :focus-visible outline
    const sheetTab = page.getByRole('tab', { name: /五线谱/ });
    await sheetTab.focus();
    let focusedOutline: {
      matchesFocusVisible: boolean;
      outlineStyle: string;
      outlineWidth: string;
      outlineOffset: string;
    } | null = null;
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const isTarget = await sheetViewport.evaluate((el) => document.activeElement === el);
      if (isTarget) {
        focusedOutline = await sheetViewport.evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            matchesFocusVisible: el.matches(':focus-visible'),
            outlineStyle: s.outlineStyle,
            outlineWidth: s.outlineWidth,
            outlineOffset: s.outlineOffset,
          };
        });
        break;
      }
    }
    expect(focusedOutline).not.toBeNull();
    expect(focusedOutline?.matchesFocusVisible).toBe(true);
    expect(focusedOutline?.outlineStyle).toBe('solid');
    expect(focusedOutline?.outlineWidth).toBe('2px');
    expect(focusedOutline?.outlineOffset).toBe('2px');

    // Keyboard scrolling works on the focused scrollable region
    const initialScrollTop = await sheetViewport.evaluate((el) => el.scrollTop);
    await page.keyboard.press('PageDown');
    await expect
      .poll(() => sheetViewport.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(initialScrollTop);

    // Zero scrollable-region-focusable and aria-prohibited-attr violations on overflowing preview
    const a11yAudit = await new AxeBuilder({ page })
      .withRules(['scrollable-region-focusable', 'aria-prohibited-attr'])
      .analyze();
    expect(a11yAudit.violations).toEqual([]);
    await expectNoSeriousA11yViolations(page);
  });

  test('Manages fullscreen enter and exit focus in StudioPanel on /studio', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    const shareId = '00000000000000000000000000000001';
    // Minimal valid Format 0 MIDI file (1 track, 480 PPQ, middle-C quarter note)
    const midiBytes = Buffer.from([
      0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0, 0x4d,
      0x54, 0x72, 0x6b, 0x00, 0x00, 0x00, 0x0d, 0x00, 0x90, 0x3c, 0x50, 0x83, 0x60, 0x80, 0x3c,
      0x00, 0x00, 0xff, 0x2f, 0x00,
    ]);

    await page.route(`**/p/${shareId}/performance`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'audio/midi',
        headers: {
          'X-Pianora-Title': encodeURIComponent('Studio Focus Study'),
          'X-Pianora-Take': encodeURIComponent('Take 1'),
        },
        body: midiBytes,
      });
    });
    await page.route(`**/p/${shareId}/notation`, async (route) => {
      await route.fulfill({ status: 404, body: '' });
    });

    await page.goto(`/studio/${shareId}`);
    await expect(page.locator('main')).toBeVisible();

    const reader = page.locator('.desk-reader.studio-reader');
    const enterTrigger = page.locator('.studio-stage-actions .desk-expand');
    const exitTrigger = reader.locator('.desk-header .desk-tools button[aria-label="退出全屏"]');

    await expect(enterTrigger).toBeVisible({ timeout: 20_000 });
    await expect(reader).toHaveAttribute('data-expanded', 'false');

    // 1. Enter fullscreen via keyboard -> focus moves to the in-reader Exit full screen button
    await enterTrigger.focus();
    await page.keyboard.press('Enter');
    await expect(reader).toHaveAttribute('data-expanded', 'true');
    await expect(exitTrigger).toBeVisible();
    await expect(exitTrigger).toBeFocused();

    // 2. Activate in-reader Exit full screen button -> focus returns to external trigger
    await page.keyboard.press('Enter');
    await expect(reader).toHaveAttribute('data-expanded', 'false');
    await expect(enterTrigger).toBeFocused();

    // 3. Re-enter fullscreen and press Escape -> focus moves to exit button, then returns to external trigger
    await enterTrigger.click();
    await expect(reader).toHaveAttribute('data-expanded', 'true');
    await expect(exitTrigger).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(reader).toHaveAttribute('data-expanded', 'false');
    await expect(enterTrigger).toBeFocused();
  });

  test('StandFollowSettings traps focus with Radix Dialog and Stand restores focus on close from album and direct routes', async ({
    page,
    pageErrors,
    isMobile,
  }) => {
    void pageErrors;
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // 1. Direct /stand/score/clair_de_lune route: test StandFollowSettings dialog & Escape close -> #main-content
    await page.goto('/stand/score/clair_de_lune');
    const standLayer = page.locator('.stand-layer');
    await expect(standLayer.locator('.stand-page')).toBeVisible({ timeout: 30_000 });

    if (!isMobile) {
      const gear = standLayer.locator('.stand-follow-gear');
      await expect(gear).toBeVisible();
      await gear.focus();
      await page.keyboard.press('Enter');

      const sheet = page.locator('.stand-follow-sheet[role="dialog"]');
      await expect(sheet).toBeVisible();
      await expect(sheet).toHaveAttribute('aria-modal', 'true');
      const labelledBy = await sheet.getAttribute('aria-labelledby');
      expect(labelledBy).toBeTruthy();
      await expect(page.locator(`#${labelledBy}`)).toHaveText('翻谱设置');

      // Pressing Tab and Shift+Tab keeps focus strictly inside the dialog
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate(() => {
          const dialog = document.querySelector('.stand-follow-sheet[role="dialog"]');
          return Boolean(
            dialog && document.activeElement && dialog.contains(document.activeElement),
          );
        });
        expect(inside).toBe(true);
      }
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Shift+Tab');
        const inside = await page.evaluate(() => {
          const dialog = document.querySelector('.stand-follow-sheet[role="dialog"]');
          return Boolean(
            dialog && document.activeElement && dialog.contains(document.activeElement),
          );
        });
        expect(inside).toBe(true);
      }

      // Open Select listbox inside StandFollowSettings; Escape closes listbox first, then dialog
      const sourceTrigger = sheet.locator('#stand-follow-source');
      if (await sourceTrigger.isVisible()) {
        await sourceTrigger.click();
        const listbox = page.locator('[role="listbox"]');
        await expect(listbox).toBeVisible();

        // Ensure .choice-menu stacks above .stand-follow-sheet, which stacks above .stand-layer
        const zLayers = await page.evaluate(() => {
          const standZ = Number(getComputedStyle(document.querySelector('.stand-layer')!).zIndex);
          const sheetZ = Number(
            getComputedStyle(document.querySelector('.stand-follow-sheet')!).zIndex,
          );
          const menuZ = Number(getComputedStyle(document.querySelector('.choice-menu')!).zIndex);
          return { standZ, sheetZ, menuZ };
        });
        expect(zLayers.sheetZ).toBeGreaterThan(zLayers.standZ);
        expect(zLayers.menuZ).toBeGreaterThan(zLayers.sheetZ);

        await page.keyboard.press('Escape');
        await expect(listbox).toHaveCount(0);
        await expect(sheet).toBeVisible();
      }

      // Second Escape closes StandFollowSettings and restores focus to .stand-follow-gear
      await page.keyboard.press('Escape');
      await expect(sheet).toHaveCount(0);
      await expect(gear).toBeFocused();
    }

    // Closing direct /stand/score/clair_de_lune moves focus to #main-content instead of document.body
    await page.keyboard.press('Escape');
    await expect(standLayer).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('#main-content')).toBeFocused();

    // 2. Opening Stand from an album page and closing restores focus to the exact activating StandLink
    await page.goto('/albums/debussy-suite-bergamasque');
    const standLink = page.locator('a[href="/stand/score/clair_de_lune"]').first();
    await expect(standLink).toBeVisible({ timeout: 20_000 });

    // Tag the exact DOM node to verify it is never unmounted while Stand is open
    await standLink.evaluate((el) => {
      (window as unknown as { __standOpener?: Element }).__standOpener = el;
    });
    await standLink.focus();
    await page.keyboard.press('Enter');

    await expect(standLayer.locator('.stand-page')).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press('Escape');
    await expect(standLayer).toHaveCount(0);
    await expect(page).toHaveURL(/\/albums\/debussy-suite-bergamasque$/);
    await expect(standLink).toBeFocused();

    const sameConnectedNode = await page.evaluate(() => {
      const opener = (window as unknown as { __standOpener?: Element }).__standOpener;
      return Boolean(opener && opener.isConnected && document.activeElement === opener);
    });
    expect(sameConnectedNode).toBe(true);

    // Also verify closing via the exit button restores focus to the exact same StandLink
    await standLink.click();
    await expect(standLayer.locator('.stand-page')).toBeVisible({ timeout: 30_000 });
    await standLayer.locator('header button[aria-label="退出谱架"]').click();
    await expect(standLayer).toHaveCount(0);
    await expect(standLink).toBeFocused();
  });

  test('Supports keyboard focus, orbit/zoom shortcuts, and single-pointer camera controls in GrandPianoStage on /editor', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/editor');
    await expect(page.locator('main')).toBeVisible();

    const grandTab = page
      .getByRole('group', { name: '视图切换' })
      .getByRole('button', { name: '钢琴' });
    await expect(grandTab).toBeVisible({ timeout: 20_000 });
    await grandTab.click();

    const fallback = page.locator('.grand-fallback');
    const stage = page.locator('.grand-canvas-wrap');
    await expect(stage.or(fallback)).toBeVisible({ timeout: 15_000 });

    if (await fallback.isVisible()) {
      await expect(fallback).toHaveAttribute('role', 'status');
      await expect(fallback).toHaveAttribute('aria-live', 'polite');
    } else {
      await expect(stage).toHaveAttribute('role', 'region');
      await expect(stage).toHaveAttribute('tabindex', '0');
      await expect(stage).toHaveAttribute('aria-label', '3D 施坦威三角钢琴演奏视图');
      const describedBy = await stage.getAttribute('aria-describedby');
      expect(describedBy).toBeTruthy();

      // Tab from the preceding toolbar button into .grand-canvas-wrap and verify 2px focus-visible outline
      await grandTab.focus();
      let focusedOutline: {
        matchesFocusVisible: boolean;
        outlineStyle: string;
        outlineWidth: string;
        outlineOffset: string;
      } | null = null;
      for (let i = 0; i < 15; i++) {
        await page.keyboard.press('Tab');
        const isStage = await stage.evaluate((el) => document.activeElement === el);
        if (isStage) {
          focusedOutline = await stage.evaluate((el) => {
            const s = getComputedStyle(el);
            return {
              matchesFocusVisible: el.matches(':focus-visible'),
              outlineStyle: s.outlineStyle,
              outlineWidth: s.outlineWidth,
              outlineOffset: s.outlineOffset,
            };
          });
          break;
        }
      }
      expect(focusedOutline).not.toBeNull();
      expect(focusedOutline?.matchesFocusVisible).toBe(true);
      expect(focusedOutline?.outlineStyle).toBe('solid');
      expect(focusedOutline?.outlineWidth).toBe('2px');
      expect(focusedOutline?.outlineOffset).toBe('2px');

      // Keyboard orbit, zoom, preset, and reset shortcuts work on focused stage
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('+');
      await page.keyboard.press('-');
      await page.keyboard.press('2');
      await expect(
        page.locator('.grand-cam-seg').getByRole('button', { name: '全景' }),
      ).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('1');
      await expect(
        page.locator('.grand-cam-seg').getByRole('button', { name: '琴手' }),
      ).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('Home');

      // Single-pointer orbit, zoom, and reset Button controls are visible, clickable, and >= 32px
      const orbitGroup = page
        .locator('.grand-bar-actions')
        .getByRole('group', { name: '旋转视角' });
      const zoomGroup = page.locator('.grand-bar-actions').getByRole('group', { name: '缩放视角' });
      await expect(orbitGroup).toBeVisible();
      await expect(zoomGroup).toBeVisible();

      const actionButtons = page.locator('.grand-bar-actions button[data-slot="button"]');
      await expect(actionButtons).toHaveCount(7);
      for (let i = 0; i < 7; i++) {
        const box = await actionButtons.nth(i).boundingBox();
        expect(box).not.toBeNull();
        expect(Math.round(box!.width)).toBeGreaterThanOrEqual(32);
        expect(Math.round(box!.height)).toBeGreaterThanOrEqual(32);
      }

      await page.getByRole('button', { name: '向右旋转视角' }).click();
      await page.getByRole('button', { name: '放大视角' }).click();
      await page.getByRole('button', { name: '重置视角' }).click();
    }

    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);
    if (!viewport || viewport.width >= 360) {
      await expectNoSeriousA11yViolations(page);
    }
  });

  test('Enforces 24px minimum playlist link targets and 44px mobile touch targets across playlist, player, and tool controls', async ({
    page,
    pageErrors,
    viewport,
  }) => {
    void pageErrors;
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const isMobileViewport = Boolean(viewport && viewport.width <= 760);

    // 1. /playlists/classical-essentials: zero interactive elements under 24px tall on all viewports
    await page.goto('/playlists/classical-essentials');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('.playlist-tracks a.playlist-track-title').first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const undersizedPlaylistControls = await page.evaluate(() => {
      const selector =
        'a, button, input, select, textarea, summary, [role="button"], [role="link"], [role="tab"]';
      const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
      const bad: Array<{ tag: string; cls: string; text: string; width: number; height: number }> =
        [];
      for (const el of nodes) {
        if (el.classList.contains('skip-link') || el.classList.contains('sr-only')) continue;
        if (el.closest('[hidden], [aria-hidden="true"], [inert]')) continue;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0')
          continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        if (rect.height < 24) {
          bad.push({
            tag: el.tagName.toLowerCase(),
            cls: el.className.toString().slice(0, 60),
            text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          });
        }
      }
      return bad;
    });
    expect(undersizedPlaylistControls).toEqual([]);

    const titleLinks = page.locator('.playlist-tracks a.playlist-track-title');
    const composerLinks = page.locator('.playlist-tracks a.playlist-track-composer');
    const expectedMinLinkHeight = isMobileViewport ? 44 : 24;

    for (let i = 0; i < Math.min(3, await titleLinks.count()); i++) {
      const box = await titleLinks.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box!.height)).toBeGreaterThanOrEqual(expectedMinLinkHeight);
    }
    for (let i = 0; i < Math.min(3, await composerLinks.count()); i++) {
      const box = await composerLinks.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box!.height)).toBeGreaterThanOrEqual(expectedMinLinkHeight);
    }

    if (!isMobileViewport) return;

    // 2. #seekSlider mobile touch hit area >= 44px (both default and active-view player bar)
    const playlistSlider = page.locator('#seekSlider');
    if (await playlistSlider.isVisible()) {
      const box = await playlistSlider.boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box!.height)).toBeGreaterThanOrEqual(44);
    }

    await page.goto('/listen/clair_de_lune/v1/');
    await expect(page.locator('main')).toBeVisible();
    const listenSlider = page.locator('#seekSlider');
    await expect(listenSlider).toBeVisible();
    const listenSliderBox = await listenSlider.boundingBox();
    expect(listenSliderBox).not.toBeNull();
    expect(Math.round(listenSliderBox!.height)).toBeGreaterThanOrEqual(44);
    await expectNoHorizontalOverflow(page);

    // 3. /identify source rail pills >= 44px on mobile (stub requestMIDIAccess so source rail always renders)
    await page.addInitScript(() => {
      if (typeof navigator.requestMIDIAccess !== 'function') {
        Object.defineProperty(navigator, 'requestMIDIAccess', {
          configurable: true,
          value: () => Promise.reject(new Error('not available')),
        });
      }
    });
    await page.goto('/identify');
    await expect(page.locator('main')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    const sourceRailButtons = page.locator('.id-source-rail [data-slot="button"]');
    await expect(sourceRailButtons.first()).toBeVisible();
    const sourceCount = await sourceRailButtons.count();
    expect(sourceCount).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < sourceCount; i++) {
      const box = await sourceRailButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box!.height)).toBeGreaterThanOrEqual(44);
    }

    // 4. /transcribe Preload button >= 44px on mobile
    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    const preloadBtn = page.locator('.tx-engine-pill [data-slot="button"]').first();
    await expect(preloadBtn).toBeVisible();
    const preloadBox = await preloadBtn.boundingBox();
    expect(preloadBox).not.toBeNull();
    expect(Math.round(preloadBox!.height)).toBeGreaterThanOrEqual(44);

    // 5. /editor More scores button >= 44px on mobile
    await page.goto('/editor');
    await expect(page.locator('main')).toBeVisible();
    const editionDetails = page.locator('.piece-details details.edition');
    await expect(editionDetails).toBeVisible();
    if ((await editionDetails.getAttribute('open')) === null) {
      await editionDetails.locator('summary').click();
    }
    const sourceHeadButtons = page.locator('.piece-details .source-head [data-slot="button"]');
    await expect(sourceHeadButtons.first()).toBeVisible();
    const sourceHeadCount = await sourceHeadButtons.count();
    expect(sourceHeadCount).toBeGreaterThan(0);
    for (let i = 0; i < sourceHeadCount; i++) {
      const box = await sourceHeadButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(Math.round(box!.height)).toBeGreaterThanOrEqual(44);
    }
    await expectNoHorizontalOverflow(page);
  });
});
