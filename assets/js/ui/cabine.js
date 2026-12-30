import { html, set, $, icon, toast } from './dom.js';
import { card } from './card.js';
import { state, changed } from './state.js';
import { draw, step, slotsFor, pool, forWho } from '../core/outfit.js';
import { AUDIENCES } from '../core/kind.js';
import * as db from '../core/db.js';

let outfit = {};
let mode = 'duo';
let who = '';
let restored = false;
const locked = new Set(), off = new Set();
const all = () => [...state.items.values()];
const wearable = () => forWho(all(), who);
const worn = () => slotsFor(mode).map(([slot]) => !off.has(slot) && outfit[slot]).filter(Boolean);

/* La tenue reste d’une visite à l’autre : seuls les identifiants sont gardés. */
const save = () => db.setPref('cabine', { mode, who, locked: [...locked], off: [...off],
  outfit: Object.entries(outfit).filter(([, it]) => it).map(([slot, it]) => [slot, it.id]) }).catch(() => {});
async function restore() {
  const saved = await db.pref('cabine').catch(() => null);
  const list = (value) => (Array.isArray(value) ? value : []);
  if (saved && typeof saved === 'object') {
    mode = saved.mode === 'full' ? 'full' : 'duo';
    who = AUDIENCES[saved.who] ? saved.who : '';
    for (const slot of list(saved.locked)) if (typeof slot === 'string') locked.add(slot);
    for (const slot of list(saved.off)) if (typeof slot === 'string') off.add(slot);
    outfit = Object.fromEntries(list(saved.outfit)
      .filter((pair) => Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string')
      .map(([slot, id]) => [slot, state.items.get(id)]).filter(([, it]) => it));
  }
  restored = true;
}

function paint() {
  set($('#outfitWho'), [['', 'Tous'], ...Object.entries(AUDIENCES)].map(([id, label]) =>
    html`<button type="button" class="chip" data-action="outfit-who" data-who="${id}" aria-pressed="${String(who === id)}">${label}</button>`));
  set($('#outfitMode'), [['duo', 'Haut et bas'], ['full', 'Robe ou ensemble']].map(([id, label]) =>
    html`<button type="button" class="chip" data-action="outfit-mode" data-mode="${id}" aria-pressed="${String(!!(mode === id))}">${label}</button>`));
  set($('#outfitSlots'), slotsFor(mode).map(([slot, label]) => html`<button type="button" class="chip" data-action="outfit-slot" data-slot="${slot}" aria-pressed="${String(!!(!off.has(slot)))}">${label}</button>`));
  set($('#outfit'), slotsFor(mode).filter(([slot]) => !off.has(slot)).map(([slot, label]) => {
    const it = outfit[slot] && state.items.get(outfit[slot].id);
    if (!it) return who ? html`<div class="slot"><h2>${label}</h2><p class="note">Aucune pièce marquée ${AUDIENCES[who]} ici.</p></div>` : '';
    return html`<div class="slot ${locked.has(slot) ? 'locked' : ''}"><h2>${label}</h2>${card(it)}
      <div class="slot-tools"><button type="button" class="site turn" data-action="outfit-step" data-slot="${slot}" data-dir="-1" aria-label="${label} précédent" title="${label} précédent">${icon('chevron-down')}</button>
      <button type="button" class="chip" data-action="lock" data-slot="${slot}" aria-pressed="${String(!!(locked.has(slot)))}" title="${locked.has(slot) ? 'Ne plus garder cette pièce au prochain tirage' : 'Garder cette pièce au prochain tirage'}">${locked.has(slot) ? 'Gardée' : 'Garder'}</button>
      <button type="button" class="site turn next" data-action="outfit-step" data-slot="${slot}" data-dir="1" aria-label="${label} suivant" title="${label} suivant">${icon('chevron-down')}</button></div>
      <small class="note">${pool(wearable(), slot).length} choix</small></div>`;
  }));
  save();
}
export function spin() {
  outfit = { ...outfit, ...draw(wearable(), outfit, locked, Math.random, mode) };
  paint();
  $('#outfit').classList.remove('deal');
  void $('#outfit').offsetWidth; // relance l’animation
  $('#outfit').classList.add('deal');
}
export function lock(slot) { locked.has(slot) ? locked.delete(slot) : locked.add(slot); paint(); }
export function turn(slot, direction) { outfit[slot] = step(wearable(), slot, outfit[slot], direction); paint(); }
// Compléter les emplacements vides sans toucher aux pièces déjà là (même celles de l’autre mode).
function fill() { outfit = { ...outfit, ...draw(wearable(), outfit, new Set(Object.keys(outfit).filter((k) => outfit[k])), Math.random, mode) }; }
export function setMode(next) { mode = next; fill(); paint(); }
export function setWho(next) {
  who = next;
  // Les pièces gardées restent ; les autres sont remplacées si elles ne conviennent plus.
  const fits = new Set(wearable().map((i) => i.id));
  for (const [slot, it] of Object.entries(outfit)) if (it && !locked.has(slot) && !fits.has(it.id)) delete outfit[slot];
  fill();
  paint();
}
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
    <p class="group-label" id="outfitWhoLabel">Public</p><div class="chips" id="outfitWho" role="group" aria-labelledby="outfitWhoLabel"></div>
    <p class="group-label" id="outfitModeLabel">Type de tenue</p><div class="chips" id="outfitMode" role="group" aria-labelledby="outfitModeLabel"></div>
    <p class="group-label" id="outfitSlotsLabel">Pièces affichées</p><div class="chips" id="outfitSlots" role="group" aria-labelledby="outfitSlotsLabel"></div>
    <div id="outfit" class="outfit deal"></div><p class="note">Le type de chaque pièce est deviné d’après son nom : une erreur reste possible.</p>`,
  update() {
    const show = () => { if (!$('#outfit')) return; if (!Object.keys(outfit).length) fill(); paint(); };
    if (restored) return show();
    restore().catch((err) => { console.warn('Cabine : réglages illisibles, retour aux valeurs par défaut.', err); restored = true; }).then(show);
  },
};
