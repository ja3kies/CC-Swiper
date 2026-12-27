import { html, set, $, toast } from './dom.js';
import { card } from './card.js';
import { state, changed } from './state.js';
import { draw, SLOTS } from '../core/outfit.js';
import * as db from '../core/db.js';

let outfit = {};
const locked = new Set();
const all = () => [...state.items.values()];

function paint() {
  set($('#outfit'), SLOTS.map(([slot, label]) => {
    const it = outfit[slot] && state.items.get(outfit[slot].id);
    return it ? html`<div class="slot ${locked.has(slot) ? 'locked' : ''}"><h2>${label}</h2>${card(it)}
      <button type="button" class="chip" data-action="lock" data-slot="${slot}" aria-pressed="${locked.has(slot)}">${locked.has(slot) ? 'Gardée' : 'Garder'}</button></div>` : '';
  }));
}
export function spin() {
  outfit = draw(all(), outfit, locked);
  paint();
  $('#outfit').classList.remove('deal');
  void $('#outfit').offsetWidth; // relance l’animation
  $('#outfit').classList.add('deal');
}
export function lock(slot) { locked.has(slot) ? locked.delete(slot) : locked.add(slot); paint(); }
export async function keep() {
  const itemIds = Object.values(outfit).filter(Boolean).map((i) => i.id);
  await db.put('collections', { id: crypto.randomUUID(), name: `Tenue du ${new Date().toLocaleDateString('fr-FR')}`, itemIds });
  await changed();
  toast('Tenue gardée dans tes collections.');
}
export const cabine = {
  title: 'La cabine',
  shell: () => html`<header class="page-head"><div><h1>La cabine</h1><p>Une tenue au hasard. Garde ce qui te plaît, relance le reste.</p></div>
    <div class="row"><button type="button" class="btn go" data-action="spin">Relancer la tenue</button><button type="button" class="btn" data-action="keep-outfit">Garder en collection</button></div></header>
    <div id="outfit" class="outfit deal"></div>`,
  update() { if (!Object.keys(outfit).length) outfit = draw(all()); paint(); },
};
