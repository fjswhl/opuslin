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
          .replaceAll('Opuslin 谱林 · 看见音乐', meta(title))
          .replaceAll('在 Opuslin 谱林聆听古典钢琴，跟着乐谱听完整演奏，也可以导入、制作与分享自己的音乐。', meta(note))
          .replaceAll('https://opuslin.uk/"', 'https://opuslin.uk/' + path + '"')
          .replaceAll('/social/opuslin.jpg', '/social/' + image + '.jpg');
        this.emitFile({type:'asset',fileName:path+'index.html',source});
      };
      emit('listen/', '六首钢琴曲，六种听法 · Opuslin', '从巴赫到萨蒂，听六首完整演奏，跟着乐谱发现旋律里的细节。', 'opuslin');
      for (const a of albums)
        emit('listen/' + a.score + '/v1/', a.artist + ' · ' + a.title + ' ' + a.opus + ' | Opuslin',
          a.note + ' ' + titles[a.title] + ' · Listen and follow the score.', a.score);
    },
  };
}
