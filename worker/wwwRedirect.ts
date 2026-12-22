// Redirect all requests on www.opuslin.uk/* to the canonical apex origin.
// Kept as a tiny dedicated Worker (without Static Assets) so static paths like
// `/` and `/help/en/` redirect cleanly without invoking the main pianora Worker
// on apex static asset traffic.

const CANONICAL_HOST = 'opuslin.uk';

export function buildCanonicalRedirect(request: Request): Response {
  const incoming = new URL(request.url);
  const target = new URL(request.url);
  target.protocol = 'https:';
  target.hostname = CANONICAL_HOST;
  target.port = '';

  const status = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308;
  const headers = new Headers({
    Location: target.toString(),
    'Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  if (incoming.protocol === 'https:') {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return new Response(null, { status, headers });
}

export default {
  fetch(request: Request): Response {
    return buildCanonicalRedirect(request);
  },
} satisfies ExportedHandler;
