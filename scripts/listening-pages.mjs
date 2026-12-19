import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { albums } from '../src/store/featured.ts';

function meta(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

// Link unfurlers read server HTML and do not execute React or follow fragments.
export function listeningPages() {
  const works = JSON.parse(gunzipSync(readFileSync('catalog/works/index.json.gz')));
  const titles = JSON.parse(readFileSync('src/i18n/en.json'));
  const totals = [works.length, works.filter(w => w.scores.length).length,
    works.reduce((n, w) => n + w.scores.length, 0)];
  return {
    name: 'opuslin-listening-pages',
    enforce: 'post',
    config() { return {define: {__CATALOGUE_TOTALS__: JSON.stringify(totals)}}; },
    generateBundle(_options, bundle) {
      const html = bundle['index.html'].source;
      const emit = (path, title, note, image) => {
        const source = html
          .replaceAll('Opuslin · See the Music', meta(title))
          .replaceAll('Listen to complete classical piano performances on Opuslin, follow the score and harmony in real time, or import, shape and share your own music.', meta(note))
          .replaceAll('https://opuslin.uk/"', 'https://opuslin.uk/' + path + '"')
          .replaceAll('/social/opuslin.jpg', '/social/' + image + '.jpg');
        this.emitFile({type:'asset',fileName:path+'index.html',source});
      };
      emit('listen/', 'Six ways to listen · Opuslin', 'From Bach to Satie, listen to six complete piano performances and follow the score in real time.', 'opuslin');
      for (const a of albums) {
        const titleEn = titles[a.title] ?? a.title;
        const noteEn = titles[a.note] ?? a.note;
        emit('listen/' + a.score + '/v1/', a.artist + ' · ' + titleEn + ' ' + a.opus + ' | Opuslin',
          noteEn + ' Listen and follow the score on Opuslin.', a.score);
      }
    },
  };
}
