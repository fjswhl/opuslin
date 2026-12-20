import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { accountApi } from '../../worker/accounts';
import type { AccountEnv } from '../../worker/auth';
import { dailyLimit, maintainLibrary, shareLimit } from '../../worker/library';
import { sharedPerformance } from '../../worker/sharedPerformance';
import {
  createAccountD1,
  createClerkTokenFactory,
  createMemoryR2,
  type ClerkTestTokens,
} from '../helpers/cloudflare';
import { makeMinimalMidi, makeMinimalMp3 } from '../helpers/musicFixtures';

const APP_ORIGIN = 'https://opuslin.uk';

function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

async function buildMultipartRequest(
  url: string,
  form: FormData,
  headers: Record<string, string> = {},
): Promise<Request> {
  // Serialize FormData first so Content-Length is accurately set just like a real browser upload.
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
      ...headers,
    },
    body,
  });
}

describe('worker/accounts, library & sharedPerformance (SQLite D1 + R2 integration)', () => {
  let db: ReturnType<typeof createAccountD1>;
  let bucket: ReturnType<typeof createMemoryR2>;
  let clerk: ClerkTestTokens;
  let env: AccountEnv;
  let ownerToken: string;
  let otherToken: string;

  beforeEach(async () => {
    db = createAccountD1();
    bucket = createMemoryR2();
    clerk = await createClerkTokenFactory('clerk.opuslin.test', APP_ORIGIN);
    env = {
      DB: db,
      PRIVATE_SCORES: bucket,
      APP_ORIGIN,
      CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
      CLERK_JWT_KEY: clerk.jwtKey,
    };
    ownerToken = await clerk.sign({ sub: 'user_owner01' });
    otherToken = await clerk.sign({ sub: 'user_other02' });
  });

  it('exposes Clerk publishableKey on primary origin but disables accounts on backup origin m.opuslin.uk', async () => {
    const primary = await accountApi(new Request(`${APP_ORIGIN}/api/account/options`), env);
    expect(primary.status).toBe(200);
    expect(primary.headers.get('cache-control')).toContain('public');
    expect(primary.headers.get('cache-control')).toContain('max-age=3600');
    expect(await primary.json()).toEqual({ publishableKey: clerk.publishableKey });

    const backup = await accountApi(new Request('https://m.opuslin.uk/api/account/options'), env);
    expect(backup.status).toBe(200);
    expect(backup.headers.get('cache-control')).toContain('public');
    expect(await backup.json()).toEqual({ publishableKey: null });

    const backupLibrary = await accountApi(
      new Request('https://m.opuslin.uk/api/library', { headers: { Authorization: `Bearer ${ownerToken}` } }),
      env,
    );
    expect(backupLibrary.status).toBe(503);
    expect(backupLibrary.headers.get('cache-control')).toBe('private, no-store');
  });

  it('blocks cross-site fetches, foreign origins on writes, and unauthenticated requests', async () => {
    const crossSite = await accountApi(
      new Request(`${APP_ORIGIN}/api/library`, {
        headers: { 'Sec-Fetch-Site': 'cross-site', Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(crossSite.status).toBe(403);

    const wrongOriginPost = await accountApi(
      new Request(`${APP_ORIGIN}/api/library`, {
        method: 'POST',
        headers: { Origin: 'https://attacker.example', Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(wrongOriginPost.status).toBe(403);

    const unauth = await accountApi(new Request(`${APP_ORIGIN}/api/library`), env);
    expect(unauth.status).toBe(401);
  });

  it('saves, deduplicates, reads, isolates across users, and deletes private scores with MIDI takes', async () => {
    const lySource = '\\version "2.24.0"\n\\score { { c4 d e f } }';
    const midiBytes = makeMinimalMidi([{ pitch: 60 }, { pitch: 64 }]);
    const makeForm = () => {
      const form = new FormData();
      form.set('title', 'Nocturne Op. 9 No. 2');
      form.set('source', new File([lySource], 'nocturne.ly'));
      form.set('performance', new File([midiBytes], 'take.mid'));
      return form;
    };

    const created = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, makeForm(), {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(created.status).toBe(201);
    const { id, ready } = (await created.json()) as { id: string; ready: boolean };
    expect(id).toMatch(/^[a-f0-9]{64}$/);
    expect(ready).toBe(true);

    // Idempotent retry returns 200 with the same ID
    const retry = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, makeForm(), {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual({ id, ready: true });

    // Owner sees item and can download source & performance
    const ownerList = await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library`, { headers: { Authorization: `Bearer ${ownerToken}` } }),
        env,
      )
    ).json();
    expect(ownerList).toHaveLength(1);

    const downloadedSource = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/source`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(downloadedSource.status).toBe(200);
    expect(await downloadedSource.text()).toBe(lySource);

    // Other user cannot see or read owner's private files (IDOR protection)
    const otherList = await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library`, { headers: { Authorization: `Bearer ${otherToken}` } }),
        env,
      )
    ).json();
    expect(otherList).toEqual([]);

    const stolen = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/source`, {
        headers: { Authorization: `Bearer ${otherToken}` },
      }),
      env,
    );
    expect(stolen.status).toBe(404);

    // Usage reflects stored bytes and SQLite trigger-recorded daily save count
    const stats = (await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library/usage`, {
          headers: { Authorization: `Bearer ${ownerToken}` },
        }),
        env,
      )
    ).json()) as { used: number; today: number; shared: number };
    expect(stats.used).toBe(lySource.length + midiBytes.byteLength);
    expect(stats.today).toBe(1);
    expect(stats.shared).toBe(0);

    // Owner deletes item -> DB row & R2 objects removed
    const removed = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(removed.status).toBe(204);
    expect(bucket.store.size).toBe(0);
  });

  it('enforces two-phase MP3 upload integrity, byte-range streaming, XSS escaping, and share revocation/rotation', async () => {
    const mp3 = makeMinimalMp3(32);
    const mp3Sha = sha256Hex(mp3);
    const form = new FormData();
    form.set('title', '<script>alert("xss")</script> Étude');
    form.set('source', new File(['\\score { { c4 } }'], 'etude.ly'));
    form.set('performance', new File([makeMinimalMidi()], 'take.mid'));
    form.set('audio_sha256', mp3Sha);
    form.set('take_label', 'Live <Take> "1"');

    const initResp = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(initResp.status).toBe(201);
    const { id, ready } = (await initResp.json()) as { id: string; ready: boolean };
    expect(ready).toBe(false);

    // Incomplete recording cannot be published yet
    const prematureShare = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(prematureShare.status).toBe(404);

    // Wrong Content-Type rejected with 415
    const wrongMime = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/audio`, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'audio/wav',
          'Content-Length': String(mp3.byteLength),
        },
        body: mp3,
      }),
      env,
    );
    expect(wrongMime.status).toBe(415);

    // Upload valid MP3 -> completes entry
    const uploadResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/audio`, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          Authorization: `Bearer ${ownerToken}`,
          'Content-Type': 'audio/mpeg',
          'Content-Length': String(mp3.byteLength),
        },
        body: mp3,
      }),
      env,
    );
    expect(uploadResp.status).toBe(200);
    expect(await uploadResp.json()).toEqual({ id, ready: true });

    // Publish share link
    const published = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(published.status).toBe(200);
    const { share_id } = (await published.json()) as { share_id: string };
    expect(share_id).toMatch(/^[a-f0-9]{32}$/);

    // Public share page escapes HTML, sets strict CSP/noindex/no-referrer headers
    const sharePage = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${share_id}`, { headers: { 'Accept-Language': 'en-US' } }),
      env,
    );
    expect(sharePage.status).toBe(200);
    expect(sharePage.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(sharePage.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(sharePage.headers.get('X-Frame-Options')).toBe('DENY');
    const html = await sharePage.text();
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

    // Recording share keeps MIDI private (404) while serving MP3 with Range support (206 & 416)
    expect(
      (await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/performance`), env)).status,
    ).toBe(404);

    const rangeResp = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${share_id}/audio`, { headers: { Range: 'bytes=4-9' } }),
      env,
    );
    expect(rangeResp.status).toBe(206);
    expect(rangeResp.headers.get('Content-Range')).toBe('bytes 4-9/32');
    expect(new Uint8Array(await rangeResp.arrayBuffer())).toEqual(mp3.slice(4, 10));

    const badRange = await sharedPerformance(
      new Request(`${APP_ORIGIN}/p/${share_id}/audio`, { headers: { Range: 'bytes=999-1000' } }),
      env,
    );
    expect(badRange.status).toBe(416);

    // Revoke share -> public audio immediately returns 404, re-publish rotates share_id
    await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect((await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/audio`), env)).status).toBe(404);

    const rotated = (await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library/${id}/share`, {
          method: 'POST',
          headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
        }),
        env,
      )
    ).json()) as { share_id: string };
    expect(rotated.share_id).not.toBe(share_id);
  });

  it('supports MIDI-only shares redirecting to /studio/:id and one-time notation attachment', async () => {
    const midiBytes = makeMinimalMidi([{ pitch: 67 }]);
    const form = new FormData();
    form.set('title', 'MIDI Study');
    form.set('performance', new File([midiBytes], 'study.mid'));

    const saved = (await (
      await accountApi(
        await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
          Authorization: `Bearer ${ownerToken}`,
        }),
        env,
      )
    ).json()) as { id: string };

    // Attach gzipped notation once
    const gz = new Uint8Array([31, 139, 8, 0, 1, 2, 3, 4]);
    const attach = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${saved.id}/notation`, {
        method: 'PUT',
        headers: {
          Origin: APP_ORIGIN,
          Authorization: `Bearer ${ownerToken}`,
          'Content-Length': String(gz.byteLength),
        },
        body: gz,
      }),
      env,
    );
    expect(attach.status).toBe(200);

    // Publish MIDI share -> /p/:shareId redirects to /studio/:shareId
    const { share_id } = (await (
      await accountApi(
        new Request(`${APP_ORIGIN}/api/library/${saved.id}/share`, {
          method: 'POST',
          headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
        }),
        env,
      )
    ).json()) as { share_id: string };

    const redirect = await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}`), env);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('Location')).toBe(`/studio/${share_id}`);

    const publicMidi = await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/performance`), env);
    expect(publicMidi.status).toBe(200);
    expect(publicMidi.headers.get('Content-Type')).toBe('audio/midi');
    expect(new Uint8Array(await publicMidi.arrayBuffer())).toEqual(midiBytes);

    const publicNotation = await sharedPerformance(new Request(`${APP_ORIGIN}/p/${share_id}/notation`), env);
    expect(publicNotation.status).toBe(200);
    expect(new Uint8Array(await publicNotation.arrayBuffer())).toEqual(gz);
  });

  it('enforces daily save limit, share limit, account closure lock, and scheduled maintenance cleanup', async () => {
    const today = Math.floor(Date.now() / 86_400_000);
    // Exhaust daily save limit (50) for owner
    db.rawDb
      .prepare('INSERT INTO library_saves(owner, day, saves) VALUES (?, ?, ?)')
      .run('user_owner01', today, dailyLimit);

    const form = new FormData();
    form.set('title', 'Over Daily Quota');
    form.set('performance', new File([makeMinimalMidi()], 'over.mid'));
    const blocked = await accountApi(
      await buildMultipartRequest(`${APP_ORIGIN}/api/library`, form, {
        Authorization: `Bearer ${ownerToken}`,
      }),
      env,
    );
    expect(blocked.status).toBe(409);
    expect(await blocked.json()).toEqual({ code: 'library_limit' });

    // Seed 20 shared scores + 1 unshared score -> 21st share hits share_limit
    for (let i = 0; i < shareLimit + 1; i++) {
      const id = i.toString(16).padStart(64, '0');
      const share = i < shareLimit ? i.toString(16).padStart(32, 'a') : null;
      db.rawDb
        .prepare(
          'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes,share_id) VALUES (?,?,?,?,1,?,1,100,?)',
        )
        .run(id, 'user_owner01', `Track ${i}`, '', Date.now(), share);
    }
    const lastId = shareLimit.toString(16).padStart(64, '0');
    const overShare = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/${lastId}/share`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(overShare.status).toBe(409);
    expect(await overShare.json()).toEqual({ code: 'share_limit' });

    // Request account closure -> revokes all shares and blocks writes
    const closeResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/closure`, {
        method: 'POST',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(closeResp.status).toBe(202);
    const remainingShares = await db
      .prepare('SELECT COUNT(share_id) AS n FROM saved_scores WHERE user_id=?')
      .bind('user_owner01')
      .first<number>('n');
    expect(remainingShares).toBe(0);

    // Cancel closure while processing = 0
    const cancelResp = await accountApi(
      new Request(`${APP_ORIGIN}/api/library/closure`, {
        method: 'DELETE',
        headers: { Origin: APP_ORIGIN, Authorization: `Bearer ${ownerToken}` },
      }),
      env,
    );
    expect(cancelResp.status).toBe(204);

    // Seed a stale incomplete upload (> 25h old) + an old library_saves row -> cron cleans both
    const staleId = 'f'.repeat(64);
    await bucket.put(`user_owner01/${staleId}/source`, 'stale');
    db.rawDb
      .prepare(
        'INSERT INTO saved_scores(id,user_id,title,filename,has_performance,created_at,ready,stored_bytes) VALUES (?,?,?,?,0,?,-1,100)',
      )
      .run(staleId, 'user_owner01', 'Stale', 'stale.ly', Date.now() - 90_000_000);
    db.rawDb
      .prepare('INSERT INTO library_saves(owner, day, saves) VALUES (?, ?, 3)')
      .run('user_old', today - 2);

    await maintainLibrary(env);

    expect(
      await db.prepare('SELECT id FROM saved_scores WHERE id=?').bind(staleId).first(),
    ).toBeNull();
    expect(await bucket.head(`user_owner01/${staleId}/source`)).toBeNull();
    expect(
      await db.prepare('SELECT * FROM library_saves WHERE owner=?').bind('user_old').first(),
    ).toBeNull();
  });
});
