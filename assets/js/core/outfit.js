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
