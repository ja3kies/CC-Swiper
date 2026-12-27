// La cabine : une pièce par emplacement, tirée au sort. Les pièces verrouillées restent.
export const SLOTS = [['hair', 'Coiffure', /^cheveux/i], ['clothes', 'Vêtement', /^vêtements/i], ['shoes', 'Chaussures', /^chaussures/i],
  ['extra', 'Accessoire', /^accessoires/i], ['face', 'Maquillage', /^maquillage/i]];

export function draw(items, current = {}, locked = new Set(), random = Math.random) {
  const out = {};
  for (const [slot, , test] of SLOTS) {
    if (locked.has(slot) && current[slot]) { out[slot] = current[slot]; continue; }
    const pool = items.filter((i) => test.test(i.subcategory || '') && i.id !== current[slot]?.id);
    // Une tenue se juge à l’œil : on préfère les pièces qui ont une image.
    const seen = pool.filter((i) => i.images?.length || i.thumbIds?.length);
    const from = seen.length > 2 ? seen : pool;
    out[slot] = from[Math.floor(random() * from.length)] || current[slot];
  }
  return out;
}
