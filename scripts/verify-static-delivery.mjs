// Check the deployed app shell and its lazy modules through the real HTTP router.
// A missing chunk must never be cached as a successful copy of index.html.
import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { albums } from '../src/store/featured.ts';

const [, , base, output] = process.argv;
const responses = [];
async function request(path, method = 'GET', range) {
  const res = await fetch(new URL(path, base), {
    method,
    redirect: 'error',
    headers: range ? { Range: range } : {},
  });
  const type = res.headers.get('content-type') ?? '';
  const cache = res.headers.get('cache-control') ?? '';
  responses.push({ path, method, range, status: res.status, type, cache });
  return res;
}
try {
  const root = await request('/');
  assert.equal(root.status, 200);
  const html = await root.text();
  const worker = await request('/sw.js');
  const build = JSON.parse(
    (await worker.text())
      .split('\n')[0]
      .replace(/^const BUILD = /, '')
      .replace(/;$/, ''),
  );
  const scripts = build.core.filter((path) => path.endsWith('.js'));
  assert(
    scripts.some((path) => html.includes(path)),
    'The PWA and HTML must reference the same entry',
  );
  assert(
    scripts.some((path) => path.includes('Workspace-')),
    'No listening page in PWA core',
  );
  for (const path of scripts) {
    const script = await request(path);
    assert.equal(script.status, 200, path);
    assert.match(script.headers.get('content-type') ?? '', /javascript/, path);
    await script.arrayBuffer();
  }
  // Check the actual Worker rather than the dev server's Range implementation.
  const recordings = (await readdir('dist/recordings')).filter((file) => file.endsWith('.mp3'));
  for (const { score } of albums)
    assert(
      recordings.some((name) => name.startsWith(score + '-')),
      'Missing recording for ' + score,
    );
  for (const file of recordings) {
    const path = '/recordings/' + file;
    const bytes = await readFile('dist' + path);
    assert(!build.core.includes(path));
    const head = await request(path, 'HEAD');
    assert.equal(Number(head.headers.get('content-length')), bytes.length);
    assert.match(head.headers.get('content-type') ?? '', /audio\/mpeg/);
    for (const [range, start, end] of [
      ['bytes=0-1', 0, 1],
      ['bytes=6000-6031', 6000, 6031],
      ['bytes=-1024', bytes.length - 1024, bytes.length - 1],
    ]) {
      const res = await request(path, 'GET', range);
      assert.equal(res.status, 206);
      assert.equal(res.headers.get('content-range'), `bytes ${start}-${end}/${bytes.length}`);
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes.subarray(start, end + 1));
    }
    const outside = await request(path, 'GET', 'bytes=' + bytes.length + '-');
    assert.equal(outside.status, 416);
  }
  for (const path of [
    '/browse',
    '/browse/genre/nocturne',
    '/picks',
    '/works/1458',
    '/albums/chopin-nocturnes',
    '/composers/C.%20P.%20E.%20Bach',
    '/editor',
    '/editor/bach_wtc1_prelude1',
    '/studio',
    '/about',
  ]) {
    const res = await request(path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('content-type') ?? '', /text\/html/, path);
    assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'self'/, path);
    assert.match(
      res.headers.get('content-security-policy-report-only') ?? '',
      /script-src 'self'/,
      path,
    );
    assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN', path);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', path);
    assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups', path);
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin', path);
    assert.match(res.headers.get('permissions-policy') ?? '', /camera=\(\)/, path);
    const body = await res.text();
    assert(body.includes('Opuslin'), path);
    if (path === '/picks') assert(body.includes('https://opuslin.uk/picks'), path);
  }
  const shared = await request('/studio/' + 'a'.repeat(32));
  assert.equal(shared.status, 200);
  assert.match(shared.headers.get('cache-control') ?? '', /no-store/);
  assert.equal(shared.headers.get('x-robots-tag'), 'noindex');
  assert.equal(shared.headers.get('referrer-policy'), 'no-referrer');
  await shared.text();
  const postRoute = await request('/browse', 'POST');
  assert.equal(postRoute.status, 405);
  for (const [path, method] of [
    ['/assets/missing-module.js', 'GET'],
    ['/assets/missing-score.json', 'HEAD'],
  ]) {
    const res = await request(path, method);
    assert.equal(res.status, 404, path);
    assert.match(res.headers.get('cache-control') ?? '', /no-store/, path);
    assert.doesNotMatch(res.headers.get('content-type') ?? '', /html/, path);
  }
  for (const path of [
    '/nonexistent-route',
    '/browse/invalid',
    '/works/notanumber',
    '/.env',
    '/wp-login.php',
  ]) {
    const res = await request(path);
    assert.equal(res.status, 404, path);
    assert.doesNotMatch(res.headers.get('content-type') ?? '', /html/, path);
  }
} finally {
  await writeFile(output, JSON.stringify(responses, null, 2) + '\n');
}
