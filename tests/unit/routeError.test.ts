import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  classifyError,
  classifyResponseFailure,
  DetailLoadError,
  isHtmlContentType,
} from '@/lib/routeError';
import { clearPresetCache, getPreset } from '@/engine/presets';
import { useScoreStore } from '@/store/useScoreStore';

describe('routeError classification', () => {
  afterEach(() => {
    clearPresetCache();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('detects HTML content types', () => {
    expect(isHtmlContentType(new Response('<html></html>', { headers: { 'content-type': 'text/html; charset=utf-8' } }))).toBe(true);
    expect(isHtmlContentType(new Response('<html/>', { headers: { 'content-type': 'application/xhtml+xml' } }))).toBe(true);
    expect(isHtmlContentType(new Response('{}', { headers: { 'content-type': 'application/json' } }))).toBe(false);
  });

  it('classifies HTTP status codes and Content-Type mismatches', () => {
    expect(classifyResponseFailure(new Response('Not found', { status: 404 }), 'json')?.kind).toBe('not_found');
    expect(classifyResponseFailure(new Response('Gone', { status: 410 }), 'binary')?.kind).toBe('not_found');
    expect(classifyResponseFailure(new Response('Unavailable', { status: 503 }), 'json')?.kind).toBe('network');
    expect(classifyResponseFailure(new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } }), 'binary')?.kind).toBe('not_found');
    expect(classifyResponseFailure(new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } }), 'json')?.kind).toBe('not_found');
    expect(classifyResponseFailure(new Response('binary', { status: 200, headers: { 'content-type': 'application/octet-stream' } }), 'json')?.kind).toBe('invalid_payload');
    expect(classifyResponseFailure(new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }), 'binary')?.kind).toBe('invalid_payload');
    expect(classifyResponseFailure(new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }), 'json')).toBeNull();
    expect(classifyResponseFailure(new Response(new Uint8Array([1, 2]), { status: 200, headers: { 'content-type': 'audio/midi' } }), 'binary')).toBeNull();
  });

  it('classifies thrown errors by type and online status', () => {
    expect(classifyError(new DetailLoadError('not_found'), false)).toBe('not_found');
    expect(classifyError(new DetailLoadError('invalid_payload'), true)).toBe('invalid_payload');
    expect(classifyError(new TypeError('Failed to fetch'), false)).toBe('offline');
    expect(classifyError(new TypeError('Failed to fetch'), true)).toBe('network');
    expect(classifyError(new SyntaxError('Unexpected token'), true)).toBe('invalid_payload');
  });

  it('classifies getPreset 404, HTML fallback, 503, and malformed JSON', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    fetchSpy.mockResolvedValueOnce(new Response('Not Found', { status: 404 }));
    await expect(getPreset('missing_404')).rejects.toMatchObject({ kind: 'not_found' });

    fetchSpy.mockResolvedValueOnce(
      new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } }),
    );
    await expect(getPreset('missing_html')).rejects.toMatchObject({ kind: 'not_found' });

    fetchSpy.mockResolvedValueOnce(new Response('Service Unavailable', { status: 503 }));
    await expect(getPreset('transient_503')).rejects.toMatchObject({ kind: 'network' });

    fetchSpy.mockResolvedValueOnce(
      new Response('{not-json', { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    await expect(getPreset('broken_json')).rejects.toMatchObject({ kind: 'invalid_payload' });
  });

  it('stores typed errorKind in useScoreStore.selectPreset', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    fetchSpy.mockResolvedValueOnce(new Response('Not Found', { status: 404 }));
    await useScoreStore.getState().selectPreset('nonexistent_score');
    expect(useScoreStore.getState().errorKind).toBe('not_found');

    fetchSpy.mockResolvedValueOnce(new Response('Service Unavailable', { status: 503 }));
    await useScoreStore.getState().selectPreset('transient_score');
    expect(useScoreStore.getState().errorKind).toBe('network');

    vi.stubGlobal('navigator', { onLine: false });
    fetchSpy.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await useScoreStore.getState().selectPreset('offline_score');
    expect(useScoreStore.getState().errorKind).toBe('offline');
  });
});
