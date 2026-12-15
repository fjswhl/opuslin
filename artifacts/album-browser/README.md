# Albums and mobile playback

[Album list](albums.png) · [Album details](nocturnes.png) · [Missing scores](partial-phone.png) · [Edition switching](versions-narrow.png) · [Continuous playback with notation](continuous.png)

[Mobile home](../mobile-listening/home.png) · [Mobile albums](../mobile-listening/albums.png) · [Track list](../mobile-listening/album.png) · [Portrait score](../mobile-listening/follow.png) · [Landscape score](../mobile-listening/landscape-player.png) · [Practice](../mobile-listening/practice.png)

## Reproduce the checks

Install the project dependencies, uv and Chrome. Opening a piece for the first time requires access to the catalogue and piano soundfont. From the repository root, build and start the local preview.

```sh
npm run catalog:works
npm run typecheck
npm run build
node_modules/.bin/vite preview --port 4188 --strictPort
```

In a second terminal at the repository root, run these commands to refresh the screenshots and both reports.

```sh
uv run --no-project --with playwright python scripts/verify-albums.py http://127.0.0.1:4188 artifacts/album-browser
uv run --no-project --with playwright python scripts/verify-mobile-listening.py http://127.0.0.1:4188 artifacts/mobile-listening
```

## Scope

- The [album report](walkthrough.json) compares each album loaded in the browser with the library manifests. It covers search, filtering, pagination, keyboard return navigation, direct links, refreshes, edition switching and retries after a failed load. Playback checks record note commands and position, compare covers and seek near the end to verify automatic transitions and cancellation of continuous playback. Only the pieces listed in the report were played.
- The [mobile layout report](../mobile-listening/walkthrough.json) covers portrait widths of 320, 375, 390 and 430 pixels and an 844 × 390 landscape viewport. It checks Chinese and English, touch navigation, search, works and albums, score following, practice, sources, My music, previews, Studio and transcription. Measurements include page width, visible controls extending beyond the page and the positions of the first score system and player bar. Horizontally scrolling themes and search suggestions are handled separately.

Chrome simulated touch and viewport sizes. The checks exclude physical phone keyboards, safe areas and changes to browser toolbars.
