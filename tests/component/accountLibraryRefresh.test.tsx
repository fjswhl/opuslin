import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  ClerkFailed: () => null,
  SignIn: () => null,
  useAuth: () => ({
    isLoaded: true,
    userId: 'user_test_refresh',
    getToken: vi.fn().mockResolvedValue('tok_test'),
  }),
  useClerk: () => ({ signOut: vi.fn() }),
  useUser: () => ({ user: { primaryEmailAddress: { emailAddress: 'pianist@example.com' } } }),
}));

vi.mock('@/lib/analytics', () => ({
  identifySignedInUser: vi.fn().mockResolvedValue(undefined),
  resetSignedInUser: vi.fn(),
  trackAccountClosure: vi.fn(),
  trackAuthCompleted: vi.fn(),
  trackCloudItemSaved: vi.fn(),
  trackPieceOpened: vi.fn(),
  trackShareCreated: vi.fn(),
}));

import AccountLibrary from '@/components/AccountLibrary';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('AccountLibrary PrivateLibrary.refresh()', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('dispatches GET /api/library and GET /api/library/usage concurrently on mount', async () => {
    const libraryDeferred = createDeferred<Response>();
    const usageDeferred = createDeferred<Response>();
    const requestedUrls: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requestedUrls.push(url);
      if (url === '/api/library') return libraryDeferred.promise;
      if (url === '/api/library/usage') return usageDeferred.promise;
      throw new Error(`Unexpected fetch URL: ${url}`);
    });

    render(<AccountLibrary publishableKey="pk_test_fake" search="" />);

    // Both requests must be dispatched before either response resolves.
    await waitFor(() => {
      expect(requestedUrls).toContain('/api/library');
      expect(requestedUrls).toContain('/api/library/usage');
    });
    expect(requestedUrls.slice(0, 2).sort()).toEqual(['/api/library', '/api/library/usage']);

    libraryDeferred.resolve(
      Response.json([
        {
          id: 'a'.repeat(64),
          title: 'Clair de Lune',
          filename: 'clair.ly',
          has_performance: 0,
          has_audio: 0,
          take_label: null,
          share_id: null,
          created_at: Date.now(),
        },
      ]),
    );
    usageDeferred.resolve(
      Response.json({
        used: 2048,
        capacity: 512 * 1024 * 1024,
        today: 1,
        dailyLimit: 50,
        shared: 0,
        shareLimit: 20,
        closing: null,
        processing: 0,
      }),
    );

    expect(await screen.findByText('Clair de Lune')).toBeInTheDocument();
  });
});
