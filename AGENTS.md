# Opuslin project rules

## Controls & Design System
- Use the Pianora design system for all user-visible controls, including expanded, selected, disabled and keyboard focus states. Use the shared Select for dropdowns, Checkbox for checkboxes, Slider for sliders, and Input and Textarea for text and numeric entry.
- Do not expose native browser controls, system dropdown menus or the `alert`, `confirm` and `prompt` dialogs. Shared components may use semantic HTML to support keyboard input, forms and assistive technology. For file imports, use a project-styled control to trigger a hidden file input. The operating system’s file picker lets users authorize their selection.
- Never nest interactive elements (`<a>`, `<button>`, `<Button>`) inside another interactive control (except Radix `asChild` slot forwarding).

## Tailwind v4 Cascade & Layout Discipline
- In Tailwind v4, `@layer utilities` always overrides `@layer components`. Shared `<Button>` (`inline-flex items-center justify-center`) and `<Card>` (`flex flex-col`) emit utility classes, so never rely solely on a `@layer components` class to set `display: grid` or `justify-items: center` on `<Button>` or `<Card>` — always pass the matching Tailwind utility (`grid`, `w-full`, `items-center`) directly on the component.
- Never place a horizontal scroll container (`overflow-x: auto`) inside an implicit CSS Grid track without `min-width: 0` (prefer `display: block` on page-level section wrappers) so narrow viewports (`320px`, `390px`) never blow out past `100vw`.
- Keep top-level browsing views (`Discover`, `Browse`, `Composers`, `Albums`, `Works`, `My music`) aligned to the shared `--edge` (`1250px`) frame used by the header and footer so switching primary tabs causes no horizontal layout jump.

## States, Navigation & Localization
- Every empty, unavailable, offline or loading state must render a structured surface (card with clear next-step actions or skeleton rows), never a bare line of text over empty space. Inline status messages with action buttons must sit inside a flex container with gap.
- Do not surface internal curation labels (such as `时期待考订` / unknown period) as top-level primary category buttons alongside historical periods; place them as quiet secondary links instead.
- In `zh-CN`, always display the Chinese work/composer title as the primary heading and keep original titles secondary. Mark short numeric counters (e.g. `0 个音符`) with `whitespace-nowrap`.
- Keep mobile top navigation consistent across views (always keep Discover, Library and My music reachable), and avoid repeating links already visible in the wide desktop header inside the overflow `≡` menu.
- Keep UI copy in domain-split files under `src/i18n/messages/<domain>.ts` (each entry containing all 6 translated locales `en`, `zh-TW`, `ja`, `ko`, `de`, `fr` with keys sorted in strict codepoint order; never recreate monolithic `src/i18n/en.json` or `src/i18n/locales/*.json`). Run `npm run i18n:sort` and `npm run i18n:check` when editing copy.

## Score Hygiene & MusicXML Engraving
- Every new or revised MusicXML/MXL edition must pass `npm run scores:check -- --strict-ornaments --strict-layout <files...>` with empty `ornamentCheck.issues` and `layoutCheck.issues`.
- Strip `<display-step>` and `<display-octave>` from hidden rests (`print-object="no"`) and out-of-range rests (`< 1` or `> 7`), reorder same-measure cross-voice `<wedge type="stop">` after its matching start at the exact tick, close/deduplicate stacked identical `<octave-shift>` spanners, and remove stray `.` or debug `<words>` placeholders.
- Replace MuseScore machine-playback tempo ramps and hidden/off-page metronome clutter with bare `<sound tempo="..."/>` elements so playback timing (`pitchHash`, `eventHash`, `seconds`) stays exact while the printed score remains publication-clean.
- Before publishing a revised score, inspect rendered opening, dense, and closing systems in OSMD / `FollowScorePanel` (including short ragged final lines) across desktop and mobile (`390px`, `320px`).

## Performance & Verification
- Keep the offline PWA core install bundle under `1 MiB` uncompressed (`scripts/pwa-build.mjs`). Split secondary routes and below-the-fold showcases via `routePage`, never fetch `albums.json` or `openings.json` on initial Discover load, and regenerate `catalog/works/discover-showcase.json` (`node --experimental-strip-types scripts/update-discover-showcase.mjs`) when curated repertoire stats change.
- Prefer end-to-end checks in a real browser for control and layout changes. Cover keyboard interaction, touch-sized viewports (`390px` and `320px`) and the relevant application states. Save artifacts that others can review.
- Run `npm run lint` and `npm run format:check` to verify Biome linting and formatting across `src/`, `worker/`, `tests/`, and `scripts/` (use `npm run lint:fix` and `npm run format` to apply automatic fixes).
- `npm run typecheck` checks application pages for native form controls, Tailwind v4 `@layer components` layout conflicts on `<Button>`/`<Card>`, nested interactive controls, Discover showcase integrity, and strict TypeScript (`noUnusedLocals`/`noUnusedParameters`) across app, worker, and test configs.
- Run `npm run setup:runtime`, `npm run verify:sheets`, and `npm run build` locally to match PR CI (`Build & sheet verification`), verify tracked public sheet layouts, and enforce the `1 MiB` uncompressed PWA install budget.
- Run `npm test` for the Vitest unit, worker, and component suites, `npm run test:e2e` for Playwright cross-viewport E2E checks, `npm run test:all` for the full local pipeline (`typecheck`, `test`, `build`, `test:e2e`), and `bash scripts/ci-accounts.sh` (after `npm run build`) to run the local Worker and browser account regression suite.
- Run `npm run audit:prod` (`npm audit --omit=dev --audit-level=high`) to verify the blocking CI production dependency audit locally, and `npm run audit:all` (`npm audit --audit-level=high`) to inspect development and transitive dependency advisories.
