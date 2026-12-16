import { scoreFilter, goals, type Row } from '../catalog/filterScores';
import type { Selections } from '../catalog/discovery';
import studyData from '../catalog/studies.json';

export async function discover(
  db: D1Database,
  composer: string | null,
  collection: string | null,
  selected: Selections,
  view: string | null,
  search = '',
) {
  const comparisons = studyData
    .filter((s) => s.comparison && (!selected.goal || s.goals.includes(selected.goal)))
    .map((s) => s.score);
  const candidates =
    view === 'compare' ? comparisons : view === 'practice' || selected.goal ? [...goals.keys()] : null;
  const bindings = [composer, collection].filter((s): s is string => !!s);
  const where = [composer && 'composer=?', collection && 'collection=?'].filter(Boolean);
  if (candidates) {
    where.push('id IN (SELECT value FROM json_each(?))');
    bindings.push(JSON.stringify(candidates));
  }
  const aliases = search
    ? ",json_extract(metadata, '$.displayName', '$.displayNameEn', '$.nameEn', '$.credit', '$.creditEn') AS aliases"
    : '';
  const query =
    `SELECT number,id,composer,collection,json_extract(metadata,'$.name') AS name,
    json_extract(metadata,'$.title') AS title${aliases} FROM catalog_scores` +
    (where.length ? ' WHERE ' + where.join(' AND ') : '');
  const { results } = await db
    .prepare(query)
    .bind(...bindings)
    .all<Row>();
  return results.filter(scoreFilter(selected, search)).map(row => row.number);
}
