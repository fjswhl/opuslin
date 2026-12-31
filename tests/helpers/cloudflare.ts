import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { exportSPKI, generateKeyPair, SignJWT } from 'jose';

function normalizeParam(value: unknown): SQLInputValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'bigint')
    return value;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return String(value);
}

/**
 * In-memory SQLite-backed Cloudflare D1 test double that executes real SQL
 * migrations, triggers, constraints, partial indexes, and RETURNING clauses.
 */
export function createSqliteD1(migrationDirs: string[] = []): D1Database & { rawDb: DatabaseSync } {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');

  for (const dir of migrationDirs) {
    const files = readdirSync(dir)
      .filter((name) => name.endsWith('.sql'))
      .sort();
    for (const file of files) {
      db.exec(readFileSync(join(dir, file), 'utf8'));
    }
  }

  const batchQueryMode = new WeakMap<D1PreparedStatement, boolean>();

  function makePrepared(query: string, boundParams: SQLInputValue[] = []): D1PreparedStatement {
    const returnsRows =
      /^(?:\s*(?:--[^\n]*\n|\/\*[\s\S]*?\*\/))*\s*(?:SELECT|WITH|PRAGMA|EXPLAIN)\b/i.test(query) ||
      /\bRETURNING\b/i.test(query);
    const execMeta = (changes: number, lastRowId: number | bigint) => ({
      duration: 0,
      size_after: 0,
      rows_read: 0,
      rows_written: changes,
      last_row_id: Number(lastRowId),
      changed_db: changes > 0,
      changes,
    });

    const stmtObj: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return makePrepared(query, values.map(normalizeParam));
      },
      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        const stmt = db.prepare(query);
        const row = stmt.get(...boundParams) as Record<string, unknown> | undefined;
        if (!row) return null;
        if (colName !== undefined) {
          return (colName in row ? row[colName] : null) as T | null;
        }
        return { ...row } as T;
      },
      async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const stmt = db.prepare(query);
        const info = stmt.run(...boundParams);
        return {
          results: [] as T[],
          success: true,
          meta: execMeta(Number(info.changes), info.lastInsertRowid),
        };
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const stmt = db.prepare(query);
        const rows = stmt.all(...boundParams) as Record<string, unknown>[];
        return {
          results: rows.map((row) => ({ ...row }) as T),
          success: true,
          meta: {
            duration: 0,
            size_after: 0,
            rows_read: rows.length,
            rows_written: 0,
            last_row_id: 0,
            changed_db: false,
            changes: 0,
          },
        };
      },
      async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[]> {
        const stmt = db.prepare(query);
        const rows = stmt.all(...boundParams) as Record<string, unknown>[];
        if (!rows.length) return [];
        const keys = Object.keys(rows[0]);
        const values = rows.map((row) => keys.map((k) => row[k])) as unknown as T[];
        return options?.columnNames ? ([keys as unknown as T, ...values] as T[]) : values;
      },
    } as D1PreparedStatement;

    batchQueryMode.set(stmtObj, returnsRows);
    return stmtObj;
  }

  const d1: D1Database = {
    prepare(query: string) {
      return makePrepared(query);
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      db.exec('BEGIN');
      try {
        const results: D1Result<T>[] = [];
        for (const stmt of statements) {
          results.push(batchQueryMode.get(stmt) ? await stmt.all<T>() : await stmt.run<T>());
        }
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    async exec(query: string): Promise<D1ExecResult> {
      db.exec(query);
      return { count: 1, duration: 0 };
    },
    async dump(): Promise<ArrayBuffer> {
      return new ArrayBuffer(0);
    },
    withSession(): D1DatabaseSession {
      throw new Error('D1Database.withSession is not implemented in test harness');
    },
  };

  return Object.assign(d1, { rawDb: db });
}

export function createAccountD1() {
  return createSqliteD1([join(process.cwd(), 'migrations')]);
}

export function createCatalogD1() {
  return createSqliteD1([join(process.cwd(), 'catalog', 'migrations')]);
}

interface StoredR2Entry {
  key: string;
  data: Uint8Array;
  etag: string;
  uploaded: Date;
  httpMetadata: R2HTTPMetadata;
  customMetadata: Record<string, string>;
}

async function readBodyToBytes(
  value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob,
): Promise<Uint8Array> {
  if (value === null) return new Uint8Array(0);
  if (typeof value === 'string') return new TextEncoder().encode(value);
  if (value instanceof Uint8Array) return value.slice();
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
  }
  if (value instanceof ArrayBuffer) return new Uint8Array(value).slice();
  if (value instanceof Blob) return new Uint8Array(await value.arrayBuffer());
  const chunks: Uint8Array[] = [];
  const reader = value.getReader();
  let total = 0;
  while (true) {
    const { done, value: chunk } = await reader.read();
    if (done) break;
    const bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
    chunks.push(bytes);
    total += bytes.byteLength;
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function bytesToStream(bytes: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (bytes.byteLength > 0) controller.enqueue(bytes.slice());
      controller.close();
    },
  });
}

function toHex(buf: ArrayBuffer | ArrayBufferView | string): string {
  if (typeof buf === 'string') return buf.toLowerCase();
  const bytes =
    buf instanceof Uint8Array
      ? buf
      : ArrayBuffer.isView(buf)
        ? new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
        : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeR2Object(entry: StoredR2Entry, range?: R2Range): R2Object {
  const obj: R2Object = {
    key: entry.key,
    version: '1',
    size: entry.data.byteLength,
    etag: entry.etag,
    httpEtag: `"${entry.etag}"`,
    checksums: { toJSON: () => ({}) },
    uploaded: entry.uploaded,
    httpMetadata: { ...entry.httpMetadata },
    customMetadata: { ...entry.customMetadata },
    range,
    storageClass: 'Standard',
    writeHttpMetadata(headers: Headers) {
      if (entry.httpMetadata.contentType)
        headers.set('content-type', entry.httpMetadata.contentType);
      if (entry.httpMetadata.contentLanguage)
        headers.set('content-language', entry.httpMetadata.contentLanguage);
      if (entry.httpMetadata.contentDisposition) {
        headers.set('content-disposition', entry.httpMetadata.contentDisposition);
      }
      if (entry.httpMetadata.contentEncoding)
        headers.set('content-encoding', entry.httpMetadata.contentEncoding);
      if (entry.httpMetadata.cacheControl)
        headers.set('cache-control', entry.httpMetadata.cacheControl);
    },
  };
  return obj;
}

function parseR2Range(
  rangeOpt: R2Range | Headers | undefined,
  totalSize: number,
): { offset: number; length: number } | null {
  if (!rangeOpt) return null;
  if (rangeOpt instanceof Headers) {
    const raw = rangeOpt.get('range');
    if (!raw) return null;
    const match = /^bytes=(\d*)-(\d*)$/i.exec(raw);
    if (!match || (!match[1] && !match[2])) return null;
    const start = match[1] ? Number(match[1]) : Math.max(0, totalSize - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(totalSize - 1, Number(match[2])) : totalSize - 1;
    if (start >= totalSize || end < start) return null;
    return { offset: start, length: end - start + 1 };
  }
  if ('suffix' in rangeOpt && typeof rangeOpt.suffix === 'number') {
    const start = Math.max(0, totalSize - rangeOpt.suffix);
    return { offset: start, length: totalSize - start };
  }
  const offset = 'offset' in rangeOpt && typeof rangeOpt.offset === 'number' ? rangeOpt.offset : 0;
  const length =
    'length' in rangeOpt && typeof rangeOpt.length === 'number'
      ? Math.min(rangeOpt.length, Math.max(0, totalSize - offset))
      : Math.max(0, totalSize - offset);
  return { offset, length };
}

function checkOnlyIf(entry: StoredR2Entry, onlyIf: R2Conditional | Headers | undefined): boolean {
  if (!onlyIf) return true;
  if (onlyIf instanceof Headers) {
    const inm = onlyIf.get('if-none-match');
    if (
      inm &&
      inm.split(',').some((t) => ['*', entry.etag, `"${entry.etag}"`].includes(t.trim()))
    ) {
      return false;
    }
    const im = onlyIf.get('if-match');
    if (im && !im.split(',').some((t) => ['*', entry.etag, `"${entry.etag}"`].includes(t.trim()))) {
      return false;
    }
    return true;
  }
  if (
    onlyIf.etagMatches &&
    onlyIf.etagMatches !== entry.etag &&
    onlyIf.etagMatches !== `"${entry.etag}"`
  ) {
    return false;
  }
  if (onlyIf.etagDoesNotMatch) {
    if (
      onlyIf.etagDoesNotMatch === '*' ||
      onlyIf.etagDoesNotMatch === entry.etag ||
      onlyIf.etagDoesNotMatch === `"${entry.etag}"`
    ) {
      return false;
    }
  }
  return true;
}

/**
 * In-memory R2Bucket test double with SHA-256 verification, Range slicing,
 * ETag preconditions, and custom metadata support.
 */
export function createMemoryR2() {
  const store = new Map<string, StoredR2Entry>();

  const bucket = {
    store,
    async head(key: string): Promise<R2Object | null> {
      const entry = store.get(key);
      return entry ? makeR2Object(entry) : null;
    },
    async get(key: string, options?: R2GetOptions): Promise<R2ObjectBody | R2Object | null> {
      const entry = store.get(key);
      if (!entry) return null;
      if (!checkOnlyIf(entry, options?.onlyIf)) {
        return makeR2Object(entry);
      }
      const parsed = parseR2Range(options?.range, entry.data.byteLength);
      const slice = parsed
        ? entry.data.slice(parsed.offset, parsed.offset + parsed.length)
        : entry.data.slice();
      const base = makeR2Object(entry, parsed ?? undefined);
      let bodyUsed = false;
      const bodyObj: R2ObjectBody = {
        ...base,
        writeHttpMetadata: base.writeHttpMetadata,
        get body() {
          return bytesToStream(slice);
        },
        get bodyUsed() {
          return bodyUsed;
        },
        async arrayBuffer() {
          bodyUsed = true;
          return slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
        },
        async bytes() {
          bodyUsed = true;
          return slice.slice();
        },
        async text() {
          bodyUsed = true;
          return new TextDecoder().decode(slice);
        },
        async json<T>() {
          bodyUsed = true;
          return JSON.parse(new TextDecoder().decode(slice)) as T;
        },
        async blob() {
          bodyUsed = true;
          return new Blob([slice]);
        },
      };
      return bodyObj;
    },
    async put(
      key: string,
      value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob,
      options?: R2PutOptions,
    ): Promise<R2Object | null> {
      const existing = store.get(key);
      if (existing && options?.onlyIf && !checkOnlyIf(existing, options.onlyIf)) {
        throw new Error(`R2 precondition failed for key "${key}"`);
      }
      const data = await readBodyToBytes(value);
      if (options?.sha256) {
        const expected = toHex(options.sha256);
        const actual = createHash('sha256').update(data).digest('hex');
        if (actual !== expected) {
          throw new Error(`R2 SHA-256 mismatch for "${key}": expected ${expected}, got ${actual}`);
        }
      }
      const etag = createHash('md5').update(data).digest('hex');
      const httpMetadata: R2HTTPMetadata =
        options?.httpMetadata instanceof Headers
          ? { contentType: options.httpMetadata.get('content-type') ?? undefined }
          : { ...(options?.httpMetadata ?? {}) };
      const entry: StoredR2Entry = {
        key,
        data,
        etag,
        uploaded: new Date(),
        httpMetadata,
        customMetadata: { ...(options?.customMetadata ?? {}) },
      };
      store.set(key, entry);
      return makeR2Object(entry);
    },
    async delete(keys: string | string[]): Promise<void> {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const key of list) store.delete(key);
    },
    async list(options?: R2ListOptions): Promise<R2Objects> {
      const prefix = options?.prefix ?? '';
      const matched = [...store.values()]
        .filter((e) => e.key.startsWith(prefix))
        .sort((a, b) => a.key.localeCompare(b.key))
        .slice(0, options?.limit ?? 1000)
        .map((e) => makeR2Object(e));
      return { objects: matched, truncated: false, delimitedPrefixes: [] };
    },
  };

  return bucket as unknown as R2Bucket & { store: Map<string, StoredR2Entry> };
}

export function createRateLimiter(maxAllowed: number) {
  const counts = new Map<string, number>();
  const calls: string[] = [];
  const limiter: RateLimit & { counts: Map<string, number>; calls: string[] } = {
    counts,
    calls,
    async limit({ key }) {
      calls.push(key);
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return { success: next <= maxAllowed };
    },
  };
  return limiter;
}

export function createAnalyticsDataset() {
  const points: AnalyticsEngineDataPoint[] = [];
  const dataset: AnalyticsEngineDataset & { points: AnalyticsEngineDataPoint[] } = {
    points,
    writeDataPoint(point?: AnalyticsEngineDataPoint) {
      if (point) points.push(point);
    },
  };
  return dataset;
}

export function createExecutionContext(): ExecutionContext & { flush(): Promise<void> } {
  const pending: Promise<unknown>[] = [];
  return {
    waitUntil(promise: Promise<unknown>) {
      pending.push(promise);
    },
    passThroughOnException() {},
    props: {},
    async flush() {
      await Promise.allSettled(pending.splice(0));
    },
  } as unknown as ExecutionContext & { flush(): Promise<void> };
}

export interface ClerkTestTokens {
  publishableKey: string;
  jwtKey: string;
  appOrigin: string;
  issuer: string;
  sign(overrides?: {
    sub?: string;
    sid?: string;
    azp?: string;
    sts?: string;
    issuer?: string;
    expiresIn?: string;
    omitClaims?: string[];
  }): Promise<string>;
}

/**
 * Generates an ephemeral RS256 keypair and Clerk-compatible publishable key
 * so worker authentication tests exercise real JWT signature & claim verification.
 */
export async function createClerkTokenFactory(
  frontendHost = 'clerk.opuslin.test',
  appOrigin = 'https://opuslin.uk',
): Promise<ClerkTestTokens> {
  const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
  const jwtKey = await exportSPKI(publicKey);
  const publishableKey = `pk_test_${Buffer.from(`${frontendHost}$`, 'utf8').toString('base64')}`;
  const issuer = `https://${frontendHost}`;

  return {
    publishableKey,
    jwtKey,
    appOrigin,
    issuer,
    async sign(overrides = {}) {
      const payload: Record<string, unknown> = {
        sid: overrides.sid ?? 'sess_test001',
        azp: overrides.azp ?? appOrigin,
        sts: overrides.sts ?? 'active',
      };
      for (const claim of overrides.omitClaims ?? []) {
        delete payload[claim];
      }
      let jwt = new SignJWT(payload).setProtectedHeader({ alg: 'RS256' }).setIssuedAt();
      if (!overrides.omitClaims?.includes('sub')) {
        jwt = jwt.setSubject(overrides.sub ?? 'user_owner01');
      }
      if (!overrides.omitClaims?.includes('iss')) {
        jwt = jwt.setIssuer(overrides.issuer ?? issuer);
      }
      if (!overrides.omitClaims?.includes('exp')) {
        jwt = jwt.setExpirationTime(overrides.expiresIn ?? '5m');
      }
      return jwt.sign(privateKey);
    },
  };
}

export function createAssetsFetcher(
  routes: Record<
    string,
    {
      body: string | Uint8Array;
      contentType?: string;
      headers?: Record<string, string>;
      status?: number;
    }
  >,
) {
  return {
    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);
      const entry = routes[url.pathname];
      if (!entry) return new Response('Not Found', { status: 404 });
      const headers = new Headers(entry.headers);
      if (entry.contentType) headers.set('content-type', entry.contentType);
      const bytes =
        typeof entry.body === 'string' ? new TextEncoder().encode(entry.body) : entry.body;
      if (!headers.has('content-length')) headers.set('content-length', String(bytes.byteLength));
      return new Response(request.method === 'HEAD' ? null : bytes.slice(), {
        status: entry.status ?? 200,
        headers,
      });
    },
  };
}
