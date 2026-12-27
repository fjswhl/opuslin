// Generate from the installed, locked packages. No registry or network access is needed.
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = (file) => readFileSync(file, 'utf8').trimEnd();
const json = (file) => JSON.parse(read(file));
const additional = {
  'onnxruntime-web': ['public/notices/onnxruntime/LICENSE.txt'],
  'onnxruntime-common': ['public/notices/onnxruntime/LICENSE.txt'],
  'react-remove-scroll-bar': ['public/notices/packages/react-remove-scroll-bar.txt'],
  'guid-typescript': ['public/notices/packages/guid-typescript.txt'],
  opensheetmusicdisplay: [
    'node_modules/opensheetmusicdisplay/build/opensheetmusicdisplay.min.js.LICENSE.txt',
    'public/notices/packages/VexFlow.txt',
  ],
};

function notices(dir, name) {
  const files = readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() && /^(licen[sc]e|copyrightnotice|copying|notice)(\.|$)/i.test(entry.name),
    )
    .map((entry) => dir + '/' + entry.name)
    .sort();
  const texts = [...files, ...(additional[name] ?? [])].map(read);

  if (name === 'isarray' || name === 'glob-to-regexp') {
    const license = read(dir + '/README.md').split(/^## License\s*$/m)[1];
    texts.push(license.trim().replaceAll('&lt;', '<').replaceAll('&gt;', '>'));
  }
  if (name === 'pako') {
    // The package-level MIT file does not include the zlib notice in the source.
    const notice = read(dir + '/lib/zlib/inflate.js').match(/^\/\/ \(C\) [\s\S]+?^\/\/ 3\..+$/m);
    if (!notice) throw new Error('Missing pako zlib notice');
    texts.push(notice[0]);
  }
  if (name === '@sightread/lilypond-wasm') {
    // Keep the upstream path labels used by THIRD-PARTY-NOTICES.txt.
    for (const file of readdirSync(dir + '/licenses').sort()) {
      texts.push('licenses/' + file + '\n\n' + read(dir + '/licenses/' + file));
    }
  }
  if (!texts.length || texts.some((text) => !text.trim() || text.includes('\uFFFD'))) {
    throw new Error('Missing or unreadable notice for ' + name);
  }
  return texts.join('\n\n');
}

export function packageNotices() {
  const { packages } = json('package-lock.json');
  // Include the full production tree, even if tree-shaking removes part of it.
  // Also credit the build tools that provide browser helpers and styles.
  const tools = new Set([
    'node_modules/tailwindcss',
    'node_modules/tw-animate-css',
    'node_modules/vite',
    'node_modules/marked',
  ]);
  const entries = Object.entries(packages)
    .filter(([dir, pkg]) => dir && (!pkg.dev || tools.has(dir)))
    .map(([dir, pkg]) => {
      const { name, version } = json(dir + '/package.json');
      if (!name || version !== pkg.version || !pkg.license)
        throw new Error('Check the lockfile and license for ' + dir);
      return { title: name + '@' + version + '  |  ' + pkg.license, text: notices(dir, name) };
    });
  // Keep a searchable index and share byte-identical terms without losing author credits.
  const groups = new Map();
  for (const { title, text } of entries) {
    if (!groups.has(text)) groups.set(text, []);
    groups.get(text).push(title);
  }
  return (
    [
      'Opuslin • npm package notices',
      'Production dependency tree and selected build tools. Entries here do not imply that every package ships in the browser.',
      'Additional ONNX Runtime notices are in /notices/onnxruntime/ThirdPartyNotices.txt.',
      entries.map((e) => e.title).join('\n'),
      ...Array.from(
        groups,
        ([body, titles]) => '='.repeat(78) + '\n' + titles.join('\n') + '\n\n' + body,
      ),
    ].join('\n\n') + '\n'
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(packageNotices());
}
