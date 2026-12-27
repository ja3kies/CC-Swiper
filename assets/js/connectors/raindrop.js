// Lecture seule des favoris Raindrop avec le jeton de test personnel de l’utilisateur.
import { request } from './http.js';
const BASE = 'https://api.raindrop.io/rest/v1';
const call = (token, path) => request('Raindrop', BASE + path, { headers: { Authorization: `Bearer ${token}` } });

export async function collections(token) {
  const [root, children] = await Promise.all([call(token, '/collections'), call(token, '/collections/childrens')]);
  return [{ id: 0, title: 'Tous les favoris' }, ...[...(root.items || []), ...(children.items || [])].map((c) => ({ id: c._id, title: c.title, count: c.count }))];
}

export async function bookmarks(token, collectionId, onProgress, pause = 550) {
  const all = [];
  for (let page = 0; ; page++) {
    const data = await call(token, `/raindrops/${Number(collectionId)}?perpage=50&page=${page}`);
    const items = data.items || [];
    all.push(...items.map((r) => ({ link: r.link, title: r.title, excerpt: r.excerpt, note: r.note, cover: r.cover, tags: r.tags || [], raindropId: r._id, created: r.created })));
    onProgress?.(all.length, data.count);
    if (items.length < 50) return all;
    await new Promise((r) => setTimeout(r, pause)); // reste sous 120 requêtes par minute
  }
}
