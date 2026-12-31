import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { accountApi } from '../../worker/accounts';
import type { AccountEnv } from '../../worker/auth';
import { createAccountD1, createClerkTokenFactory, createMemoryR2 } from '../helpers/cloudflare';
import { makeMinimalMidi } from '../helpers/musicFixtures';

const APP_ORIGIN = 'https://opuslin.uk';
const D1_DELAY_MS = Number(process.env.BENCH_D1_DELAY_MS ?? '12');
const R2_DELAY_MS = Number(process.env.BENCH_R2_DELAY_MS ?? '16');
const ITERATIONS = Number(process.env.BENCH_ITERATIONS ?? '5');

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function withDelayedD1(base: ReturnType<typeof createAccountD1>, delayMs: number): D1Database {
  const rawStmtMap = new WeakMap<D1PreparedStatement, D1PreparedStatement>();
  const wrapStmt = (orig: D1PreparedStatement): D1PreparedStatement => {
    const wrapped: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return wrapStmt(orig.bind(...values));
      },
      async first<T = Record<string, unknown>>(colName?: string) {
        await sleep(delayMs);
        return colName !== undefined ? orig.first<T>(colName) : orig.first<T>();
      },
      async run<T = Record<string, unknown>>() {
        await sleep(delayMs);
        return orig.run<T>();
      },
      async all<T = Record<string, unknown>>() {
        await sleep(delayMs);
        return orig.all<T>();
      },
      async raw<T = unknown[]>(options?: { columnNames?: boolean }) {
        await sleep(delayMs);
        return options?.columnNames ? orig.raw<T>({ columnNames: true }) : orig.raw<T>();
      },
    } as D1PreparedStatement;
    rawStmtMap.set(wrapped, orig);
    return wrapped;
  };

  return {
    prepare: (q: string) => wrapStmt(base.prepare(q)),
    async batch<T = unknown>(stmts: D1PreparedStatement[]) {
      await sleep(delayMs);
      return base.batch<T>(stmts.map((s) => rawStmtMap.get(s) ?? s));
    },
    async exec(q: string) {
      await sleep(delayMs);
      return base.exec(q);
    },
    dump: () => base.dump(),
    withSession: () => base.withSession(),
  };
}

function withDelayedR2(base: ReturnType<typeof createMemoryR2>, delayMs: number): R2Bucket {
  return {
    ...base,
    async head(key: string) {
      await sleep(delayMs);
      return base.head(key);
    },
    async put(
      key: string,
      value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob,
      options?: R2PutOptions,
    ) {
      await sleep(delayMs);
      return base.put(key, value, options);
    },
  } as unknown as R2Bucket;
}

async function buildMultipartRequest(url: string, form: FormData, token: string): Promise<Request> {
  const temp = new Request(url, { method: 'POST', body: form });
  const contentType = temp.headers.get('content-type')!;
  const body = new Uint8Array(await temp.arrayBuffer());
  return new Request(url, {
    method: 'POST',
    headers: {
      Origin: APP_ORIGIN,
      'Sec-Fetch-Site': 'same-origin',
      'Content-Type': contentType,
      'Content-Length': String(body.byteLength),
      Authorization: `Bearer ${token}`,
    },
    body,
  });
}

describe('worker & library latency benchmark (configurable D1/R2 mock delay)', () => {
  it('reduces p50 and p95 latency for POST /api/library, GET /api/library/usage (legacy), and PrivateLibrary.refresh()', async () => {
    const clerk = await createClerkTokenFactory('clerk.opuslin.test', APP_ORIGIN);
    const token = await clerk.sign({ sub: 'user_bench01' });

    const saveBefore: number[] = [];
    const saveAfter: number[] = [];
    const usageBefore: number[] = [];
    const usageAfter: number[] = [];
    const refreshBefore: number[] = [];
    const refreshAfter: number[] = [];

    for (let iter = 0; iter < ITERATIONS; iter++) {
      // 1. POST /api/library (3 attachments)
      // Baseline: 5 sequential D1 round-trips + 3 sequential R2 puts
      const tSaveBefore = performance.now();
      for (let i = 0; i < 5; i++) await sleep(D1_DELAY_MS);
      for (let i = 0; i < 3; i++) await sleep(R2_DELAY_MS);
      saveBefore.push(performance.now() - tSaveBefore);

      // Optimized: actual Worker accountApi with delayed D1 & R2
      const db1 = createAccountD1();
      const r21 = createMemoryR2();
      const env1: AccountEnv = {
        DB: withDelayedD1(db1, D1_DELAY_MS),
        PRIVATE_SCORES: withDelayedR2(r21, R2_DELAY_MS),
        APP_ORIGIN,
        CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
        CLERK_JWT_KEY: clerk.jwtKey,
      };
      const form = new FormData();
      form.set('title', `Bench Score ${iter}`);
      form.set('source', new File(['\\score { { c4 d e f } }'], 'bench.ly'));
      form.set('performance', new File([makeMinimalMidi([{ pitch: 60 }])], 'bench.mid'));
      form.set('notation', new File([new Uint8Array([31, 139, 8, 0, iter])], 'bench.gz'));
      const req = await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, token);

      const tSaveAfter = performance.now();
      const saveRes = await accountApi(req, env1);
      saveAfter.push(performance.now() - tSaveAfter);
      expect(saveRes.status).toBe(201);

      // 2. GET /api/library/usage with 8 legacy rows
      // Baseline: 1 legacy SELECT + 8 sequential (parallel 4x head + 1 D1 UPDATE) + 1 usage SELECT
      const tUsageBefore = performance.now();
      await sleep(D1_DELAY_MS);
      for (let row = 0; row < 8; row++) {
        await Promise.all([
          sleep(R2_DELAY_MS),
          sleep(R2_DELAY_MS),
          sleep(R2_DELAY_MS),
          sleep(R2_DELAY_MS),
        ]);
        await sleep(D1_DELAY_MS);
      }
      await sleep(D1_DELAY_MS);
      usageBefore.push(performance.now() - tUsageBefore);

      // Optimized: actual GET /api/library/usage with 8 legacy rows
      const db2 = createAccountD1();
      const r22 = createMemoryR2();
      for (let r = 0; r < 8; r++) {
        const id = r.toString(16).padStart(64, 'e');
        await r22.put(`user_bench01/${id}/source`, new Uint8Array(256));
        db2.rawDb
          .prepare(
            'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes) VALUES (?,?,?,?,0,?,1,NULL)',
          )
          .run(id, 'user_bench01', `Legacy ${r}`, 'legacy.ly', Date.now() - r * 1000);
      }
      const env2: AccountEnv = {
        DB: withDelayedD1(db2, D1_DELAY_MS),
        PRIVATE_SCORES: withDelayedR2(r22, R2_DELAY_MS),
        APP_ORIGIN,
        CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
        CLERK_JWT_KEY: clerk.jwtKey,
      };
      const tUsageAfter = performance.now();
      const usageRes = await accountApi(
        new Request(`${APP_ORIGIN}/api/library/usage`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        env2,
      );
      usageAfter.push(performance.now() - tUsageAfter);
      expect(usageRes.status).toBe(200);

      // 3. PrivateLibrary.refresh(): GET /api/library + GET /api/library/usage
      // Baseline: sequential waterfall
      const tRefreshBefore = performance.now();
      const listBeforeRes = await accountApi(
        new Request(`${APP_ORIGIN}/api/library`, { headers: { Authorization: `Bearer ${token}` } }),
        env2,
      );
      expect(listBeforeRes.status).toBe(200);
      const usageSeqRes = await accountApi(
        new Request(`${APP_ORIGIN}/api/library/usage`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        env2,
      );
      expect(usageSeqRes.status).toBe(200);
      refreshBefore.push(performance.now() - tRefreshBefore);

      // Optimized: concurrent Promise.all
      const tRefreshAfter = performance.now();
      const [listParRes, usageParRes] = await Promise.all([
        accountApi(
          new Request(`${APP_ORIGIN}/api/library`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          env2,
        ),
        accountApi(
          new Request(`${APP_ORIGIN}/api/library/usage`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          env2,
        ),
      ]);
      refreshAfter.push(performance.now() - tRefreshAfter);
      expect(listParRes.status).toBe(200);
      expect(usageParRes.status).toBe(200);
    }

    const summary = {
      config: { d1DelayMs: D1_DELAY_MS, r2DelayMs: R2_DELAY_MS, iterations: ITERATIONS },
      postLibrary: {
        beforeP50: Math.round(percentile(saveBefore, 50)),
        afterP50: Math.round(percentile(saveAfter, 50)),
        beforeP95: Math.round(percentile(saveBefore, 95)),
        afterP95: Math.round(percentile(saveAfter, 95)),
      },
      usageWith8Legacy: {
        beforeP50: Math.round(percentile(usageBefore, 50)),
        afterP50: Math.round(percentile(usageAfter, 50)),
        beforeP95: Math.round(percentile(usageBefore, 95)),
        afterP95: Math.round(percentile(usageAfter, 95)),
      },
      profileRefresh: {
        beforeP50: Math.round(percentile(refreshBefore, 50)),
        afterP50: Math.round(percentile(refreshAfter, 50)),
        beforeP95: Math.round(percentile(refreshBefore, 95)),
        afterP95: Math.round(percentile(refreshAfter, 95)),
      },
    };

    if (process.env.BENCH_PRINT === '1') {
      console.log('BENCH_SUMMARY', JSON.stringify(summary));
    }

    expect(summary.postLibrary.afterP50).toBeLessThan(summary.postLibrary.beforeP50);
    expect(summary.postLibrary.afterP95).toBeLessThan(summary.postLibrary.beforeP95);
    expect(summary.usageWith8Legacy.afterP50).toBeLessThan(summary.usageWith8Legacy.beforeP50);
    expect(summary.usageWith8Legacy.afterP95).toBeLessThan(summary.usageWith8Legacy.beforeP95);
    expect(summary.profileRefresh.afterP50).toBeLessThan(summary.profileRefresh.beforeP50);
    expect(summary.profileRefresh.afterP95).toBeLessThan(summary.profileRefresh.beforeP95);
  }, 30_000);
});
