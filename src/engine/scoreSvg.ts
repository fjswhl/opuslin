// A page and each extracted system are separate XML documents. HTML
// outerHTML can emit &nbsp; in an SVG, invalidating the entire image.
export function svgXml(element: Element) {
  return new XMLSerializer().serializeToString(element);
}

export function rowXml(group: Element, page: Element) {
  const style =
    group.querySelector('text[data-musical]') && page.querySelector('style[data-symbols]');
  return (style ? svgXml(style) : '') + svgXml(group);
}

// Imported SMuFL characters (e.g. the beat unit in a tempo direction)
// are private-use code points. Standalone SVG images cannot use page fonts.
export async function embedMusicText(pages: Element[]) {
  const affected = new Map<Element, Element[]>();
  for (const page of pages) {
    const labels = [...page.querySelectorAll('text')].filter((text) =>
      /[\uE000-\uF8FF]/u.test(text.textContent ?? ''),
    );
    if (labels.length) affected.set(page, labels);
  }
  if (!affected.size) return;
  // An older saved disc may be opened offline before the font is cached.
  // Keep its score available even if only system fonts can be used.
  const font = await import('../assets/score-symbols.woff2?inline').catch(() => null);
  if (!font) return;
  for (const [page, labels] of affected) {
    const style = page.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.setAttribute('data-symbols', '');
    style.textContent = `@font-face{font-family:PianoraSymbols;src:url("${font.default}") format("woff2");unicode-range:U+E000-F8FF}`;
    page.prepend(style);
    for (const text of labels) {
      text.setAttribute('data-musical', '');
      text.setAttribute(
        'font-family',
        'PianoraSymbols, ' + (text.getAttribute('font-family') || 'serif'),
      );
    }
  }
}

// Older discs store the rendered pages without the original MusicXML.
// Repair the in-memory copy only, without changing layout or playback data.
export async function restoreMusicText(pages: string[]) {
  const changed = new Map<number, Element>();
  for (const [i, source] of pages.entries()) {
    if (
      !source.includes('osmd-staffline') ||
      source.includes('data-symbols') ||
      !/[⚠\uE000-\uF8FF]/u.test(source)
    )
      continue;
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    if (svg.localName !== 'svg') continue;
    for (const text of svg.querySelectorAll('.osmd-words text[fill="#dc143c" i]')) {
      if (text.textContent?.trim() === '⚠') text.remove();
    }
    changed.set(i, svg);
  }
  await embedMusicText([...changed.values()]);
  for (const [i, svg] of changed) pages[i] = svgXml(svg);
}
