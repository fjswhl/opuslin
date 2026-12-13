// Check the deployed app shell and its lazy modules through the real HTTP router.
// A missing chunk must never be cached as a successful copy of index.html.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const [, , base, output] = process.argv;
const responses = [];
async function request(path, method = 'GET') {
  const res = await fetch(new URL(path, base), { method, redirect: 'error' });
  const type = res.headers.get('content-type') ?? '';
  const cache = res.headers.get('cache-control') ?? '';
  responses.push({ path, method, status: res.status, type, cache });
  return res;
}
try {
  const root = await request('/');
  assert.equal(root.status, 200);
  const html = await root.text();
  const worker = await request('/sw.js');
  const build = JSON.parse((await worker.text()).split('\n')[0].replace(/^const BUILD = /, '').replace(/;$/, ''));
  const scripts = build.core.filter(path => path.endsWith('.js'));
  assert(scripts.some(path => html.includes(path)), 'The PWA and HTML must reference the same entry');
  assert(scripts.some(path => path.includes('Workspace-')), 'No listening page in PWA core');
  for (const path of scripts) {
    const script = await request(path);
    assert.equal(script.status, 200, path);
    assert.match(script.headers.get('content-type') ?? '', /javascript/, path);
    await script.arrayBuffer();
  }
  for (const [path, method] of [['/assets/missing-module.js', 'GET'], ['/assets/missing-score.json', 'HEAD']]) {
    const res = await request(path, method);
    assert.equal(res.status, 404, path);
    assert.match(res.headers.get('cache-control') ?? '', /no-store/, path);
    assert.doesNotMatch(res.headers.get('content-type') ?? '', /html/, path);
  }
} finally {
  await writeFile(output, JSON.stringify(responses, null, 2) + '\n');
}
