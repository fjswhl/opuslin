import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

export interface E2EFixtures {
  pageErrors: Error[];
}

/**
 * Shared Playwright test fixture providing:
 * - Automatic uncaught `pageerror` failure guard on every test
 * - Deterministic local stub for `/api/account/options` when running against static `vite preview`
 */
export const test = base.extend<E2EFixtures>({
  pageErrors: async ({ page }, use) => {
    const errors: Error[] = [];
    page.on('pageerror', (err) => errors.push(err));

    if (!process.env.PLAYWRIGHT_BASE_URL) {
      await page.route('**/api/account/options', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ publishableKey: null }),
        });
      });
    }

    await use(errors);
    expect(errors, `Uncaught page errors detected:\n${errors.map((e) => e.stack || e.message).join('\n')}`).toEqual([]);
  },
});

export { expect };

/**
 * Verifies the rendered document never overflows horizontally beyond the viewport,
 * protecting mobile 390px and narrow 320px viewports against grid/carousel blowouts.
 */
export async function expectNoHorizontalOverflow(page: Page, tolerancePx = 1): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth}px > innerWidth=${metrics.innerWidth}px`,
  ).toBeLessThanOrEqual(metrics.innerWidth + tolerancePx);
}

/**
 * Verifies that no native browser <select> controls are exposed in the visible DOM.
 */
export async function expectDesignSystemControlsOnly(page: Page): Promise<void> {
  await expect(page.locator('select:visible')).toHaveCount(0);
}

/**
 * Runs an axe-core WCAG 2.1/2.2 AA accessibility audit on the current page
 * and fails if any critical or serious accessibility violations are present.
 */
export async function expectNoSeriousA11yViolations(page: Page): Promise<void> {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // Procedural SVG album sleeves (<Jacket aria-hidden="true">) render decorative
    // <text> inside icon buttons, which triggers false positives on label-content-name-mismatch.
    .disableRules(['label-content-name-mismatch'])
    .analyze();

  const serious = report.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  if (serious.length > 0) {
    const summary = serious
      .map((v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
      .join('\n');
    expect(serious, `Serious/critical WCAG violations found:\n${summary}`).toEqual([]);
  }
}
