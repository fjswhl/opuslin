import axe, { type RunOptions } from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe-core WCAG 2.2 accessibility checks on a rendered DOM container
 * and fails with a concise, actionable violation summary if any issues exist.
 */
export async function expectNoA11yViolations(
  container: Element,
  options?: RunOptions,
): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute visual layout/color contrast; Playwright E2E covers real CSS rendering.
      'color-contrast': { enabled: false },
      ...options?.rules,
    },
    ...options,
  });

  if (results.violations.length > 0) {
    const summary = results.violations
      .map((violation) => {
        const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
        return `[${violation.impact ?? 'unknown'}] ${violation.id}: ${violation.help} (${targets})`;
      })
      .join('\n');
    expect.fail(
      `Expected zero axe accessibility violations, found ${results.violations.length}:\n${summary}`,
    );
  }
}
