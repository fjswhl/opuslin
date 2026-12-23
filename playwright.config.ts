import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL;
const previewPort = Number(process.env.PLAYWRIGHT_PORT || 4173);
const baseURL = externalBaseUrl || `http://127.0.0.1:${previewPort}`;

// Prefer Playwright-managed Chromium in CI; locally fall back to system Chrome
// when Playwright's browser binaries have not been downloaded yet.
function resolveBrowserChannel(): 'chrome' | undefined {
  if (process.env.PLAYWRIGHT_CHANNEL === 'chrome') return 'chrome';
  if (process.env.CI || process.env.PLAYWRIGHT_CHANNEL === 'chromium') return undefined;
  const localChromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ];
  return localChromePaths.some((p) => existsSync(p)) ? 'chrome' : undefined;
}

const channel = resolveBrowserChannel();

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/e2e-junit.xml' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    channel,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: process.env.PLAYWRIGHT_VIDEO ? 'retain-on-failure' : 'off',
    locale: 'zh-CN',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        channel,
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile-390',
      use: {
        ...devices['Pixel 7'],
        channel,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: 'mobile-320',
      use: {
        ...devices['Pixel 7'],
        channel,
        viewport: { width: 320, height: 568 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npx vite preview --host 127.0.0.1 --port ${previewPort} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
