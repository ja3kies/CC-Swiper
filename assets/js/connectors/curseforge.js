// CurseForge for Studios. Clé personnelle de l’utilisateur ; les conditions interdisent
// de mettre les réponses en cache : rien ici n’est écrit sur disque.
import { request } from './http.js';
import { safeUrl } from '../core/links.js';
const BASE = 'https://api.curseforge.com/v1';
export const PAGE = 24;
export const SORTS = { recent: [11, 'Nouveautés'], popular: [2, 'Popularité'], updated: [3, 'Mise à jour récente'], downloads: [6, 'Téléchargements'] };
let game, cats;
const call = (key, path) => request('CurseForge', BASE + path, { headers: { 'x-api-key': key, Accept: 'application/json' } });

async function gameId(key) {
  if (game) return game;
  for (let index = 0; index < 500; index += 50) {
    const { data = [] } = await call(key, `/games?index=${index}&pageSize=50`);
    const sims = data.find((g) => g.slug === 'sims4');
    if (sims) return (game = sims.id);
    if (data.length < 50) break;
  }
  throw new Error('Les Sims 4 n’est pas accessible avec cette clé CurseForge.');
}
export async function categories(key) {
  if (cats) return cats;
  const { data = [] } = await call(key, `/categories?gameId=${await gameId(key)}`);
  return (cats = data.filter((c) => !c.isClass).map((c) => ({ id: c.id, classId: c.classId, name: c.name })).sort((a, b) => a.name.localeCompare(b.name)));
}
export function normalize(m) {
  const file = m.latestFiles?.find((f) => f.id === m.mainFileId) || m.latestFiles?.[0];
  return {
    platform: 'curseforge', externalId: String(m.id), title: m.name, summary: m.summary || '',
    creator: m.authors?.[0]?.name || '', creatorUrl: safeUrl(m.authors?.[0]?.url),
    image: safeUrl(m.logo?.thumbnailUrl), pageUrl: safeUrl(m.links?.websiteUrl),
    category: m.categories?.[0]?.name || '', downloads: m.downloadCount, updated: m.dateModified,
    fileNames: (m.latestFiles || []).map((f) => f.fileName).filter(Boolean),
    downloadUrl: m.allowModDistribution === false ? '' : safeUrl(file?.downloadUrl),
  };
}
export async function search(key, { q = '', category = '', sort = 'recent', page = 0 }) {
  const params = new URLSearchParams({ gameId: await gameId(key), index: page * PAGE, pageSize: PAGE, sortField: (SORTS[sort] || SORTS.recent)[0], sortOrder: 'desc' });
  if (q) params.set('searchFilter', q);
  if (category) params.set('categoryId', category);
  const { data = [], pagination } = await call(key, `/mods/search?${params}`);
  const total = Math.min(pagination?.totalCount || data.length, 10000);
  return { results: data.map(normalize), total, more: (page + 1) * PAGE < total };
}
