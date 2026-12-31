// A read-only check for the hosted deployment. Never log headers, private
// object names, user IDs or any account credentials.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const env = process.env;
const origin = 'https://opuslin.uk';
const wwwOrigin = 'https://www.opuslin.uk';
const api = 'https://api.cloudflare.com/client/v4/graphql';

async function probe(path, validate, method = 'GET') {
  const r = await fetch(origin + path, {
    method,
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(r.status, 200, 'Unexpected HTTP ' + r.status + ' for ' + path);
  assert(await validate(r), 'Unexpected response from ' + path);
}

export async function checkWwwRedirect() {
  const r = await fetch(wwwOrigin + '/', {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(20000),
  });
  await r.body?.cancel().catch(() => {});
  assert.equal(r.status, 301, 'Unexpected HTTP ' + r.status + ' for ' + wwwOrigin + '/');
  assert(
    r.headers.get('location') === origin + '/',
    'Unexpected canonical redirect target for ' + wwwOrigin + '/',
  );
}

export async function checkSite() {
  await probe('/', async (r) => (await r.text()).includes('Opuslin'));
  await probe('/help/en/', async (r) => (await r.text()).includes('Privacy policy'));
  await probe('/licenses/', async (r) => (await r.text()).includes('Download source'));
  await probe('/api/account/options', async (r) => Boolean((await r.json()).publishableKey));
  await probe('/api/catalog/scores?limit=1', async (r) => (await r.json()).items?.length === 1);
  await checkWwwRedirect();
  console.log(
    'Public app, help, source, account configuration, catalogue and www redirect are available.',
  );
}

export async function checkUsage({ token, account, db }) {
  assert(
    token,
    'Missing CLOUDFLARE_ANALYTICS_TOKEN. Configure a dedicated Account Analytics Read token.',
  );
  assert(account, 'Missing CLOUDFLARE_ACCOUNT_ID for account analytics.');
  assert(db, 'Missing PIANORA_D1_ID for the private library usage check.');
  const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const now = new Date().toISOString().slice(0, 19) + 'Z';
  const day = now.slice(0, 10);
  const start = day + 'T00:00:00Z';
  const query = `query Resources($id:string!,$private:string!,$catalog:string!,$day:Date!,$begin:Time!,$end:Time!){
    viewer { accounts(filter:{accountTag:$id}){
      worker: workersInvocationsAdaptive(limit:1,filter:{scriptName:"pianora",datetime_geq:$begin,datetime_leq:$end}){
        sum { requests errors }
      }
      library: d1AnalyticsAdaptiveGroups(limit:1,filter:{databaseId:$private,date_geq:$day,date_leq:$day}){sum {rowsRead rowsWritten}}
      catalog: d1AnalyticsAdaptiveGroups(limit:1,filter:{databaseId:$catalog,date_geq:$day,date_leq:$day}){sum {rowsRead rowsWritten}}
      librarySize: r2StorageAdaptiveGroups(limit:1,filter:{bucketName:"pianora-private-scores",datetime_geq:$begin,datetime_leq:$end}){max {payloadSize}}
      assetsSize: r2StorageAdaptiveGroups(limit:1,filter:{bucketName:"pianora-assets",datetime_geq:$begin,datetime_leq:$end}){max {payloadSize}}
      privateObjects: r2OperationsAdaptiveGroups(limit:1,filter:{bucketName:"pianora-private-scores",datetime_geq:$begin,datetime_leq:$end}){sum {requests}}
      assets: r2OperationsAdaptiveGroups(limit:1,filter:{bucketName:"pianora-assets",datetime_geq:$begin,datetime_leq:$end}){sum {requests}}
    } }
  }`;
  const response = await fetch(api, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      variables: {
        id: account,
        private: db,
        catalog: config.d1_databases[0].database_id,
        day,
        begin: start,
        end: now,
      },
    }),
  });
  assert(response.ok, 'Cloudflare analytics returned HTTP ' + response.status);
  const payload = await response.json();
  const data = payload.data?.viewer?.accounts?.[0];
  if (payload.errors?.length || !data)
    throw new Error(
      'Cloudflare analytics unavailable. Verify Account Analytics Read and metric availability.',
    );
  const n = (group, column) => data[group][0]?.sum?.[column] ?? 0;
  // These are operational warning thresholds, not prices or billing caps.
  const stats = {
    workerRequests: [n('worker', 'requests'), 80000],
    workerErrors: [n('worker', 'errors'), 50],
    databaseReads: [n('library', 'rowsRead') + n('catalog', 'rowsRead'), 4000000],
    databaseWrites: [n('library', 'rowsWritten') + n('catalog', 'rowsWritten'), 80000],
    storedBytes: [
      (data.librarySize[0]?.max?.payloadSize ?? 0) + (data.assetsSize[0]?.max?.payloadSize ?? 0),
      8000000000,
    ],
    storageOperations: [n('privateObjects', 'requests') + n('assets', 'requests'), 200000],
  };
  const exceeded = [];
  for (const [name, [value, threshold]] of Object.entries(stats)) {
    if (!Number.isFinite(value)) throw new Error('Missing ' + name);
    if (value >= threshold) exceeded.push(name);
    if (env.GITHUB_ACTIONS !== 'true') console.log(name, value);
  }
  if (exceeded.length)
    throw new Error('Review Cloudflare usage for ' + day + ': ' + exceeded.join(', '));
  console.log('Resource checks passed for ' + day + ' UTC.');
}
if (process.argv[1]?.endsWith('/production-check.mjs')) {
  if (!process.argv.includes('--usage-only')) await checkSite();
  if (!process.argv.includes('--site-only')) {
    await checkUsage({
      token: env.CLOUDFLARE_ANALYTICS_TOKEN,
      account: env.CLOUDFLARE_ACCOUNT_ID,
      db: env.PIANORA_D1_ID,
    });
  }
}
