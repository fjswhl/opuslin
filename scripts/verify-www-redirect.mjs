// Verify the dedicated www.opuslin.uk redirect Worker against a local Wrangler instance.
import assert from 'node:assert/strict';

const [, , base] = process.argv;
assert(base, 'Usage: node scripts/verify-www-redirect.mjs <base-url>');

async function check(path, method, expectedStatus, expectedLocation) {
  const res = await fetch(new URL(path, base), { method, redirect: 'manual' });
  assert.equal(res.status, expectedStatus, `${method} ${path} status`);
  assert.equal(res.headers.get('location'), expectedLocation, `${method} ${path} location`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${method} ${path} nosniff`);
  assert.match(res.headers.get('cache-control') ?? '', /max-age=3600/, `${method} ${path} cache-control`);
  await res.arrayBuffer();
}

await check('/', 'GET', 301, 'https://opuslin.uk/');
await check('/', 'HEAD', 301, 'https://opuslin.uk/');
await check('/help/en/', 'GET', 301, 'https://opuslin.uk/help/en/');
await check('/works/1458?tab=score&lang=zh-CN', 'GET', 301, 'https://opuslin.uk/works/1458?tab=score&lang=zh-CN');
await check('/assets/index.js', 'GET', 301, 'https://opuslin.uk/assets/index.js');
await check('/api/catalog/scores?limit=1', 'GET', 301, 'https://opuslin.uk/api/catalog/scores?limit=1');
await check('/api/library', 'POST', 308, 'https://opuslin.uk/api/library');

// Ensure protocol-relative paths cannot open-redirect to a third-party host.
const doubleSlash = await fetch(`${base.replace(/\/$/, '')}//evil.example/path`, {
  method: 'GET',
  redirect: 'manual',
});
assert.equal(doubleSlash.status, 301);
const doubleSlashTarget = new URL(doubleSlash.headers.get('location') ?? '');
assert.equal(doubleSlashTarget.origin, 'https://opuslin.uk');
assert.equal(doubleSlashTarget.pathname, '//evil.example/path');

console.log('www redirect Worker checks passed.');
