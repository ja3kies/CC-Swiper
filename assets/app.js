// Oobega : démarrage, routage et délégation des événements.
import { openCreator, addCreatorLink, removeCreatorLink, renameCreator, reviewIdentity } from './js/ui/creator.js';
import { shareView, toggleShareKind, confirmShare } from './js/ui/share.js';
import { sharedLinkFromSearch } from './js/core/share.js';
import { nextHero, prevHero, PAGE } from './js/ui/views.js';
import { html, set, $, toast, policy } from './js/ui/dom.js';
import { state, reload, route, link, go, changed, store, MULTI_PARAMS } from './js/ui/state.js';
import { discover, shop, creatorsView, vault } from './js/ui/views.js';
import { remote, saveRemote, previewRemote } from './js/ui/remote.js';
import { syncDetail, linkSource, unlinkSource, restoreDetailFocus } from './js/ui/detail.js';
import * as mods from './js/ui/mods.js';
import * as conn from './js/ui/connections.js';
import * as db from './js/core/db.js';
import * as coffre from './js/ui/coffre.js';
import { cabine, spin, lock, keep, turn, setMode, setWho, toggleSlot, toCart, setLookCat, lookMore, tryPiece, removePiece, resetLook, downloadSfs } from './js/ui/cabine.js';
import { paintCart, toggleCart, emptyCart, openCart, copyList } from './js/ui/cart.js';
import { bindSuggest } from './js/ui/suggest.js';
import { bindHeader } from './js/ui/header.js';
import { track, routeName } from './js/core/analytics.js';
import { startI18n } from './js/core/i18n.js';
import * as secrets from './js/core/secrets.js';
import { extractUrls, parseLink, withScheme, entryFromBookmark } from './js/core/links.js';
import { parseLines } from './js/core/ndjson.js';
import { startVisualReview } from './js/ui/visual-review.js';

const VIEWS = { decouvrir: discover, boutique: shop(remote), createurs: creatorsView, vault, mods: mods.mods, connexions: conn.connections, cabine, partager: shareView };
let mounted = '';

/* La pastille glisse sous l’onglet actif, bord avant en premier ; le texte ne bouge pas. */
function moveInk() {
  const ink = $('.nav-ink');
  const nav = ink?.parentElement;
  const tab = nav?.querySelector('[aria-current="true"]');
  if (!ink) return;
  ink.style.opacity = tab ? '1' : '0';
  if (!tab) return;
  // Positions de mise en page (offset*) : l’animation d’entrée de l’en-tête ne fausse pas la mesure.
  let left = 0;
  let top = 0;
  for (let el = tab; el && el !== nav; el = el.offsetParent) { left += el.offsetLeft; top += el.offsetTop; }
  ink.dataset.dir = !ink.style.left ? '' : left > parseFloat(ink.style.left) ? 'right' : 'left';
  Object.assign(ink.style, { left: `${left}px`, right: `${nav.clientWidth - left - tab.offsetWidth}px`, top: `${top}px`, height: `${tab.offsetHeight}px` });
}
// Police, langue ou largeur : dès qu’un onglet change de taille, la pastille se replace.
const inkWatch = new ResizeObserver(() => moveInk());
for (const el of document.querySelectorAll('.main-nav, .main-nav a')) inkWatch.observe(el);
addEventListener('load', moveInk);

/* Partage Android : les paramètres d’arrivée (url, text, title) deviennent la page d’ajout. */
function takeSharedLink() {
  if (!location.search) return;
  const params = new URLSearchParams(location.search);
  if (!['url', 'text', 'title'].some((key) => params.has(key))) return;
  const shared = sharedLinkFromSearch(location.search);
  const query = shared?.url ? `?${new URLSearchParams({ url: shared.url, ...(shared.title ? { title: shared.title } : {}) })}` : '';
  history.replaceState(null, '', `${location.pathname}#/partager${query}`);
}

function render() {
  takeSharedLink();
  let { path, params } = route();
  if (path === 'ajouter') { incoming(params); ({ path, params } = route()); }
  if (path && !VIEWS[path]) { history.replaceState(null, '', '#/decouvrir'); toast('Page introuvable : retour à l’accueil.'); path = 'decouvrir'; }
  const view = VIEWS[path] || discover;
  const key = `${path}:${view.key?.(params) || ''}`;
  if (mounted !== key) {
    set($('#view'), view.shell(params));
    if (mounted) window.scrollTo(0, 0);
    mounted = key;
    track('page_view', routeName(path, params));
    document.title = `${view.title} · Oobega`;
    document.body.dataset.page = path;
    for (const a of document.querySelectorAll('[data-nav]')) a.setAttribute('aria-current', String(a.dataset.nav === path));
    moveInk();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('#view').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }
  // Redessiner remplace les boutons : le clavier doit rester sur celui qu’on vient d’activer.
  const before = document.activeElement;
  const fromDialog = before?.closest?.('dialog[open]') || null;
  const { action, id, key: btnKey } = before?.dataset || {};
  // « Voir … de plus » : le bouton reste ou disparaît. On garde le clavier dessus, sinon sur la première nouveauté.
  const more = action === 'more' ? before : null;
  const previous = more ? Math.max(0, (Number(more.dataset.n) || PAGE) - PAGE) : 0;
  try {
    const pending = view.update(params);
    if (pending && typeof pending.catch === 'function') {
      pending.catch((err) => { console.error(err); toast(err?.message || String(err)); });
    }
  } catch (err) {
    console.error(err);
    track('error', 'autre');
    toast(err?.message || String(err));
  }
  if (params.item && !state.items.has(params.item)) {
    history.replaceState(null, '', link({ item: '' }));
    toast('Cette pièce n’existe plus dans le catalogue.');
    params.item = '';
  }
  syncDetail(params.item, before);
  paintCart();
  // La recherche du haut reflète la recherche active de la Boutique, sans gêner la saisie.
  const globalSearch = $('#globalSearch');
  if (globalSearch && document.activeElement !== globalSearch) {
    const want = path === 'boutique' && !params.source ? (params.q || '') : '';
    if (globalSearch.value !== want) globalSearch.value = want;
  }
  const scopeSelect = $('#searchScope');
  if (scopeSelect && path === 'boutique' && !params.source) {
    const subcats = Array.isArray(params.subcategory) ? params.subcategory : (params.subcategory ? [params.subcategory] : []);
    const hasPoses = subcats.some((s) => s === 'Poses & animations');
    const scope = params.category === 'Build & Buy' ? 'buildbuy'
      : hasPoses ? 'poses'
      : params.category === 'CAS' ? 'cascat' : 'all';
    if (scopeSelect.value !== scope) {
      scopeSelect.value = scope;
      if (!hasPoses) delete params.subcategory;
      history.replaceState(history.state, '', link({}, 'boutique'));
    }
  }
  if (action && !before.isConnected) {
    const match = id ? `[data-id="${CSS.escape(id)}"]` : btnKey ? `[data-key="${CSS.escape(btnKey)}"]` : '';
    const same = (document.querySelector('dialog[open]') || document).querySelector(`[data-action="${CSS.escape(action)}"]${match}`);
    if (same) same.focus({ preventScroll: true });
  }
  if (fromDialog?.open && (!document.activeElement || document.activeElement === document.body || !fromDialog.contains(document.activeElement))) {
    fromDialog.querySelector('[data-close], button:not(:disabled), a[href], input:not([type=file]):not(:disabled), select, textarea')?.focus({ preventScroll: true });
  }
  if (more) waitForMore(more, previous);
}

/* L’annuaire et Mes Mods lisent leurs données avant de redessiner : on attend que le bouton soit remplacé. */
function waitForMore(more, previous) {
  let tries = 0;
  const check = () => {
    if (more.isConnected && tries++ < 40) return requestAnimationFrame(check);
    if (!more.isConnected) revealMore(previous);
  };
  requestAnimationFrame(check);
}

/* Après « Voir … de plus » : la suite arrive sans perdre le clavier ni le défilement. */
function revealMore(previous) {
  const root = $('#view');
  if (!root) return;
  const fresh = [...root.querySelectorAll('.card, .creator-cell, .shelf-files li')].slice(previous);
  for (const el of fresh) el.classList.add('fresh');
  const next = root.querySelector('[data-action="more"]');
  if (next) return next.focus({ preventScroll: true });
  const target = fresh[0]?.querySelector('a, button') || fresh[0];
  if (!target) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
}

/* Arrivée depuis l’extension : on préremplit, rien n’est ajouté sans validation. */
const INCOMING_FIELDS = ['url', 'title', 'note', 'cover', 'creator', 'description', 'category', 'creatorPage', 'creatorAvatar', 'sourceUrl'];
function incoming(params) {
  history.replaceState(null, '', '#/vault');
  if (params.batch === '1') { startBatch(); return; }
  const form = $('#linkForm');
  for (const name of INCOMING_FIELDS) {
    if (form.elements[name]) form.elements[name].value = String(params[name] || '').slice(0, 2000);
  }
  $('#linkFromOutside').hidden = false;
  if (form.elements.bulk) form.elements.bulk.value = '';
  delete form.dataset.auto;
  form.dataset.fetchedUrl = (params.creator || params.creatorPage || params.description) ? String(params.url || '') : '';
  $('#linkDialog').showModal();
}

/* Boîte « Ajouter plusieurs liens » : commune à l’extension et au site. */
const hostOf = (url) => { try { return new URL(String(url)).hostname.replace(/^www\./, ''); } catch { return ''; } };
const batchChecklist = (list, items, checked) => set(list, html`<ul class="batch-list">${items.map((it, i) => html`<li><label><input type="checkbox" data-batch="${i}" ${checked.has(i) ? 'checked' : ''}>
  <span><strong>${String(it?.title || it?.url || '').slice(0, 160)}</strong><small>${[it?.creator, hostOf(it?.url)].filter(Boolean).map((v) => String(v).slice(0, 80)).join(' · ')}</small></span></label></li>`)}</ul>`);

/* Lot depuis l’extension : la page demande les liens, l’extension les envoie, l’utilisateur confirme. */
function startBatch() {
  const dialog = $('#batchDialog');
  if (!dialog) return;
  const list = $('#batchList'), status = $('#batchStatus'), add = $('#batchAdd');
  $('#batchTitle').textContent = 'Liens reçus de l’extension';
  let items = [];
  let timer = 0;
  const cleanup = () => { removeEventListener('message', onMessage); clearTimeout(timer); };
  const onMessage = (event) => {
    if (event.source !== window.opener) return;
    if (event.data?.type !== 'oobega-batch' || !Array.isArray(event.data.items)) return;
    items = event.data.items.slice(0, 60);
    if (!items.length) { status.textContent = 'Aucun lien reçu.'; return; }
    status.textContent = `${items.length} lien${items.length > 1 ? 's' : ''} reçu${items.length > 1 ? 's' : ''}. Décoche ceux que tu ne veux pas garder.`;
    batchChecklist(list, items, new Set(items.map((_, i) => i)));
    add.hidden = false;
    add.textContent = `Ajouter ${items.length} lien${items.length > 1 ? 's' : ''}`;
  };
  timer = setTimeout(() => { if (!items.length) status.textContent = 'Aucun lien reçu. Rouvre le panneau dans l’extension et réessaie.'; }, 15000);
  add.hidden = true;
  set(list, '');
  status.textContent = 'En attente des liens envoyés par l’extension…';
  add.onclick = async () => {
    const chosen = [...list.querySelectorAll('[data-batch]:checked')].map((el) => items[Number(el.dataset.batch)]).filter(Boolean);
    if (!chosen.length) return toast('Choisis au moins un lien.');
    try {
      const { added, updated, total } = await conn.submitBatch(chosen);
      cleanup();
      dialog.close();
      toast(total ? `${added} lien${added > 1 ? 's' : ''} ajouté${added > 1 ? 's' : ''}${updated ? `, ${updated} mis à jour` : ''}.` : 'Aucun lien ajouté.');
      location.hash = '#/vault';
    } catch (err) {
      status.textContent = err?.message || String(err);
    }
  };
  dialog.addEventListener('close', cleanup, { once: true });
  addEventListener('message', onMessage);
  dialog.showModal();
  window.opener?.postMessage({ type: 'oobega-ready' }, '*');
}

/* Lot depuis le site : on colle plusieurs adresses, le site lit chaque page puis on confirme. */
const SITE_BATCH_MAX = 24;
function startSiteBatch(urls) {
  const dialog = $('#batchDialog');
  if (!dialog) return;
  const list = $('#batchList'), status = $('#batchStatus'), add = $('#batchAdd');
  const targets = urls.slice(0, SITE_BATCH_MAX);
  $('#batchTitle').textContent = 'Ajouter plusieurs liens';
  const items = targets.map((url) => entryFromBookmark({ link: url, title: parseLink(url)?.title || '' }) || { url, title: url });
  const checked = new Set(items.map((_, i) => i));
  let alive = true;
  const paint = () => { if (alive) batchChecklist(list, items, checked); };
  const onListChange = (event) => {
    const box = event.target.closest('[data-batch]');
    if (!box) return;
    const i = Number(box.dataset.batch);
    box.checked ? checked.add(i) : checked.delete(i);
  };
  const cleanup = () => { alive = false; list.removeEventListener('change', onListChange); };
  list.addEventListener('change', onListChange);
  dialog.addEventListener('close', cleanup, { once: true });
  add.hidden = true;
  add.onclick = async () => {
    const chosen = [...checked].sort((a, b) => a - b).map((i) => items[i]).filter(Boolean);
    if (!chosen.length) return toast('Choisis au moins un lien.');
    try {
      const { added, updated, total } = await conn.submitBatch(chosen);
      cleanup();
      dialog.close();
      toast(total ? `${added} lien${added > 1 ? 's' : ''} ajouté${added > 1 ? 's' : ''}${updated ? `, ${updated} mis à jour` : ''}.` : 'Aucun lien ajouté.');
      location.hash = '#/vault';
    } catch (err) {
      status.textContent = err?.message || String(err);
    }
  };
  paint();
  status.textContent = targets.length < urls.length
    ? `Lecture des pages : 0 sur ${targets.length} (${urls.length - targets.length} en trop, ${SITE_BATCH_MAX} au maximum par lot)…`
    : `Lecture des pages : 0 sur ${targets.length}…`;
  dialog.showModal();
  let next = 0, done = 0;
  const worker = async () => {
    while (alive && next < targets.length) {
      const i = next++;
      let item = null;
      try { item = await conn.siteItem(targets[i]); } catch { item = null; }
      if (!alive) return;
      if (item) items[i] = item;
      done++;
      status.textContent = `Lecture des pages : ${done} sur ${targets.length}…`;
      paint();
    }
  };
  Promise.all(Array.from({ length: Math.min(3, targets.length) }, worker)).then(() => {
    if (!alive) return;
    status.textContent = `${items.length} lien${items.length > 1 ? 's' : ''} prêt${items.length > 1 ? 's' : ''}. Décoche ceux que tu ne veux pas garder.`;
    add.hidden = false;
    add.textContent = `Ajouter ${items.length} lien${items.length > 1 ? 's' : ''}`;
  });
}
state.rerender = render;
startI18n();
startVisualReview();

async function toggleFavorite(id) {
  await store.toggleFavorite(id);
}
function trackFavorite() {
  const { path, params } = route();
  track('favorite', routeName(path, params));
}
function newCollection(itemId) {
  const dialog = $('#collectionDialog');
  dialog.dataset.item = itemId || '';
  dialog.showModal();
}

/* Boîte de dialogue commune : mot de passe pour chiffrer, migrer ou déverrouiller les jetons. */
const SECRET_PROMPTS = {
  create: { title: 'Choisir un mot de passe', label: 'Nouveau mot de passe (8 caractères minimum)', button: 'Chiffrer mes jetons', note: 'Choisis un mot de passe avant d’enregistrer un jeton ou une clé.', autocomplete: 'new-password' },
  migrate: { title: 'Chiffrer tes jetons en clair', label: 'Nouveau mot de passe (8 caractères minimum)', button: 'Chiffrer mes jetons', note: 'Des jetons sont enregistrés en clair. Choisis un mot de passe pour les chiffrer maintenant.', autocomplete: 'new-password' },
  unlock: { title: 'Déverrouiller tes jetons', label: 'Mot de passe', button: 'Déverrouiller', note: 'Entre ton mot de passe pour utiliser tes jetons. Il n’est enregistré nulle part.', autocomplete: 'current-password' },
};
let secretPromptPending = null;
function promptSecret(mode) {
  if (secretPromptPending) return secretPromptPending;
  secretPromptPending = new Promise((resolve, reject) => {
    const dialog = $('#secretDialog'), form = $('#secretForm'), input = $('#secretPassword'), error = $('#secretError');
    const text = SECRET_PROMPTS[mode] || SECRET_PROMPTS.create;
    $('#secretTitle').textContent = text.title;
    $('#secretLabel').textContent = text.label;
    $('#secretNote').textContent = text.note;
    $('#secretSubmit').textContent = text.button;
    input.autocomplete = text.autocomplete;
    input.value = '';
    error.hidden = true;
    error.textContent = '';
    let sent = false;
    const finish = (value) => {
      form.onsubmit = null;
      dialog.removeEventListener('close', onClose);
      secretPromptPending = null;
      if (value == null) reject(new Error('Mot de passe non saisi.'));
      else resolve(value);
    };
    const onClose = () => finish(sent ? input.value : null);
    form.onsubmit = (e) => {
      e.preventDefault();
      const secret = input.value;
      if (secret.length < 8) { error.textContent = '8 caractères au minimum.'; error.hidden = false; return; }
      sent = true;
      dialog.close();
    };
    dialog.addEventListener('close', onClose, { once: true });
    dialog.showModal();
    input.focus();
  });
  return secretPromptPending;
}
secrets.setPasswordPrompt(promptSecret);

const actions = {
  favorite: (el) => { trackFavorite(); return toggleFavorite(el.dataset.id); },
  more: (el) => go({ n: el.dataset.n }, undefined, true),
  'creator-edit': (el) => openCreator(el.dataset.name),
  'creator-add-page': (el) => openCreator(el.dataset.name, { addPage: true }),
  'creator-unlink': (el) => removeCreatorLink(el.dataset.url, el.dataset.name),
  'identity-accept': (el) => reviewIdentity(el.dataset.id, 'accept', el.dataset.creator),
  'identity-dismiss': (el) => reviewIdentity(el.dataset.id, 'dismiss'),
  'hero-next': () => nextHero(),
  'hero-prev': () => prevHero(),
  'add-link': () => {
    const form = $('#linkForm');
    form.reset(); $('#linkFromOutside').hidden = true;
    for (const n of INCOMING_FIELDS) { const el = form.elements[n]; if (el) el.value = ''; }
    if (form.elements.bulk) form.elements.bulk.value = '';
    delete form.dataset.auto; delete form.dataset.fetchedUrl;
    if ($('#linkStatus')) $('#linkStatus').textContent = '';
    $('#linkDialog').showModal();
  },
  'prepare-batch': () => {
    const form = $('#linkForm');
    const urls = [...new Set(extractUrls(String(form.elements.bulk?.value || '').split(/\s+/).map(withScheme).join('\n')).map((u) => parseLink(u)?.url).filter(Boolean))];
    if (urls.length < 2) return toast('Colle au moins deux adresses dans la zone des adresses.');
    form.reset(); delete form.dataset.auto; delete form.dataset.fetchedUrl;
    if ($('#linkStatus')) $('#linkStatus').textContent = '';
    $('#linkDialog').close();
    startSiteBatch(urls);
  },
  cart: (el) => toggleCart(el.dataset.id),
  'open-cart': () => openCart(),
  'empty-cart': () => emptyCart(),
  'copy-list': (el) => copyList(el.dataset.id),
  'preview-remote': (el) => previewRemote(el.dataset.id),
  unlink: (el) => unlinkSource(el.dataset.id, el.dataset.url),
  'link-suggestion': (el) => linkSource(el.dataset.id, el.dataset.url),
  'clear-thumbs': () => conn.clearThumbs(),
  'set-accent': (el) => {
    const accent = el.dataset.accent;
    if (!window.oobegaTheme || window.oobegaTheme.VALID_ACCENTS.indexOf(accent) < 0) return;
    window.oobegaTheme.saveAccent(accent);
    window.oobegaTheme.applyAccent(accent);
    for (const card of document.querySelectorAll('.accent-card')) {
      const on = card.dataset.accent === accent;
      card.classList.toggle('is-active', on);
      card.setAttribute('aria-pressed', String(on));
    }
  },
  'lock-secrets': () => { secrets.lock(); render(); },
  'outfit-step': (el) => turn(el.dataset.slot, Number(el.dataset.dir)),
  'outfit-who': (el) => setWho(el.dataset.who),
  'outfit-mode': (el) => setMode(el.dataset.mode),
  'outfit-slot': (el) => toggleSlot(el.dataset.slot),
  'outfit-cart': () => toCart(),
  'look-cat': (el) => setLookCat(el.dataset.cat),
  'look-more': () => lookMore(),
  'look-wear': (el) => tryPiece(el.dataset.id),
  'look-off': (el) => removePiece(el.dataset.slot),
  'look-reset': () => resetLook(),
  'look-cart': () => toCart(),
  'look-download': () => downloadSfs(),
  'new-collection': (el) => newCollection(el.dataset.id),
  async 'delete-collection'(el) {
    if (!confirm('Supprimer cette collection ? Les pièces restent dans ton coffre.')) return;
    await db.del('collections', el.dataset.id);
    history.replaceState(null, '', '#/vault');
    await changed();
    toast('Collection supprimée.');
  },
  async 'toggle-collection'(el) {
    const c = state.collections.find((x) => x.id === el.dataset.collection);
    if (!c) return toast('Cette collection n’existe plus.');
    const ids = new Set(c.itemIds || []);
    const added = !ids.has(el.dataset.id);
    added ? ids.add(el.dataset.id) : ids.delete(el.dataset.id);
    await db.put('collections', { ...c, itemIds: [...ids] });
    await changed();
    toast(added ? `Pièce ajoutée à « ${c.name} ».` : `Pièce retirée de « ${c.name} ».`);
  },
  async 'delete-entry'(el) {
    if (!confirm('Supprimer ce lien de ton coffre ? Aucun fichier n’est touché.')) return;
    await conn.deleteEntry(el.dataset.id);
    history.replaceState(null, '', link({ item: '' }));
    await changed();
    toast('Lien supprimé du coffre.');
  },
  gallery(el) {
    // L’aperçu est l’image sans classe .from-game ; la vignette du jeu reste en dessous.
    const img = $('#bigImage img:not(.from-game)') || $('#bigImage img');
    if (img) {
      const box = img.closest('#bigImage');
      if (box) {
        // Squelette discret pendant le chargement, puis fondu de la nouvelle image.
        box.classList.add('is-swapping');
        const settle = () => box.classList.remove('is-swapping');
        img.addEventListener('load', settle, { once: true });
        img.addEventListener('error', settle, { once: true });
      }
      img.removeAttribute('data-fallback-used');
      if (el.dataset.fallback) img.dataset.fallback = el.dataset.fallback; else img.removeAttribute('data-fallback');
      img.src = el.dataset.url;
    }
    const credit = $('#imageCredit');
    if (credit) credit.textContent = el.dataset.credit ? `Image : ${el.dataset.credit}` : '';
    for (const b of el.parentElement.children) b.setAttribute('aria-pressed', String(b === el));
    // La pastille glisse jusqu’à la vignette choisie.
    el.parentElement.style.setProperty('--thumb-x', `${el.offsetLeft}px`);
  },
  'save-remote': (el) => saveRemote(el.dataset.id),
  retry: () => render(),
  connect: (el) => mods.connect(el.dataset.root),
  rescan: (el) => runRescan(el.dataset.root),
  duplicates: () => mods.checkDuplicates(),
  'file-op': (el) => mods.fileOp(el.dataset.op, [el.dataset.key]),
  'inventory-clear': () => mods.clearInventory(),
  bulk: (el) => mods.fileOp(el.dataset.op, mods.selection()),
  undo: (el) => mods.undoOp(Number(el.dataset.id)),
  'install-download': (el) => mods.installDownload(el.dataset.key),
  sync: () => conn.syncRaindrop(),
  async 'load-collections'() {
    try { await conn.loadRaindropCollections(await secrets.get('raindropToken')); render(); toast('Collections Raindrop chargées : choisis-en une.'); }
    catch (err) { toast(err.message); }
  },
  disconnect: (el) => conn.disconnect(el.dataset.key),
  backup: () => conn.exportBackup(),
  'download-stored': (el) => coffre.download(el.dataset.id),
  'download-local': (el) => coffre.downloadLocal(el.dataset.key),
  'remove-stored': (el) => coffre.removeStored(el.dataset.id),
  spin: () => spin(),
  lock: (el) => lock(el.dataset.slot),
  'keep-outfit': () => keep(),
  async wipe() {
    if (!confirm('Effacer toutes les données d’Oobega dans ce navigateur, y compris le coffre de fichiers ?')) return;
    await db.wipe();
    location.hash = '';
    location.reload();
  },
};
async function runRescan(root) {
  try { await mods.rescan(root); await changed(); toast('Dossier actualisé.'); }
  catch (err) { toast(err.message); }
}

async function onFiles(input) {
  const files = [...input.files];
  const kind = input.dataset.files;
  if (!files.length) return;
  try {
    if (kind === 'coffre') await coffre.add(input.dataset.item, files[0]);
    if (kind === 'install') await mods.installFiles(files);
    if (kind === 'readonly') await mods.scanReadOnly(files);
    if (kind === 'inventory') await mods.importInventory(files);
    if (kind === 'cache') {
      const status = () => $('#cacheStatus');
      const { count, skipped } = await conn.importCache(files[0], (d, t) => { if (status()) status().textContent = `Lecture des vignettes : ${d} sur ${t}`; });
      await changed();
      toast(`${count} vignette${count > 1 ? 's importées' : ' importée'}${skipped ? `, ${skipped} ignorée${skipped > 1 ? 's' : ''}` : ''}.`);
    }
    if (kind === 'backup') { await conn.restoreBackup(files[0]); await changed(); conn.enrichPending(); toast('Sauvegarde restaurée.'); }
  } catch (err) {
    if ($('#cacheStatus')) $('#cacheStatus').textContent = '';
    toast(err.message);
  }
  input.value = '';
}

/* La fiche se referme en 150 ms, échelle 0.96 (transitions.dev). Les autres boîtes se ferment tout de suite. */
function closeDialog(dialog) {
  if (dialog.id !== 'detailDialog' || !dialog.open || dialog.classList.contains('is-closing')) {
    if (dialog.id !== 'detailDialog') dialog.close();
    return;
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { dialog.close(); return; }
  dialog.classList.add('is-closing');
  let closed = false;
  const done = () => {
    if (closed) return;
    closed = true;
    dialog.classList.remove('is-closing');
    dialog.close();
  };
  dialog.addEventListener('animationend', done, { once: true });
  setTimeout(done, 220);
}

function bindEvents() {
  addEventListener('hashchange', render);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) {
      e.preventDefault();
      try {
        const pending = actions[el.dataset.action](el);
        if (pending && typeof pending.catch === 'function') pending.catch((err) => toast(err?.message || String(err)));
      } catch (err) { toast(err?.message || String(err)); }
    }
    const closer = e.target.closest('[data-close]')?.closest('dialog');
    if (closer) closeDialog(closer);
    // Clic sur le fond d’une boîte de dialogue : on ferme.
    if (e.target instanceof HTMLDialogElement) closeDialog(e.target);
  });
  // Échap : même fermeture animée que la croix.
  document.addEventListener('cancel', (e) => {
    if (!(e.target instanceof HTMLDialogElement)) return;
    e.preventDefault();
    closeDialog(e.target);
  }, true);
  document.addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('.creator-cell');
    const name = cell?.dataset.name;
    if (name) { e.preventDefault(); openCreator(name); }
  });
  let typing, noting, linkTyping;
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.matches('#linkForm [name="url"]')) {
      clearTimeout(linkTyping);
      const form = el.form, value = el.value;
      linkTyping = setTimeout(() => { if (form.elements.url.value === value) conn.prefillLinkForm(form); }, 800);
    }
    if (el.matches('[data-param]')) {
      clearTimeout(typing);
      let value;
      if (el.type === 'checkbox' && MULTI_PARAMS.has(el.dataset.param)) {
        const cur = route().params[el.dataset.param] || [];
        value = cur.includes(el.value) ? cur.filter((x) => x !== el.value) : [...cur, el.value];
      } else {
        value = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value;
      }
      const vaultSearch = el.type === 'search' && $('#searchStatus');
      if (vaultSearch) { vaultSearch.textContent = 'Recherche…'; $('#results').classList.add('searching'); }
      typing = setTimeout(() => {
        $('#results')?.classList.remove('searching');
        const patch = { [el.dataset.param]: value, n: '' };
        if (el.dataset.reset) patch[el.dataset.reset] = '';
        go(patch, undefined, true);
      }, vaultSearch ? 450 : el.type === 'search' ? 150 : 0);
    }
    if (el.matches('[data-note]')) {
      store.setNote(el.dataset.note, el.value);
      clearTimeout(noting);
      const status = $('#noteStatus');
      if (status) status.textContent = 'Enregistrement…';
      noting = setTimeout(async () => {
        try {
          await store.flushNotes();
          if (status?.isConnected) status.textContent = 'Note enregistrée.';
        } catch {
          if (status?.isConnected) status.textContent = '';
          toast('Note non enregistrée.');
        }
      }, 400);
    }
  });
  document.addEventListener('focusout', async (e) => {
    if (!e.target.matches?.('[data-note]')) return;
    clearTimeout(noting);
    const status = $('#noteStatus');
    try {
      await store.flushNotes();
      if (status?.isConnected && status.textContent === 'Enregistrement…') status.textContent = 'Note enregistrée.';
    } catch { toast('Note non enregistrée.'); }
  });
  // Fermeture ou onglet caché : la note en attente part tout de suite.
  const flushPendingNote = () => {
    if (!store.pendingNotes()) return;
    clearTimeout(noting);
    store.flushNotes().catch(() => {});
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushPendingNote(); });
  addEventListener('pagehide', flushPendingNote);
  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.matches('[data-files]')) onFiles(el);
    if (el.matches('[data-share-form] [name="kind"]')) toggleShareKind(el.form);
    if (el.matches('#linkForm [name="creatorPage"]')) conn.tidyLinkForm(el.form);
    if (el.matches('#linkForm [name="url"]')) { clearTimeout(linkTyping); conn.tidyLinkForm(el.form); conn.prefillLinkForm(el.form); }
    if (el.matches('[data-select]')) mods.toggleSelect(el.dataset.select, el.checked);
    if (el.matches('[data-pref]')) await db.setPref(el.dataset.pref, Number(el.value));
  });
  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (form.method === 'dialog') return;
    e.preventDefault();
    if (form.id === 'linkForm') return conn.submitLink(form);
    if (form.matches('[data-creator-form]')) return addCreatorLink(form);
    if (form.matches('[data-share-form]')) return confirmShare(form);
    if (form.matches('[data-mod-inventory-form]')) return mods.importInventory(new FormData(form).get('names') || '');
    if (form.matches('[data-rename-form]')) {
      const old = form.dataset.name, next = new FormData(form).get('name');
      $('#creatorDialog').close();
      renameCreator(old, next).then((ok) => {
        // La page créateur suit la nouvelle graphie.
        if (ok && route().params.name === old) go({ name: next.trim() }, undefined, true);
      });
      return;
    }
    if (form.id === 'searchForm') { track('search', 'boutique'); const fd = new FormData(form); const scope = fd.get('scope') || $('#searchScope')?.value || 'all'; const params = new URLSearchParams({ q: fd.get('q') || '' }); if (scope === 'buildbuy') params.set('category', 'Build & Buy'); if (scope === 'cascat') params.set('category', 'CAS');
      if (scope === 'poses') { params.set('category', 'CAS'); params.set('subcategory', 'Poses & animations'); }
      location.hash = `#/boutique?${params}`; return; }
    if (form.id === 'collectionForm') {
      const name = new FormData(form).get('name').trim();
      if (!name) return;
      const item = $('#collectionDialog').dataset.item;
      await db.put('collections', { id: crypto.randomUUID(), name, itemIds: item ? [item] : [] });
      form.reset();
      $('#collectionDialog').close();
      await changed();
      toast(`Collection « ${name} » créée.`);
      return;
    }
    if (form.matches('[data-remote]')) return go({ ...Object.fromEntries(new FormData(form)), page: '' });
    if (form.matches('[data-source]')) return linkSource(form.dataset.source, new FormData(form).get('url'));
    if (form.matches('[data-password]')) {
      try {
        await secrets[form.dataset.password](new FormData(form).get('password'));
        document.activeElement.blur();
        await changed();
      } catch (err) { toast(err.message); }
      return;
    }
    if (form.matches('[data-token]')) {
      const value = new FormData(form).get('token').trim();
      try {
        await secrets.ensureUnlocked();
        if (form.dataset.token === 'raindropToken') await conn.loadRaindropCollections(value);
        await secrets.set(form.dataset.token, value);
        document.activeElement.blur();
        await changed();
        toast(form.dataset.token === 'raindropToken' ? 'Raindrop connecté.' : 'Clé enregistrée dans ce navigateur.');
      } catch (err) { toast(err.message); }
    }
  });
  for (const type of ['dragover', 'drop']) {
    document.addEventListener(type, (e) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      if (type === 'drop') {
        if (e.target.closest('[data-inventory-drop]')) mods.importInventory([...e.dataTransfer.files]);
        else if (e.target.closest('[data-drop]')) mods.installFiles([...e.dataTransfer.files]);
      }
    });
  }
  // Les aperçus de créateurs ne se chargent qu’au premier survol ou focus de la vignette.
  const loadPreviews = (e) => {
    const cell = e.target.closest?.('.creator-cell');
    if (!cell) return;
    for (const img of cell.querySelectorAll('img[data-src]')) {
      const box = img.closest('.maker-preview');
      const src = img.dataset.src;
      img.dataset.settled = '';
      img.removeAttribute('data-src');
      img.src = src;
      if (!box) continue;
      // L’aperçu ne se montre que quand ses images sont prêtes : pas de cadre vide au survol.
      const done = () => {
        img.dataset.settled = '1';
        if ([...box.querySelectorAll('img')].every((i) => i.dataset.settled)) {
          if (box.querySelector('img')) box.classList.add('ready'); else box.remove();
        }
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    }
  };
  document.addEventListener('pointerover', loadPreviews);
  document.addEventListener('focusin', loadPreviews);
  // Image distante qui ne répond plus : on essaie d’abord l’adresse distante de secours d’un aperçu local, sinon on retire l’image et l’affiche ou l’initiale reste.
  document.addEventListener('error', (e) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    const img = e.target;
    if (img.dataset.fallback && !img.dataset.fallbackUsed && img.closest('.card-media, #bigImage')) {
      img.dataset.fallbackUsed = '1';
      img.src = img.dataset.fallback;
      return;
    }
    if (img.closest('.card-media, .initial, .maker-preview, .portrait')) img.remove();
  }, true);
  // Un portrait apparaît en fondu quand sa photo est prête.
  document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement && e.target.matches('.portrait img, .initial img')) e.target.classList.add('loaded'); }, true);
  $('#cartDialog').addEventListener('click', (e) => { if (e.target.closest('[data-close-cart]')) $('#cartDialog').close(); });
  // Masque de saisie pour les champs URL : ajoute https:// si l'utilisateur tape un domaine sans protocole.
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || el.type !== 'url') return;
    const v = el.value.trim();
    if (v && !/^https?:\/\//i.test(v) && /^[a-z0-9]/i.test(v)) {
      const pos = el.selectionStart;
      el.value = 'https://' + v;
      el.setSelectionRange(pos + 8, pos + 8);
    }
  });
  bindSuggest();
  bindHeader();
  $('#detailDialog').addEventListener('close', () => {
    if (route().params.item) history.replaceState(null, '', link({ item: '' }));
    render();
    restoreDetailFocus();
  });
  $('.skip-link').addEventListener('click', (e) => { e.preventDefault(); $('#view').focus(); });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#globalSearch').focus(); }
  });
}

async function fetchText(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`Fichier introuvable : ${url}`);
  return res.text();
}
const toHex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function fetchBytes(url, options, maxBytes) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`Fichier introuvable : ${url}`);
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error(`Morceau du catalogue trop volumineux : ${url}`);
  }
  if (!res.body) {
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > maxBytes) throw new Error(`Morceau du catalogue trop volumineux : ${url}`);
    return bytes;
  }
  const reader = res.body.getReader();
  const parts = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error(`Morceau du catalogue trop volumineux : ${url}`);
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  return bytes;
}

/* Le hash porte sur les octets réellement servis, pas sur du texte décodé puis ré-encodé. */
async function loadCatalogue({ strict = true, ...options } = {}) {
  const manifest = JSON.parse(await fetchText('./assets/catalogue-manifest.json', { ...options, cache: 'no-store' }));
  if (!Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > 32
    || !Number.isSafeInteger(manifest.count) || manifest.count < 1 || manifest.count > 100_000) {
    throw new Error('Manifeste du catalogue illisible ou hors limites.');
  }
  if (new Set(manifest.files).size !== manifest.files.length
    || manifest.files.some((path) => typeof path !== 'string' || !path.startsWith('assets/') || !/^catalogue-[0-9]{2}\.ndjson$/.test(path.slice(7)))) {
    throw new Error('Le manifeste contient une liste de fichiers invalide.');
  }
  if (!/^[a-f0-9]{64}$/i.test(manifest.sha256 || '') || !Number.isSafeInteger(manifest.bytes) || manifest.bytes < 1 || manifest.bytes > 100_000_000) {
    throw new Error('Empreinte ou taille du catalogue invalide.');
  }

  // La version dans l’URL empêche de mélanger des morceaux issus de deux déploiements/CDN.
  const versionedFiles = manifest.files.map((path) => `${path}?v=${manifest.sha256}`);
  const chunks = await Promise.all(versionedFiles.map((url) => fetchBytes(url, { ...options, cache: 'no-store' }, manifest.bytes)));
  const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  if (strict && totalBytes !== manifest.bytes) {
    throw new Error(`Catalogue incomplet : ${totalBytes} octets reçus au lieu de ${manifest.bytes}.`);
  }

  const joined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.byteLength; }
  const digest = toHex(await crypto.subtle.digest('SHA-256', joined));
  if (digest !== manifest.sha256 && !strict) {
    // Dernier recours : un manifeste oublié ne doit pas fermer le site. Le nombre de fiches reste vérifié plus bas.
    console.warn('catalogue-manifest.json périmé : python3 scripts/build_catalogue_manifest.py');
  } else if (digest !== manifest.sha256) {
    throw new Error('Le catalogue publié est incohérent avec son manifeste. Réessaie après actualisation du déploiement.');
  }
  const decoded = new TextDecoder('utf-8', { fatal: true }).decode(joined);
  const rows = parseLines(decoded);
  if (rows.length !== manifest.count) throw new Error(`Catalogue incomplet : ${rows.length} fiches au lieu de ${manifest.count}`);
  return rows;
}

async function start() {
  // GitHub Pages ne permet pas l’en-tête frame-ancestors : on refuse nous-mêmes l’affichage encadré.
  if (window.top !== window.self) return set($('#view'), html`<p>Ouvre Oobega directement dans un onglet.</p>`);
  try {
    // Le catalogue et les index d’aperçus partent tout de suite, pendant que le coffre s’ouvre.
    // L’index d’aperçus, les images locales et les noms de créateurs sont facultatifs.
    const catalogLoad = loadCatalogue().catch(() => loadCatalogue({ cache: 'reload' }))
      .catch(() => loadCatalogue({ cache: 'reload', strict: false }));
    const cacheLoad = fetch('./assets/preview-cache.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const pageNamesLoad = fetch('./assets/creator-pages.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const [, catalog, cache, pageNames] = await Promise.all([
      (async () => {
        await db.openDB();
        // Ancienne version : clé CurseForge sous un autre nom, résultats mis en cache (interdit par CurseForge).
        const oldKey = await db.pref('curseforgeApiKey', '');
        if (oldKey) await db.setPref('curseforgeKey', oldKey);
        await db.del('prefs', 'curseforgeApiKey');
        await db.del('prefs', 'curseforgeItems');
      })(),
      catalogLoad, cacheLoad, pageNamesLoad,
    ]);
    state.catalog = catalog;
    state.previewCache = new Map(cache && typeof cache === 'object' && !Array.isArray(cache) ? Object.entries(cache) : []);
    state.pageNames = pageNames;
    await reload();
    bindEvents();
    render();
    conn.enrichPending().catch((e) => console.warn(e));
    if ('serviceWorker' in navigator) {
      const sw = navigator.serviceWorker;
      const hadController = !!sw.controller;
      // Un nouveau service worker a pris la main : on recharge pour charger les nouveaux scripts.
      sw.addEventListener('controllerchange', () => { if (hadController) location.reload(); });
      sw.register(policy.createScriptURL('./sw.js'), { updateViaCache: 'none' }).then((registration) => {
        // Au retour sur l’onglet, chercher la dernière version sans attendre le prochain chargement.
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) registration.update().catch(() => {});
        });
      }).catch(() => {});
    }
  } catch (err) {
    console.error(err);
    track('error', 'autre');
    set($('#view'), html`<div class="empty"><picture><source srcset="./assets/brand/emotes/emote-error-spin.svg" media="(prefers-reduced-motion: no-preference)"><img class="state-emote" src="./assets/brand/emotes/emote-error.svg" alt="" width="128" height="128" decoding="async"></picture><h2>Oobega n’a pas pu démarrer</h2><p>${navigator.onLine ? 'Le chargement a échoué.' : 'Tu sembles hors ligne.'} Tes données locales n’ont pas été modifiées.</p>
      <div class="row"><button type="button" class="btn primary" id="retry">Réessayer</button></div><p class="note">Détail : ${err.message}</p></div>`);
    $('#retry').addEventListener('click', () => location.reload());
  }
}
start();
