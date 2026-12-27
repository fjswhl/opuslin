import { beforeEach } from 'vitest';

class InMemoryCache {
  private readonly entries = new Map<
    string,
    { status: number; headers: [string, string][]; body: Uint8Array }
  >();

  private keyOf(request: RequestInfo | URL): string {
    if (typeof request === 'string') return request;
    if (request instanceof URL) return request.toString();
    return request.url;
  }

  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    const req = request instanceof Request ? request : new Request(this.keyOf(request));
    const entry = this.entries.get(req.url);
    if (!entry) return undefined;
    const headers = new Headers(entry.headers);

    const etag = headers.get('etag');
    const ifNoneMatch = req.headers.get('if-none-match');
    if (
      etag &&
      ifNoneMatch?.split(',').some((tag) => ['*', etag, `W/${etag}`].includes(tag.trim()))
    ) {
      return new Response(null, { status: 304, headers });
    }

    const rangeHeader = req.headers.get('range');
    if (rangeHeader && entry.status === 200) {
      const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader);
      if (m && (m[1] || m[2])) {
        const size = entry.body.byteLength;
        const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
        const end = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
        if (start < size && start <= end) {
          const slice = entry.body.slice(start, end + 1);
          headers.set('content-range', `bytes ${start}-${end}/${size}`);
          headers.set('content-length', String(slice.byteLength));
          return new Response(slice, { status: 206, headers });
        }
      }
    }

    return new Response(entry.body.slice(), { status: entry.status, headers });
  }

  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    const key = this.keyOf(request);
    const cloned = response.clone();
    const bytes = new Uint8Array(await cloned.arrayBuffer());
    const headers: [string, string][] = [];
    cloned.headers.forEach((value, name) => {
      headers.push([name, value]);
    });
    this.entries.set(key, { status: cloned.status, headers, body: bytes });
  }

  async delete(request: RequestInfo | URL): Promise<boolean> {
    return this.entries.delete(this.keyOf(request));
  }

  clear(): void {
    this.entries.clear();
  }
}

class PolyfillFixedLengthStream extends TransformStream<Uint8Array, Uint8Array> {
  constructor(expectedLength: number) {
    let written = 0;
    super({
      transform(chunk, controller) {
        const bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
        written += bytes.byteLength;
        if (written > expectedLength) {
          controller.error(
            new TypeError(`FixedLengthStream overflow: ${written} > ${expectedLength}`),
          );
          return;
        }
        controller.enqueue(bytes);
      },
      flush(controller) {
        if (written !== expectedLength) {
          controller.error(
            new TypeError(`FixedLengthStream underflow: ${written} !== ${expectedLength}`),
          );
        }
      },
    });
  }
}

const defaultCache = new InMemoryCache();

Object.defineProperty(globalThis, 'caches', {
  configurable: true,
  writable: true,
  value: {
    default: defaultCache,
    open: async () => defaultCache,
  },
});

if (typeof (globalThis as Record<string, unknown>).FixedLengthStream === 'undefined') {
  Object.defineProperty(globalThis, 'FixedLengthStream', {
    configurable: true,
    writable: true,
    value: PolyfillFixedLengthStream,
  });
}

export function clearWorkerCache(): void {
  defaultCache.clear();
}

beforeEach(() => {
  defaultCache.clear();
});
