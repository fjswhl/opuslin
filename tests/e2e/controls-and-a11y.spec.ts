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

  test('Tracks --player-h on :root and html scroll-padding-bottom across breakpoints and non-player routes', async ({
    page,
    pageErrors,
    viewport,
  }, testInfo) => {
    void pageErrors;
    test.skip(testInfo.project.name !== 'desktop', 'Breakpoint matrix is covered under the desktop project');
    void viewport;

    const breakpoints = [
      { label: 'default desktop', width: 1440, height: 900, expectedPlayerH: '88px', expectedPadding: '104px' },
      { label: 'compact desktop', width: 1280, height: 800, expectedPlayerH: '78px', expectedPadding: '94px' },
      { label: 'tablet', width: 1024, height: 768, expectedPlayerH: '88px', expectedPadding: '104px' },
      { label: 'mobile portrait', width: 390, height: 844, expectedPlayerH: '94px', expectedPadding: '110px' },
      { label: 'short landscape', width: 667, height: 375, expectedPlayerH: '52px', expectedPadding: '68px' },
    ];

    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();

    for (const bp of breakpoints) {
      await page.setViewportSize({ width: bp.width, height: bp.height });
      const metrics = await page.evaluate(() => {
        const rootStyle = getComputedStyle(document.documentElement);
        const shell = document.querySelector('.shell');
        const shellPlayerH = shell ? getComputedStyle(shell).getPropertyValue('--player-h').trim() : '';
        return {
          rootPlayerH: rootStyle.getPropertyValue('--player-h').trim(),
          shellPlayerH,
          scrollPaddingBottom: rootStyle.scrollPaddingBottom,
          scrollPaddingTop: rootStyle.scrollPaddingTop,
        };
      });
      expect(metrics.rootPlayerH, `${bp.label} :root --player-h`).toBe(bp.expectedPlayerH);
      expect(metrics.shellPlayerH, `${bp.label} .shell --player-h`).toBe(bp.expectedPlayerH);
      expect(metrics.scrollPaddingBottom, `${bp.label} html scroll-padding-bottom`).toBe(bp.expectedPadding);
      expect(metrics.scrollPaddingTop, `${bp.label} html scroll-padding-top`).toBe('12px');
    }

    // Routes without a bottom player bar reset html scroll-padding-bottom to 12px
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/transcribe');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('.shell')).not.toHaveClass(/has-player/);
    const transcribePadding = await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingBottom);
    expect(transcribePadding).toBe('12px');
  });

  const focusSweepRoutes = ['/', '/playlists', '/playlists/classical-essentials', '/browse', '/editor'];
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

      const occluded: Array<{ route: string; step: number; tag: string; text: string; top: number; bottom: number; barTop: number }> = [];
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
        if (info.barTop !== null && info.width > 0 && info.height > 0 && info.top >= info.barTop - 1) {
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

      expect(
        occluded,
        `Occluded focus targets on ${route}: ${JSON.stringify(occluded)}`,
      ).toEqual([]);
    }
  }

  for (const vp of desktopSweepViewports) {
    test(`Keeps keyboard focus visible above fixed player bar at ${vp.name}`, async ({
      page,
      pageErrors,
    }, testInfo) => {
      void pageErrors;
      test.skip(testInfo.project.name !== 'desktop', 'Desktop/tablet viewports run under desktop project');
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await assertZeroOccludedTabTargets(page, focusSweepRoutes, vp.expectedPadding);
    });
  }

  test('Keeps keyboard focus visible above fixed player bar on 390x844 mobile', async ({
    page,
    pageErrors,
  }, testInfo) => {
    void pageErrors;
    test.skip(testInfo.project.name !== 'mobile-390', 'Mobile 390x844 viewport runs under mobile-390 project');
    await assertZeroOccludedTabTargets(page, focusSweepRoutes, '110px');
  });
});
