// Nexus Mods, GraphQL v2 public en lecture (sans clé). Les fichiers se téléchargent sur le site.
import { request, ConnectorError } from './http.js';
import { safeUrl } from '../core/links.js';
export const PAGE = 24;
export const SORTS = { downloads: 'Téléchargements', endorsements: 'Recommandations', updatedAt: 'Mise à jour récente' };
const QUERY = `query Mods($filter: ModsFilter, $sort: [ModsSort!], $count: Int, $offset: Int) {
  mods(filter: $filter, sort: $sort, count: $count, offset: $offset) {
    totalCount
    nodes { modId name summary thumbnailUrl downloads updatedAt adultContent uploader { name memberId } modCategory { name } }
  }
}`;

export function normalize(m) {
  return {
    platform: 'nexus', externalId: String(m.modId), title: m.name, summary: m.summary || '',
    creator: m.uploader?.name || '', creatorUrl: m.uploader?.memberId ? `https://www.nexusmods.com/users/${Number(m.uploader.memberId)}` : '',
    image: safeUrl(m.thumbnailUrl), pageUrl: `https://nexusmods.com/thesims4/mods/${Number(m.modId)}`,
    category: m.modCategory?.name || '', downloads: m.downloads, updated: m.updatedAt, fileNames: [], downloadUrl: '',
  };
}
export async function search({ q = '', sort = 'downloads', page = 0 }) {
  const filter = { gameDomainName: [{ value: 'thesims4', op: 'EQUALS' }], adultContent: [{ value: false, op: 'EQUALS' }] };
  if (q) filter.name = [{ value: q, op: 'WILDCARD' }];
  const body = JSON.stringify({ query: QUERY, variables: { filter, sort: [{ [SORTS[sort] ? sort : 'downloads']: { direction: 'DESC' } }], count: PAGE, offset: page * PAGE } });
  const json = await request('Nexus Mods', 'https://api.nexusmods.com/v2/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  if (json.errors || !json.data?.mods) throw new ConnectorError('Nexus Mods a refusé la requête (son API a peut-être changé).', 'server');
  const { nodes, totalCount } = json.data.mods;
  return { results: nodes.filter((n) => !n.adultContent).map(normalize), total: totalCount, more: (page + 1) * PAGE < totalCount };
}
