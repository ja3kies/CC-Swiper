// La cabine : une pièce par emplacement. Les pièces gardées restent.
import { KINDS } from './kind.js';
const ORDER = ['hair', 'hat', 'face', 'glasses', 'jewelry', 'top', 'bottom', 'full', 'shoes', 'bag'];
export const slotsFor = (mode) => ORDER.filter((k) => (mode === 'full' ? k !== 'top' && k !== 'bottom' : k !== 'full')).map((k) => [k, KINDS[k]]);

/* Une tenue se juge à l’œil : on préfère les pièces avec image, s’il y en a assez pour varier. */
const ENOUGH = 12;
export function pool(items, slot) {
  const all = items.filter((i) => i.kind === slot);
  const seen = all.filter((i) => i.images?.length || i.thumbIds?.length);
  return seen.length >= ENOUGH ? seen : all;
}
/* Femme, Homme : on écarte les pièces marquées pour un autre public (la plupart ne portent aucune marque).
   Enfant : marque obligatoire, sinon des pièces d’adulte dominent le tirage. */
export const forWho = (items, who) => (!who ? items : items.filter((i) => (who === 'k' || i.audience?.length ? i.audience?.includes(who) : true)));

export function draw(items, current = {}, locked = new Set(), random = Math.random, mode = 'duo') {
  const out = {};
  for (const [slot] of slotsFor(mode)) {
    if (locked.has(slot) && current[slot]) { out[slot] = current[slot]; continue; }
    const from = pool(items, slot).filter((i) => i.id !== current[slot]?.id);
    out[slot] = from[Math.floor(random() * from.length)] || current[slot];
  }
  return out;
}
export function step(items, slot, current, direction) {
  const from = pool(items, slot);
  const at = from.findIndex((i) => i.id === current?.id);
  return from[(at + direction + from.length) % from.length];
}

/* Composeur de look : catégories du catalogue, recherche et essai dirigé d’une pièce. */
export const LOOK_CATEGORIES = [
  ['hair', 'Cheveux', ['hair']],
  ['top', 'Hauts', ['top']],
  ['bottom', 'Bas', ['bottom']],
  ['full', 'Robes Et Ensembles', ['full']],
  ['shoes', 'Chaussures', ['shoes']],
  ['accessories', 'Accessoires', ['hat', 'face', 'glasses', 'jewelry', 'bag']],
];
export const LOOK_PAGE = 24;
const LOOK_KINDS = new Map(LOOK_CATEGORIES.map(([id, , kinds]) => [id, kinds]));
const fold = (v) => String(v || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const hasImage = (it) => (it.images?.length || it.thumbIds?.length ? 1 : 0);

/* Pièces d’une catégorie, filtrées par le public et par la recherche, images d’abord. */
export function lookPool(items, category = 'hair', q = '', who = '') {
  const kinds = LOOK_KINDS.get(category) || LOOK_KINDS.get('hair');
  const words = fold(q).split(/\s+/).filter(Boolean);
  return forWho(items, who)
    .filter((it) => kinds.includes(it.kind))
    .filter((it) => !words.length || words.every((w) => fold(`${it.title} ${it.creator} ${it.filename || ''}`).includes(w)))
    .sort((a, b) => hasImage(b) - hasImage(a) || String(a.title).localeCompare(String(b.title), 'fr', { numeric: true, sensitivity: 'base' }));
}

/* Enfiler une pièce : une par emplacement ; une robe retire haut et bas, un haut ou un bas retire la robe. */
export function wear(outfit = {}, item, mode = 'duo') {
  if (!item?.kind || !ORDER.includes(item.kind)) return { outfit, mode };
  const next = { ...outfit };
  if (item.kind === 'full') {
    delete next.top; delete next.bottom;
    return { outfit: { ...next, full: item }, mode: 'full' };
  }
  if (item.kind === 'top' || item.kind === 'bottom') delete next.full;
  return { outfit: { ...next, [item.kind]: item }, mode: item.kind === 'top' || item.kind === 'bottom' ? 'duo' : mode };
}

/* Retirer la pièce d’un emplacement. */
export function takeOff(outfit = {}, slot) {
  const next = { ...outfit };
  delete next[slot];
  return next;
}

/* Lien de téléchargement direct SimFileShare (les dossiers partagés ne sont pas des fichiers). */
export const sfsLinks = (it) => (it?.links || []).map((l) => l.url || '')
  .filter((url) => /^https?:\/\/(?:www\.)?simfileshare\.net\/download\//i.test(url));
