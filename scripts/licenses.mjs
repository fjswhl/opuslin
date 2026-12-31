import { helpPage } from './help.mjs';
import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import { packageNotices } from './package-notices.mjs';
import { scoreNotices } from './score-notices.mjs';

const read = (path) => readFileSync(path, 'utf8');

function licensePage() {
  // GitHub Actions sets both values for the exact checkout, including forks.
  const repo = process.env.GITHUB_REPOSITORY || 'fjswhl/opuslin';
  const revision = process.env.GITHUB_SHA || 'main';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^(main|[a-f0-9]{40})$/.test(revision))
    throw new Error('Invalid repository or revision for source links');
  const github = 'https://github.com/' + repo;
  const source = github + '/tree/' + revision;
  const archive =
    github + '/archive/' + (revision === 'main' ? 'refs/heads/main' : revision) + '.zip';

  // Only render the project's own Markdown. Serve third-party license texts verbatim.
  const article = marked.parse(read('THIRD_PARTY_NOTICES.md'), {
    async: false,
    walkTokens(token) {
      if (token.type === 'heading') token.depth += 1;
      if (token.type !== 'link') return;
      const href = token.href;
      if (href === 'LICENSE') token.href = '/licenses/AGPL-3.0.txt';
      else if (href.startsWith('public/')) token.href = href.slice(6);
      else if (href.startsWith('https://opuslin.uk/notices/')) token.href = new URL(href).pathname;
      else if (!href.startsWith('https://') && !href.startsWith('#')) {
        token.href = github + (href.endsWith('/') ? '/tree/' : '/blob/') + revision + '/' + href;
      }
    },
  });
  const fields = {
    style: read('scripts/legal.css'),
    article,
    source,
    archive,
    revision: revision.slice(0, 12),
  };
  return read('scripts/licenses.html').replace(/\{\{(\w+)\}\}/g, (_, key) => fields[key]);
}

const documents = new Map([
  ['/licenses/index.html', licensePage],
  ['/help/index.html', () => helpPage('zh-CN', read('scripts/legal.css'))],
  ['/help/zh-tw/index.html', () => helpPage('zh-TW', read('scripts/legal.css'))],
  ['/help/en/index.html', () => helpPage('en', read('scripts/legal.css'))],
  ['/help/ja/index.html', () => helpPage('ja', read('scripts/legal.css'))],
  ['/help/ko/index.html', () => helpPage('ko', read('scripts/legal.css'))],
  ['/help/de/index.html', () => helpPage('de', read('scripts/legal.css'))],
  ['/help/fr/index.html', () => helpPage('fr', read('scripts/legal.css'))],
  ['/licenses/AGPL-3.0.txt', () => read('LICENSE')],
  ['/notices/npm.txt', packageNotices],
  ['/notices/scores.txt', scoreNotices],
]);

export function licenses() {
  return {
    name: 'opuslin-licenses',
    generateBundle() {
      for (const [path, content] of documents) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source: content() });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url.split('?')[0];
        const path = url.endsWith('/') ? url + 'index.html' : url;
        const content = documents.get(path);
        if (!content) return next();
        const type = path.endsWith('.html') ? 'text/html' : 'text/plain';
        res.setHeader('Content-Type', type + '; charset=utf-8');
        res.end(content());
      });
    },
  };
}
