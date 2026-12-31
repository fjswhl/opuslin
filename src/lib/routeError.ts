export type DetailErrorKind = 'not_found' | 'offline' | 'network' | 'invalid_payload';

export class DetailLoadError extends Error {
  readonly kind: DetailErrorKind;
  readonly status?: number;

  constructor(kind: DetailErrorKind, message?: string, status?: number) {
    super(message ?? kind);
    this.name = 'DetailLoadError';
    this.kind = kind;
    this.status = status;
  }
}

export function isHtmlContentType(response: Pick<Response, 'headers'>): boolean {
  const ct = (response.headers.get('content-type') ?? '').toLowerCase();
  return ct.includes('text/html') || ct.includes('application/xhtml+xml');
}

export function classifyResponseFailure(
  response: Pick<Response, 'ok' | 'status' | 'headers'>,
  expected?: 'json' | 'binary' | 'text',
): DetailLoadError | null {
  if (!response.ok) {
    if (response.status === 404 || response.status === 410) {
      return new DetailLoadError('not_found', `HTTP ${response.status}`, response.status);
    }
    return new DetailLoadError('network', `HTTP ${response.status}`, response.status);
  }
  if (isHtmlContentType(response)) {
    return new DetailLoadError('not_found', 'Unexpected HTML fallback', response.status);
  }
  if (expected === 'json') {
    const ct = (response.headers.get('content-type') ?? '').toLowerCase().trim();
    if (ct && !ct.includes('json') && !ct.startsWith('text/plain')) {
      return new DetailLoadError('invalid_payload', `Unexpected content-type: ${ct}`, response.status);
    }
  }
  if (expected === 'binary') {
    const ct = (response.headers.get('content-type') ?? '').toLowerCase().trim();
    if (ct && (ct.includes('json') || ct.startsWith('text/xml') || ct.includes('application/xml'))) {
      return new DetailLoadError('invalid_payload', `Unexpected content-type: ${ct}`, response.status);
    }
  }
  return null;
}

export function classifyError(
  error: unknown,
  online = typeof navigator === 'undefined' ? true : navigator.onLine,
): DetailErrorKind {
  if (error instanceof DetailLoadError) return error.kind;
  if (!online) return 'offline';
  if (error instanceof SyntaxError) return 'invalid_payload';
  return 'network';
}
