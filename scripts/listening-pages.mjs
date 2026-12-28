import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { albums } from '../src/store/featured.ts';
import { loadLocaleDictionary } from './i18n-loader.mjs';

function meta(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function serializeJsonLd(data) {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function isoDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return undefined;
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return mins > 0 ? `PT${mins}M${secs}S` : `PT${secs}S`;
}

function replaceTagBlock(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, () => replacement) : html;
}

const DEFAULT_DESCRIPTION =
  'Opuslin is a free, open digital library for classical piano. Listen to 3,100+ complete performances, follow synchronized sheet music and harmony in real time, or transcribe and practice in your browser.';

// Link unfurlers and crawlers read server HTML without executing React or following fragments.
export function listeningPages() {
  const works = JSON.parse(gunzipSync(readFileSync('catalog/works/index.json.gz')));
  const durations = JSON.parse(readFileSync('src/assets/records/full/durations.json', 'utf8'));
  const totals = [
    works.length,
    works.filter((w) => w.scores.length).length,
    works.reduce((n, w) => n + w.scores.length, 0),
  ];
  return {
    name: 'opuslin-listening-pages',
    enforce: 'post',
    config() {
      return { define: { __CATALOGUE_TOTALS__: JSON.stringify(totals) } };
    },
    generateBundle(_options, bundle) {
      const titles = loadLocaleDictionary('en');
      const html = bundle['index.html'].source;
      const emit = ({
        filePath,
        canonicalPath,
        title,
        note,
        image,
        ogType = 'website',
        ldJson,
        noscriptHtml,
      }) => {
        const canonicalUrl = 'https://opuslin.uk' + canonicalPath;
        let source = html
          .replaceAll('Opuslin · See the Music', meta(title))
          .replaceAll(DEFAULT_DESCRIPTION, meta(note))
          .replaceAll('https://opuslin.uk/"', canonicalUrl + '"')
          .replaceAll('/social/opuslin.jpg', '/social/' + image + '.jpg');
        if (ogType !== 'website') {
          source = source.replace(
            '<meta property="og:type" content="website" />',
            `<meta property="og:type" content="${meta(ogType)}" />`,
          );
        }
        if (ldJson) {
          source = replaceTagBlock(
            source,
            /<script type="application\/ld\+json" id="opuslin-ld-json">[\s\S]*?<\/script>/,
            `<script type="application/ld+json" id="opuslin-ld-json">${serializeJsonLd(ldJson)}</script>`,
          );
        }
        if (noscriptHtml) {
          source = replaceTagBlock(
            source,
            /<!--opuslin-noscript-start-->[\s\S]*?<!--opuslin-noscript-end-->/,
            `<!--opuslin-noscript-start--><noscript>${noscriptHtml}</noscript><!--opuslin-noscript-end-->`,
          );
        }
        this.emitFile({ type: 'asset', fileName: filePath + 'index.html', source });
      };

      const picksItems = albums.map((a, idx) => {
        const titleEn = titles[a.title] ?? a.title;
        return {
          '@type': 'ListItem',
          position: idx + 1,
          name: `${a.artist} · ${titleEn} ${a.opus}`,
          url: `https://opuslin.uk/listen/${a.score}/v1/`,
        };
      });

      const picksLinks = albums
        .map((a) => {
          const titleEn = titles[a.title] ?? a.title;
          return `<li><a href="/listen/${a.score}/v1/">${meta(a.artist)} · ${meta(titleEn)} (${meta(a.opus)})</a></li>`;
        })
        .join('');

      emit({
        filePath: 'listen/',
        canonicalPath: '/picks',
        title: 'Six ways to listen · Opuslin',
        note: 'From Bach to Satie, listen to six complete classical piano performances and follow the synchronized score and harmony in real time on Opuslin.',
        image: 'opuslin',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': 'https://opuslin.uk/picks#page',
              url: 'https://opuslin.uk/picks',
              name: 'Six ways to listen · Opuslin',
              description:
                'From Bach to Satie, listen to six complete classical piano performances and follow the synchronized score and harmony in real time.',
              isPartOf: { '@id': 'https://opuslin.uk/#website' },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: picksItems.length,
                itemListElement: picksItems,
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Opuslin', item: 'https://opuslin.uk/' },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Featured listening',
                  item: 'https://opuslin.uk/picks',
                },
              ],
            },
          ],
        },
        noscriptHtml: `<main style="max-width:720px;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif"><h1>Six ways to listen · Opuslin</h1><p>From Bach to Satie, listen to six complete classical piano performances and follow the score in real time.</p><ol>${picksLinks}</ol><p><a href="/">Discover</a> · <a href="/browse">Browse library</a> · <a href="/composers">Composers</a></p></main>`,
      });

      for (const a of albums) {
        const titleEn = titles[a.title] ?? a.title;
        const noteEn = titles[a.note] ?? a.note;
        const pagePath = `/listen/${a.score}/v1/`;
        const pageUrl = 'https://opuslin.uk' + pagePath;
        const duration = isoDuration(durations[a.score]);
        const fullTitle = `${a.artist} · ${titleEn} ${a.opus} | Opuslin`;
        const description = `${noteEn} Listen to the complete performance and follow the synchronized piano score on Opuslin.`;
        emit({
          filePath: `listen/${a.score}/v1/`,
          canonicalPath: pagePath,
          title: fullTitle,
          note: description,
          image: a.score,
          ogType: 'music.song',
          ldJson: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'MusicRecording',
                '@id': pageUrl + '#recording',
                url: pageUrl,
                name: `${titleEn} (${a.opus})`,
                alternateName: a.title,
                description,
                image: `https://opuslin.uk/social/${a.score}.jpg`,
                ...(duration ? { duration } : {}),
                byArtist: {
                  '@type': 'Person',
                  name: a.artist,
                  alternateName: a.composer,
                },
                recordingOf: {
                  '@type': 'MusicComposition',
                  name: titleEn,
                  alternateName: a.title,
                  identifier: a.opus,
                  composer: {
                    '@type': 'Person',
                    name: a.artist,
                    alternateName: a.composer,
                  },
                },
                isAccessibleForFree: true,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Opuslin',
                    item: 'https://opuslin.uk/',
                  },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: 'Featured listening',
                    item: 'https://opuslin.uk/picks',
                  },
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: `${titleEn} · ${a.artist}`,
                    item: pageUrl,
                  },
                ],
              },
            ],
          },
          noscriptHtml: `<main style="max-width:720px;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif"><h1>${meta(titleEn)} (${meta(a.opus)})</h1><p><strong>${meta(a.artist)}</strong> (${meta(a.composer)})</p><p>${meta(noteEn)}</p><p><a href="/picks">All six featured performances</a> · <a href="/browse">Browse piano library</a> · <a href="/">Opuslin Home</a></p></main>`,
        });
      }
    },
  };
}
