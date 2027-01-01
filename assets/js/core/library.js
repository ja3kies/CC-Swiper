// La bibliothèque unifiée : catalogue, liens ajoutés et fichiers locaux → une liste de fiches.
import { parseLink, safeUrl, normalizeCreatorName } from './links.js';
import { creatorSearch, siteOf } from './sites.js';
import { thumbIdsFor } from './dbpf.js';
import { kindOf, audienceOf } from './kind.js';

export const norm = (v) => String(v || '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
export const collator = new Intl.Collator('fr-FR', { sensitivity: 'base', numeric: true });
const UNKNOWN = 'Non identifié';
/* Libellés internes de tri : jamais proposés comme filtre ni affichés sur une fiche. */
export const HIDDEN_CATEGORIES = new Set(['À examiner']);
export const HIDDEN_SUBCATEGORIES = new Set(['Catégorie à confirmer', 'Collection — type à préciser']);
export const isUserCategory = (c) => !!c && !HIDDEN_CATEGORIES.has(c);
export const isUserSubcategory = (s) => !!s && !HIDDEN_SUBCATEGORIES.has(s);
export const displayCategory = (c) => (isUserCategory(c) ? c : '');
export const displaySubcategory = (s) => (isUserSubcategory(s) ? s : '');
const PROFILE_KINDS = ['creator-profile', 'creator-shop', 'creator-downloads'];
const creatorKeys = new Map();
const creatorKey = (v) => {
  const name = String(v ?? '');
  if (!creatorKeys.has(name)) creatorKeys.set(name, normalizeCreatorName(v));
  return creatorKeys.get(name);
};
/* Mots courants FR/EN du catalogue : chercher l’un trouve l’autre. */
const SYNONYMS = [
  ['robe', 'dress'], ['cheveux', 'coiffure', 'hair'], ['chaussures', 'shoes', 'sneakers', 'baskets'],
  ['haut', 'top'], ['pantalon', 'pants'], ['jupe', 'skirt'], ['lunettes', 'glasses', 'eyewear'],
  ['chapeau', 'hat', 'bonnet'], ['ongles', 'nails'], ['yeux', 'eyes'], ['sourcils', 'eyebrows'],
  ['maquillage', 'makeup'], ['bijoux', 'jewelry', 'jewellery'], ['sac', 'bag', 'handbag'],
  ['boucles', 'earrings'], ['collier', 'necklace'], ['tatouage', 'tattoo'], ['barbe', 'beard'],
];
/* Mots entiers pour les synonymes, sinon « top » trouverait « stop ». */
const matcher = (term) => {
  const stems = [term];
  if (term.length > 3 && /[sx]$/.test(term)) stems.push(term.slice(0, -1));
  const group = SYNONYMS.find((g) => stems.some((t) => g.includes(t))) || [];
  const others = group.filter((w) => !stems.includes(w)).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = others.length ? new RegExp(`(?<![a-z0-9])(${others.join('|')})(?:es|s|x)?(?![a-z0-9])`) : null;
  return (text) => stems.some((t) => text.includes(t)) || !!re?.test(text);
};

export const STATES = [
  { key: 'saved', label: 'Enregistré' },
  { key: 'source', label: 'Source connue' },
  { key: 'downloaded', label: 'Téléchargé' },
  { key: 'installed', label: 'Installé' },
];

const pageOf = (links) => (links || []).find((l) => l.kind === 'cc-page')?.url || '';
// La bibliothèque est recalculée à chaque clic : les analyses d’adresses et de textes sont gardées en mémoire.
const memo = (fn, cache = new Map()) => (v) => cache.get(v) ?? (cache.set(v, fn(v)), cache.get(v));

const parsedUrl = memo((url) => parseLink(url));
const key = memo((url) => parsedUrl(url)?.url || '');
const cleanUrl = memo(safeUrl);
// Aperçu : chemin local du cache (relatif) ou adresse distante sûre.
const LOCAL_PREVIEW = /^assets\/previews\/[0-9a-f]{16}\.webp$/;
const previewImage = (raw) => {
  const value = String(raw || '');
  return LOCAL_PREVIEW.test(value) ? value : cleanUrl(value);
};
const platformOf = memo((url) => parsedUrl(url)?.platform || '');
/* « ElviraDress2 » se cherche aussi comme « elvira dress 2 ». */
const searchable = memo((v) => `${norm(v)} ${norm(String(v).replace(/(\p{Ll})(\p{Lu})|(\p{L})(?=\d)|(\d)(?=\p{L})/gu, '$1$3$4 $2'))}`);

function blank(id) {
  return { id, title: '', creator: '', category: '', subcategory: '', description: '', filename: '', platform: '',
    pageUrl: '', pages: [], userPages: [], kind: '', pinUrl: '', images: [], thumbIds: [], files: [], links: [], tags: [], status: '', addedAt: '', style: '', age: '', genre: '', pack: '',
    saved: false, source: false, downloaded: false, installed: false, disabled: false, favorite: false, inCatalogue: false,
    entry: null, note: '', creatorAvatar: '', creatorSource: null };
}

/* Page illisible : un nom parlant à l’écran, la donnée enregistrée reste « Sans titre ». */
const linkTitle = (e) => (parseLink(e.url)?.isCreatorPage && e.creator ? `Page de ${e.creator}` : `Lien ${siteOf(e.url).name}`);

export function buildLibrary({ catalog = [], entries = [], files = [], matches = [], favorites = new Set(), notes = new Map(), collections = [], previewCache = new Map(), pageNames = {}, thumbsByInstance = new Map(), blobs = [], pages = new Map(), creatorPages = new Map(), creatorNameOverrides = new Map() }) {
  const items = new Map();
  const byName = new Map();
  const byPage = new Map();
  // Image d’aperçu locale (assets/preview-cache.json) quand elle existe ; sinon l’adresse distante.
  const localImage = (raw) => {
    const clean = cleanUrl(raw);
    return (clean && (previewCache.get(clean) || previewCache.get(raw))) || clean || '';
  };

  // Variantes d’un même créateur (« SIMSTEFANI » / « simstefani ») : un seul nom retenu.
  const names = new Map();
  for (const c of catalog) {
    if (!c.creator || c.creator === UNKNOWN) continue;
    const k = creatorKey(c.creator);
    if (!k) continue;
    const variants = names.get(k) || names.set(k, new Map()).get(k);
    variants.set(c.creator, (variants.get(c.creator) || 0) + 1);
  }
  const canon = new Map();
  for (const [k, variants] of names) canon.set(k, [...variants].sort((a, b) => b[1] - a[1])[0][0]);
  // Écriture du créateur : celle du catalogue (la variante la plus fréquente), sauf correction personnelle.
  // Un nom lu sur une page publique remplace le nom du catalogue seulement s’il est plus complet
  // (majuscules, accents en plus) et sans caractère spécial : tirets, points, apostrophes et « & » admis.
  const PAGE_NAME_OK = /^[\p{L}\p{N}][\p{L}\p{N} .'’_&()\-–]*$/u;
  // Lettres décoratives (mathématiques, pleine largeur) et emoji : refusés même s’ils sont « des lettres ».
  const PAGE_NAME_DECOR = /[\u{1D400}-\u{1D7FF}\uFE00-\uFE0F\uFF00-\uFFEF\u2000-\u200F]/u;
  const nameDetail = (s) => [...s].reduce((n, ch) => n + (ch !== ch.toLowerCase() ? 1 : 0) + (ch.normalize('NFD') !== ch ? 1 : 0), 0);
  const pageNamesByKey = new Map();
  for (const [name, written] of Object.entries(pageNames.creators || {})) {
    const key = creatorKey(name);
    const clean = String(written || '').trim().replace(/\s+/g, ' ');
    if (!key || !clean || !PAGE_NAME_OK.test(clean) || PAGE_NAME_DECOR.test(clean)) continue;
    if (creatorKey(clean) !== key) continue; // la page doit désigner le même créateur
    pageNamesByKey.set(key, clean);
  }
  // Le nom le plus complet gagne : « SimsMaker » bat « simsmaker », « Northern Siberia Winds » bat « northern siberia winds ».
  const spelling = (key, base) => {
    const page = pageNamesByKey.get(key);
    if (!page) return base;
    if (!base) return page;
    return nameDetail(page) > nameDetail(base) ? page : base;
  };
  const canonicalCache = new Map();
  const canonical = (name) => {
    if (!name || name === UNKNOWN) return '';
    if (canonicalCache.has(name)) return canonicalCache.get(name);
    const key = creatorKey(name);
    const result = creatorNameOverrides.get(key) || spelling(key, canon.get(key) || '') || name;
    canonicalCache.set(name, result);
    return result;
  };

  for (const c of catalog) {
    const it = Object.assign(blank(c.id), {
      title: pageNames.titles?.[c.id] || c.title, creator: c.creator === UNKNOWN ? '' : c.creator,
      creatorAliases: [...(names.get(creatorKey(c.creator))?.keys() || [])], category: c.category, subcategory: c.subcategory,
      description: c.description, filename: c.filename, status: c.status, links: c.links || [], inCatalogue: true,
      pageUrl: cleanUrl(pageOf(c.links)), creatorAvatar: cleanUrl(c.creatorAvatar) || '',
    });
    const own = localImage(c.previewUrl);
    if (own) {
      const remote = cleanUrl(c.previewUrl);
      it.images.push({ url: own, credit: c.previewCredit || '', ...(remote && remote !== own ? { remoteUrl: remote } : {}) });
    }
    if (it.pageUrl) { it.platform = platformOf(it.pageUrl); byPage.set(key(it.pageUrl), it); }
    items.set(it.id, it);
    byName.set(norm(c.filename), it);
  }

  const attach = (it, f) => {
    it.files.push(f);
    for (const id of thumbIdsFor(f, thumbsByInstance)) if (!it.thumbIds.includes(id)) it.thumbIds.push(id);
  };
  for (const f of files) {
    let it = byName.get(norm(f.name));
    if (!it) {
      const id = `file:${norm(f.name)}`;
      it = items.get(id);
      if (!it) {
        it = Object.assign(blank(id), { title: f.name.replace(/\.(package|ts4script)$/i, '').replace(/[_]+/g, ' '), filename: f.name,
          category: /\.ts4script$/i.test(f.name) ? 'Gameplay' : f.casInstances?.length ? 'CAS' : f.buyInstances?.length ? 'Build & Buy' : '' });
        items.set(id, it);
      }
    }
    attach(it, f);
    it.downloaded = true;
    if (f.root === 'mods' && !f.removed) {
      if (f.disabled) it.disabled = true; else it.installed = true;
    }
  }
  // Ancien scan (avant Oobega) : conservé tant qu’aucun nouveau scan n’existe.
  if (!files.some((f) => f.root === 'mods')) {
    for (const m of matches) {
      const it = items.get(m.itemId);
      if (!it) continue;
      it.installed = it.downloaded = true;
      for (const id of m.thumbIds || []) if (!it.thumbIds.includes(id)) it.thumbIds.push(id);
    }
  }

  // Pages ajoutées à la main : connues avant les favoris, pour qu’un favori complète la bonne fiche.
  for (const [id, urls] of pages) {
    const it = items.get(id);
    if (!it) continue;
    it.userPages = urls.map(cleanUrl).filter(Boolean);
    it.saved = true;
    for (const u of it.userPages) byPage.set(key(u), it);
  }
  for (const e of entries) {
    const known = e.sourceUrl ? byPage.get(key(e.sourceUrl)) : null;
    const it = known || items.get(e.id) || blank(e.id);
    it.saved = true;
    it.entry = e;
    it.pinUrl = e.pinUrl || it.pinUrl;
    it.tags = [...new Set([...it.tags, ...(e.tags || [])])];
    it.addedAt = it.addedAt || (typeof e.addedAt === 'string' ? e.addedAt : '');
    it.creator = it.creator || e.creator || '';
    it.description = it.description || e.description || '';
    if (cleanUrl(e.creatorAvatar)) it.creatorAvatar = cleanUrl(e.creatorAvatar);
    if (cleanUrl(e.creatorPage)) {
      it.creatorPage = cleanUrl(e.creatorPage);
      if (!it.links.some((l) => cleanUrl(l.url) === it.creatorPage)) {
        it.links = [...it.links, { kind: 'creator-profile', label: 'Profil du créateur', url: it.creatorPage }];
      }
    }
    if (!known) {
      Object.assign(it, { title: e.title === 'Sans titre' ? linkTitle(e) : e.title, creator: it.creator || e.creator, category: e.category, platform: e.platform,
        pageUrl: cleanUrl(e.sourceUrl), description: it.description || e.description || '' });
      it.userPages = (pages.get(it.id) || []).map(cleanUrl).filter(Boolean);
      if (e.sourceUrl) byPage.set(key(e.sourceUrl), it);
    }
    const cover = localImage(e.coverUrl);
    if (cover && !it.images.some((i) => i.url === cover)) {
      const remoteCover = cleanUrl(e.coverUrl);
      it.images.push({ url: cover, credit: e.pinUrl ? 'Pinterest' : '', ...(remoteCover && remoteCover !== cover ? { remoteUrl: remoteCover } : {}) });
    }
    items.set(it.id, it);
  }

  for (const b of blobs) { const it = items.get(b.itemId); if (it) it.downloaded = true; }

  const collected = new Set(collections.flatMap((c) => c.itemIds));
  // Page connue d’un créateur (catalogue, puis ajout de la personne, prioritaire) : valable pour tous ses CC.
  const profiles = new Map();
  for (const it of items.values()) {
    it.creator = canonical(it.creator);
    const own = it.creator && it.links.find((l) => PROFILE_KINDS.includes(l.kind) && cleanUrl(l.url));
    if (own && !profiles.has(it.creator)) profiles.set(it.creator, cleanUrl(own.url));
  }
  for (const [name, urls] of creatorPages) if (cleanUrl(urls[0])) profiles.set(creatorKey(name), cleanUrl(urls[0]));
  for (const it of items.values()) {
    if (it.installed) it.disabled = false;
    it.favorite = favorites.has(it.id);
    it.note = notes.get(it.id) || '';
    it.saved = it.saved || it.favorite || collected.has(it.id) || !!it.note;
    const all = [it.pageUrl, ...it.links.filter((l) => l.kind === 'cc-page').map((l) => cleanUrl(l.url)), ...it.userPages].filter(Boolean);
    it.pages = [...new Map(all.map((u) => [key(u) || u, u])).values()].slice(0, 3);
    it.pageUrl = it.pages[0] || '';
    it.platform = it.platform || (it.pageUrl ? platformOf(it.pageUrl) : '');
    it.source = !!it.pageUrl;
    // Pas la page du CC : la recherche du titre chez le créateur (Tumblr), sinon son profil.
    const profile = profiles.get(creatorKey(it.creator));
    if (profile && !it.links.some((item) => PROFILE_KINDS.includes(item.kind) && cleanUrl(item.url) === profile)) {
      it.links = [...it.links, { kind: 'creator-profile', label: 'Profil du créateur', url: profile }];
    }
    // Ces champs coûtent cher à calculer : sur Découvrir, seules les fiches affichées en ont besoin.
    const later = (name, make) => Object.defineProperty(it, name, {
      configurable: true, enumerable: true,
      get() { const value = make(); Object.defineProperty(it, name, { value, writable: true, enumerable: true, configurable: true }); return value; },
    });
    later('creatorSource', () => {
      const search = !it.source && profile ? creatorSearch(profile, it.title) : '';
      return profile ? { url: search || profile, search: !!search } : null;
    });
    later('kind', () => kindOf(it));
    later('audience', () => audienceOf(it));
    later('search', () => searchable([it.title, it.filename, it.creator, it.category, it.subcategory, it.description, it.tags.join(' ')].join(' ')));
  }
  return items;
}

export const inVault = (it) => it.saved || it.downloaded;

export const VIEWS = {
  all: inVault,
  inspirations: (it) => !!it.entry && it.entry.kind === 'inspiration' && !it.source,
  todo: (it) => inVault(it) && it.source && !it.downloaded,
  downloaded: (it) => it.downloaded && !it.installed,
  installed: (it) => it.installed,
  favorites: (it) => it.favorite,
};

/* Faute de frappe courante : une lettre en plus, en moins, changée ou inversée. */
function closeWord(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) >= 2) return false;
  if (a.length === b.length) {
    const diff = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
    if (diff.length === 1) return true;
    return diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  let i = 0, j = 0, skipped = 0;
  while (i < short.length && j < long.length) {
    if (short[i] === long[j]) { i++; j++; } else if (++skipped > 1) return false; else j++;
  }
  return true;
}

export const SOURCE_VALUES = ['Patreon', 'Tumblr', 'CurseForge', 'TSR', 'SimFileShare', 'Site du créateur'];
export const ORIG_VALUES = [['page', 'Avec page d’origine'], ['profile', 'Profil seul']];
export const sourcesOfItem = (it) => {
  const found = new Set();
  for (const l of (it.links || [])) {
    const u = l.url || '';
    if (u.includes('patreon.com')) found.add('Patreon');
    else if (u.includes('tumblr.com')) found.add('Tumblr');
    else if (u.includes('curseforge.com')) found.add('CurseForge');
    else if (u.includes('thesimsresource') || u.includes('/tsr/')) found.add('TSR');
    else if (u.includes('simfileshare')) found.add('SimFileShare');
  }
  if (!found.size) found.add('Site du créateur');
  return found;
};
export const hasOrigLink = (it) => (it.links || []).some((l) => l.kind === 'cc-page');

export function query(items, { q = '', category = '', subcategory = '', kind = '', creator = '', state = '', preview = false, who = '', sort = 'curated', source = '', orig = '', creatorKnown = '', style = '', age = '', genre = '', pack = '' } = {}) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const terms = words.map(matcher);
  const matchOne = (v, list) => (Array.isArray(list) ? list.includes(v) : (list ? v === list : true));
  const matchWho = (it, who) => {
    if (!who) return true;
    if (Array.isArray(who)) return who.some((a) => (it.audience || []).includes(a));
    return (it.audience || []).includes(who);
  };
  const matchField = (it, field, list) => {
    if (!list || !list.length) return true;
    const selected = Array.isArray(list) ? list : [list];
    return selected.some((v) => (v === 'non précisé' ? !(it[field] || '') : (it[field] || '') === v));
  };
  const base = items.filter((it) => (!category || it.category === category) && (!subcategory || matchOne(it.subcategory, subcategory)) && (!kind || it.kind === kind)
    && (!creator || matchOne(it.creator, creator))
    && matchWho(it, who)
    && (!state || (state === 'none' ? !inVault(it) : it[state]))
    && (!preview || it.images.length || it.thumbIds.length)
    && (!source || sourcesOfItem(it).has(source))
    && (!orig || (orig === 'page') === hasOrigLink(it))
    && (!creatorKnown || (creatorKnown === 'yes') === !!it.creator)
    && (!style || matchField(it, 'style', style))
    && (!age || matchField(it, 'age', age))
    && (!genre || matchField(it, 'genre', genre))
    && (!pack || matchField(it, 'pack', pack)));
  let rows = base.filter((it) => terms.every((match) => match(it.search)));
  // Aucun résultat : on retente avec une faute de frappe par mot (4 lettres ou plus).
  if (!rows.length && words.length && words.every((w) => w.length >= 4)) {
    const fuzzy = words.map((w) => (text) => text.split(/[^\p{L}\p{N}]+/u).some((word) => closeWord(word, w)));
    rows = base.filter((it) => fuzzy.every((match) => match(it.search)));
    rows.fuzzy = rows.length > 0;
  }
  const visual = (it) => (it.images.length ? 2 : it.thumbIds.length ? 1 : 0);
  const named = (a, b) => collator.compare(a.title, b.title);
  const sorts = {
    curated: (a, b) => visual(b) - visual(a) || (b.pageUrl ? 1 : 0) - (a.pageUrl ? 1 : 0) || named(a, b),
    title: named,
    creator: (a, b) => collator.compare(a.creator || '\uffff', b.creator || '\uffff') || named(a, b),
    installed: (a, b) => (b.installed ? 1 : 0) - (a.installed ? 1 : 0) || visual(b) - visual(a) || named(a, b),
    recent: (a, b) => String(b.addedAt).localeCompare(String(a.addedAt)) || named(a, b),
  };
  return rows.sort(sorts[sort] || sorts.curated);
}

/* Pages ajoutées à la main : retrouvées quelle que soit la graphie du nom, la graphie actuelle d’abord. */
export function pagesOf(map, name) {
  const key = creatorKey(name);
  const rows = [...map].filter(([n]) => creatorKey(n) === key).sort((a, b) => (b[0] === name) - (a[0] === name));
  return [...new Set(rows.flatMap(([, urls]) => urls))];
}

export function creators(items) {
  const map = new Map();
  for (const it of items) {
    if (!it.creator) continue;
    const key = creatorKey(it.creator);
    if (!key) continue;
    const c = map.get(key) || { name: it.creator, aliases: new Set(), count: 0, installed: 0, links: new Map(), avatar: '', previews: [] };
    for (const alias of it.creatorAliases?.length ? it.creatorAliases : [it.creator]) c.aliases.add(alias);
    c.count++;
    if (it.installed) c.installed++;
    if (!c.avatar && cleanUrl(it.creatorAvatar)) c.avatar = cleanUrl(it.creatorAvatar);
    // Aperçus de ses CC : image de la page d’abord, sinon vignette du jeu ; installés en priorité à qualité égale.
    const url = previewImage(it.images[0]?.url), thumb = it.thumbIds[0] || '';
    if (url || thumb) c.previews.push({ url, thumb, rank: (url ? 2 : 0) + (it.installed ? 1 : 0) });
    for (const l of it.links) if (PROFILE_KINDS.includes(l.kind) && cleanUrl(l.url)) c.links.set(cleanUrl(l.url), l);
    map.set(key, c);
  }
  return [...map.values()].map((c) => ({ ...c, aliases: [...c.aliases].sort(collator.compare),
    previews: c.previews.sort((a, b) => b.rank - a.rank).slice(0, 3).map(({ url, thumb }) => ({ url, thumb })) }))
    .sort((a, b) => b.count - a.count || collator.compare(a.name, b.name));
}
