import { annotationLimit, audioLimit, capacity, legacyQuery, measureLegacy, removeCloudItem, reserve, shareLimit, usage, type LegacyRow } from './library';
import { writeLimit } from './limits';
import { resolveLocale, workerMessage } from './i18n';
import { recordedAudio } from './sharedPerformance';
import { signedInOwner, type AccountEnv } from './auth';
import { computeWeakEtag, matchesIfNoneMatch } from './catalog';

const maxScoreSize = 12 * 1024 * 1024;
const annotationScoreKeyPattern = /^(?:catalog:[\w-]{1,128}|file:[a-f0-9]{64})$/;

export async function accountApi(request: Request, env: AccountEnv): Promise<Response> {
  const headers = {
    'Cache-Control': 'private, no-store',
    'CDN-Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    Vary: 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site',
  };
  const json = (data: unknown, status = 200) => Response.json(data, { status, headers });
  const { hostname, pathname: path } = new URL(request.url);
  const locale = resolveLocale(request.headers.get('accept-language'), 'en');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return json({ error: workerMessage(locale, '请求来源无效') }, 403);
  }
  // The public backup has a different browser origin. Keep private library
  // access and Clerk sign-in on the original site, including via EdgeOne.
  const publishableKey = hostname !== 'm.opuslin.uk' && env.DB && env.PRIVATE_SCORES && env.APP_ORIGIN
    ? env.CLERK_PUBLISHABLE_KEY : undefined;
  if (path === '/api/account/options') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
    }
    const body = JSON.stringify({ publishableKey: publishableKey ?? null });
    const etag = computeWeakEtag(body);
    const optionHeaders = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, must-revalidate',
      'CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      Vary: 'Sec-Fetch-Site',
    };
    if (matchesIfNoneMatch(request.headers.get('if-none-match'), etag)) {
      return new Response(null, {
        status: 304,
        headers: {
          'Cache-Control': optionHeaders['Cache-Control'],
          'CDN-Cache-Control': optionHeaders['CDN-Cache-Control'],
          ETag: etag,
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin',
          Vary: 'Sec-Fetch-Site',
        },
      });
    }
    return new Response(request.method === 'HEAD' ? null : body, {
      status: 200,
      headers: optionHeaders,
    });
  }
  if (!/^\/api\/library(?:\/|$)/.test(path)) return json({ error: workerMessage(locale, '未找到接口') }, 404);
  if (!publishableKey) return json({ error: workerMessage(locale, '账户服务尚未启用') }, 503);
  if (!['GET','HEAD'].includes(request.method) && request.headers.get('origin') !== env.APP_ORIGIN)
    return json({ error: workerMessage(locale, '请求来源无效') }, 403);
  let owner: string | null;
  try { owner = await signedInOwner(request, env); }
  catch { return json({ error: workerMessage(locale, '请求未完成，请重试。') }, 503); }
  if (!owner) return json({ error: workerMessage(locale, '请先登录') }, 401);
  const db = env.DB!, bucket = env.PRIVATE_SCORES!;
  const library = { db,bucket,owner };
  const empty = () => new Response(null,{status:204,headers});
  const full = () => json({code:'library_limit'},409);
  const unavailable = () => json({code:'unavailable'},503);
  const notFound = () => json({ error: workerMessage(locale, '未找到作品') }, 404);
  if (path === '/api/library/closure') {
    if (request.method === 'POST') {
      const batch = await db.batch([
        db.prepare('INSERT OR IGNORE INTO account_closures (owner,requested_at) VALUES (?,?)').bind(owner,Date.now()),
        db.prepare('UPDATE saved_scores SET share_id=NULL WHERE user_id=? AND share_id IS NOT NULL').bind(owner),
      ]);
      if (batch[0].meta.changes) console.warn('New account closure request');
      return json({requested:true},202);
    }
    if (request.method === 'DELETE') {
      const cancelled=await db.prepare('DELETE FROM account_closures WHERE owner=? AND processing=0').bind(owner).run();
      return cancelled.meta.changes ? empty() : json({code:'closure_processing'},409);
    }
    return json({code:'method'},405);
  }
  const remove = /^\/api\/library\/([a-f0-9]{64})$/.exec(path);
  if (remove && request.method==='DELETE') {
    return await removeCloudItem(library,remove[1]) ? empty() : notFound();
  }
  if (path==='/api/library/usage' && request.method==='GET') {
    if (!await measureLegacy(library)) return unavailable();
    return json(await usage(db,owner));
  }
  if (['POST','PUT'].includes(request.method)) {
    if (env.PAUSE_SHARING==='1' && path.endsWith('/share')) return unavailable();
    const stopped = await writeLimit(env,owner);
    if (stopped) return stopped;
    const [closing, legacy] = await db.batch([
      db.prepare('SELECT 1 FROM account_closures WHERE owner=?').bind(owner),
      legacyQuery(db, owner),
    ]);
    if (closing.results.length) return json({code:'closing'},409);
    if (!await measureLegacy(library, legacy.results as LegacyRow[])) return unavailable();
  }
  if (path === '/api/library/annotations') {
    const scoreKey = new URL(request.url).searchParams.get('score') ?? '';
    if (!annotationScoreKeyPattern.test(scoreKey)) {
      return json({ error: 'Invalid score key' }, 400);
    }
    if (request.method === 'GET') {
      const row = await db.prepare(
        'SELECT payload, updated_at FROM score_annotations WHERE user_id=? AND score_key=?',
      ).bind(owner, scoreKey).first<{ payload: string; updated_at: number }>();
      if (!row) return json({ version: 1, scoreKey, updatedAt: 0, items: [] });
      try {
        return json(JSON.parse(row.payload));
      } catch {
        return json({ version: 1, scoreKey, updatedAt: 0, items: [] });
      }
    }
    if (request.method === 'PUT') {
      const rawText = await request.text();
      const bytes = new TextEncoder().encode(rawText).byteLength;
      if (bytes === 0 || bytes > annotationLimit) {
        return json({ error: 'Invalid annotation payload size' }, 413);
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return json({ error: 'Invalid JSON payload' }, 400);
      }
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        (parsed as Record<string, unknown>).version !== 1 ||
        (parsed as Record<string, unknown>).scoreKey !== scoreKey ||
        !Array.isArray((parsed as Record<string, unknown>).items)
      ) {
        return json({ error: 'Invalid annotation document' }, 400);
      }
      const rawUpdatedAt = (parsed as Record<string, unknown>).updatedAt;
      const updatedAt =
        typeof rawUpdatedAt === 'number' && Number.isFinite(rawUpdatedAt) && rawUpdatedAt >= 0
          ? Math.floor(rawUpdatedAt)
          : Date.now();
      const [savedSum, annSum, existingRow] = await db.batch([
        db.prepare('SELECT COALESCE(SUM(stored_bytes+notation_bytes),0) AS total FROM saved_scores WHERE user_id=?').bind(owner),
        db.prepare('SELECT COALESCE(SUM(bytes),0) AS total FROM score_annotations WHERE user_id=?').bind(owner),
        db.prepare('SELECT bytes FROM score_annotations WHERE user_id=? AND score_key=?').bind(owner, scoreKey),
      ]);
      const currentSaved = Number((savedSum.results[0] as { total?: number } | undefined)?.total ?? 0);
      const currentAnn = Number((annSum.results[0] as { total?: number } | undefined)?.total ?? 0);
      const existingBytes = Number((existingRow.results[0] as { bytes?: number } | undefined)?.bytes ?? 0);
      if (currentSaved + currentAnn - existingBytes + bytes > capacity) {
        return full();
      }
      await db.prepare(
        `INSERT INTO score_annotations (user_id, score_key, payload, bytes, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(user_id, score_key) DO UPDATE SET
           payload=excluded.payload,
           bytes=excluded.bytes,
           updated_at=excluded.updated_at`,
      ).bind(owner, scoreKey, rawText, bytes, updatedAt).run();
      return json({ scoreKey, updatedAt, synced: true });
    }
    if (request.method === 'DELETE') {
      const stopped = await writeLimit(env, owner);
      if (stopped) return stopped;
      await db.prepare('DELETE FROM score_annotations WHERE user_id=? AND score_key=?')
        .bind(owner, scoreKey).run();
      return empty();
    }
    return json({ code: 'method' }, 405);
  }
  if (path === '/api/library' && request.method === 'GET') {
    const { results } = await db.prepare(
      'SELECT id, title, filename, has_performance, audio_sha256 IS NOT NULL AS has_audio, take_label, share_id, created_at FROM saved_scores WHERE user_id=? AND ready=1 ORDER BY created_at DESC',
    ).bind(owner).all();
    return json(results);
  }
  if (path === '/api/library' && request.method === 'POST') {
    const length = Number(request.headers.get('content-length'));
    if (!length || length > maxScoreSize) return json({ error: workerMessage(locale, '单次保存上限为 12 MB') }, 413);
    let form: FormData;
    try { form = await request.formData(); } catch { return json({ error: workerMessage(locale, '文件格式无效') }, 400); }
    const source = form.get('source'), midi = form.get('performance'), title = form.get('title');
    const audioHash = form.get('audio_sha256'), label = form.get('take_label');
    if (audioHash !== null && (typeof audioHash !== 'string' || !/^[a-f0-9]{64}$/.test(audioHash) ||
        !(midi instanceof File) || typeof label !== 'string' || label.length > 200)) return json({ error: 'Invalid recording' }, 400);
    const notation = form.get('notation');
    if (notation !== null && (!(notation instanceof File) || !notation.size || !(midi instanceof File) || audioHash !== null))
      return json({error:'Invalid performance notation'},400);
    const midiOnly = source === null && midi instanceof File && audioHash === null;
    if (label !== null && (typeof label !== 'string' || label.length > 200)) return json({error:'Invalid take label'},400);
    if ((!midiOnly && (!(source instanceof File) || !source.size || !/\.(ly|txt|mid|midi|musicxml|xml|mxl)$/i.test(source.name)
      || source.name.length > 255)) || typeof title !== 'string' || !title.trim() || title.length > 200
      || (midi !== null && (!(midi instanceof File) || !midi.size)))
      return json({ error: workerMessage(locale, '乐谱文件或名称无效') }, 400);
    // A retry (including two tabs saving the same take) completes the same private entry.
    const digest = async (bytes: BufferSource) =>
      Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
    const [sourceBytes, midiBytes, notationBytes] = await Promise.all([
      source instanceof File ? source.arrayBuffer() : null,
      midi instanceof File ? midi.arrayBuffer() : null,
      notation instanceof File ? notation.arrayBuffer() : null,
    ]);
    if (midiOnly && (!midiBytes || midiBytes.byteLength < 14 ||
        new DataView(midiBytes).getUint32(0) !== 0x4d546864)) return json({error:'Invalid MIDI'},400);
    const filename = source instanceof File ? source.name : '';
    const [sourceHash, takeHash, notationHash] = await Promise.all([
      sourceBytes ? digest(sourceBytes) : '',
      midiBytes ? digest(midiBytes) : '',
      notationBytes ? digest(notationBytes) : '',
    ]);
    const identity = [owner, title.trim(), filename, sourceHash, takeHash];
    if (midiOnly) identity.push(String(label ?? ''));
    if (notation instanceof File) identity.push(notationHash);
    if (audioHash) identity.push(audioHash, String(label));
    const id = await digest(new TextEncoder().encode(JSON.stringify(identity)));
    const prefix = `${owner}/${id}`;
    const row = await reserve(db,owner,{
      id,filename,title:title.trim(),midi:Boolean(midi),hash:audioHash,label,
      size:(sourceBytes?.byteLength ?? 0)+(midiBytes?.byteLength ?? 0)+(audioHash ? audioLimit : 0),
      notation:notationBytes?.byteLength ?? 0,
    });
    if (!row) return full();
    if (row.ready === -2) return json({code:'deleting'},409);
    if (row.ready === 1) return json({ id, ready: true });
    if (row?.ready === -1) return json({ id, ready: false });
    const uploads: Promise<unknown>[] = [];
    if (sourceBytes) uploads.push(bucket.put(prefix + '/source', sourceBytes));
    if (midiBytes) uploads.push(bucket.put(prefix + '/performance', midiBytes));
    if (notationBytes) uploads.push(bucket.put(prefix + '/notation', notationBytes));
    await Promise.all(uploads);
    await db.prepare('UPDATE saved_scores SET ready=? WHERE id=? AND user_id=? AND ready=0 AND created_at=?')
      .bind(audioHash ? -1 : 1,id,owner,row.created_at).run();
    return json({ id, ready: !audioHash },201);
  }
  const action = /^\/api\/library\/([a-f0-9]{64})\/(share|audio)$/.exec(path);
  if (action) {
    const id = action[1];
    const row = await db.prepare('SELECT has_performance,audio_sha256,ready FROM saved_scores WHERE id=? AND user_id=?')
      .bind(id, owner).first<{has_performance:number;audio_sha256:string|null;ready:number}>();
    if (!row?.has_performance || (action[2] === 'audio' && !row.audio_sha256)) return json({ error: 'Recording not found' }, 404);
    const key = owner + '/' + id + '/audio';
    if (action[2] === 'audio' && request.method === 'PUT') {
      if (row.ready === 1) return json({ id, ready:true });
      if (row.ready !== -1) return json({error:'Upload the score first'},409);
      const size = Number(request.headers.get('content-length'));
      if (!Number.isSafeInteger(size) || size < 4 || size > audioLimit || !request.body) return json({ error:'Invalid audio size' }, 413);
      if (request.headers.get('content-type') !== 'audio/mpeg') return json({error:'Expected MP3'},415);
      // R2 validates the digest while streaming; incomplete uploads never become visible.
      await bucket.put(key, request.body, { sha256: row.audio_sha256!, httpMetadata:{contentType:'audio/mpeg'} });
      const prefix = await bucket.get(key, {range:{offset:0,length:4}});
      const bytes = prefix && new Uint8Array(await prefix.arrayBuffer());
      if (!bytes || bytes[0] !== 255 || (bytes[1] & 0xe0) !== 0xe0) {
        await bucket.delete(key);
        return json({error:'Invalid MP3'},400);
      }
      await db.prepare('UPDATE saved_scores SET ready=1,stored_bytes=stored_bytes-?+? WHERE id=? AND user_id=? AND ready=-1')
        .bind(audioLimit,size,id,owner).run();
      return json({id,ready:true});
    }
    if (row.ready !== 1) return json({error:'Recording not found'},404);
    if (action[2] === 'audio' && ['GET','HEAD'].includes(request.method)) return recordedAudio(request,bucket,key);
    if (action[2] === 'share' && request.method === 'POST') {
      const shared = await db.prepare(`UPDATE saved_scores SET share_id=COALESCE(share_id,?1)
        WHERE id=?2 AND user_id=?3 AND ready=1
          AND NOT EXISTS(SELECT 1 FROM account_closures WHERE owner=?3)
          AND (share_id IS NOT NULL OR (SELECT COUNT(share_id) FROM saved_scores WHERE user_id=?3) < ?4)
        RETURNING share_id`).bind(crypto.randomUUID().replaceAll('-',''),id,owner,shareLimit).first<{share_id:string}>();
      return shared ? json(shared) : json({code:'share_limit'},409);
    }
    if (action[2] === 'share' && request.method === 'DELETE') {
      await db.prepare('UPDATE saved_scores SET share_id=NULL WHERE id=? AND user_id=?').bind(id,owner).run();
      return json({ share_id:null });
    }
    return json({error:'Method not allowed'},405);
  }
  const match = /^\/api\/library\/([a-f0-9]{64})\/(source|performance|notation)$/.exec(path);
  if (match && match[2] === 'notation' && request.method === 'PUT') {
    const row = await db.prepare('SELECT id FROM saved_scores WHERE id=? AND user_id=? AND ready=1 AND has_performance=1 AND audio_sha256 IS NULL')
      .bind(match[1], owner).first();
    if (!row) return json({error:'Performance not found'},404);
    const length = Number(request.headers.get('content-length'));
    if (!request.body || !Number.isSafeInteger(length) || length < 1 || length > maxScoreSize) return json({error:'Invalid notation size'},413);
    const key = owner+'/'+match[1]+'/notation';
    if (await bucket.head(key)) return json({ready:true});
    const reserved = await db.prepare(`UPDATE saved_scores SET notation_bytes=?1
      WHERE id=?2 AND user_id=?3 AND ready=1 AND notation_bytes=0
      AND (SELECT COALESCE(SUM(stored_bytes+notation_bytes),0) FROM saved_scores WHERE user_id=?3)+?1<=?4`)
      .bind(length,match[1],owner,capacity).run();
    if (!reserved.meta.changes) return full();
    try { await bucket.put(key, request.body, {onlyIf:{etagDoesNotMatch:'*'}}); }
    catch (error) {
      await db.prepare('UPDATE saved_scores SET notation_bytes=0 WHERE id=? AND user_id=? AND notation_bytes=?')
        .bind(match[1],owner,length).run();
      throw error;
    }
    return json({ready:true});
  }
  if (match && request.method === 'GET') {
    const row = await db.prepare('SELECT filename, has_performance FROM saved_scores WHERE ready=1 AND id=? AND user_id=?')
      .bind(match[1], owner).first<{ filename: string; has_performance: number }>();
    if (row && (match[2] === 'source' || row.has_performance)) {
      const object = await bucket.get(`${owner}/${match[1]}/${match[2]}`);
      if (object) return new Response(object.body, { headers: { ...headers,
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(object.size),
        'Content-Security-Policy': "sandbox; default-src 'none'",
        'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(match[2] === 'source' ? row.filename : match[2] === 'notation' ? 'notation.gz' : 'Opuslin.mid'),
      } });
    }
  }
  return json({ error: workerMessage(locale, '未找到作品') }, 404);
}
