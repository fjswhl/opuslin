import {
  expect,
  expectDesignSystemControlsOnly,
  expectNoHorizontalOverflow,
  expectNoSeriousA11yViolations,
  test,
} from './fixtures';

const captureScreenshots = process.env.CAPTURE_STAND_SCREENSHOTS === '1';

test.describe('Stand inline practice bar', () => {
  test('supports in-place bar audition, tempo, A-B loop, metronome, hands-separate, and quiet fullscreen on Chopin Op. 9 No. 2', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;
    await page.setViewportSize({ width: 1376, height: 768 });
    await page.goto('/stand/score/chopin_op9_2');

    const practiceBar = page.locator('.stand-practice-bar');
    await expect(practiceBar).toBeVisible({ timeout: 20_000 });
    await expectNoHorizontalOverflow(page);
    await expectDesignSystemControlsOnly(page);

    // Verify all interactive buttons in the Practice Bar keep >= 44px touch targets
    const buttonBoxes = await practiceBar.locator('[data-slot="button"]').evaluateAll((els) =>
      els.map((el) => {
        const rect = el.getBoundingClientRect();
        return { text: el.textContent?.trim() ?? '', width: rect.width, height: rect.height };
      }),
    );
    for (const box of buttonBoxes) {
      expect(box.width, `Button "${box.text}" width >= 44px`).toBeGreaterThanOrEqual(43.5);
      expect(box.height, `Button "${box.text}" height >= 44px`).toBeGreaterThanOrEqual(43.5);
    }

    // Set tempo to 75% via slider
    const slider = practiceBar.locator('input[type="range"]');
    await slider.fill('75');
    await expect(practiceBar.locator('.stand-practice-tempo-readout')).toHaveText('75%');

    // Set A-B loop to bars 10–12 via compact inputs
    const startInput = practiceBar.locator('.stand-practice-bar-input').nth(0);
    const endInput = practiceBar.locator('.stand-practice-bar-input').nth(1);
    await startInput.fill('10');
    await endInput.fill('12');
    await endInput.press('Enter');
    await expect(practiceBar.locator('.stand-practice-loop-pill')).toContainText('10–12');

    // Enable Metronome + 1-bar count-in + LH isolation
    await practiceBar.locator('.stand-practice-metro-btn').click();
    await expect(practiceBar.locator('.stand-practice-metro-btn')).toHaveAttribute('aria-pressed', 'true');
    await practiceBar.locator('.stand-practice-countin').click();
    await expect(practiceBar.locator('.stand-practice-countin')).toHaveAttribute('aria-pressed', 'true');
    await practiceBar.locator('.stand-practice-segmented button').nth(2).click();
    await expect(practiceBar.locator('.stand-practice-segmented button').nth(2)).toHaveAttribute('aria-pressed', 'true');

    if (captureScreenshots) {
      await page.screenshot({ path: '/tmp/stand-practice-desktop.png' });
    }

    // Audition a measure in place and verify Stand does NOT navigate away or close
    await page.locator('.stand-listen').click();
    const firstPick = page.locator('.stand-pick:not([disabled])').first();
    await expect(firstPick).toBeVisible();
    await firstPick.click();
    await expect(page).toHaveURL(/\/stand\/score\/chopin_op9_2/);
    await expect(page.locator('.stand-page')).toBeVisible();

    // Stop playback via Space or Pause button
    const playBtn = practiceBar.locator('.stand-practice-play');
    if ((await playBtn.getAttribute('aria-pressed')) === 'true') {
      await playBtn.click();
    }

    // Enter quiet fullscreen -> Practice Bar is hidden
    await page.locator('.stand-expand').click();
    await expect(page.locator('.stand-page')).toHaveAttribute('data-quiet', 'true');
    await expect(practiceBar).toBeHidden();

    if (captureScreenshots) {
      await page.screenshot({ path: '/tmp/stand-practice-quiet.png' });
    }

    // Exit quiet fullscreen -> Practice Bar returns
    await page.locator('.stand-expand').click();
    await expect(practiceBar).toBeVisible();

    await expectNoSeriousA11yViolations(page);
  });

  test('verifies Stand inline practice bar on polyphonic Bach and multi-movement Beethoven plus mobile viewports', async ({
    page,
    pageErrors,
  }) => {
    void pageErrors;

    // Polyphonic Bach piece
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/stand/score/bach_invention_01');
    await expect(page.locator('.stand-practice-bar')).toBeVisible({ timeout: 20_000 });
    await page.locator('.stand-practice-segmented button').nth(1).click();
    await expect(page.locator('.stand-practice-segmented button').nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expectNoHorizontalOverflow(page);

    // Multi-movement Beethoven sonata movement
    await page.goto('/stand/score/beethoven_pathetique_1');
    await expect(page.locator('.stand-practice-bar')).toBeVisible({ timeout: 20_000 });
    await expectNoHorizontalOverflow(page);

    // Mobile 390px viewport
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.stand-practice-bar')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    if (captureScreenshots) {
      await page.screenshot({ path: '/tmp/stand-practice-mobile-390.png' });
    }

    // Compact 320px viewport
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(page.locator('.stand-practice-bar')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
