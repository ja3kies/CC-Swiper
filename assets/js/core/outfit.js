// La cabine : une pièce par emplacement. Les pièces gardées restent.
import { KINDS } from './kind.js';
const ORDER = ['hair', 'hat', 'face', 'glasses', 'jewelry', 'top', 'bottom', 'full', 'shoes', 'bag'];
export const slotsFor = (mode) => ORDER.filter((k) => (mode === 'full' ? k !== 'top' && k !== 'bottom' : k !== 'full')).map((k) => [k, KINDS[k]]);

/* Une tenue se juge à l’œil : on préfère les pièces qui ont une image. */
export function pool(items, slot) {
  const all = items.filter((i) => i.kind === slot);
  const seen = all.filter((i) => i.images?.length || i.thumbIds?.length);
  return seen.length > 2 ? seen : all;
}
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
