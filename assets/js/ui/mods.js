// Mes Mods : dossier local, installation, désactivation, retrait, journal.
import { html, set, $, icon, toast, plural, fileSize, nf, askConfirm } from './dom.js';
import { empty, media, tint, skeleton } from './card.js';
import { state, link, changed, route, shownCount } from './state.js';
import * as db from '../core/db.js';
import * as fs from '../core/files.js';
import { unzipMods } from '../core/zip.js';
import { norm } from '../core/library.js';
import { compareInventory, parseInventoryNames } from '../core/mod-inventory.js';

export const canWrite = 'showDirectoryPicker' in window;
const PAGE = 60;
const selected = new Set();
let duplicates = null;
let busy = false;
let status = '';

function progress(label, done, total) {
  status = total ? `${label} : ${nf.format(done)} sur ${nf.format(total)}` : label;
  const el = $('#modsStatus');
  if (el) el.textContent = status;
}
async function guard(work) {
  if (busy) return toast('Une opération est déjà en cours.');
  busy = true;
  try { await work(); }
  catch (err) { if (err.name !== 'AbortError') toast(err.message || 'Opération impossible'); }
  finally { busy = false; status = ''; await changed(); }
}

export async function allowed(handle) {
  const options = { mode: 'readwrite' };
  if (!handle.queryPermission) return true;
  return await handle.queryPermission(options) === 'granted' || await handle.requestPermission(options) === 'granted';
}
async function folder(root) {
  const handle = state.handles.get(root);
  if (!handle) throw new Error(root === 'downloads' ? 'Connecte d’abord ton dossier de téléchargements dans Mes Mods.' : 'Connecte d’abord ton dossier Mods.');
  if (!(await allowed(handle))) throw new Error('Accès au dossier refusé par le navigateur.');
  return handle;
}

export async function rescan(root, handle) {
  handle ||= await folder(root);
  const records = await fs.scan(handle, { root, previous: state.files, onProgress: (d, t) => progress('Lecture des fichiers', d, t) });
  await db.replaceWhere('files', (f) => f.root === root, records);
  duplicates = null;
  selected.clear();
  return records;
}

export const connect = (root) => guard(async () => {
  const handle = await window.showDirectoryPicker({ id: `oobega-${root}`, mode: 'readwrite', startIn: root === 'mods' ? 'documents' : 'downloads' });
  if (root === 'mods' && handle.name.toLowerCase() !== 'mods'
    && !await askConfirm({
      title: `Utiliser le dossier « ${handle.name} » ?`,
      body: `Ce dossier ne s’appelle pas « Mods ». Oobega pourra y lire et déplacer des fichiers si tu continues.`,
      ok: 'Utiliser ce dossier',
      cancel: 'Annuler',
      danger: false,
    })) return;
  await db.put('handles', { key: root, handle });
  const records = await rescan(root, handle);
  toast(plural(records.length, 'fichier trouvé', 'fichiers trouvés'));
});

/* Navigateurs sans accès en écriture : scan en lecture seule à partir d’un sélecteur de dossier. */
export const scanReadOnly = (list) => guard(async () => {
  const files = [...list];
  const dir = { async *values() {
    for (const file of files) yield { kind: 'file', name: file.webkitRelativePath.split('/').slice(1).join('/') || file.name, getFile: async () => file };
  } };
  const records = await rescan('mods', dir);
  toast(plural(records.length, 'fichier lu', 'fichiers lus'));
});

async function record(op) { if (op) await db.put('journal', { ...op, at: Date.now(), undone: false }); }

export const fileOp = (op, keys) => guard(async () => {
  const handle = await folder('mods');
  const targets = state.files.filter((f) => keys.includes(f.key) && !f.removed && (op !== 'disable' || !f.disabled) && (op !== 'enable' || f.disabled));
  if (!targets.length) return toast('Aucun fichier concerné.');
  if (op === 'remove') {
    const ok = await askConfirm({
      title: `Retirer ${plural(targets.length, 'fichier')} de Mods ?`,
      body: `${plural(targets.length, 'fichier sera déplacé', 'fichiers seront déplacés')} dans « ${fs.REMOVED_DIR} », jamais supprimé définitivement. Tu pourras les remettre plus tard.`,
      ok: `Retirer ${targets.length === 1 ? 'le fichier' : 'les fichiers'}`,
      cancel: 'Annuler',
      danger: true,
    });
    if (!ok) return;
  }
  let done = 0;
  const failed = [];
  for (const f of targets) {
    try { await record(await fs[op](handle, f.path)); done++; }
    catch (err) { failed.push(err.message); }
  }
  await rescan('mods', handle);
  const verb = { disable: 'désactivé', enable: 'réactivé', remove: 'retiré' }[op];
  toast(failed.length ? `${done} ${verb}(s), ${failed.length} en échec. ${failed[0]}` : `${plural(done, 'fichier')} ${verb}${done > 1 ? 's' : ''}.`);
});

export const installFiles = (list) => guard(async () => {
  const handle = await folder('mods');
  const candidates = [], rejected = [];
  let done = 0, same = 0;
  for (const file of list) {
    const parsed = fs.parseName(file.name);
    // Même plafond que dans les archives (500 Mo par fichier).
    if (file.size > 500 * 1024 * 1024) { rejected.push(`${file.name} : dépasse 500 Mo`); continue; }
    try {
      if (parsed?.type === 'zip') candidates.push(...(await unzipMods(file)).files);
      else if (parsed && !parsed.disabled) candidates.push(file);
      else rejected.push(file.name);
    } catch (err) { rejected.push(`${file.name} : ${err.message}`); }
  }
  const scripts = candidates.filter((f) => /\.ts4script$/i.test(f.name));
  if (scripts.length) {
    const ok = await askConfirm({
      title: `Installer ${plural(scripts.length, 'fichier avec du code', 'fichiers avec du code')} ?`,
      body: `${scripts.map((f) => f.name).join(', ')} contient du code qui s’exécute sur ton ordinateur avec le jeu. N’installe que si tu fais confiance au créateur.`,
      ok: 'Installer quand même',
      cancel: 'Annuler',
      danger: true,
    });
    if (!ok) return;
  }
  for (const file of candidates) {
    try {
      const op = await fs.install(handle, file);
      if (op) { await record(op); done++; } else same++;
    } catch (err) { rejected.push(`${file.name} : ${err.message}`); }
    progress('Installation', done, candidates.length);
  }
  await rescan('mods', handle);
  toast([`${plural(done, 'fichier installé', 'fichiers installés')}`, same ? `${same} déjà présent(s)` : '', rejected.length ? `Refusé : ${rejected[0]} (.rar et .7z : extrais-les d’abord)` : ''].filter(Boolean).join('. '));
});

export async function installDownload(key) {
  const f = state.files.find((x) => x.key === key);
  if (!f) return;
  let file;
  try {
    let dir = await folder('downloads');
    const parts = f.path.split('/');
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    file = await (await dir.getFileHandle(parts.at(-1))).getFile();
  } catch (err) { return toast(err.message); }
  await installFiles([file]);
}

export const undoOp = (id) => guard(async () => {
  const handle = await folder('mods');
  const op = (await db.getAll('journal')).find((j) => j.id === id);
  if (!op || op.undone) return;
  await fs.undo(handle, op);
  await db.put('journal', { ...op, undone: true });
  await rescan('mods', handle);
  toast('Action annulée.');
});

export const checkDuplicates = () => guard(async () => {
  progress('Comparaison des contenus');
  duplicates = await fs.findDuplicates(await folder('mods'), state.files.filter((f) => f.root === 'mods'));
  if (!duplicates.exact.length && !duplicates.sameName.length) toast('Aucun doublon trouvé.');
});

/* La barre de sélection ne montre que les actions utiles aux fichiers cochés. */
function paintSelection() {
  const bar = $('#selection');
  if (!bar) return;
  bar.hidden = !selected.size;
  $('strong', bar).textContent = plural(selected.size, 'fichier sélectionné', 'fichiers sélectionnés');
  const files = state.files.filter((f) => selected.has(f.key) && !f.removed);
  for (const button of bar.querySelectorAll('[data-op]')) {
    const op = button.dataset.op;
    button.disabled = op === 'disable' ? !files.some((f) => !f.disabled)
      : op === 'enable' ? !files.some((f) => f.disabled) : !files.length;
  }
}
export function toggleSelect(key, on) {
  on ? selected.add(key) : selected.delete(key);
  paintSelection();
}
export const selection = () => [...selected];

export async function importInventory(input) {
  const names = parseInventoryNames(input);
  if (!names.length) { toast('Aucun nom de fichier .package dans cet import.'); return; }
  await db.setPref('modsInventory', names);
  await changed();
  toast(`${plural(names.length, 'nom de fichier importé', 'noms de fichiers importés')}.`);
}

export async function clearInventory() {
  await db.setPref('modsInventory', []);
  await changed();
  toast('Import retiré de ce navigateur.');
}

function inventorySection(catalog, names) {
  const result = names.length ? compareInventory(catalog, names) : null;
  const kits = result?.kits || [];
  const ownedIds = new Set((result?.owned || []).map((item) => item.id));
  return html`<section class="mods-inventory" aria-labelledby="modsInventoryTitle">
    <header><div><h2 id="modsInventoryTitle">Comparer mon dossier Mods</h2><p>Colle les noms de tes fichiers .package ou choisis-les. Seuls les noms sont lus et gardés dans ce navigateur.</p></div></header>
    <form class="mods-inventory-form" data-mod-inventory-form>
      <label for="modsInventoryNames">Noms des fichiers, un par ligne</label>
      <textarea id="modsInventoryNames" name="names" rows="4" placeholder="Ex. creator_hair.package&#10;creator_dress.package"></textarea>
      <div class="mods-inventory-actions"><button class="btn primary" type="submit">Comparer la liste</button>
        <label class="btn mods-inventory-file">Choisir plusieurs fichiers<input type="file" data-files="inventory" accept=".package,.package.disabled,.package.off" multiple class="visually-hidden"></label>
        <span class="mods-inventory-drop" data-inventory-drop>ou dépose tes fichiers .package ici</span></div>
    </form>
    ${result ? html`<div class="mods-inventory-status" role="status"><p>${plural(result.files.length, 'fichier', 'fichiers')}, ${plural(result.recognized.length, 'reconnu', 'reconnus')}, ${plural(result.unknown.length, 'inconnu', 'inconnus')}</p>
      <button type="button" class="btn small" data-action="inventory-clear">Retirer l’import et recommencer</button></div>
      <div class="mods-inventory-results">
        <details class="mods-inventory-group" open><summary>Possédés · ${plural(result.owned.length, 'fiche catalogue', 'fiches catalogue')}</summary>
          ${result.owned.length ? html`<ul>${result.owned.map((item) => html`<li><span>${item.title}</span><small>${item.filename}</small></li>`)}</ul>` : html`<p class="note">Aucune fiche catalogue reconnue.</p>`}</details>
        <details class="mods-inventory-group"><summary>Manquants · ${plural(result.missing.length, 'fiche catalogue', 'fiches catalogue')}</summary>
          ${result.missing.length ? html`<ul>${result.missing.map((item) => html`<li><span>${item.title}</span><small>${item.filename}</small></li>`)}</ul>` : html`<p class="note">Toutes les fiches du catalogue sont dans cet import.</p>`}</details>
        <details class="mods-inventory-group"><summary>Doublons entre fichiers · ${plural(result.duplicates.length, 'groupe', 'groupes')}</summary>
          ${result.duplicates.length ? html`<ul>${result.duplicates.map((group) => html`<li><span>${plural(group.length, 'copie', 'copies')} de ${group[0].name}</span><small>${group.map((file) => file.name).join(' · ')}</small></li>`)}</ul>` : html`<p class="note">Aucun nom de fichier en double.</p>`}</details>
        <details class="mods-inventory-group"><summary>Kits · ${nf.format(kits.length)}</summary>
          ${kits.length ? html`<div class="mods-inventory-kits">${kits.map((kit) => html`<details class="mods-inventory-kit"><summary><span>${kit.title}</span><strong>${nf.format(kit.owned)} / ${plural(kit.items.length, 'pièce', 'pièces')}</strong></summary>
            ${kit.officialUrl ? html`<a class="btn small" href="${kit.officialUrl}" target="_blank" rel="noopener noreferrer">Voir le post officiel</a>` : ''}
            <ul>${kit.items.map((item) => html`<li class="${ownedIds.has(item.id) ? 'is-owned' : 'is-missing'}"><span>${item.title}</span><small>${ownedIds.has(item.id) ? 'Possédée' : 'Manquante'}</small></li>`)}</ul>
          </details>`)}</div>` : html`<p class="note">Aucun kit identifié dans les fiches du catalogue.</p>`}</details>
        <details class="mods-inventory-group"><summary>Fichiers inconnus · ${nf.format(result.unknown.length)}</summary>
          ${result.unknown.length ? html`<ul>${result.unknown.map((file) => html`<li><span>${file.name}</span><small>Pas de fiche correspondante dans le catalogue</small></li>`)}</ul>` : html`<p class="note">Tous les fichiers ont une fiche correspondante.</p>`}</details>
      </div>` : html`<div class="mods-inventory-empty"><p class="note">Aucun import. Tes fichiers restent sur ton appareil.</p></div>`}
  </section>`;
}

const paths = html`<p class="note">Windows : <code>Documents\\Electronic Arts\\Les Sims 4\\Mods</code><br>macOS : <code>Documents/Electronic Arts/The Sims 4/Mods</code><br>Le navigateur ne peut pas le trouver seul : tu le choisis une fois.</p>`;

export const mods = {
  title: 'Mes Mods',
  shell: (p) => html`<header class="page-head"><h1>Mes Mods</h1><p>Installe, désactive ou retire tes fichiers sans quitter le navigateur.</p><p id="modsStatus" role="status"></p></header>
    <div id="modsBody">${skeleton('rows', 6, 'Lecture de tes Mods…')}</div>`,
  async update(p) {
    const files = state.files.filter((f) => f.root === 'mods');
    const downloads = state.files.filter((f) => f.root === 'downloads');
    const inventoryNames = await db.pref('modsInventory', []);
    const inventory = inventorySection(state.catalog, Array.isArray(inventoryNames) ? inventoryNames : []);
    const connected = state.handles.has('mods');
    const journal = (await db.getAll('journal')).sort((a, b) => b.id - a.id).slice(0, 12);
    if (route().path !== 'mods') return;
    $('#modsStatus').textContent = status;
    const body = $('#modsBody');
    if (!files.length && !connected) {
      return set(body, html`${inventory}${empty('Montre-nous ton dossier Mods', canWrite
        ? 'Oobega lit tes fichiers sur cet ordinateur et n’envoie rien. Il ne modifie un fichier que si tu le demandes.'
        : 'Ce navigateur permet seulement de lire le dossier. Pour installer ou désactiver, utilise Chrome ou Edge sur ordinateur.',
        canWrite ? html`<button type="button" class="btn primary" data-action="connect" data-root="mods">Choisir mon dossier Mods</button>`
          : html`<label class="btn primary">Lire mon dossier Mods<input type="file" data-files="readonly" webkitdirectory multiple class="visually-hidden"></label>`)}${paths}
        ${state.matches.length ? html`<p class="note">Ton ancien scan (${plural(state.matches.length, 'pièce')}) reste visible dans Mon coffre.</p>` : ''}`, 'settings');
    }
    const prefix = p.folder ? p.folder + '/' : '';
    const inside = files.filter((f) => f.path.startsWith(prefix) && (p.folder || !f.removed));
    const folders = new Map();
    const here = [];
    const flat = !!p.q || !!p.only;
    for (const f of inside) {
      const rest = f.path.slice(prefix.length);
      if (!flat && rest.includes('/')) { const d = rest.split('/')[0]; folders.set(d, (folders.get(d) || 0) + 1); }
      else here.push(f);
    }
    const rows = here.filter((f) => norm(f.path).includes(norm(p.q)) && (!p.only || (p.only === 'disabled' ? f.disabled : p.only === 'deep' ? fs.tooDeep(f) : f.error)))
      .sort((a, b) => a.path.localeCompare(b.path));
    const shown = shownCount(p.n, PAGE);
    const itemByKey = new Map();
    for (const it of state.items.values()) for (const f of it.files) itemByKey.set(f.key, it);
    const issues = { disabled: files.filter((f) => f.disabled && !f.removed).length, deep: files.filter(fs.tooDeep).length, broken: files.filter((f) => f.error && !f.removed).length };
    const crumbs = (p.folder || '').split('/').filter(Boolean);
    set(body, html`${inventory}
      <div class="mods-tools">
        ${connected ? html`<label class="drop" data-drop><strong>Installer des fichiers</strong><span>Dépose des .package, .ts4script ou .zip ici, ou choisis-les. Ils vont dans Mods/${fs.INSTALL_DIR}.</span><span class="btn primary">Choisir des fichiers</span><input class="visually-hidden" type="file" data-files="install" multiple accept=".package,.ts4script,.zip"></label>`
          : html`<p class="warn">Lecture seule. ${canWrite ? html`<button type="button" class="btn small" data-action="connect" data-root="mods">Autoriser les modifications</button>` : 'Utilise Chrome ou Edge sur ordinateur pour modifier.'}</p>`}
        <div class="row">
          ${connected ? html`<button type="button" class="btn" data-action="rescan" data-root="mods">${icon('refresh')} Actualiser</button>
            <button type="button" class="btn" data-action="duplicates">Chercher les doublons</button>
            <button type="button" class="btn" data-action="connect" data-root="mods">Changer de dossier</button>` : ''}
          ${canWrite ? html`<button type="button" class="btn" data-action="${state.handles.has('downloads') ? 'rescan' : 'connect'}" data-root="downloads">${state.handles.has('downloads') ? `Actualiser les téléchargements (${downloads.length})` : 'Suivre un dossier de téléchargements'}</button>` : ''}
        </div>
        <p class="note">Ferme le jeu avant de déplacer des fichiers. Tu utilises Sims 4 Mod Manager ? C’est le même dossier : évite d’agir avec les deux en même temps, puis actualise.</p>
      </div>
      ${duplicates && (duplicates.exact.length || duplicates.sameName.length) ? html`<section class="dupes"><h2>Doublons</h2>
        ${duplicates.exact.map((g) => html`<div><strong>Contenu identique</strong>${g.map((f, i) => html`<p><span class="path">${f.path}</span>${i && connected ? html`<button type="button" class="btn small danger" data-action="file-op" data-op="remove" data-key="${f.key}">Retirer cette copie</button>` : html`<small>${i ? '' : 'à garder'}</small>`}</p>`)}</div>`)}
        ${duplicates.sameName.map((g) => html`<div><strong>Même nom, contenu différent : vérifie la version</strong>${g.map((f) => html`<p><span class="path">${f.path}</span><small>${fileSize(f.size)}</small></p>`)}</div>`)}</section>` : ''}
      <div class="chips">
        <a class="chip" href="${link({ only: '', n: '' })}" aria-current="${!p.only}">Dossiers</a>
        ${[['disabled', 'Désactivés'], ['deep', 'Trop profonds pour le jeu'], ['broken', 'Illisibles']].map(([k, label]) => issues[k] ? html`<a class="chip" href="${link({ only: k, folder: '', n: '' })}" aria-current="${p.only === k}">${label} <span>${issues[k]}</span></a>` : '')}
      </div>
      <div class="browser-head">
        <nav class="crumbs" aria-label="Dossier"><a href="${link({ folder: '', n: '' })}">Mods</a>${crumbs.map((c, i) => html`<span>/</span><a href="${link({ folder: crumbs.slice(0, i + 1).join('/'), n: '' })}">${c}</a>`)}</nav>
        <input type="search" data-param="q" value="${p.q || ''}" placeholder="Chercher un fichier" aria-label="Chercher un fichier">
      </div>
      <div class="folders">${[...folders].sort().map(([name, n]) => html`<a href="${link({ folder: prefix + name, n: '' })}">${icon('folder-01')}<span>${name}</span><small>${n}</small></a>`)}</div>
      <div id="selection" class="selection" ${selected.size ? '' : 'hidden'}><strong>${plural(selected.size, 'fichier sélectionné', 'fichiers sélectionnés')}</strong>
        <button type="button" class="btn small" data-action="bulk" data-op="disable">Désactiver</button><button type="button" class="btn small" data-action="bulk" data-op="enable">Réactiver</button>
        <button type="button" class="btn small danger" data-action="bulk" data-op="remove">Retirer de Mods</button></div>
      <ul class="shelf-files">${rows.slice(0, shown).map((f) => {
        const it = itemByKey.get(f.key);
        const content = html`<span class="card-media">${it ? media(it) : html`<span class="initial t${tint(f.name)}">${f.type === 'script' ? 'py' : 'cc'}</span>`}</span>
            <span><strong>${it?.title || f.name}</strong><small class="path">${f.path}</small>
            <small>${[fileSize(f.size), f.removed ? 'retiré' : f.disabled ? 'désactivé' : '', fs.tooDeep(f) ? 'trop profond' : '', f.error].filter(Boolean).join(' · ')}</small></span>`;
        return html`<li class="${f.disabled ? 'off' : ''}">
          ${connected && !f.removed ? html`<input type="checkbox" data-select="${f.key}" ${selected.has(f.key) ? 'checked' : ''} aria-label="Sélectionner ${f.name}">` : ''}
          ${it ? html`<a href="${link({ item: it.id })}">${content}</a>` : html`<span class="file-row">${content}</span>`}</li>`;
      })}</ul>
      ${rows.length > shown ? html`<p class="more"><button type="button" class="btn" data-action="more" data-n="${shown + PAGE}">Voir la suite</button></p>` : ''}
      ${!rows.length && !folders.size ? empty('Aucun fichier ici', p.q || p.only ? 'Aucun fichier ne correspond.' : 'Ce dossier ne contient ni .package ni .ts4script.', '', 'searching') : ''}
      ${downloads.length ? html`<section class="downloads"><h2>Dans les téléchargements</h2><ul class="files">${downloads.slice(0, 40).map((f) => html`<li><span class="path">${f.path}</span><small>${fileSize(f.size)}</small>
        ${connected ? html`<button type="button" class="btn small" data-action="install-download" data-key="${f.key}">Installer dans Mods</button>` : ''}</li>`)}</ul></section>` : ''}
      ${journal.length ? html`<section class="journal"><h2>Dernières actions</h2><ul class="files">${journal.map((j) => { const label = { install: 'Installé', disable: 'Désactivé', enable: 'Réactivé', remove: 'Retiré' }[j.type] || j.type; return html`<li><span class="path">${label} : ${j.to}</span>
        <small>${new Date(j.at).toLocaleString(document.documentElement.lang)}</small>${j.undone ? html`<small>annulé</small>` : connected ? html`<button type="button" class="btn small" data-action="undo" data-id="${j.id}" aria-label="Annuler : ${label} ${j.to}" title="Annuler cette action">Annuler</button>` : ''}</li>`; })}</ul></section>` : ''}`);
    if (selected.size) paintSelection();
  },
};
