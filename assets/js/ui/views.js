// Découvrir, Boutique, Créateurs, Mon coffre. Chaque vue : shell() une fois, update() à chaque changement.
import { fetchAvatars } from './connections.js';
import { html, set, $, icon, nf, plural } from './dom.js';
import { card, grid, empty, media, tint, skeleton } from './card.js';
import { state, route, link, thumbUrl, shownCount } from './state.js';
import { query, VIEWS, creators, inVault, collator, norm, pagesOf, STATES, isUserCategory, isUserSubcategory, displayCategory, displaySubcategory, sourcesOfItem, hasOrigLink, SOURCE_VALUES, ORIG_VALUES } from '../core/library.js';
import { discoverModel, trendList, RAYON_LABELS } from '../core/discover.js';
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

const asList = (v) => (Array.isArray(v) ? v : (v ? [v] : []));
const listHas = (list, v) => asList(list).includes(v);

/* Cases à cocher (sous-rayon, créateur) avec compteur ; les valeurs vides sont retirées. */
const multiCheckboxes = (items, field, display, selected, allowed) => {
  const vals = [...new Set(items.map((i) => i[field]).filter(Boolean))].filter((v) => !allowed || allowed.includes(v));
  return vals.map((v) => {
    const n = items.filter((i) => i[field] === v).length;
    if (!n) return '';
    return html`<label class="check"><input type="checkbox" data-param="${field}" value="${v}" ${listHas(selected, v) ? 'checked' : ''}> ${display(v)} <span>${nf.format(n)}</span></label>`;
  });
};

/* Cases à cocher pour un champ texte (style, âge, genre, pack) : valeurs présentes + « non précisé ». */
const valueCheckboxes = (items, field, selected) => {
  const vals = [...new Set(items.map((i) => i[field] || '').filter(Boolean))];
  const missing = items.filter((i) => !(i[field] || '')).length;
  const list = missing ? [...vals, 'non précisé'] : vals;
  return list.map((v) => {
    const n = v === 'non précisé' ? missing : items.filter((i) => i[field] === v).length;
    if (!n) return '';
    return html`<label class="check"><input type="checkbox" data-param="${field}" value="${v}" ${listHas(selected, v) ? 'checked' : ''}> ${v} <span>${nf.format(n)}</span></label>`;
  });
};

const countedOptions = (values, counts, selected) => html`${values.map((v) => {
  const n = counts.get(v) || 0;
  if (!n) return '';
  return html`<option value="${v}" ${v === selected ? 'selected' : ''}>${v} <span>${nf.format(n)}</span></option>`;
})}`;

/* Options à cocher avec compteur et libellés [valeur, libellé]. */
const countedSelect = (pairs, counts, selected) => html`${pairs.map(([v, label]) => {
  const n = counts.get(v) || 0;
  if (!n) return '';
  return html`<option value="${v}" ${v === selected ? 'selected' : ''}>${label} <span>${nf.format(n)}</span></option>`;
})}`;

function shelf(title, items, href, more = 'Tout voir', sub = '') {
  if (!items.length) return '';
  const id = `shelf-${norm(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  return html`<section class="shelf reveal" aria-labelledby="${id}"><header><div><h2 id="${id}">${title}</h2>${sub ? html`<p class="shelf-sub">${sub}</p>` : ''}</div><a href="${href}">${more}</a></header><div class="rail-wrap"><div class="rail" role="region" aria-label="${title}" tabindex="0">${items.map(card)}</div></div></section>`;
}

/* La loge : trois pièces, chevrons pour avancer ou reculer. */
let turn = 0;
let heroMounted = false;

const noMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const heroConnected = () => state.handles.has('mods') || state.files.length || state.matches.length;
const heroPicked = (t) => discoverModel({ items: all(), turn: t, connected: heroConnected() }).picked;
const lookCard = (it, cls, eager = false) => html`<a class="loge-item ${cls}" href="${link({ item: it.id })}" title="${it.title}">
  <span class="card-media loge-frame">${media(it, { eager })}</span>
  <span class="loge-info"><strong>${it.title}</strong><small>${it.creator || displayCategory(it.category) || 'Sans créateur'}</small></span></a>`;
const heroSlide = (picked) => {
  const [main, ...minis] = picked;
  if (!main) return '';
  return html`<div class="loge-slide">${lookCard(main, 'loge-main', true)}<div class="loge-minis">${minis.map((it) => lookCard(it, 'loge-mini'))}</div></div>`;
};
/* Les chiffres du hero comptent jusqu’à leur valeur, en échelon, au premier affichage. */
function countUp(root) {
  const cells = [...root.querySelectorAll('.discover-stats strong[data-count]')];
  for (const [i, el] of cells.entries()) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target) || target <= 0) continue;
    const start = performance.now() + 540 + i * 90;
    el.textContent = nf.format(0);
    const run = (now) => {
      if (!el.isConnected) return;
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      el.textContent = nf.format(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
}


/* Les cartes sortantes glissent à gauche et s'effacent dans le blanc ; les entrantes viennent de la droite. */
/* Sous cette largeur, les filtres de la boutique sont repliés ; au-delà, toujours ouverts. */
const NARROW = '(max-width: 859px)';
// Un choix de filtre redessine la page : on garde le volet tel que la personne l’a laissé.
let filtersOpen = false;
globalThis.document?.addEventListener?.('toggle', (e) => { if (e.target.parentElement?.classList.contains('shop-filters') && globalThis.matchMedia?.(NARROW).matches) filtersOpen = e.target.open; }, true);
globalThis.matchMedia?.(NARROW).addEventListener?.('change', (e) => { const d = document.querySelector('.shop-filters details'); if (d) d.open = !e.matches; });

const HERO_OUT = 1000;
const HERO_SHRINK = 0.45;
/* Chaque carte rétrécit et s’efface en finissant au bord de la vitrine : jamais sur le texte. */
function aspire(ghost, edge) {
  for (const card of ghost.querySelectorAll('.loge-item')) {
    const box = card.getBoundingClientRect();
    const x = Math.min(0, edge - box.left - (box.width * (1 - HERO_SHRINK)) / 2);
    card.style.animation = 'none';
    card.animate?.([
      { translate: '0 0', scale: 1, opacity: 1, filter: 'blur(0px)' },
      { opacity: 0, offset: 0.9 },
      { translate: `${x}px 30px`, scale: HERO_SHRINK, opacity: 0, filter: 'blur(8px)' },
    ], { duration: HERO_OUT, easing: 'cubic-bezier(.45, .05, .5, 1)', fill: 'both' });
  }
}

function swapHero(picked, dir) {
  const collage = $('#discover .discover-collage');
  const current = collage?.querySelector('.loge-slide');
  if (!collage || !current) return;
  const box = document.createElement('div');
  set(box, heroSlide(picked));
  const next = box.firstElementChild;
  if (!next) return;
  collage.querySelector('.loge-ghost')?.remove();
  if (noMotion()) { current.replaceWith(next); return; }
  const ghost = current.cloneNode(true);
  ghost.classList.remove('enter-next', 'enter-prev');
  ghost.classList.add('loge-ghost', ...(dir > 0 ? [] : ['leave-prev']));
  ghost.setAttribute('aria-hidden', 'true');
  for (const el of ghost.querySelectorAll('a, button')) el.tabIndex = -1;
  next.classList.add(dir > 0 ? 'enter-next' : 'enter-prev');
  const settle = () => next.classList.remove('enter-next', 'enter-prev');
  next.addEventListener('animationend', (e) => { if (e.target === next) settle(); });
  setTimeout(settle, 1100);
  current.replaceWith(next);
  collage.append(ghost);
  if (dir > 0) aspire(ghost, collage.getBoundingClientRect().left);
  setTimeout(() => ghost.remove(), HERO_OUT);
}

function stepHero(dir) {
  if (!$('#discover .discover-collage')) return;
  const before = heroPicked(turn).map((it) => it.id).join();
  const nextTurn = turn + dir;
  const picked = heroPicked(nextTurn);
  if (!picked.length || picked.map((it) => it.id).join() === before) return;
  turn = nextTurn;
  swapHero(picked, dir);
}
export function nextHero() { stepHero(1); }
export function prevHero() { stepHero(-1); }

/* Les sections apparaissent une fois au défilement ; celles déjà visibles s'affichent tout de suite. */
let revealObserver = null;
function bindReveal() {
  const nodes = [...document.querySelectorAll('#discover .reveal:not(.in)')];
  if (!nodes.length) return;
  revealObserver?.disconnect();
  revealObserver = null;
  if (noMotion() || typeof IntersectionObserver !== 'function') {
    for (const n of nodes) n.classList.add('in');
    return;
  }
  revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      revealObserver?.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -48px 0px' });
  for (const n of nodes) {
    if (n.getBoundingClientRect().top < innerHeight * 0.94) n.classList.add('in');
    else revealObserver.observe(n);
  }
}

/* Un fondu sur le bord d'une étagère indique qu'il reste des cartes à voir. */
function railEdges(rail) {
  const wrap = rail.parentElement;
  if (!wrap) return;
  const max = rail.scrollWidth - rail.clientWidth;
  wrap.classList.toggle('rail-left', rail.scrollLeft > 2);
  wrap.classList.toggle('rail-right', rail.scrollLeft < max - 2);
}
function bindRails() {
  for (const rail of document.querySelectorAll('#discover .shelf .rail')) {
    railEdges(rail);
    rail.addEventListener('scroll', () => railEdges(rail), { passive: true });
    rail.addEventListener('wheel', (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const max = rail.scrollWidth - rail.clientWidth;
      if (max <= 0) return;
      const step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      const next = Math.min(max, Math.max(0, rail.scrollLeft + step));
      if (next === rail.scrollLeft) return;
      e.preventDefault();
      rail.scrollLeft = next;
    }, { passive: false });
  }
}
if (typeof document !== 'undefined') {
  addEventListener('resize', () => {
    for (const rail of document.querySelectorAll('#discover .shelf .rail')) railEdges(rail);
  }, { passive: true });
}

export const discover = {
  title: 'Découvrir',
  shell: () => html`<div id="discover" class="discover"></div>`,
  update() {
    const items = all();
    const connected = state.handles.has('mods') || state.files.length || state.matches.length;
    const { picked, mine, todoAll, recent, quick, rays, trend: trendAll, topCreators, secondary } = discoverModel({ items, turn, connected });
    const trend = trendAll.filter((i) => i.source || i.creatorSource);
    const todo = todoAll.slice(0, 12);
    const catalogue = items.filter((it) => it.inCatalogue);
    const creatorTotal = unique(catalogue, 'creator').length;
    const totals = [[catalogue.length, 'pièces'], [creatorTotal, 'créateurs'], [rays.length, 'rayons']];
    const firstMount = !heroMounted;
    // Un favori ou un panier ne doit pas remettre les étagères au début.
    const rails = new Map();
    for (const section of document.querySelectorAll('#discover .shelf')) {
      const rail = section.querySelector('.rail');
      const id = section.getAttribute('aria-labelledby');
      if (id && rail) rails.set(id, rail.scrollLeft);
    }
    set($('#discover'), html`
      <section class="discover-hero hero-cascade">
        <div class="discover-intro">
          <h1><span>Moins de</span> <span>fouille,</span> <span>plus de style.</span></h1>
          <p class="discover-lead">Tes liens et tes fichiers restent sur ton appareil.</p>
          <div class="row discover-actions"><a class="btn go" href="#/boutique">Trouver un CC</a>
            <a class="btn" href="${secondary[1]}">${secondary[0]}</a></div>
          <div class="discover-intro-foot">
            ${quick.length ? html`<nav class="discover-quick" aria-label="Recherches courantes">${quick.map(([label, sub, it]) => html`<a class="chip quick-tile" href="${`#/boutique?category=CAS&subcategory=${encodeURIComponent(sub)}`}">${it ? html`<span class="card-media">${media(it, { eager: true })}</span>` : ''}<span>${label}</span></a>`)}</nav>` : ''}
            ${mine.length ? html`<p class="discover-mine"><a href="#/vault">${plural(mine.length, 'pièce')} dans ton coffre</a>${todoAll.length ? `, ${plural(todoAll.length, 'pièce')} à télécharger.` : '.'}</p>` : ''}
            ${catalogue.length ? html`<ul class="discover-stats" aria-label="Le catalogue en chiffres">${totals.map(([raw, label]) => html`<li><strong data-count="${raw}">${nf.format(raw)}</strong><span>${label}</span></li>`)}</ul>` : ''}
          </div>
        </div>
        ${picked.length ? html`<div class="discover-stage">
          <div class="discover-collage">${heroSlide(picked)}</div>
          <div class="discover-stage-foot">
            <div class="hero-arrows">
              <button type="button" class="hero-arrow" data-action="hero-prev" aria-label="Pièces précédentes" title="Pièces précédentes">${icon('chevron-left')}</button>
              <button type="button" class="hero-arrow" data-action="hero-next" aria-label="Pièces suivantes" title="Pièces suivantes">${icon('chevron-right')}</button>
            </div>
          </div>
        </div>` : html`<div class="discover-stage discover-stage-empty"><p>Pas encore d’aperçu à montrer.</p><a class="btn" href="#/boutique">Voir le catalogue</a></div>`}
      </section>
      ${mine.length ? '' : html`<section class="quickstart reveal" aria-label="Raccourcis">
        ${secondary[1] === '#/mods' ? '' : html`<a href="#/mods"><strong>Ouvrir Mes Mods</strong><span>Vois ce qui est vraiment installé, avec les vignettes du jeu.</span></a>`}
        <a href="#/connexions"><strong>Importer tes pins Pinterest via Raindrop</strong><span>Tes pins Pinterest, unies dans Raindrop.</span></a>
        <button type="button" data-action="add-link"><strong>Ajouter un lien repéré</strong><span>Colle l’adresse d’une page de CC ou d’une épingle.</span></button>
      </section>`}
      ${shelf('À télécharger', todo, '#/vault?view=todo', 'Voir tout à télécharger')}
      ${shelf('Ajoutés récemment', recent, '#/vault?sort=recent', 'Voir tout le coffre')}
      ${shelf('Tendance', trend, '#/boutique?trend=1', 'Voir la sélection Tendance', 'Une pièce par créateur parmi les plus présents, avec aperçu.')}
      ${rays.length ? html`<section class="rayons reveal" aria-labelledby="rayonsTitle">
        <header><h2 id="rayonsTitle">Les rayons</h2><a class="quiet" href="#/boutique">Tout le catalogue</a></header>
        <div class="rayon-grid">${rays.map(([c, count]) => html`<a class="rayon t${tint(c)}" href="${`#/boutique?category=${encodeURIComponent(c)}`}">
          <span class="rayon-name">${RAYON_LABELS[c] || c}</span><small>${plural(count, 'pièce')}</small></a>`)}</div></section>` : ''}
      ${topCreators.length ? html`<section class="casting reveal" aria-labelledby="castingTitle">
        <header><h2 id="castingTitle">Créateurs à découvrir</h2><a class="quiet" href="#/createurs">Tous les créateurs</a></header>
        <div class="casting-grid">${topCreators.map((c) => html`<a class="casting-card" href="${creatorHref(c.name)}">${portrait(c)}
          <span><strong>${c.name}</strong><small>${plural(c.count, 'pièce')}${c.installed ? ` · ${c.installed} dans ton jeu` : ''}</small></span></a>`)}</div></section>` : ''}`);
    for (const section of document.querySelectorAll('#discover .shelf')) {
      const rail = section.querySelector('.rail');
      const id = section.getAttribute('aria-labelledby');
      if (id && rail && rails.has(id)) rail.scrollLeft = rails.get(id);
    }
    const hero = $('#discover .discover-hero');
    if (hero && heroMounted) hero.classList.add('hero-settled');
    else if (hero && firstMount) {
      if (!noMotion()) countUp($('#discover'));
      // Une fois l’entrée terminée, la loge passe au repos (respiration, sans rejouer l’entrée).
      setTimeout(() => { if (hero.isConnected) hero.classList.add('hero-settled'); }, 1100);
    }
    heroMounted = true;
    bindReveal();
    bindRails();
  },
};

const creatorProfileUrls = (c) => [...new Set([...c.links.keys(), ...pagesOf(state.creatorPages, c.name)])];
const avatarOf = (c) => c.avatar || state.avatars.get(c.name) || creatorProfileUrls(c).map(tumblrAvatar).find(Boolean);
const creatorHref = (name) => `#/createurs?name=${encodeURIComponent(name)}`;
/* Photo entière, jamais rognée : le fond teinté remplit ce que l’image ne couvre pas. */
const portrait = (c, size = '') => html`<span class="portrait ${size} t${tint(c.name)}" data-avatar="${c.name}"><span aria-hidden="true">${[...c.name][0]}</span>${avatarOf(c) ? html`<img src="${avatarOf(c)}" alt="" width="72" height="72" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>`;
/* Aperçu de ses CC, montré au survol ou au focus : jusqu’à trois images. */
const previewShot = (p) => {
  const src = p.url || (p.thumb ? thumbUrl(p.thumb) : '');
  return src ? html`<img data-src="${src}" class="${p.url ? '' : 'from-game'}" alt="" width="320" height="320" decoding="async" referrerpolicy="no-referrer">` : '';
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
  const chip = (id, label, n) => {
    const has = asList(p.who).includes(id);
    const next = has ? asList(p.who).filter((x) => x !== id) : (id ? [...asList(p.who), id] : []);
    return html`<a class="chip" href="${link({ who: next, n: '' })}" aria-current="${String(has)}">${label} <span>${nf.format(n)}</span></a>`;
  };
  const unknown = items.filter((i) => !i.audience?.length).length;
  return html`<nav class="chips who" aria-label="Public">${chip('', 'Tous', items.length)}${Object.entries(AUDIENCES).map(([id, label]) => (count(id) || asList(p.who).includes(id)) && chip(id, label, count(id)))}</nav>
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
        <div class="row"><input id="makerUrl" name="url" type="url" inputmode="url" autocapitalize="off" spellcheck="false" required placeholder="https://…" pattern="https?://.+"><button class="btn primary">Ajouter la page</button></div></form></details></section>`;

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
  const shown = shownCount(p.n, PAGE);
  const exact = items.filter((i) => i.pageUrl).length;
  const sites = creatorSites(c);
  const summary = `${plural(c.count, 'pièce')}${exact ? `, dont ${nf.format(exact)} avec une page de téléchargement` : ''}${c.installed ? ` · ${c.installed} dans ton jeu` : ''}`;
  set($('#makerHead'), html`<header class="maker-head">${portrait(c, 'big')}<div><h1>${c.name}</h1>
    <p>${summary}</p>
    <div class="row">${sites.map(([name, url]) => html`<a class="btn" href="${url}" target="_blank" rel="noopener noreferrer">${icon(siteOf(url).icon)} ${name}</a>`)}
      ${sites.length ? '' : html`<a class="btn" href="${webSearch(c.name)}" target="_blank" rel="noopener noreferrer">${icon('search-01')} Chercher sa page sur le web</a>`}
      <button type="button" class="btn small" data-action="creator-edit" data-name="${c.name}">Modifier le créateur</button></div></div></header>`);
  const mine = pagesOf(state.creatorPages, c.name);
  set($('#makerLinks'), mine.length
    ? html`<ul class="files">${mine.map((url) => html`<li><a class="path" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>
        <button type="button" class="btn small" data-action="creator-unlink" data-name="${c.name}" data-url="${url}">Retirer la page</button></li>`)}</ul>`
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
  const shown = shownCount(p.n, PAGE);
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
  shell: (p) => p.name ? creatorPageShell(p) : html`<header class="page-head"><h1>Créateurs</h1><p>Chaque créateur du catalogue, ses CC et ses pages.</p><p id="creatorCount" role="status"></p></header>
    <div class="maker-tools"><input type="search" data-param="cq" value="${p.cq || ''}" placeholder="Chercher un créateur" aria-label="Chercher un créateur">
      <a class="chip" id="creatorMineChip" href="${link({ mine: p.mine ? '' : '1', n: '' })}" aria-current="${String(!!p.mine)}">Dans ton jeu <span id="creatorMine"></span></a>
      <select data-param="site" aria-label="Filtrer par site">${options(SITE_FILTERS, p.site, 'Tous les sites')}</select>
      <select data-param="sort" aria-label="Trier">${options([['name', 'Nom (A → Z)']], p.sort, 'Plus de pièces')}</select></div>
    <p class="note">${globalThis.matchMedia?.('(hover: none)').matches ? 'Touche un créateur pour voir ses CC et ajouter ses pages.' : 'Touche un créateur pour voir ses CC et ajouter ses pages. Sur ordinateur, le clic droit ouvre l’ajout rapide d’un lien.'}</p>
    <div id="creatorReviewQueue"></div>
    <div id="creatorList"></div>`,
  update: (p) => p.name ? creatorPage(p) : directory(p),
};

export const SOURCES = [['', 'Catalogue'], ['Patreon', 'Patreon'], ['Tumblr', 'Tumblr'], ['CurseForge', 'CurseForge'], ['TSR', 'TSR'], ['SimFileShare', 'SimFileShare'], ['Site du créateur', 'Site du créateur']];
const filterKeys = ['q', 'category', 'subcategory', 'kind', 'creator', 'state', 'preview', 'who', 'trend', 'source', 'orig', 'creatorKnown', 'style', 'age', 'genre', 'pack'];
const SHOP_STATES = [['installed', 'Installée'], ['downloaded', 'Téléchargée'], ['saved', 'Dans mon coffre'], ['source', 'Page de CC connue'], ['none', 'Pas encore chez moi']];
const STATE_LABELS = Object.fromEntries(SHOP_STATES);
// Légende des losanges d’état, sous les filtres de la Boutique.
const legend = () => html`<p class="state-legend" aria-label="Légende des losanges d’état"><span class="state-legend-title">Losanges d’état :</span>${STATES.map((s) => html`<span class="state-legend-item"><i class="lg ${s.key}" aria-hidden="true"></i>${s.label}</span>`)}</p>`;

// Pastilles des filtres actifs : un clic retire le filtre. Le public reste dans ses propres pastilles.
const activeChips = (p) => {
  const chip = (label, changes, keep = false) => html`<a class="chip" href="${link(changes)}" aria-label="Retirer : ${label}"${keep ? ' data-keep-case' : ''}>${label} <span aria-hidden="true">×</span></a>`;
  const list = [];
  if (p.q) list.push(chip(`« ${p.q} »`, { q: '', n: '' }, true));
  if (p.category) list.push(chip(displayCategory(p.category), { category: '', subcategory: '', n: '' }));
  if (p.subcategory?.length) list.push(chip(asList(p.subcategory).map(displaySubcategory).join(', ') || p.subcategory.join(','), { subcategory: '', n: '' }));
  if (p.kind) list.push(chip(KINDS[p.kind] || p.kind, { kind: '', n: '' }));
  if (p.creator?.length) list.push(chip(asList(p.creator).join(', '), { creator: '', n: '' }, true));
  if (p.source) list.push(chip(p.source, { source: '', n: '' }));
  if (p.orig) list.push(chip(ORIG_VALUES.find(([v]) => v === p.orig)?.[1] || p.orig, { orig: '', n: '' }));
  if (p.creatorKnown) list.push(chip(p.creatorKnown === 'yes' ? 'Créateur identifié' : 'Non', { creatorKnown: '', n: '' }));
  for (const f of ['style', 'age', 'genre', 'pack']) if (asList(p[f]).length) list.push(chip(asList(p[f]).join(', '), { [f]: '', n: '' }, true));
  if (p.state) list.push(chip(STATE_LABELS[p.state] || p.state, { state: '', n: '' }));
  if (p.preview) list.push(chip('Avec une image', { preview: '', n: '' }));
  if (p.trend) list.push(chip('Tendance', { trend: '', n: '' }));
  return list.length ? html`<nav class="chips active-filters" aria-label="Filtres actifs">${list}${list.length > 1 ? html`<a class="chip danger" href="#/boutique">Tout effacer</a>` : ''}</nav>` : '';
};

export const shop = (remote) => ({
  title: 'Boutique',
  // Le sous-rayon dépend du rayon : la colonne de filtres est reconstruite quand le rayon change.
  key: (p) => p.source || `catalogue:${p.category || ''}`,
  shell(p) {
    const items = catalogueItems();
    const tabs = html`<nav class="tabs" aria-label="Sources">${SOURCES.filter(([id]) => !id || items.some((i) => sourcesOfItem(i).has(id))).map(([id, label]) => html`<a href="${link({ source: id })}" aria-current="${(p.source || '') === id}">${label}${id === '' ? html` <span>${nf.format(items.length)}</span>` : ''}</a>`)}</nav>`;
    if (p.source) return html`<header class="page-head"><h1>Boutique</h1><p>Le catalogue public : aperçus, créateurs et liens vers les pages d’origine.</p></header>${tabs}${remote.shell(p)}`;
    const scoped = p.category ? items.filter((i) => i.category === p.category) : items;
    const isSet = (key) => (p[key] ? 'is-set' : '');
    const sourceCounts = new Map();
    for (const v of SOURCE_VALUES) {
      const n = items.filter((i) => sourcesOfItem(i).has(v)).length;
      if (n) sourceCounts.set(v, n);
    }
    let origPage = 0;
    for (const i of items) if (hasOrigLink(i)) origPage++;
    const origCounts = new Map([['page', origPage], ['profile', items.length - origPage]]);
    const creatorKnownCounts = new Map([['yes', items.filter((i) => i.creator).length], ['no', items.filter((i) => !i.creator).length]]);
    return html`<header class="page-head"><h1>Boutique</h1><p>Le catalogue public : aperçus, créateurs et liens vers les pages d’origine.</p></header>${tabs}
      <div class="shop">
        <aside class="shop-filters" aria-label="Filtres et tri">
          <details ${filtersOpen || !globalThis.matchMedia?.(NARROW).matches ? 'open' : ''}><summary><h2 class="shop-filters-title">Filtres</h2>${icon('chevron-down')}</summary>
          <div class="shop-filter-group"><label class="${isSet('q')}">Recherche<input type="search" data-param="q" value="${p.q || ''}" placeholder="Robe, cheveux, créateur"></label></div>
          <div class="shop-filter-group"><h3>Rayon</h3>
            <label class="${isSet('category')}">Rayon<select data-param="category" data-reset="subcategory">${options(unique(items, 'category').filter(isUserCategory), p.category, 'Tous les rayons')}</select></label>
            ${multiCheckboxes(scoped, 'subcategory', displaySubcategory, p.subcategory, unique(scoped, 'subcategory').filter(isUserSubcategory))}</div>
          <div class="shop-filter-group"><h3>Pièce et créateur</h3>
            <label class="${isSet('kind')}">Type de pièce<select data-param="kind">${options(Object.entries(KINDS), p.kind, 'Tous les types')}</select></label>
            ${multiCheckboxes(items, 'creator', (c) => c, p.creator)}</div>
          <div class="shop-filter-group"><h3>Style, âge, genre, pack</h3>
            ${valueCheckboxes(items, 'style', p.style)}${valueCheckboxes(items, 'age', p.age)}${valueCheckboxes(items, 'genre', p.genre)}${valueCheckboxes(items, 'pack', p.pack)}</div>
          <div class="shop-filter-group"><h3>Source, page d’origine, créateur identifié</h3>
            <label class="${isSet('source')}">Source<select data-param="source">${html`<option value="">Tous</option>`}${countedOptions(SOURCE_VALUES.filter((v) => items.some((i) => sourcesOfItem(i).has(v))), sourceCounts, p.source)}</select></label>
            <label class="${isSet('orig')}">Page d'origine<select data-param="orig">${html`<option value="">Tous</option>`}${countedSelect(ORIG_VALUES, origCounts, p.orig)}</select></label>
            <label class="${isSet('creatorKnown')}">Créateur identifié<select data-param="creatorKnown">${html`<option value="">Tous</option>`}${countedSelect([['yes', 'Créateur identifié'], ['no', 'Non']], creatorKnownCounts, p.creatorKnown)}</select></label></div>
          <div class="shop-filter-group"><h3>État et tri</h3>
            <label class="${isSet('state')}">Où elle en est<select data-param="state">${options(SHOP_STATES, p.state, 'Peu importe')}</select></label>
            <label class="${isSet('sort')}">Trier par<select data-param="sort">${options([['title', 'Nom'], ['creator', 'Créateur'], ['recent', 'Ajout récent']], p.sort, 'Images d’abord')}</select></label>
            <label class="check ${isSet('preview')}"><input type="checkbox" data-param="preview" ${p.preview ? 'checked' : ''}> Avec une image</label>
            <label class="check ${isSet('trend')}" title="Les créateurs les plus présents d’abord, avec aperçu"><input type="checkbox" data-param="trend" ${p.trend ? 'checked' : ''}> Tendance</label></div>
          <a class="btn small shop-reset" href="#/boutique">Tout effacer</a>
          ${legend()}
          </details>
        </aside>
        <div class="shop-main">
          <div class="shop-result-head"><strong id="shopCount" role="status"></strong><span class="note" id="shopContext"></span></div>
          <div id="shopActive"></div><div id="who"></div><div id="results"></div>
        </div>
      </div>`;
  },
  update(p) {
    if (p.source) return remote.update(p);
    // Les champs suivent l’adresse (retour arrière, liens), sauf celui en cours de saisie.
    // Un filtre réglé se voit : son libellé et son champ prennent l’accent.
    for (const el of document.querySelectorAll('.shop-filters [data-param]')) {
      if (el !== document.activeElement) {
        if (el.type === 'checkbox') {
          if (['subcategory', 'creator', 'who', 'style', 'age', 'genre', 'pack'].includes(el.dataset.param)) el.checked = asList(p[el.dataset.param]).includes(el.value);
          else el.checked = !!p[el.dataset.param];
        } else {
          el.value = p[el.dataset.param] || '';
        }
      }
      const active = el.type === 'checkbox' ? el.checked : !!p[el.dataset.param];
      el.closest('label')?.classList.toggle('is-set', active);
    }
    set($('#shopActive'), activeChips(p));
    const items = catalogueItems();
    const params = { ...p };
    // « Poses » est un sous-rayon CAS : il est valide même sans liste de catégorie.
    if (params.subcategory && params.category) {
      const allowed = unique(items.filter((i) => i.category === params.category), 'subcategory').filter(isUserSubcategory);
      params.subcategory = asList(params.subcategory).filter((s) => s.startsWith('Poses') || allowed.includes(s));
    }
    let rows = query(items, params);
    if (params.trend) {
      const order = new Map(trendList(items).map((it, i) => [it.id, i]));
      rows = rows.filter((it) => order.has(it.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
    }
    set($('#who'), whoChips(p, query(items, { ...params, who: '' })));
    const shown = shownCount(p.n, PAGE);
    $('#shopCount').textContent = (rows.fuzzy ? `Résultats proches de « ${p.q} » : ` : '') + plural(rows.length, 'pièce');
    const where = params.category ? `dans ${displayCategory(params.category)}` : 'dans tout le catalogue';
    $('#shopContext').textContent = `${where} · ${p.sort ? `tri : ${p.sort === 'title' ? 'nom' : 'créateur'}` : 'images d’abord'}`;
    set($('#results'), rows.length
      ? html`${grid(rows.slice(0, shown))}${moreButton(rows.length, shown)}`
      : p.q ? empty('Aucun résultat', 'Essaie un autre mot ou efface la recherche.', html`<a class="btn primary" href="${link({ q: '', n: '' })}">Effacer la recherche</a>`, 'searching')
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
  shell: (p) => html`<header class="page-head"><h1>Mon coffre</h1><p>Tes liens, tes favoris et tes fichiers, gardés au même endroit.</p>
      <div class="row vault-actions"><button type="button" class="btn primary" data-action="add-link">Ajouter un lien</button><a class="btn" href="#/connexions">Importer depuis Raindrop</a></div></header>
    <nav class="tabs" id="vaultTabs" aria-label="Vues"></nav>
    <div class="vault-tools"><input type="search" data-param="q" value="${p.q || ''}" placeholder="Chercher dans mon coffre" aria-label="Chercher dans mon coffre">
      <select data-param="sort" aria-label="Trier">${options([['title', 'Nom'], ['creator', 'Créateur'], ['recent', 'Ajout récent']], p.sort, 'Images d’abord')}</select></div>
    <p class="note" id="vaultHint"></p><p class="search-status" id="searchStatus" role="status"></p><div id="collections"></div><div id="results"></div>`,
  update(p) {
    const items = all();
    const view = VIEWS[p.view] ? p.view : 'all';
    const collection = state.collections.find((c) => c.id === p.collection);
    set($('#vaultTabs'), VAULT_TABS.map(([id, label]) => html`<a href="${link({ view: id === 'all' ? '' : id, collection: '', n: '' })}" aria-current="${!collection && view === id}">${label} <span>${nf.format(items.filter(VIEWS[id]).length)}</span></a>`));
    set($('#collections'), html`<div class="chips">${state.collections.map((c) => html`<a class="chip" data-keep-case href="${link({ collection: c.id === p.collection ? '' : c.id, view: '', n: '' })}" aria-current="${c.id === p.collection}">${c.name} <span>${c.itemIds.filter((i) => state.items.has(i)).length}</span></a>`)}
      <button type="button" class="chip add" data-action="new-collection">Créer une collection</button>
      ${collection ? html`<button type="button" class="chip" data-action="copy-list" data-id="${collection.id}">Copier la liste à partager</button>` : ''}
      ${collection ? html`<button type="button" class="chip danger" data-action="delete-collection" data-id="${collection.id}">Supprimer la collection</button>` : ''}</div>`);
    const base = collection ? items.filter((i) => collection.itemIds.includes(i.id)) : items.filter(VIEWS[view]);
    const rows = query(base, { q: p.q, sort: p.sort });
    const shown = shownCount(p.n, PAGE);
    // Coffre vide : onglets à zéro, recherche et tri ne servent à rien.
    const noItems = !p.q && !items.some(VIEWS.all);
    const bare = noItems && !state.collections.length;
    $('#vaultTabs').hidden = bare;
    $('.vault-tools').hidden = bare;
    $('.vault-actions')?.toggleAttribute('hidden', noItems);
    $('#vaultHint').textContent = collection ? '' : vaultHint[view];
    $('#searchStatus').textContent = p.q ? `${plural(rows.length, 'résultat')} ${rows.fuzzy ? 'proches de' : 'pour'} « ${p.q} »` : '';
    set($('#results'), rows.length
      ? html`${grid(rows.slice(0, shown))}${rows.length > shown ? html`<p class="more"><button type="button" class="btn" data-action="more" data-n="${shown + PAGE}">Voir la suite</button></p>` : ''}`
      : collection ? empty('Collection vide', 'Ouvre une pièce et ajoute-la à cette collection.', html`<a class="btn primary" href="#/boutique">Trouver un CC</a>`, 'bookmark')
        : p.q ? empty('Aucun résultat', 'Rien dans cette vue ne correspond à ta recherche.', html`<a class="btn" href="${link({ q: '', n: '' })}">Effacer la recherche</a>`, 'searching')
          : empty(...emptyVault[view], view === 'installed' || view === 'downloaded' ? html`<a class="btn primary" href="#/mods">Ouvrir Mes Mods</a>` : html`<button type="button" class="btn primary" data-action="add-link">Ajouter un lien</button>`, emptyFace[view]));
  },
};
