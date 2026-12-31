// Static UI & CSS guards run before typechecking:
// 1. Prevent native form controls from bypassing shared design-system components.
// 2. Prevent Tailwind v4 @layer components display/alignment rules from being silently
//    defeated by <Button> (inline-flex) or <Card> (flex flex-col) utility classes.
// 3. Prevent nested interactive elements (<a> / <Button> / <button> inside another).
// 4. Verify catalog/works/discover-showcase.json stays valid and complete.
// 5. Prevent legacy hash-based app route hrefs from creeping back into TSX.
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// 1. Collect @layer components layout classes that conflict with Button/Card utilities.
const cssFiles = ts.sys.readDirectory('src', ['.css'], ['src/vendor']);
const componentGridClasses = new Set();
const componentCenterClasses = new Set();

for (const file of cssFiles) {
  const css = readFileSync(file, 'utf8');
  const layerStart = css.indexOf('@layer components');
  if (layerStart < 0) continue;
  const body = css.slice(layerStart);
  for (const match of body.matchAll(/\.([a-zA-Z0-9_-]+)\s*\{([^}]*)\}/g)) {
    const [, cls, rules] = match;
    if (/\bdisplay\s*:\s*grid\b/.test(rules)) componentGridClasses.add(cls);
    if (/\bjustify-items\s*:\s*center\b/.test(rules)) componentCenterClasses.add(cls);
  }
}

const files = ts.sys.readDirectory('src', ['.tsx', '.jsx'], ['src/vendor']);
const interactiveTags = new Set(['a', 'button', 'Button']);

for (const file of files) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  function report(node, message) {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
    console.error(file + ':' + (line + 1) + ' ' + message);
    process.exitCode = 1;
  }
  function staticClassTokens(opening) {
    const attr = opening.attributes.properties.find(
      (p) => ts.isJsxAttribute(p) && p.name.getText(source) === 'className',
    );
    if (!attr?.initializer) return [];
    if (ts.isStringLiteral(attr.initializer))
      return attr.initializer.text.split(/\s+/).filter(Boolean);
    return [];
  }
  function hasAsChild(opening) {
    return opening.attributes.properties.some(
      (p) => ts.isJsxAttribute(p) && p.name.getText(source) === 'asChild',
    );
  }
  function checkElement(opening, insideInteractive) {
    const tag = opening.tagName.getText(source);
    const attrs = new Map(
      opening.attributes.properties
        .filter(ts.isJsxAttribute)
        .map((attr) => [attr.name.getText(source), attr.initializer?.text]),
    );
    const hiddenFile =
      attrs.get('type') === 'file' &&
      (attrs.has('hidden') ||
        /(?:^|\s)(?:hidden|sr-only)(?:\s|$)/.test(attrs.get('className') || ''));

    // Native form controls check
    if (['select', 'option', 'optgroup', 'datalist'].includes(tag))
      report(opening, 'Use ui/select.');
    if (
      tag === 'input' &&
      !hiddenFile &&
      !['src/components/ui/input.tsx', 'src/components/ui/slider.tsx'].includes(file)
    )
      report(opening, 'Use the shared Input, Checkbox or Slider.');
    if (tag === 'textarea' && file !== 'src/components/ui/textarea.tsx')
      report(opening, 'Use ui/textarea.');

    // Tailwind v4 @layer components vs Button/Card utilities guard
    if (tag === 'Button' || tag === 'Card') {
      const tokens = staticClassTokens(opening);
      for (const cls of tokens) {
        if (componentGridClasses.has(cls) && !tokens.includes('grid')) {
          report(
            opening,
            `<${tag}> uses @layer components grid class ".${cls}" without Tailwind "grid" utility override (defeated by ${tag}'s flex utility).`,
          );
        }
        if (
          componentCenterClasses.has(cls) &&
          !tokens.includes('grid') &&
          !tokens.includes('items-center')
        ) {
          report(
            opening,
            `<${tag}> uses @layer components centering class ".${cls}" without "grid" or "items-center" utility override.`,
          );
        }
      }
    }

    // Prevent legacy hash-based app route hrefs (keep in-page fragment anchors allowed).
    if (tag === 'a') {
      const href = attrs.get('href');
      if (
        href &&
        /^#(?:library|browse|picks|works|composers|albums|records|listen|profile|about|transcribe|identify|editor|studio|stand|key)(?:\/|\?|$)/.test(
          href,
        )
      ) {
        report(opening, `Use path routing instead of legacy hash route href="${href}".`);
      }
    }

    // Nested interactive elements guard (ignore asChild slot wrappers like <Button asChild><a .../></Button>)
    if (insideInteractive && interactiveTags.has(tag)) {
      report(opening, `Nested interactive <${tag}> inside another interactive control.`);
    }
  }

  function visit(node, insideInteractive) {
    if (ts.isJsxSelfClosingElement(node)) {
      checkElement(node, insideInteractive);
      return;
    }
    if (ts.isJsxElement(node)) {
      const open = node.openingElement;
      const tag = open.tagName.getText(source);
      checkElement(open, insideInteractive);
      const nextInside = insideInteractive || (interactiveTags.has(tag) && !hasAsChild(open));
      for (const child of node.children) visit(child, nextInside);
      return;
    }
    ts.forEachChild(node, (child) => visit(child, insideInteractive));
  }
  visit(source, false);
}

// 4. Verify Discover static showcase integrity.
try {
  const showcase = JSON.parse(readFileSync('catalog/works/discover-showcase.json', 'utf8'));
  const ok =
    showcase?.stats?.playablePieces > 0 &&
    showcase?.stats?.composers > 0 &&
    ['baroque', 'classical', 'romantic', 'modern'].every((e) => showcase?.eras?.[e] > 0) &&
    Array.isArray(showcase?.playlists) &&
    showcase.playlists.length >= 6 &&
    Array.isArray(showcase?.cycles) &&
    showcase.cycles.length >= 5 &&
    Array.isArray(showcase?.guides) &&
    showcase.guides.length >= 4 &&
    Array.isArray(showcase?.composers) &&
    showcase.composers.length >= 6;
  if (!ok) {
    console.error(
      'catalog/works/discover-showcase.json is incomplete. Run scripts/update-discover-showcase.mjs.',
    );
    process.exitCode = 1;
  }
} catch (error) {
  console.error('catalog/works/discover-showcase.json failed validation:', error.message);
  process.exitCode = 1;
}

// 5. Verify compact SEO catalog index integrity.
try {
  const seoIndex = JSON.parse(readFileSync('catalog/works/seo-index.json', 'utf8'));
  const ok =
    seoIndex?.stats?.composers > 0 &&
    seoIndex?.stats?.albums > 0 &&
    seoIndex?.stats?.playableWorks > 0 &&
    seoIndex?.composers &&
    Object.keys(seoIndex.composers).length === seoIndex.stats.composers &&
    seoIndex?.albums &&
    Object.keys(seoIndex.albums).length >= seoIndex.stats.albums &&
    seoIndex?.works &&
    Object.keys(seoIndex.works).length === seoIndex.stats.playableWorks;
  if (!ok) {
    console.error('catalog/works/seo-index.json is incomplete. Run npm run catalog:seo.');
    process.exitCode = 1;
  }
} catch (error) {
  console.error('catalog/works/seo-index.json failed validation:', error.message);
  process.exitCode = 1;
}
