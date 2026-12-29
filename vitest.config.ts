import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
// @ts-expect-error -- local ESM Vite plugin without type declarations
import { i18nMessages } from './scripts/i18n-plugin.mjs';

const sharedResolve = {
  alias: {
    '@': fileURLToPath(new URL('./src', import.meta.url)),
  },
};

export default defineConfig({
  resolve: sharedResolve,
  test: {
    reporters: process.env.CI ? ['default', 'junit'] : ['default'],
    outputFile: process.env.CI ? { junit: 'test-results/vitest-junit.xml' } : undefined,
    restoreMocks: true,
    clearMocks: true,
    mockReset: true,
    projects: [
      {
        plugins: [i18nMessages()],
        resolve: sharedResolve,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts', 'src/**/__tests__/**/*.test.ts'],
          setupFiles: ['tests/setup/unit.ts'],
        },
      },
      {
        plugins: [i18nMessages()],
        resolve: sharedResolve,
        test: {
          name: 'worker',
          environment: 'node',
          include: ['tests/worker/**/*.test.ts'],
          setupFiles: ['tests/setup/worker.ts'],
        },
      },
      {
        plugins: [i18nMessages(), react()],
        resolve: sharedResolve,
        test: {
          name: 'component',
          environment: 'jsdom',
          include: ['tests/component/**/*.test.tsx'],
          setupFiles: ['tests/setup/component.ts'],
        },
      },
    ],
  },
});
