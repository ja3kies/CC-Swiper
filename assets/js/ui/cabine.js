import { html, set, $, icon, toast } from './dom.js';
import { card } from './card.js';
import { state, changed } from './state.js';
import { draw, step, slotsFor, pool } from '../core/outfit.js';
import * as db from '../core/db.js';

let outfit = {};
let mode = 'duo';
const locked = new Set(), off = new Set();
const all = () => [...state.items.values()];
const worn = () => slotsFor(mode).map(([slot]) => !off.has(slot) && outfit[slot]).filter(Boolean);

function paint() {
  set($('#outfitMode'), [['duo', 'Haut et bas'], ['full', 'Robe ou ensemble']].map(([id, label]) =>
    html`<button type="button" class="chip" data-action="outfit-mode" data-mode="${id}" aria-pressed="${String(!!(mode === id))}">${label}</button>`));
  set($('#outfitSlots'), slotsFor(mode).map(([slot, label]) => html`<button type="button" class="chip" data-action="outfit-slot" data-slot="${slot}" aria-pressed="${String(!!(!off.has(slot)))}">${label}</button>`));
  set($('#outfit'), slotsFor(mode).filter(([slot]) => !off.has(slot)).map(([slot, label]) => {
    const it = outfit[slot] && state.items.get(outfit[slot].id);
    return it ? html`<div class="slot ${locked.has(slot) ? 'locked' : ''}"><h2>${label}</h2>${card(it)}
      <div class="slot-tools"><button type="button" class="site turn" data-action="outfit-step" data-slot="${slot}" data-dir="-1" aria-label="${label} précédent" title="${label} précédent">${icon('chevron-down')}</button>
      <button type="button" class="chip" data-action="lock" data-slot="${slot}" aria-pressed="${String(!!(locked.has(slot)))}" title="${locked.has(slot) ? 'Ne plus garder cette pièce au prochain tirage' : 'Garder cette pièce au prochain tirage'}">${locked.has(slot) ? 'Gardée' : 'Garder'}</button>
      <button type="button" class="site turn next" data-action="outfit-step" data-slot="${slot}" data-dir="1" aria-label="${label} suivant" title="${label} suivant">${icon('chevron-down')}</button></div>
      <small class="note">${pool(all(), slot).length} choix</small></div>` : '';
  }));
}
export function spin() {
  outfit = draw(all(), outfit, locked, Math.random, mode);
  paint();
  $('#outfit').classList.remove('deal');
  void $('#outfit').offsetWidth; // relance l’animation
  $('#outfit').classList.add('deal');
}
export function lock(slot) { locked.has(slot) ? locked.delete(slot) : locked.add(slot); paint(); }
export function turn(slot, direction) { outfit[slot] = step(all(), slot, outfit[slot], direction); paint(); }
export function setMode(next) { mode = next; outfit = draw(all(), outfit, new Set([...locked, ...Object.keys(outfit)]), Math.random, mode); paint(); }
export function toggleSlot(slot) { off.has(slot) ? off.delete(slot) : off.add(slot); paint(); }
export async function toCart() {
  for (const it of worn()) state.cart.add(it.id);
  await db.setPref('cart', [...state.cart]);
  state.rerender();
  toast('Tenue mise au panier.');
}
export async function keep() {
  await db.put('collections', { id: crypto.randomUUID(), name: `Tenue du ${new Date().toLocaleDateString('fr-FR')}`, itemIds: worn().map((i) => i.id) });
  await changed();
  toast('Tenue gardée dans tes collections.');
}
export const cabine = {
  title: 'La cabine',
  shell: () => html`<header class="page-head"><div><h1>La cabine</h1><p>Compose un look pièce par pièce, ou laisse le hasard choisir.</p></div>
    <div class="row"><button type="button" class="btn go" data-action="spin">Tirer une autre tenue</button><button type="button" class="btn" data-action="outfit-cart">Mettre la tenue au panier</button><button type="button" class="btn" data-action="keep-outfit">Garder cette tenue en collection</button></div></header>
    <p class="group-label" id="outfitModeLabel">Type de tenue</p><div class="chips" id="outfitMode" role="group" aria-labelledby="outfitModeLabel"></div>
    <p class="group-label" id="outfitSlotsLabel">Pièces affichées</p><div class="chips" id="outfitSlots" role="group" aria-labelledby="outfitSlotsLabel"></div>
    <div id="outfit" class="outfit deal"></div><p class="note">Le type de chaque pièce est deviné d’après son nom : une erreur reste possible.</p>`,
  update() { if (!Object.keys(outfit).length) outfit = draw(all(), {}, new Set(), Math.random, mode); paint(); },
};
