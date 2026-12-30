// Règles de la page Découvrir, sans DOM : loge, Tendance, rayons, raccourcis, CTA secondaire.
import { query, VIEWS, creators, inVault, collator } from './library.js';

export const RAYON_LABELS = { CAS: 'Créer un Sim', 'Build & Buy': 'Construire et acheter' };
export const QUICK = [
  ['Cheveux', 'Cheveux, pilosité & cils'], ['Vêtements', 'Vêtements'], ['Chaussures', 'Chaussures'],
  ['Maquillage', 'Maquillage & cils'], ['Accessoires', 'Accessoires'], ['Yeux & sourcils', 'Yeux & sourcils'],
];

const unique = (items, field) => [...new Set(items.map((i) => i[field]).filter(Boolean))].sort(collator.compare);

function heroPool(visual) {
  const seen = [...new Map(visual.map((i) => [i.id, i])).values()];
  const firstByCreator = new Map();
  for (const it of seen) if (!firstByCreator.has(it.creator)) firstByCreator.set(it.creator, it);
  return [...new Set([...firstByCreator.values(), ...seen])];
}

export function heroPicks(visual, turn = 0) {
  const pool = heroPool(visual);
  if (!pool.length) return [];
  const start = (((turn * 3) % pool.length) + pool.length) % pool.length;
  const picks = [0, 1, 2].map((i) => pool[(start + i) % pool.length]).filter(Boolean);
  return picks.filter((it, i) => picks.indexOf(it) === i);
}

/* Tendance : créateurs les plus présents d’abord, une pièce par créateur, puis on complète. */
export function trendList(items = [], { exclude = new Set() } = {}) {
  const catalogue = items.filter((i) => i.inCatalogue);
  const visual = query(catalogue, { preview: true }).filter((i) => i.category === 'CAS' && !exclude.has(i.id));
  const rank = new Map(creators(catalogue).map((c, i) => [c.name, i]));
  const base = [...visual].sort((a, b) => (rank.get(a.creator) ?? 9999) - (rank.get(b.creator) ?? 9999));
  const first = [];
  const seenCreators = new Set();
  for (const i of base) if (!seenCreators.has(i.creator)) { seenCreators.add(i.creator); first.push(i); }
  const seen = new Set(first.map((i) => i.id));
  return [...first, ...base.filter((i) => !seen.has(i.id))];
}

export function discoverModel({ items = [], turn = 0, connected = false } = {}) {
  const catalogue = items.filter((i) => i.inCatalogue);
  const visual = query(catalogue, { preview: true });
  const mine = items.filter(inVault);
  const todoAll = items.filter(VIEWS.todo);
  const recent = items.filter((i) => i.entry).sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt))).slice(0, 12);
  const looksVisual = visual.filter((i) => i.category === 'CAS');
  const picked = heroPicks(looksVisual.length ? looksVisual : visual, turn);
  const pickedIds = new Set(picked.map((i) => i.id));
  const [main, ...minis] = picked;
  // « À examiner » est un rayon de tri interne : pas une vitrine.
  const categories = unique(catalogue, 'category').filter((c) => c !== 'À examiner');
  const categoryCounts = new Map();
  for (const it of catalogue) if (categories.includes(it.category)) categoryCounts.set(it.category, (categoryCounts.get(it.category) || 0) + 1);
  const rays = categories.map((c) => [c, categoryCounts.get(c) || 0]).sort((a, b) => b[1] - a[1]);
  const subs = new Set(catalogue.map((i) => i.subcategory));
  const quick = QUICK.filter(([, sub]) => subs.has(sub))
    .map(([label, sub]) => [label, sub, catalogue.find((i) => i.subcategory === sub && i.images[0]?.url && !pickedIds.has(i.id))
      // Aucun aperçu dans ce rayon : la fiche garde son affiche de couleur plutôt qu’une tuile vide.
      || catalogue.find((i) => i.subcategory === sub)]);
  const topCreators = creators(catalogue).slice(0, 8);
  const trend = trendList(catalogue, { exclude: pickedIds }).slice(0, 12);
  const secondary = connected ? ['Voir mes Mods', '#/mods'] : mine.length ? ['Ouvrir mon coffre', '#/vault'] : ['Essayer une tenue', '#/cabine'];
  return { main, minis, picked, mine, todoAll, recent, quick, rays, trend, topCreators, secondary };
}
