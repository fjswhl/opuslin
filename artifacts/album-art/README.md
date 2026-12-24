# Album cover verification

[16 sample covers](covers.png) · [Discover](discovery.png) · [Albums](albums.png) · [Mobile list](phone.png) · [Album details in English](detail-en.png) · [Landscape](landscape.png) · [Follow score](follow.png)

## Scope

Using Chrome and a local production build, we followed **Next page** through 40 pages containing 797 albums. We removed composers, titles and numbers, rendered each cover as a 48 × 48 thumbnail in the browser and compared pixel digests. We also compared SVG structure after stripping colour, text and styles. Each check produced 797 distinct results. The [report](report.json) lists the six pairs with the smallest average colour differences for visual review. The similarity measure is the mean absolute RGB difference after removing the title area and reducing the image to 12 × 8 pixels.

We checked text bounds, title contrast, on-demand loading on Discover, keyboard navigation, direct reloads, language switching, favourites, work details and thumbnail consistency. Blocking the cover data download left fallback artwork and playable tracks visible. The contact sheet arranges the actual covers in four columns. Other screenshots preserve the app layout. Mobile checks used simulated touch and browser viewports.

## Reproduce the checks

Run `npm run typecheck` and `npm run build` from the repository root, then run the Playwright E2E suite (`npm run test:e2e`) or start the preview (`node_modules/.bin/vite preview --port 4188 --strictPort`). The legacy hash-route verification scripts originally used to capture these historical artifacts have been retired.
