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
