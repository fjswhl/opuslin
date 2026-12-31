// Run i18n checks/typegen, static UI guards and all four TypeScript projects concurrently.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { syncI18nTypes, validateMessages } from './i18n-loader.mjs';

const i18nValidation = validateMessages();
if (!i18nValidation.ok) {
  process.stderr.write(
    `[typecheck] i18n validation failed (${i18nValidation.errors.length} issue${i18nValidation.errors.length === 1 ? '' : 's'}):\n`,
  );
  for (const error of i18nValidation.errors) {
    process.stderr.write(`  - ${error}\n`);
  }
  process.exit(1);
}
syncI18nTypes();

const tsc = resolve('node_modules/typescript/bin/tsc');

const checks = [
  { name: 'check-controls', args: [resolve('scripts/check-controls.mjs')] },
  { name: 'tsc (app)', args: [tsc, '--noEmit'] },
  { name: 'tsc (worker)', args: [tsc, '-p', 'tsconfig.worker.json'] },
  { name: 'tsc (test)', args: [tsc, '-p', 'tsconfig.test.json'] },
  { name: 'tsc (test.worker)', args: [tsc, '-p', 'tsconfig.test.worker.json'] },
];

const results = await Promise.all(
  checks.map(
    ({ name, args }) =>
      new Promise((resolveCheck) => {
        const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
        let out = '';
        child.stdout.on('data', (chunk) => {
          out += chunk;
        });
        child.stderr.on('data', (chunk) => {
          out += chunk;
        });
        child.on('error', (err) => resolveCheck({ name, code: 1, out: `${out}\n${err.message}` }));
        child.on('close', (code) => resolveCheck({ name, code: code ?? 1, out }));
      }),
  ),
);

let failed = false;
for (const { name, code, out } of results) {
  if (out.trim()) {
    const stream = code === 0 ? process.stdout : process.stderr;
    stream.write(out.endsWith('\n') ? out : out + '\n');
  }
  if (code !== 0) {
    failed = true;
    process.stderr.write(`[typecheck] ${name} failed with exit code ${code}\n`);
  }
}

if (failed) process.exit(1);
