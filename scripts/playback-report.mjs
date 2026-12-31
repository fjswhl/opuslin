// Private, aggregate-only report. Supply an account analytics read token via
// the environment. Never embed it in a page, a repository file or a URL.
import assert from 'node:assert/strict';
const { CLOUDFLARE_ACCOUNT_ID: id, CLOUDFLARE_ANALYTICS_TOKEN: token } = process.env;
assert(
  /^[a-f0-9]{32}$/.test(id ?? '') && token,
  'Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_ANALYTICS_TOKEN',
);
const response = await fetch(
  'https://api.cloudflare.com/client/v4/accounts/' + id + '/analytics_engine/sql',
  {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + token },
    body: `SELECT blob1 AS source, blob2 AS outcome, SUM(_sample_interval) AS attempts
    FROM opuslin_playback WHERE timestamp >= NOW() - INTERVAL '1' DAY
    GROUP BY blob1, blob2 FORMAT JSON`,
  },
);
assert(response.ok, 'Playback analytics returned HTTP ' + response.status);
const { data } = await response.json();
assert(Array.isArray(data), 'Missing playback counts');
for (const source of ['record', 'score']) {
  const counts = { fast: 0, normal: 0, delayed: 0, slow: 0, error: 0, timeout: 0 };
  for (const row of data) {
    if (row.source !== source || !Object.hasOwn(counts, row.outcome)) continue;
    const n = Number(row.attempts);
    assert(Number.isSafeInteger(n) && n >= 0);
    counts[row.outcome] += n;
  }
  const successes = counts.fast + counts.normal + counts.delayed + counts.slow;
  const attempts = successes + counts.error + counts.timeout;
  const percent = (n) => (attempts ? ((n * 100) / attempts).toFixed(1) + '%' : 'No data');
  console.log({
    source,
    hours: 24,
    attempts,
    success: percent(successes),
    under3s: percent(counts.fast + counts.normal),
    ...counts,
  });
}
