import { html, set, $, icon, toast, askConfirm, plural } from './dom.js';
import { card, media } from './card.js';
import { state, changed, store, link } from './state.js';
import { draw, step, slotsFor, pool, forWho, lookPool, wear as wearPiece, takeOff, sfsLinks, LOOK_CATEGORIES, LOOK_PAGE } from '../core/outfit.js';
import { AUDIENCES, KINDS } from '../core/kind.js';
import * as db from '../core/db.js';

let outfit = {};
let mode = 'duo';
let who = '';
let restored = false;
const locked = new Set(), off = new Set();
/* Composeur de look : catégorie, recherche et nombre de pièces affichées. */
const look = { cat: 'hair', q: '', limit: LOOK_PAGE };
const all = () => [...state.items.values()];
const wearable = () => forWho(all(), who);
const worn = () => slotsFor(mode).map(([slot]) => !off.has(slot) && outfit[slot]).filter(Boolean);

/* La tenue reste d’une visite à l’autre : seuls les identifiants sont gardés. */
const save = () => store.save('cabine', { mode, who, locked: [...locked], off: [...off], look: { cat: look.cat, q: look.q },
  outfit: Object.entries(outfit).filter(([, it]) => it).map(([slot, it]) => [slot, it.id]) }).catch(() => {});
async function restore() {
  const saved = await db.pref('cabine').catch(() => null);
  const list = (value) => (Array.isArray(value) ? value : []);
  if (saved && typeof saved === 'object') {
    mode = saved.mode === 'full' ? 'full' : 'duo';
    who = AUDIENCES[saved.who] ? saved.who : '';
    for (const slot of list(saved.locked)) if (typeof slot === 'string') locked.add(slot);
    for (const slot of list(saved.off)) if (typeof slot === 'string') off.add(slot);
    if (saved.look && typeof saved.look === 'object') {
      if (LOOK_CATEGORIES.some(([id]) => id === saved.look.cat)) look.cat = saved.look.cat;
      if (typeof saved.look.q === 'string') look.q = saved.look.q;
    }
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
  paintLook();
  save();
}

/* Une pastille de pièce portée, sur la silhouette : image du catalogue, sinon nom du type. */
const zone = (name, slots, pieces) => {
  const found = slots.map((slot) => pieces.find((it) => it.kind === slot)).filter(Boolean);
  if (!found.length) return '';
  return html`<span class="look-zone zone-${name}">${found.map((it) => (it.images?.length || it.thumbIds?.length)
    ? html`<span class="look-shot" title="${it.title}">${media(it)}</span>`
    : html`<span class="look-chip" title="${it.title}">${KINDS[it.kind] || 'Pièce'}</span>`)}</span>`;
};
const creatorHref = (name) => `#/createurs?name=${encodeURIComponent(name)}`;
const pieceText = (it) => html`<div class="look-item-text"><strong>${it.title}</strong>
  <small>${it.creator ? html`<a href="${creatorHref(it.creator)}">${it.creator}</a>` : 'Créateur inconnu'} · ${KINDS[it.kind] || 'Pièce'}</small></div>`;

function paintLook() {
  const stage = $('#lookStage');
  if (!stage) return;
  const pieces = worn();
  set(stage, html`<p class="group-label">Sur La Silhouette</p>
    <figure class="look-figure-wrap">
      <svg class="look-figure" viewBox="0 0 200 320" role="img" aria-label="Silhouette du personnage">
        <circle cx="100" cy="48" r="24" /><rect x="91" y="68" width="18" height="14" rx="6" />
        <path d="M68 86 Q100 74 132 86 L136 106 L128 182 H72 L64 106 Z" />
        <path class="look-limb" d="M67 92 L50 176" /><path class="look-limb" d="M133 92 L150 176" />
        <path class="look-limb" d="M88 186 L84 294" /><path class="look-limb" d="M112 186 L116 294" />
        <ellipse cx="80" cy="300" rx="14" ry="7" /><ellipse cx="120" cy="300" rx="14" ry="7" />
      </svg>
      ${zone('head', ['hair', 'hat', 'glasses', 'face'], pieces)}${zone('torso', ['jewelry', 'top', 'full', 'bag'], pieces)}
      ${zone('legs', ['bottom'], pieces)}${zone('feet', ['shoes'], pieces)}
    </figure>`);
  $('#lookCount').textContent = pieces.length ? plural(pieces.length, 'pièce portée', 'pièces portées') : 'Aucune pièce portée';

  set($('#lookCurrent'), pieces.length ? html`<ul class="look-worn">${pieces.map((it) => {
    const sfs = sfsLinks(it)[0];
    return html`<li class="look-item"><span class="look-thumb card-media">${media(it)}</span>${pieceText(it)}
      ${sfs ? html`<a class="site" href="${sfs}" target="_blank" rel="noopener noreferrer" title="Télécharger Sur SimFileShare" aria-label="Télécharger ${it.title} sur SimFileShare">${icon('download-01')}</a>` : ''}
      <button type="button" class="site" data-action="look-off" data-slot="${it.kind}" aria-label="Retirer : ${it.title}" title="Retirer cette pièce">${icon('cancel-01')}</button></li>`;
  })}</ul>`
    : html`<p class="note">Aucune pièce portée. Choisis une catégorie, puis touche « Essayer ».</p>`);

  const sfsTotal = pieces.reduce((n, it) => n + sfsLinks(it).length, 0);
  set($('#lookActions'), html`<button type="button" class="btn primary" data-action="look-cart">Mettre La Tenue Au Panier</button>
    ${sfsTotal ? html`<button type="button" class="btn" data-action="look-download">${icon('download-01')} Télécharger Sur SimFileShare (${sfsTotal})</button>` : ''}
    <button type="button" class="btn danger" data-action="look-reset">Tout Retirer</button>`);

  set($('#lookCats'), LOOK_CATEGORIES.map(([id, label]) => html`<button type="button" class="chip" data-action="look-cat" data-cat="${id}" aria-pressed="${String(look.cat === id)}">${label}</button>`));
  const results = lookPool(all(), look.cat, look.q, who);
  $('#lookResultCount').textContent = results.length ? `${plural(results.length, 'pièce')}${look.q ? ` pour « ${look.q} »` : ''} dans ${LOOK_CATEGORIES.find(([id]) => id === look.cat)?.[1] || 'cette catégorie'}.` : '';
  set($('#lookList'), results.length
    ? html`${results.slice(0, look.limit).map((it) => {
      const on = pieces.some((p) => p.id === it.id);
      return html`<li class="look-item"><a class="look-thumb card-media" href="${link({ item: it.id })}" aria-label="Ouvrir la fiche de ${it.title}">${media(it)}</a>
        <div class="look-item-text"><strong>${it.title}</strong><small>${it.creator || 'Créateur inconnu'} · ${KINDS[it.kind] || 'Pièce'}</small></div>
        <button type="button" class="chip" data-action="look-wear" data-id="${it.id}" aria-pressed="${String(on)}" title="${on ? 'Retirer cette pièce' : 'Essayer cette pièce'}">${on ? 'Portée' : 'Essayer'}</button></li>`;
    })}${results.length > look.limit ? html`<li class="look-more"><button type="button" class="btn small" data-action="look-more">Voir ${Math.min(LOOK_PAGE, results.length - look.limit)} pièce${Math.min(LOOK_PAGE, results.length - look.limit) > 1 ? 's' : ''} de plus</button></li>` : ''}`
    : html`<li class="look-empty"><p class="note">Aucune pièce ne correspond à cette recherche dans cette catégorie.</p></li>`);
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
  await store.addToCart(worn().map((it) => it.id));
  toast('Tenue mise au panier.');
}
export async function keep() {
  await db.put('collections', { id: crypto.randomUUID(), name: `Tenue du ${new Date().toLocaleDateString()}`, itemIds: worn().map((i) => i.id) });
  await changed();
  toast('Tenue gardée dans tes collections.');
}

/* Composeur de look : essayer une pièce du catalogue, la retirer, tout retirer. */
export function setLookCat(cat) {
  if (!LOOK_CATEGORIES.some(([id]) => id === cat)) return;
  look.cat = cat; look.limit = LOOK_PAGE;
  paintLook(); save();
}
export function lookMore() { look.limit += LOOK_PAGE; paintLook(); }
export function tryPiece(id) {
  const it = state.items.get(id);
  if (!it || !it.kind) return;
  if (worn().some((p) => p.id === id)) {
    outfit = takeOff(outfit, it.kind);
    toast(`Pièce retirée : « ${it.title} ».`);
  } else {
    const next = wearPiece(outfit, it, mode);
    // Une pièce remplace celle de son emplacement, même si l’emplacement était masqué ou gardé.
    off.delete(it.kind);
    locked.delete(it.kind);
    if (it.kind === 'full') { off.delete('top'); off.delete('bottom'); locked.delete('top'); locked.delete('bottom'); }
    if (it.kind === 'top' || it.kind === 'bottom') { off.delete('full'); locked.delete('full'); }
    outfit = next.outfit; mode = next.mode;
    toast(`Pièce essayée : « ${it.title} ».`);
  }
  paint();
}
export function removePiece(slot) {
  if (!outfit[slot]) return;
  outfit = takeOff(outfit, slot);
  paint();
}
export async function resetLook() {
  if (!worn().length) return toast('Aucune pièce portée.');
  const ok = await askConfirm({
    title: 'Tout retirer ?',
    body: 'Toutes les pièces portées seront retirées de la cabine.',
    ok: 'Tout retirer',
    cancel: 'Annuler',
    danger: true,
  });
  if (!ok) return;
  outfit = {};
  locked.clear();
  paint();
  toast('Tenue réinitialisée.');
}
export function downloadSfs() {
  const urls = worn().flatMap(sfsLinks);
  if (!urls.length) return toast('Aucun lien SimFileShare connu pour cette tenue.');
  for (const url of urls) window.open(url, '_blank', 'noopener');
  toast(`Téléchargement lancé sur SimFileShare : ${plural(urls.length, 'fichier')}.`);
}

const lookShell = () => html`<section class="look" aria-labelledby="lookTitle">
    <header class="look-head"><h2 id="lookTitle">Habille Ton Personnage</h2>
      <p class="note">Essaie les pièces du catalogue sur la silhouette, puis envoie ta tenue au panier ou télécharge-la.</p></header>
    <div class="look-grid">
      <div class="look-left">
        <div class="look-stage" id="lookStage"></div>
        <div class="look-current"><div class="look-current-head"><h3>Tenue Actuelle</h3><span class="look-count" id="lookCount" role="status"></span></div>
          <div id="lookCurrent"></div><div class="row look-actions" id="lookActions"></div></div>
      </div>
      <div class="look-right">
        <div class="look-cats"><p class="group-label" id="lookCatsLabel">Catégories</p><div class="chips" id="lookCats" role="group" aria-labelledby="lookCatsLabel"></div></div>
        <div class="look-search"><label for="lookSearch">Rechercher Une Pièce</label>
          <input id="lookSearch" type="search" placeholder="Robe, cheveux, créateur" autocomplete="off" spellcheck="false"></div>
        <p class="note" id="lookResultCount" role="status"></p>
        <ul class="look-list" id="lookList"></ul>
      </div>
    </div>
  </section>`;

export const cabine = {
  title: 'La cabine',
  shell: () => html`<header class="page-head"><div><h1>La cabine</h1><p>Tire un look complet en un clic, ou compose-le pièce par pièce.</p></div>
    <div class="row"><button type="button" class="btn go" data-action="spin">Tirer une autre tenue</button><button type="button" class="btn" data-action="outfit-cart">Mettre la tenue au panier</button><button type="button" class="btn" data-action="keep-outfit">Garder cette tenue en collection</button></div></header>
    ${lookShell()}
    <p class="group-label" id="outfitWhoLabel">Public</p><div class="chips" id="outfitWho" role="group" aria-labelledby="outfitWhoLabel"></div>
    <p class="group-label" id="outfitModeLabel">Type de tenue</p><div class="chips" id="outfitMode" role="group" aria-labelledby="outfitModeLabel"></div>
    <p class="group-label" id="outfitSlotsLabel">Pièces affichées</p><div class="chips" id="outfitSlots" role="group" aria-labelledby="outfitSlotsLabel"></div>
    <div id="outfit" class="outfit deal"></div><p class="note">Le type de chaque pièce est deviné d’après son nom : une erreur reste possible.</p>`,
  update() {
    const show = () => {
      if (!$('#outfit')) return;
      if (!Object.keys(outfit).length) fill();
      paint();
      const search = $('#lookSearch');
      if (search) {
        search.value = look.q;
        search.addEventListener('input', () => { look.q = search.value; look.limit = LOOK_PAGE; paintLook(); });
      }
    };
    if (restored) return show();
    restore().catch((err) => { console.warn('Cabine : réglages illisibles, retour aux valeurs par défaut.', err); restored = true; }).then(show);
  },
};
