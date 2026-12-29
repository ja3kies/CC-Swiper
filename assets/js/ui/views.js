// Découvrir, Boutique, Créateurs, Mon coffre. Chaque vue : shell() une fois, update() à chaque changement.
import { fetchAvatars } from './connections.js';
import { html, set, $, icon, nf, plural } from './dom.js';
import { card, grid, empty, media, tint, skeleton } from './card.js';
import { state, route, link, thumbUrl } from './state.js';
import { query, VIEWS, creators, inVault, collator, norm } from '../core/library.js';
import { KINDS, AUDIENCES } from '../core/kind.js';
import { siteOf, tumblrAvatar, webSearch } from '../core/sites.js';
import * as db from '../core/db.js';

export const PAGE = 48;
const all = () => [...state.items.values()];
const catalogueItems = () => all().filter((i) => i.inCatalogue);
const options = (values, selected, first) => html`<option value="">${first}</option>${values.map((v) => {
  const [value, label] = Array.isArray(v) ? v : [v, v];
  return html`<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`;
})}`;
export const unique = (items, field) => [...new Set(items.map((i) => i[field]).filter(Boolean))].sort(collator.compare);

function shelf(title, items, href, more = 'Tout voir', sub = '') {
  if (!items.length) return '';
  return html`<section class="shelf"><header><div><h2>${title}</h2>${sub ? html`<p class="shelf-sub">${sub}</p>` : ''}</div><a href="${href}">${more}</a></header><div class="rail">${items.map(card)}</div></section>`;
}

/* Raccourcis par envie : les sous-rayons CAS les plus fournis du catalogue. */
const QUICK = [
  ['Cheveux', 'Cheveux, pilosité & cils'], ['Vêtements', 'Vêtements'], ['Chaussures', 'Chaussures'],
  ['Maquillage', 'Maquillage & cils'], ['Accessoires', 'Accessoires'], ['Yeux & sourcils', 'Yeux & sourcils'],
];
const RAYON_LABELS = { CAS: 'Créer un Sim', 'Build & Buy': 'Construire et acheter' };

/* La liste des créateurs ne change qu’avec la bibliothèque : on la garde pour les rendus suivants. */
let creatorsCache = { items: null, list: [] };

/* La loge : trois pièces à la fois, changées seulement sur demande. */
let turn = 0;
const heroPool = (visual) => {
  const unique = [...new Map(visual.map((i) => [i.id, i])).values()];
  const firstByCreator = new Map();
  for (const it of unique) if (!firstByCreator.has(it.creator)) firstByCreator.set(it.creator, it);
  return [...new Set([...firstByCreator.values(), ...unique])];
};
function heroPicks(visual) {
  const pool = heroPool(visual);
  if (!pool.length) return [];
  const start = (turn * 3) % pool.length;
  const picks = [0, 1, 2].map((i) => pool[(start + i) % pool.length]).filter(Boolean);
  return picks.filter((it, i) => picks.indexOf(it) === i);
}
export function nextHero() { turn++; discover.update(); $('[data-action="hero-next"]')?.focus({ preventScroll: true }); }
const lookCard = (it, cls) => html`<a class="loge-item ${cls}" href="${link({ item: it.id })}">
  <span class="card-media loge-frame">${media(it, { eager: true })}</span>
  <span class="loge-info"><strong>${it.title}</strong><small>${it.creator || it.category || 'Sans créateur'}</small></span></a>`;

export const discover = {
  title: 'Découvrir',
  shell: () => html`<div id="discover" class="discover"></div>`,
  update() {
    const items = all();
    const catalogue = items.filter((i) => i.inCatalogue);
    const visual = query(catalogue, { preview: true });
    const mine = items.filter(inVault);
    const todoAll = items.filter(VIEWS.todo);
    const todo = todoAll.slice(0, 12);
    const recent = items.filter((i) => i.entry).sort((a, b) => String(b.addedAt).localeCompare(a.addedAt)).slice(0, 12);
    const looksVisual = visual.filter((i) => i.category === 'CAS');
    const picked = heroPicks(looksVisual.length ? looksVisual : visual);
    const pickedIds = new Set(picked.map((i) => i.id));
    const [main, ...minis] = picked;
    // « À examiner » est un rayon de tri interne : pas une vitrine.
    const categories = unique(catalogue, 'category').filter((c) => c !== 'À examiner');
    const categoryCounts = new Map();
    for (const it of catalogue) if (categories.includes(it.category)) categoryCounts.set(it.category, (categoryCounts.get(it.category) || 0) + 1);
    const rays = categories.map((c) => [c, categoryCounts.get(c) || 0]).sort((a, b) => b[1] - a[1]);
    const subs = new Set(catalogue.map((i) => i.subcategory));
    const quick = QUICK.filter(([, sub]) => subs.has(sub));
    if (creatorsCache.items !== state.items) creatorsCache = { items: state.items, list: creators(catalogue) };
    const allCreators = creatorsCache.list;
    const topCreators = allCreators.slice(0, 8);
    const creatorRank = new Map(allCreators.map((c, i) => [c.name, i]));
    // Tendance : les créateurs les plus présents d’abord, une pièce par créateur, puis on complète.
    const trendBase = visual.filter((i) => i.category === 'CAS' && !pickedIds.has(i.id))
      .sort((a, b) => (creatorRank.get(a.creator) ?? 9999) - (creatorRank.get(b.creator) ?? 9999));
    const trendFirst = [...new Map(trendBase.map((i) => [i.creator, i])).values()];
    const trendSeen = new Set(trendFirst.map((i) => i.id));
    const trend = [...trendFirst, ...trendBase.filter((i) => !trendSeen.has(i.id))].slice(0, 12);
    const connected = state.handles.has('mods') || state.files.length || state.matches.length;
    const secondary = connected ? ['Voir mes Mods', '#/mods'] : mine.length ? ['Ouvrir mon coffre', '#/vault'] : ['Essayer une tenue', '#/cabine'];
    set($('#discover'), html`
      <section class="discover-hero">
        <div class="discover-intro">
          <h1>Habille tes Sims.<br>On range le reste.</h1>
          <p class="discover-lead">Retrouve les pièces que tu as repérées, celles que tu as téléchargées et celles qui sont vraiment dans ton jeu.</p>
          <div class="row discover-actions"><a class="btn go" href="#/boutique">Parcourir la boutique</a>
            <a class="btn" href="${secondary[1]}">${secondary[0]}</a></div>
          ${quick.length ? html`<nav class="discover-quick" aria-label="Recherches courantes">${quick.map(([label, sub]) => html`<a class="chip" href="${`#/boutique?category=CAS&subcategory=${encodeURIComponent(sub)}`}">${label}</a>`)}</nav>` : ''}
          ${mine.length ? html`<p class="discover-mine"><a href="#/vault">${plural(mine.length, 'pièce')} dans ton coffre</a>${todoAll.length ? `, ${plural(todoAll.length, 'pièce')} à télécharger.` : '.'}</p>` : ''}
        </div>
        ${picked.length ? html`<div class="discover-stage">
          <div class="discover-collage">
            ${main ? lookCard(main, 'loge-main') : ''}
            <div class="loge-minis">${minis.map((it) => lookCard(it, 'loge-mini'))}</div>
          </div>
          <div class="discover-stage-foot">
            <button type="button" class="btn small" data-action="hero-next">${icon('refresh')} D’autres pièces</button>
            <a class="quiet" href="#/boutique?preview=1">Toutes les images</a>
          </div>
        </div>` : html`<div class="discover-stage discover-stage-empty"><p>Pas encore d’aperçu à montrer.</p><a class="btn" href="#/boutique">Voir le catalogue</a></div>`}
      </section>
      ${mine.length ? '' : html`<section class="quickstart" aria-label="Raccourcis">
        <a href="#/mods"><strong>Ton dossier Mods</strong><span>Vois ce qui est installé, avec les vignettes du jeu.</span></a>
        <a href="#/connexions"><strong>Tes favoris Raindrop</strong><span>Transforme tes épingles Pinterest en liste à retrouver.</span></a>
        <button type="button" data-action="add-link"><strong>Un lien repéré</strong><span>Colle l’adresse d’une page de CC ou d’une épingle.</span></button>
      </section>`}
      ${shelf('À télécharger', todo, '#/vault?view=todo')}
      ${shelf('Ajoutés récemment', recent, '#/vault?sort=recent')}
      ${shelf('Tendance', trend, '#/boutique', 'Tout voir', 'Avec aperçu, chez les créateurs les plus présents.')}
      ${rays.length ? html`<section class="rayons" aria-labelledby="rayonsTitle">
        <header><h2 id="rayonsTitle">Les rayons</h2><a class="quiet" href="#/boutique">Tout le catalogue</a></header>
        <div class="rayon-grid">${rays.map(([c, count]) => html`<a class="rayon t${tint(c)}" href="${`#/boutique?category=${encodeURIComponent(c)}`}">
          <span class="rayon-name">${RAYON_LABELS[c] || c}</span><small>${plural(count, 'pièce')}</small></a>`)}</div></section>` : ''}
      ${topCreators.length ? html`<section class="casting" aria-labelledby="castingTitle">
        <header><h2 id="castingTitle">Créateurs à découvrir</h2><a class="quiet" href="#/createurs">Tous les créateurs</a></header>
        <div class="casting-grid">${topCreators.map((c) => html`<a class="casting-card" href="${creatorHref(c.name)}">${portrait(c)}
          <span><strong>${c.name}</strong><small>${plural(c.count, 'pièce')}${c.installed ? ` · ${c.installed} dans ton jeu` : ''}</small></span></a>`)}</div></section>` : ''}`);
  },
};

const creatorProfileUrls = (c) => [...new Set([...c.links.keys(), ...(state.creatorPages.get(c.name) || [])])];
const avatarOf = (c) => c.avatar || state.avatars.get(c.name) || creatorProfileUrls(c).map(tumblrAvatar).find(Boolean);
const creatorHref = (name) => `#/createurs?name=${encodeURIComponent(name)}`;
/* Photo entière, jamais rognée : le fond teinté remplit ce que l’image ne couvre pas. */
const portrait = (c, size = '') => html`<span class="portrait ${size} t${tint(c.name)}" data-avatar="${c.name}">${[...c.name][0]}${avatarOf(c) ? html`<img src="${avatarOf(c)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span>`;
/* Aperçu de ses CC, montré au survol ou au focus : jusqu’à trois images. */
const previewShot = (p) => {
  const src = p.url || (p.thumb ? thumbUrl(p.thumb) : '');
  return src ? html`<img data-src="${src}" class="${p.url ? '' : 'from-game'}" alt="" decoding="async" referrerpolicy="no-referrer">` : '';
};
const creatorPreview = (c) => {
  const shots = c.previews.map(previewShot).filter(Boolean);
  return shots.length ? html`<span class="maker-preview n${shots.length}" aria-hidden="true">${shots}</span>` : '';
};
/* Une entrée par site : « Patreon », « Tumblr »… */
const creatorSites = (c) => [...new Map(creatorProfileUrls(c).map((url) => [siteOf(url).name, url]))];
function creatorLinks(c) {
  const sites = creatorSites(c);
  return html`<span class="creator-links">${sites.length ? sites.slice(0, 6).map(([name, url]) => html`<a class="site" href="${url}" target="_blank" rel="noopener noreferrer" title="${name}" aria-label="${`${c.name} : ${name}`}">${icon(siteOf(url).icon)}</a>`)
    : html`<small class="note">Aucune page connue</small>`}</span>`;
}

/* Pastilles de public, partagées par la boutique et la page créateur. */
function whoChips(p, items) {
  const count = (id) => items.filter((i) => i.audience?.includes(id)).length;
  const chip = (id, label, n) => html`<a class="chip" href="${link({ who: id, n: '' })}" aria-current="${String((p.who || '') === id)}">${label} <span>${nf.format(n)}</span></a>`;
  const unknown = items.filter((i) => !i.audience?.length).length;
  return html`<nav class="chips who" aria-label="Public">${chip('', 'Tous', items.length)}${Object.entries(AUDIENCES).map(([id, label]) => (count(id) || p.who === id) && chip(id, label, count(id)))}</nav>
    ${p.who && unknown ? html`<p class="note">${plural(unknown, 'pièce')} sans public indiqué par le créateur : visibles sous « Tous ».</p>` : ''}`;
}

const moreButton = (total, shown) => total > shown ? html`<p class="more"><button type="button" class="btn" data-action="more" data-n="${shown + PAGE}">Voir ${Math.min(PAGE, total - shown)} de plus</button></p>` : '';

const SITE_FILTERS = [['Patreon', 'Sur Patreon'], ['Tumblr', 'Sur Tumblr'], ['CurseForge', 'Sur CurseForge'], ['none', 'Sans page connue']];
const creatorPageShell = (p) => html`<p class="back"><a href="#/createurs">Tous les créateurs</a></p>
  <div id="makerHead"></div>
  <div class="maker-tools" id="makerSearch"><input type="search" data-param="q" value="${p.q || ''}" placeholder="Chercher dans ses CC" aria-label="Chercher dans ses CC">
    <select data-param="sort" aria-label="Trier">${options([['installed', 'Installés d’abord'], ['title', 'Nom (A → Z)']], p.sort, 'Images d’abord')}</select></div>
  <div id="makerCC"></div>
  <section class="maker-links"><h2>Ses pages</h2><div id="makerLinks"></div>
    <details class="maker-add"><summary>Ajouter une page ${icon('chevron-down')}</summary>
      <form data-creator-form><label for="makerUrl">Adresse de la page (Patreon, Tumblr…)</label>
        <div class="row"><input id="makerUrl" name="url" type="url" required placeholder="https://…"><button class="btn primary">Ajouter</button></div></form></details></section>`;

function creatorPage(p) {
  const c = creators(all()).find((x) => x.name === p.name || x.aliases.includes(p.name));
  if (!c) {
    set($('#makerHead'), empty('Créateur introuvable', 'Ce nom n’est pas dans le catalogue.', html`<a class="btn primary" href="#/createurs">Voir tous les créateurs</a>`, 'searching'));
    $('.maker-links').hidden = true;
    set($('#makerCC'), '');
    return;
  }
  // Le formulaire enregistre la page sous le nom canonique, même si l’adresse utilise un alias.
  const form = $('.maker-add form');
  if (form) form.dataset.name = c.name;
  for (const el of document.querySelectorAll('#makerSearch [data-param]')) {
    if (el !== document.activeElement) el.value = p[el.dataset.param] || '';
  }
  const items = all().filter((i) => c.aliases.includes(i.creator) || i.creator === c.name);
  const rows = query(items, { who: p.who, q: p.q, sort: p.sort });
  const shown = Number(p.n) || PAGE;
  const exact = items.filter((i) => i.pageUrl).length;
  const sites = creatorSites(c);
  const summary = `${plural(c.count, 'pièce')}${exact ? `, dont ${nf.format(exact)} avec une page de téléchargement` : ''}${c.installed ? ` · ${c.installed} dans ton jeu` : ''}`;
  set($('#makerHead'), html`<header class="maker-head">${portrait(c, 'big')}<div><h1>${c.name}</h1>
    <p>${summary}</p>
    <div class="row">${sites.map(([name, url]) => html`<a class="btn" href="${url}" target="_blank" rel="noopener noreferrer">${icon(siteOf(url).icon)} ${name}</a>`)}
      ${sites.length ? '' : html`<a class="btn" href="${webSearch(c.name)}" target="_blank" rel="noopener noreferrer">${icon('search-01')} Chercher sa page sur le web</a>`}
      <button type="button" class="btn small" data-action="creator-edit" data-name="${c.name}">Modifier la fiche</button></div></div></header>`);
  const mine = state.creatorPages.get(c.name) || [];
  set($('#makerLinks'), mine.length
    ? html`<ul class="files">${mine.map((url) => html`<li><a class="path" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>
        <button type="button" class="btn small" data-action="creator-unlink" data-name="${c.name}" data-url="${url}">Retirer</button></li>`)}</ul>`
    : html`<p class="note">Aucune page ajoutée par toi. Une page ajoutée ici sert à tous ses CC qui n’ont pas la leur.</p>`);
  // Recherche ou public choisi : on dit combien de pièces restent sur le total.
  const count = p.q || p.who ? html`<p class="maker-count note" role="status">${plural(rows.length, 'pièce')} sur ${nf.format(items.length)}${p.q ? ` pour « ${p.q} »` : ''}${p.who ? ` · ${AUDIENCES[p.who] || p.who}` : ''}</p>` : '';
  set($('#makerCC'), html`<h2>Ses CC</h2>${whoChips(p, items)}${count}
    ${rows.length ? html`${grid(rows.slice(0, shown))}${moreButton(rows.length, shown)}`
      : p.q ? empty('Aucune pièce trouvée', 'Essaie un autre mot ou efface la recherche.', html`<a class="btn" href="${link({ q: '', n: '' })}">Effacer la recherche</a>`, 'searching')
        : empty('Aucune pièce pour ce public', 'Choisis « Tous » pour voir toutes ses pièces.', html`<a class="btn" href="${link({ who: '', n: '' })}">Voir toutes ses pièces</a>`, 'filter')}`);
  if (!avatarOf(c)) fetchAvatars([c]);
}

async function directory(p) {
  const everyone = creators(all());
  const inGame = everyone.filter((c) => c.installed).length;
  const list = everyone.filter((c) => {
    if (p.mine && !c.installed) return false;
    if (!norm(c.name).includes(norm(p.cq))) return false;
    if (!p.site) return true;
    const sites = creatorSites(c).map(([name]) => name);
    return p.site === 'none' ? !sites.length : sites.includes(p.site);
  });
  if (p.sort === 'name') list.sort((a, b) => collator.compare(a.name, b.name));
  const shown = Number(p.n) || PAGE;
  const listEl = $('#creatorList');
  if (!listEl) return;
  // Premier affichage : squelettes le temps de lire les données locales.
  if (!listEl.childElementCount) set(listEl, skeleton('tiles', 12, 'Chargement des créateurs…'));
  const queue = (await db.pref('identityReviewQueue', [])).filter((task) => task.status === 'pending');
  if (!$('#creatorList')) return; // on a quitté l’annuaire entre-temps
  $('#creatorCount').textContent = plural(list.length, 'créateur');
  const chip = $('#creatorMineChip');
  chip.href = link({ mine: p.mine ? '' : '1', n: '' });
  chip.setAttribute('aria-current', String(!!p.mine));
  $('#creatorMine').textContent = nf.format(inGame);
  set($('#creatorReviewQueue'), queue.length ? html`<section class="creator-review">
      <header><h2>À vérifier</h2><p>Les propositions incertaines attendent ta confirmation.</p></header>
      ${queue.slice(0, 20).map((task) => html`<article class="creator-review-item">
        <div><strong>${task.title || task.id}</strong><small>${task.creator || 'Créateur inconnu'} · ${task.identityStatus}</small>
          ${(task.suggestions || []).slice(0, 3).map((suggestion) => html`<span class="creator-suggestion">${suggestion.creator} · ${suggestion.score}% · ${(suggestion.reasons || []).join(', ')}</span>`)}
          ${(task.duplicates || []).slice(0, 2).map((duplicate) => html`<span class="creator-suggestion">Doublon possible : ${duplicate.title || duplicate.creator} · ${duplicate.score}%</span>`)}
        </div><div class="creator-review-actions">
          ${(task.suggestions || []).slice(0, 1).map((suggestion) => html`<button class="btn small primary" data-action="identity-accept" data-id="${task.id}" data-creator="${suggestion.creator}">Confirmer ${suggestion.creator}</button>`)}
          <button class="btn small" data-action="identity-dismiss" data-id="${task.id}">Écarter</button>
          <a class="btn small" href="${link({ item: task.id }, 'vault')}">Ouvrir la fiche</a>
        </div></article>`)}
      ${queue.length > 20 ? html`<p class="note">${queue.length - 20} autres vérifications restent en attente.</p>` : ''}</section>` : '');
  set($('#creatorList'), list.length
    ? html`<div class="maker-grid">${list.slice(0, shown).map((c) => html`<article class="creator-cell" data-name="${c.name}">
        <a class="maker" href="${creatorHref(c.name)}"><span class="maker-visual">${portrait(c)}${creatorPreview(c)}</span><strong>${c.name}</strong><small>${plural(c.count, 'pièce')}</small>
          ${c.installed ? html`<span class="maker-mine">${c.installed} dans ton jeu</span>` : ''}</a>
        ${creatorLinks(c)}</article>`)}</div>${moreButton(list.length, shown)}`
    : p.mine && !p.cq && !p.site
      ? empty('Aucun créateur dans ton jeu', 'Installe des pièces ou connecte ton dossier Mods pour savoir ce qui est dans ton jeu.', html`<a class="btn primary" href="#/mods">Ouvrir Mes Mods</a>`, 'upload')
      : empty('Aucun créateur trouvé', 'Change la recherche ou le filtre de site.', html`<a class="btn primary" href="#/createurs">Voir tous les créateurs</a>`, 'filter'));
  fetchAvatars(list.slice(shown - PAGE, shown).filter((c) => !avatarOf(c)));
}

export const creatorsView = {
  title: 'Créateurs',
  key: (p) => p.name || '',
  shell: (p) => p.name ? creatorPageShell(p) : html`<header class="page-head"><h1>Créateurs</h1><p id="creatorCount" role="status"></p></header>
    <div class="maker-tools"><input type="search" data-param="cq" value="${p.cq || ''}" placeholder="Chercher un créateur" aria-label="Chercher un créateur">
      <a class="chip" id="creatorMineChip" href="${link({ mine: p.mine ? '' : '1', n: '' })}" aria-current="${String(!!p.mine)}">Dans ton jeu <span id="creatorMine"></span></a>
      <select data-param="site" aria-label="Filtrer par site">${options(SITE_FILTERS, p.site, 'Tous les sites')}</select>
      <select data-param="sort" aria-label="Trier">${options([['name', 'Nom (A → Z)']], p.sort, 'Plus de pièces')}</select></div>
    <p class="note">Touche un créateur pour voir ses CC et ajouter ses pages. Sur ordinateur, le clic droit ouvre l’ajout rapide d’un lien.</p>
    <div id="creatorReviewQueue"></div>
    <div id="creatorList"></div>`,
  update: (p) => p.name ? creatorPage(p) : directory(p),
};

export const SOURCES = [['', 'Catalogue'], ['curseforge', 'CurseForge'], ['nexus', 'Nexus Mods'], ['tsr', 'The Sims Resource']];
const filterKeys = ['q', 'category', 'subcategory', 'kind', 'creator', 'state', 'preview', 'who'];

export const shop = (remote) => ({
  title: 'Boutique',
  // Le sous-rayon dépend du rayon : on reconstruit l’entête quand le rayon change.
  key: (p) => p.source || `catalogue:${p.category || ''}`,
  shell(p) {
    const tabs = html`<nav class="tabs" aria-label="Sources">${SOURCES.map(([id, label]) => html`<a href="${`#/boutique${id ? '?source=' + id : ''}`}" aria-current="${(p.source || '') === id}">${label}</a>`)}</nav>`;
    if (p.source) return html`<header class="page-head"><h1>Boutique</h1></header>${tabs}${remote.shell(p)}`;
    const items = catalogueItems();
    const scoped = p.category ? items.filter((i) => i.category === p.category) : items;
    return html`<header class="page-head"><h1>Boutique</h1><p id="shopCount" role="status"></p></header>${tabs}
      <div class="shop">
        <details class="filters" ${matchMedia('(min-width: 860px)').matches ? 'open' : ''}><summary>Filtrer et trier</summary><div class="filter-row">
          <label>Recherche<input type="search" data-param="q" value="${p.q || ''}" placeholder="Robe, cheveux, créateur"></label>
          <label>Rayon<select data-param="category" data-reset="subcategory">${options(unique(items, 'category'), p.category, 'Tous les rayons')}</select></label>
          <label>Sous-rayon<select data-param="subcategory">${options(unique(scoped, 'subcategory'), p.subcategory, 'Tous les sous-rayons')}</select></label>
          <label>Type de pièce<select data-param="kind">${options(Object.entries(KINDS), p.kind, 'Tous les types')}</select></label>
          <label>Créateur<select data-param="creator">${options(unique(items, 'creator'), p.creator, 'Tous les créateurs')}</select></label>
          <label>Où elle en est<select data-param="state">${options([['installed', 'Installée'], ['downloaded', 'Téléchargée'], ['saved', 'Dans mon coffre'], ['source', 'Page de CC connue'], ['none', 'Pas encore chez moi']], p.state, 'Peu importe')}</select></label>
          <label>Trier par<select data-param="sort">${options([['title', 'Nom'], ['creator', 'Créateur']], p.sort, 'Images d’abord')}</select></label>
          <label class="check"><input type="checkbox" data-param="preview" ${p.preview ? 'checked' : ''}> Avec une image</label>
          <a class="clear" href="#/boutique">Effacer les filtres</a>
        </div></details>
        <div><div id="who"></div><div id="results"></div></div>
      </div>`;
  },
  update(p) {
    if (p.source) return remote.update(p);
    // Les champs suivent l’adresse (retour arrière, liens), sauf celui en cours de saisie.
    for (const el of document.querySelectorAll('.filters [data-param]')) {
      if (el === document.activeElement) continue;
      if (el.type === 'checkbox') el.checked = !!p[el.dataset.param]; else el.value = p[el.dataset.param] || '';
    }
    const items = catalogueItems();
    const params = { ...p };
    if (params.subcategory && params.category) {
      const allowed = unique(items.filter((i) => i.category === params.category), 'subcategory');
      if (!allowed.includes(params.subcategory)) params.subcategory = '';
    }
    const rows = query(items, params);
    set($('#who'), whoChips(p, query(items, { ...params, who: '' })));
    const shown = Number(p.n) || PAGE;
    $('#shopCount').textContent = (rows.fuzzy ? `Résultats proches de « ${p.q} » : ` : '') + plural(rows.length, 'pièce');
    set($('#results'), rows.length
      ? html`${grid(rows.slice(0, shown))}${moreButton(rows.length, shown)}`
      : empty('Rien dans ce rayon', 'Aucune pièce ne correspond à ces filtres.', filterKeys.some((k) => p[k]) ? html`<a class="btn primary" href="#/boutique">Effacer les filtres</a>` : '', 'filter'));
  },
});

export const VAULT_TABS = [['all', 'Tout'], ['inspirations', 'Inspirations'], ['todo', 'À télécharger'], ['downloaded', 'À installer'], ['installed', 'Installés'], ['favorites', 'Favoris']];
const vaultHint = {
  all: 'Tout ce que tu as gardé, ajouté ou installé.',
  inspirations: 'Des images repérées dont on ne connaît pas encore la page de téléchargement.',
  todo: 'La page est connue, il te manque le fichier.',
  downloaded: 'Tu as le fichier, mais le jeu ne le charge pas encore : mets-le dans tes Mods ou réactive-le.',
  installed: 'Présent et actif dans ton dossier Mods.',
  favorites: 'Tes cœurs.',
};
const emptyVault = {
  all: ['Ton coffre est vide', 'Ajoute un lien, mets une pièce en favori ou connecte ton dossier Mods.'],
  inspirations: ['Aucune inspiration', 'Une épingle sans page de CC connue arrive ici.'],
  todo: ['Rien à télécharger', 'Les pièces enregistrées dont la page est connue, mais sans fichier, apparaissent ici.'],
  downloaded: ['Aucun fichier en attente', 'Les fichiers téléchargés ou désactivés, pas installés, apparaissent ici.'],
  installed: ['Rien d’installé repéré', 'Connecte ton dossier Mods pour savoir ce qui est dans ton jeu.'],
  favorites: ['Aucun favori', 'Touche le cœur d’une pièce pour la garder sous la main.'],
};
// Un coffre vide est une invitation ; « rien à faire » est une bonne nouvelle.
const emptyFace = { all: 'upload', inspirations: 'bookmark', todo: 'success', downloaded: 'success', installed: 'settings', favorites: 'bookmark' };

export const vault = {
  title: 'Mon coffre',
  shell: (p) => html`<header class="page-head"><h1>Mon coffre</h1>
      <div class="row"><button type="button" class="btn primary" data-action="add-link">Ajouter un lien</button><a class="btn" href="#/connexions">Importer de Raindrop</a></div></header>
    <nav class="tabs" id="vaultTabs" aria-label="Vues"></nav>
    <div class="vault-tools"><input type="search" data-param="q" value="${p.q || ''}" placeholder="Chercher dans mon coffre" aria-label="Chercher dans mon coffre">
      <select data-param="sort" aria-label="Trier">${options([['title', 'Nom'], ['creator', 'Créateur'], ['recent', 'Ajout récent']], p.sort, 'Images d’abord')}</select></div>
    <p class="note" id="vaultHint"></p><p class="search-status" id="searchStatus" role="status"></p><div id="collections"></div><div id="results"></div>`,
  update(p) {
    const items = all();
    const view = VIEWS[p.view] ? p.view : 'all';
    const collection = state.collections.find((c) => c.id === p.collection);
    set($('#vaultTabs'), VAULT_TABS.map(([id, label]) => html`<a href="${link({ view: id === 'all' ? '' : id, collection: '', n: '' })}" aria-current="${!collection && view === id}">${label} <span>${nf.format(items.filter(VIEWS[id]).length)}</span></a>`));
    set($('#collections'), html`<div class="chips">${state.collections.map((c) => html`<a class="chip" href="${link({ collection: c.id === p.collection ? '' : c.id, view: '', n: '' })}" aria-current="${c.id === p.collection}">${c.name} <span>${c.itemIds.filter((i) => state.items.has(i)).length}</span></a>`)}
      <button type="button" class="chip add" data-action="new-collection">Nouvelle collection</button>
      ${collection ? html`<button type="button" class="chip" data-action="copy-list" data-id="${collection.id}">Copier la liste à partager</button>` : ''}
      ${collection ? html`<button type="button" class="chip danger" data-action="delete-collection" data-id="${collection.id}">Supprimer la collection</button>` : ''}</div>`);
    const base = collection ? items.filter((i) => collection.itemIds.includes(i.id)) : items.filter(VIEWS[view]);
    const rows = query(base, { q: p.q, sort: p.sort });
    const shown = Number(p.n) || PAGE;
    // Coffre vide : onglets à zéro, recherche et tri ne servent à rien.
    const bare = !p.q && !state.collections.length && !items.some(VIEWS.all);
    $('#vaultTabs').hidden = bare;
    $('.vault-tools').hidden = bare;
    $('#vaultHint').textContent = collection ? '' : vaultHint[view];
    $('#searchStatus').textContent = p.q ? `${plural(rows.length, 'résultat')} ${rows.fuzzy ? 'proches de' : 'pour'} « ${p.q} »` : '';
    set($('#results'), rows.length
      ? html`${grid(rows.slice(0, shown))}${rows.length > shown ? html`<p class="more"><button type="button" class="btn" data-action="more" data-n="${shown + PAGE}">Voir la suite</button></p>` : ''}`
      : collection ? empty('Collection vide', 'Ouvre une pièce et ajoute-la à cette collection.', html`<a class="btn primary" href="#/boutique">Parcourir la boutique</a>`, 'bookmark')
        : p.q ? empty('Aucun résultat', 'Rien dans cette vue ne correspond à ta recherche.', html`<a class="btn" href="${link({ q: '', n: '' })}">Effacer la recherche</a>`, 'searching')
          : empty(...emptyVault[view], view === 'installed' || view === 'downloaded' ? html`<a class="btn primary" href="#/mods">Ouvrir Mes Mods</a>` : html`<button type="button" class="btn primary" data-action="add-link">Ajouter un lien</button>`, emptyFace[view]));
  },
};
