# Opuslin Testing Architecture

Opuslin uses a four-layer automated testing pyramid designed for fast local feedback, high signal-to-noise ratio, and deterministic CI verification across the browser engine, Cloudflare Worker backend, React design system, and responsive web UI.

## Quick Commands

| Command | Scope | Speed |
| --- | --- | --- |
| `npm test` | All Vitest projects (`unit` + `worker` + `component`) | ~2–3s |
| `npm run test:watch` | Interactive Vitest watch mode | instant |
| `npm run test:unit` | Pure engine, music theory, DSP, routing, store & i18n contracts | <1s |
| `npm run test:worker` | Cloudflare Worker HTTP, auth, SQLite D1 migrations, R2 & caching | <1s |
| `npm run test:component` | React 19 + Radix UI design system & `axe-core` WCAG tests | ~2s |
| `npm run test:e2e` | Playwright E2E across `1280×800`, `390×844` and `320×568` viewports | ~15s |
| `npm run test:e2e:ui` | Playwright interactive UI debugger | interactive |
| `npm run typecheck` | Static UI/CSS AST guards (`check-controls.mjs`) + `tsc` (app, worker, tests) | ~4s |
| `npm run test:all` | Full local verification pipeline (`typecheck` → `test` → `build` → `test:e2e`) | ~30s |

## Testing Pyramid

### 1. Static & Contract Guards (`npm run typecheck`)
- `scripts/check-controls.mjs`: TypeScript AST enforcement preventing native `<select>` / unstyled `<input>` leaks, Tailwind v4 `@layer components` layout conflicts on `<Button>`/`<Card>`, nested interactive controls, legacy hash hrefs, and stale `discover-showcase.json`.
- Strict TypeScript compilation across four isolated targets: `tsconfig.json` (`src/`), `tsconfig.worker.json` (`worker/`), `tsconfig.test.json` (`tests/unit`, `tests/component`, `tests/e2e`), and `tsconfig.test.worker.json` (`tests/worker`).

### 2. Unit & Property-Based Tests (`tests/unit/`, Vitest `unit` project)
- Runs in `node` environment with deterministic polyfills (`tests/setup/unit.ts`).
- Uses `fast-check` property-based testing for mathematical & musical invariants (circle-of-fifths transpositions, modal signatures, repeat expansion DoS bounds, Transkun ContinuousBernoulli & non-overlap guarantees, URL canonicalization idempotence, key-choice serialization roundtrips).
- Enforces full cross-locale dictionary integrity across `en`, `zh-TW`, `ja`, `ko`, `de`, and `fr` (exact key parity and `{0}` placeholder parity).

### 3. Cloudflare Worker Integration Tests (`tests/worker/`, Vitest `worker` project)
- Exercises `worker/index.ts`, `accounts.ts`, `auth.ts`, `catalog.ts`, `discovery.ts`, `library.ts`, `limits.ts`, `playback.ts`, `sharedPerformance.ts`, and `i18n.ts` directly in-process.
- Shared harness in `tests/helpers/cloudflare.ts`:
  - **`createAccountD1()` / `createCatalogD1()`**: backed by Node's built-in `node:sqlite` (`DatabaseSync(':memory:')`) executing the real `migrations/*.sql` and `catalog/migrations/*.sql` schemas, triggers, constraints, and partial unique indexes.
  - **`createMemoryR2()`**: implements `R2Bucket` with SHA-256 verification, HTTP byte-range slicing, ETag preconditions, and custom metadata.
  - **`createClerkTokenFactory()`**: mints real RS256 Clerk-shaped session JWTs via `jose` to test signature, expiry, `azp`, issuer, `sts: pending`, and subject validation.
  - **`tests/setup/worker.ts`**: polyfills Cloudflare's `caches.default` and `FixedLengthStream` so edge caching and byte-range streaming execute end-to-end.

### 4. React Component & Accessibility Tests (`tests/component/`, Vitest `component` project)
- Runs in `jsdom` with `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, and `axe-core` (`tests/helpers/a11y.ts`).
- Tests shared Pianora design system components (`Button`, `Select`, `Checkbox`, `Slider`, `Input`, `Textarea`, `Card`, `Alert`, `Progress`) and domain music components (`KeySignature`, `PieceHeading`) for keyboard navigation, focus restoration, ARIA semantics, and WCAG 2.2 compliance.

### 5. Cross-Viewport Playwright E2E Tests (`tests/e2e/`, `playwright.config.ts`)
- Runs against a production build (`vite preview`, or an external server via `PLAYWRIGHT_BASE_URL`) across three projects:
  - `desktop` (`1280×800`)
  - `mobile-390` (`390×844`, touch)
  - `mobile-320` (`320×568`, touch)
- Shared fixture (`tests/e2e/fixtures.ts`) automatically fails any test on uncaught `pageerror`, verifies zero horizontal overflow (`scrollWidth <= innerWidth`), enforces zero visible native `<select>` controls, enforces the Discover network budget (no `albums.json` or `openings.json` on initial load), and runs `@axe-core/playwright` WCAG 2.2 AA scans.
- Locally falls back to system Chrome when Playwright's bundled Chromium has not been installed; CI always runs Playwright-managed Chromium (`npx playwright install --with-deps chromium`).

## CI Pipeline

- **`.github/workflows/ci.yml`** runs on every PR and `main` push with three parallel jobs:
  1. `typecheck` — static AST guards + all 3 `tsconfig` targets
  2. `vitest` — `unit` + `worker` + `component` suites (uploads JUnit report)
  3. `e2e` — production build + Playwright across desktop, `390px`, and `320px` (uploads HTML report & failure traces)
- **`.github/workflows/accounts.yml`** continues to run real local `wrangler dev` + D1/R2 regression checks via `scripts/ci-accounts.sh`.
- **`.github/workflows/deploy.yml`** gates production Cloudflare deployment on both `ci` and `accounts`.

## Legacy `scripts/verify-*.py` Audit

An inventory of the 73 legacy `scripts/verify-*` scripts shows:
- **7 active in CI** (`scripts/ci-accounts.sh`): `verify-static-delivery.mjs`, `verify-accounts.py`, `verify-release.py`, `verify-library-controls.py`, `verify-catalog.py`, `verify-collections.py`, and optional `verify-saved-notation.py`.
- **43 scripts reference deprecated hash routes** (`/#editor`, `/#studio`, `/#listen`, etc., e.g. `verify-controls.py`, `verify-player.py`, `verify-transpose.py`, `verify-follow-score.py`). Treat these as historical reference scripts rather than active regressions; migrate high-value scenarios incrementally into `tests/e2e/` or `tests/unit/` when touching those subsystems.
- **Standalone offline benchmarks/preflights** (`scripts/repertoire/check.mjs`, `scripts/score-follow/benchmark.mjs`, `scripts/score-identify/benchmark_id.mjs`, `scripts/benchmark-listening.py`) remain useful for ML/audio quality evaluation outside unit CI.
