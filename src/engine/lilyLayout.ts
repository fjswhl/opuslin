import glyphCache from './svgGlyphCache.ily?raw';

export function lilyLayout(compact: boolean) {
  return compact ? glyphCache + '\n\\paper { line-width = #76 indent = #0 }\n' : glyphCache;
}
