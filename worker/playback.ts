// Only fixed labels reach Analytics Engine. Never read cookies, parse a body,
// include the request URL or log a rejected request.
export function playbackMetric(request: Request, dataset?: AnalyticsEngineDataset) {
  const url = new URL(request.url);
  const reply = (status: number) =>
    new Response(null, {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        Vary: 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site',
      },
    });
  if (request.method !== 'POST') return reply(405);
  const fetchSite = request.headers.get('sec-fetch-site');
  if (
    (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') ||
    request.headers.get('Origin') !== url.origin
  ) {
    return reply(403);
  }
  const event = request.headers.get('X-Opuslin-Playback') ?? '';
  if (
    url.search ||
    (request.body && request.headers.get('Content-Length') !== '0') ||
    request.headers.has('Cookie') ||
    request.headers.has('Authorization') ||
    !/^(record|score)\/(fast|normal|delayed|slow|error|timeout)$/.test(event)
  )
    return reply(400);
  if (request.headers.get('DNT') === '1' || request.headers.get('Sec-GPC') === '1')
    return reply(204);
  if (!dataset) return reply(404);
  const [source, outcome] = event.split('/');
  dataset.writeDataPoint({ indexes: [source], blobs: [source, outcome] });
  return reply(204);
}
