// Only aggregate visitor responses. A Workers Cache API miss records its own 504.
import assert from 'node:assert/strict';

const api = 'https://api.cloudflare.com/client/v4/';
const token = process.env.CLOUDFLARE_ZONE_ANALYTICS_TOKEN;
assert(
  token,
  'Missing Cloudflare zone analytics credentials. Configure CLOUDFLARE_ZONE_ANALYTICS_TOKEN in Actions secrets.',
);

async function read(path, body) {
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  assert(response.ok, 'Cloudflare zone analytics returned HTTP ' + response.status);
  const payload = await response.json();
  assert(!payload.errors?.length, 'Check Zone Read, Analytics Read and HTTP dataset availability.');
  return payload;
}

const { result } = await read('zones?name=opuslin.uk&status=active');
assert(
  result?.length === 1 && result[0].name === 'opuslin.uk' && result[0].id,
  'Missing active Opuslin zone',
);
const end = Date.now();
const timestamp = (ms) => new Date(ms).toISOString().slice(0, 19) + 'Z';
const query = `query Visitors($zone:string!, $begin:Time!, $end:Time!) {
  viewer { zones(filter:{zoneTag:$zone}) {
    limited: httpRequestsAdaptiveGroups(limit:1, filter:{
      requestSource:"eyeball", datetime_geq:$begin, datetime_lt:$end, edgeResponseStatus:429,
      clientRequestHttpHost_in:["opuslin.uk","m.opuslin.uk"]
    }) { count }
    failed: httpRequestsAdaptiveGroups(limit:1, filter:{
      requestSource:"eyeball", datetime_geq:$begin, datetime_lt:$end,
      edgeResponseStatus_geq:500, edgeResponseStatus_lt:600
    }) { count }
  } }
}`;
const variables = { zone: result[0].id, begin: timestamp(end - 2 * 3600000), end: timestamp(end) };
const { data } = await read('graphql', { query, variables });
const stats = data?.viewer?.zones?.[0];
const alerts = [];
for (const [key, label, threshold] of [
  ['limited', '429', 100],
  ['failed', '5xx', 10],
]) {
  const rows = stats?.[key];
  assert(Array.isArray(rows), 'Missing HTTP response group ' + label);
  const count = rows.length ? rows[0]?.count : 0;
  assert(Number.isFinite(count) && count >= 0, 'Missing response count for ' + label);
  if (process.env.GITHUB_ACTIONS !== 'true') console.log('Visitor HTTP ' + label, count);
  if (count >= threshold) alerts.push(label);
}
assert(
  !alerts.length,
  'Review visitor HTTP responses over the past two hours: ' + alerts.join(', '),
);
console.log('Visitor HTTP checks passed.');
