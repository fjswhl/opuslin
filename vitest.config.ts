import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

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
        resolve: sharedResolve,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts'],
          setupFiles: ['tests/setup/unit.ts'],
        },
      },
      {
        resolve: sharedResolve,
        test: {
          name: 'worker',
          environment: 'node',
          include: ['tests/worker/**/*.test.ts'],
          setupFiles: ['tests/setup/worker.ts'],
        },
      },
      {
        plugins: [react()],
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
