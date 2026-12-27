<div align="center">

<a href="https://opuslin.uk/">
  <img src="public/icons/opuslin.svg" width="76" height="76" alt="Opuslin logo">
</a>

# Opuslin

**See the Music — an open, interactive public digital library for classical piano.**

[![Live App](https://img.shields.io/badge/live-opuslin.uk-E14821?style=flat-square)](https://opuslin.uk/)
[![CI](https://img.shields.io/github/actions/workflow/status/fjswhl/opuslin/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/fjswhl/opuslin/actions/workflows/ci.yml)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0--only-211F1C?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D24-339933?style=flat-square)](package.json)

[Live App](https://opuslin.uk/) · [Features](#features) · [Quick Start](#quick-start) · [How It Works](#how-it-works) · [Roadmap](PRODUCT.md) · [Repertoire](catalog/REPERTOIRE.md)

<br>

<a href="https://opuslin.uk/">
  <img src="docs/preview.webp" width="840" alt="Opuslin — interactive classical piano score and playback in the browser">
</a>

</div>

Engrave scores, generate expressive performances, follow harmony in real time, and practice from a digital music stand — all locally in your browser, with no paywalls or ads.

## Features

- **Public Classical Piano Library** — Browse **4,300+ playable editions** across **1,040+ albums**, **250+ composers**, and **32 curated playlists** (complete Beethoven and Mozart sonatas, Bach's *Well-Tempered Clavier*, Suites, and Partitas, Chopin's solo works, Scarlatti K. 1–400, Debussy, Schumann, Mendelssohn, Rachmaninoff, and core pedagogical sets). Search across 7 locales (`zh-CN`, `zh-TW`, `en`, `ja`, `ko`, `de`, `fr`) by title, nickname, opus, or catalogue number.
- **In-Browser Engraving & Interactive Study** — Render LilyPond (`.ly`), MusicXML (`.musicxml` / `.mxl`), and MIDI (`.mid`) natively in the browser. Follow synchronized note highlights, inspect real-time chords and Roman-numeral harmony, play along on a multi-touch keyboard, transpose (±1 octave) or convert modes with A/B preview, and export to MIDI, WAV, MusicXML, or printable PDF.
- **On-Device Expressive Performance & Piano Synthesis** — Generate musical interpretations locally via WebGPU/WASM using **OpuslinRubato** (16 styles with live tempo, rubato, touch, and pedal shaping), paired with compact SF3 concert grands (Abbey Steinway D, NY Steinway B, Château Grand, Fazioli F308, Salamander C5), sympathetic string resonance, and concert hall convolution IRs.
- **Music Stand & Audio Tools** — Full-screen practice stand with half-page alternating turns, Wake Lock, and real-time acoustic/MIDI neural score following (`OpuslinStreamCRNN`), plus continuous classical piece identification down to the exact bar (`/identify`) and on-device audio-to-score transcription (`/transcribe`).
- **Local-First Offline PWA** — Core install shell stays under `1 MiB` uncompressed. Listening, local imports, favourites, and generation history work without an account; optional sign-in adds a private cloud library and revocable share links.

## Quick Start

**Prerequisites:** [Node.js 24+](https://nodejs.org/) and npm.

```bash
git clone https://github.com/fjswhl/opuslin.git
cd opuslin
npm ci
npm run setup:runtime
npm run dev
```

Open **http://127.0.0.1:5173** and press play in **Discover**. By default, Vite proxies public catalogue requests to `https://opuslin.uk` (set `PIANORA_CATALOG_ORIGIN` to use another catalogue server).

<details>
<summary>Optional: download local SoundFonts & performance models for offline rendering</summary>

Bundled Discover recordings play out of the box without extra downloads. To synthesize new performances, export audio, or work completely offline locally:

```bash
# Build compact SF3 piano banks (~98 MB total; add '-- abbey' for the ~3.8 MB default alone)
npm run setup:soundfonts

# Download and verify the OpuslinRubato neural performance model
npm run setup:performance-models

# Verify bundled sheet layouts and prepare baseline performances
npm run setup:listening

# Optional: compress release binaries into /packs/ for local production previews
npm run setup:packs
```

</details>

### Common Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server at `127.0.0.1:5173` |
| `npm run typecheck` | Run static UI/CSS AST guards and TypeScript checks |
| `npm test` | Run unit, Cloudflare Worker (SQLite D1 + memory R2), and React/a11y tests |
| `npm run test:e2e` | Run cross-viewport Playwright E2E suite (`1280×800`, `390×844`, `320×568`) |
| `npm run build` | Build production bundle into `dist/` (enforces `< 1 MiB` PWA core budget) |
| `npm run test:all` | Full verification pipeline (`typecheck` → `test` → `build` → `test:e2e`) |
| `npm run deploy` | Build and deploy to Cloudflare Workers + static assets |

See [TESTING.md](TESTING.md) for the four-layer testing pyramid and CI details.

## How It Works

- **On-device engraving, audio & ML** — Scores compile and render in the browser via `@sightread/lilypond-wasm` and OpenSheetMusicDisplay; expressive performance, score following, identification, and transcription run locally on ONNX Runtime Web (WebGPU/WASM); concert piano synthesis runs in a SpessaSynth AudioWorklet with sympathetic string resonance and hall IR convolution.
- **Thin edge backend** — Cloudflare Workers, D1, and R2 serve the public score catalogue, byte-range asset streaming, optional Clerk-authenticated private libraries, and revocable share links, with zero server-side inference or audio rendering.
- **Interface & state** — Built with React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI, and Zustand.

## Documentation

- **[PRODUCT.md](PRODUCT.md)** — Product positioning, listener/learner modes, and roadmap
- **[TESTING.md](TESTING.md)** — Automated testing architecture and CI pipeline
- **[OPERATIONS.md](OPERATIONS.md)** — Cloudflare Workers/R2/DNS deployment, Clerk auth, monitoring, and asset maintenance
- **[AGENTS.md](AGENTS.md)** — Design system, Tailwind v4 cascade rules, and UI contribution guidelines
- **[catalog/README.md](catalog/README.md)** — Public D1/R2 score catalogue schema and collection publishing
- **[catalog/REPERTOIRE.md](catalog/REPERTOIRE.md)** — Repertoire coverage plan and batch workflow (see also the [score review guide](catalog/works/review/README.md))

## Contributing

Contributions are welcome across both software and classical repertoire:

- **Code & UI:** Review [AGENTS.md](AGENTS.md) for design-system and layout rules, and run `npm run test:all` before opening a pull request.
- **Scores & Editions:** Follow the [score review guide](catalog/works/review/README.md) and [repertoire plan](catalog/REPERTOIRE.md) to suggest open sources, proofread transcriptions, or fill repertoire gaps.
- **Bugs & Security:** Report issues or score corrections in [GitHub Issues](https://github.com/fjswhl/opuslin/issues), and report security vulnerabilities privately via [SECURITY.md](SECURITY.md).

## License & Credits

Opuslin's original software is licensed under the **[GNU Affero General Public License v3.0 only (AGPL-3.0-only)](LICENSE)**. If you run a modified version as a network service, you must make the corresponding source available to its users.

Third-party scores, neural checkpoints, fonts, and audio samples carry their own licenses (some restricted to noncommercial use) — see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the live [Source & Licenses](https://opuslin.uk/licenses/) page before redistributing assets.

Built on open work from [@sightread/lilypond-wasm](https://www.npmjs.com/package/@sightread/lilypond-wasm), [OpenSheetMusicDisplay](https://opensheetmusicdisplay.org/), [SpessaSynth](https://github.com/spessasus/spessasynth_lib), [Bravura Text](https://github.com/steinbergmedia/bravura), [Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano), and open score archives including IMSLP, Mutopia, PDMX, DCML, and NIFC.
