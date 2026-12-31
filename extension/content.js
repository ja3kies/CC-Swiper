// Panneau « Garder dans Oobega » : envoie la page ET ses métadonnées (titre, image, créateur,
// photo de profil, description) ou sélectionne plusieurs liens d’une page pour les envoyer en lot.
// Rien n’est téléchargé, aucune attente ni publicité n’est contournée.
const APP = 'https://ja3kies.github.io/CC-Swiper/';
const APP_ORIGIN = new URL(APP).origin;

const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const abs = (value) => {
  try {
    const url = new URL(String(value || '').trim(), location.href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch { return ''; }
};
const meta = (...names) => {
  for (const name of names) {
    const el = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
    if (el && el.content && el.content.trim()) return el.content.trim();
  }
  return '';
};
const SITE_SUFFIX = /\s+(?:[-|–—]\s*)?(?:The Sims 4 Custom Content|The Sims Resource|SimsFinds|Sims 4 Finds|Sims4Mods|Patreon|Tumblr|CurseForge|Nexus Mods)\s*$/i;
const cleanTitle = (value) => clean(value).replace(SITE_SUFFIX, '').trim();

function ldObjects() {
  const out = [];
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const walk = (value) => {
        if (!value) return;
        if (Array.isArray(value)) value.forEach(walk);
        else if (typeof value === 'object') {
          out.push(value);
          if (value['@graph']) walk(value['@graph']);
        }
      };
      walk(JSON.parse(script.textContent || 'null'));
    } catch { /* JSON-LD invalide : ignoré */ }
  }
  return out;
}

function pageKind() {
  const host = location.hostname.toLowerCase().replace(/^www\./, '');
  const path = location.pathname;
  if (host.endsWith('thesimsresource.com')) {
    if (/^\/(members|artists)\/[^/]+/.test(path)) return 'creator';
    return /^\/downloads\/details\//.test(path) ? 'item' : 'other';
  }
  if (host.endsWith('curseforge.com')) {
    if (/^\/members\/[^/]+/.test(path)) return 'creator';
    return /^\/sims4\/(?!search)[^/]+\/[^/]+/.test(path) ? 'item' : 'other';
  }
  if (host.endsWith('patreon.com')) return /\/(?:posts|home)\//.test(path) || path === '/' ? 'other' : 'creator';
  if (host.endsWith('tumblr.com')) {
    if (/\/post\/\d+/.test(path)) return 'item';
    if (host === 'tumblr.com') return path.split('/').filter(Boolean).length === 1 ? 'creator' : 'other';
    return path === '/' ? 'creator' : 'other';
  }
  if (host.endsWith('simsfinds.com')) {
    if (/^\/downloads\/\d+\//.test(path)) return 'item';
    return /^\/user\d+/.test(path) ? 'creator' : 'other';
  }
  if (host.endsWith('sims4finds.com')) {
    if (/^\/(?:maxis-match-cc|alpha-cc|new-sims-cc|category|page|about|contact|privacy)\//.test(path)) return 'other';
    return /^\/[^/]+\/?$/.test(path) && path !== '/' ? 'item' : 'other';
  }
  if (host.endsWith('sims4mods.cc')) {
    if (/^\/mod\//.test(path)) return 'item';
    return /^\/creators\//.test(path) ? 'creator' : 'other';
  }
  if (host.endsWith('nexusmods.com')) {
    if (/^\/users\//.test(path)) return 'creator';
    return /^\/thesims4\/mods\/\d+/.test(path) ? 'item' : 'other';
  }
  if (/(^|\.)pinterest\.[a-z.]+$/.test(host)) {
    if (/^\/pin\/\d+/.test(path)) return 'item';
    return /^\/[A-Za-z0-9_]+\/?$/.test(path) ? 'creator' : 'other';
  }
  return 'other';
}

function isItemUrl(href) {
  let url;
  try { url = new URL(href); } catch { return false; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const path = url.pathname;
  if (host.endsWith('thesimsresource.com')) return /^\/downloads\/details\//.test(path) && /\/id\/\d+/.test(path);
  if (host.endsWith('curseforge.com')) return /^\/sims4\/(?!search)[^/]+\/[^/]+/.test(path) && !/\/download\//.test(path);
  if (host.endsWith('nexusmods.com')) return /^\/thesims4\/mods\/\d+/.test(path);
  if (host.endsWith('patreon.com')) return /\/posts\/[^/]+/.test(path);
  if (host.endsWith('tumblr.com')) return /\/post\/\d+/i.test(path);
  if (host.endsWith('simsfinds.com')) return /^\/downloads\/\d+\//.test(path);
  if (host.endsWith('sims4finds.com')) {
    if (path === '/') return false;
    if (/^\/(?:maxis-match-cc|alpha-cc|new-sims-cc|category|page|about|contact|privacy)\//.test(path)) return false;
    return /^\/[^/]+\/?$/.test(path);
  }
  if (host.endsWith('sims4mods.cc')) return /^\/mod\//.test(path);
  if (host.endsWith('modthesims.info')) return /^\/d\//.test(path);
  if (/(^|\.)pinterest\.[a-z.]+$/.test(host)) return /^\/pin\/\d+/.test(path);
  return false;
}

function creatorFromUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const seg = u.pathname.split('/').filter(Boolean);
    if (host.endsWith('.tumblr.com')) return host.replace(/\.tumblr\.com$/, '');
    if (host === 'tumblr.com' && seg[0]) return seg[0];
    if (host.endsWith('curseforge.com') && seg[0] === 'members') return seg[1] || '';
    if (host.endsWith('thesimsresource.com') && (seg[0] === 'members' || seg[0] === 'artists')) return seg[1] || '';
    if (host.endsWith('nexusmods.com') && seg[0] === 'users') return seg[1] || '';
    if (host.endsWith('sims4mods.cc') && seg[0] === 'creators') return seg[1] || '';
    if (host.endsWith('patreon.com')) return seg[0] === 'cw' || seg[0] === 'c' ? seg[1] || '' : (seg[0] || '');
  } catch { /* adresse illisible */ }
  return '';
}

function findCreatorPage(kind) {
  if (kind === 'creator') return location.href.split('?')[0].split('#')[0];
  const patterns = [
    /curseforge\.com\/members\/[^/]+/i,
    /thesimsresource\.com\/(?:members|artists)\/[^/]+/i,
    /patreon\.com\/(?:cw\/|c\/)?[A-Za-z0-9_-]+\/?(?:home)?$/i,
    /nexusmods\.com\/users\/[^/]+/i,
    /\.tumblr\.com\/?$/i,
    /tumblr\.com\/[A-Za-z0-9_-]+\/?$/i,
  ];
  const selectors = [
    'a[href*="/members/"]', 'a[href*="/artists/"]', 'a[href*="/users/"]',
    'a[rel="author"]', '.author a', '[class*="author"] a', '[class*="creator"] a',
  ];
  for (const sel of selectors) {
    for (const a of document.querySelectorAll(sel)) {
      const url = abs(a.getAttribute('href'));
      if (!url) continue;
      if (/\/(posts|downloads|projects|followers|favorites)\//i.test(new URL(url).pathname)) continue;
      if (patterns.some((re) => re.test(url))) return url;
    }
  }
  return '';
}

function avatarUrl(creatorPage) {
  if (creatorPage && creatorPage.includes('.tumblr.com')) {
    const blog = new URL(creatorPage).hostname.toLowerCase().replace(/\.tumblr\.com$/, '');
    if (/^[a-z0-9-]+$/i.test(blog)) return `https://api.tumblr.com/v2/blog/${blog}.tumblr.com/avatar/128`;
  }
  for (const img of document.querySelectorAll('img')) {
    const hint = `${img.className || ''} ${img.id || ''} ${img.alt || ''} ${img.getAttribute('src') || ''}`.toLowerCase();
    if (/(avatar|userpic|profile[-_ ]?(pic|picture|image|img)|\bpfp\b)/.test(hint)) {
      const src = abs(img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src'));
      if (src) return src;
    }
  }
  return '';
}

function readPage() {
  const kind = pageKind();
  const ld = ldObjects();
  let ldAuthor = '';
  for (const node of ld) {
    const author = node.author || node.creator;
    if (!author) continue;
    const first = Array.isArray(author) ? author[0] : author;
    ldAuthor = clean(typeof first === 'string' ? first : first?.name || first?.alternateName || '');
    if (ldAuthor) break;
  }
  const rawTitle = cleanTitle(meta('og:title', 'twitter:title') || document.querySelector('h1')?.textContent || document.title || '');
  let creator = clean(ldAuthor || meta('author', 'article:author') || '');
  if (/^https?:/i.test(creator)) creator = '';
  const creatorPage = findCreatorPage(kind);
  if (!creator && kind === 'creator') creator = clean(meta('og:title') || document.title || '');
  if (!creator && creatorPage) creator = creatorFromUrl(creatorPage);
  if (!creator) {
    const host = location.hostname.toLowerCase().replace(/^www\./, '');
    if (host.endsWith('tumblr.com')) creator = creatorFromUrl(location.href);
  }
  const rawTitleFull = cleanTitle(rawTitle);
  let ccTitle = rawTitleFull;
  const split = rawTitleFull.match(/\s+(?:by|par)\s+([\p{L}\p{N}][\p{L}\p{N}._\- ]{1,39})$/iu);
  if (split) {
    ccTitle = rawTitleFull.slice(0, split.index).trim() || rawTitleFull;
    // « … by X » dans le titre désigne le créateur du CC, avant l’auteur du site.
    if (kind !== 'creator' || !creator) creator = split[1].trim();
  }
  const image = abs(meta('og:image', 'og:image:secure_url', 'twitter:image')
    || document.querySelector('main img, article img, img[src]')?.currentSrc || '');
  const avatar = avatarUrl(creatorPage);
  const description = clean(meta('og:description', 'description')).slice(0, 600);
  const sourceUrl = location.hostname.includes('pinterest') ? abs(meta('og:see_also', 'pinterestapp:source')) : '';
  return {
    url: location.href.split('#')[0],
    title: (ccTitle || 'Sans titre').slice(0, 200),
    cover: kind === 'creator' ? (avatar || image) : image,
    creator: creator.slice(0, 80),
    creatorPage: creatorPage || '',
    creatorAvatar: avatar || '',
    description,
    sourceUrl,
  };
}

function collectLinks() {
  const map = new Map();
  let current = '';
  try { const u = new URL(location.href); u.hash = ''; u.protocol = 'https:'; current = u.href; } catch { /* ignore */ }
  for (const a of document.querySelectorAll('a[href]')) {
    const url = abs(a.getAttribute('href'));
    if (!url || !isItemUrl(url)) continue;
    let key;
    try { const u = new URL(url); u.hash = ''; u.protocol = 'https:'; key = u.href; } catch { continue; }
    if (key === current || map.has(key)) continue;
    const holder = a.closest('article, li, [class*="card"], [class*="item"]') || a;
    const img = a.querySelector('img') || holder.querySelector('img');
    const cover = img ? abs(img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || '') : '';
    const title = clean(a.getAttribute('title')
      || a.querySelector('[class*="title"], h2, h3, strong')?.textContent
      || img?.alt || a.textContent || '');
    map.set(key, { url: key, title: title.slice(0, 200), cover });
    if (map.size >= 24) break;
  }
  return [...map.values()];
}

function sendSingle(item) {
  const params = new URLSearchParams({
    url: item.url, title: item.title, cover: item.cover, creator: item.creator, note: '',
    description: item.description, creatorPage: item.creatorPage, creatorAvatar: item.creatorAvatar, sourceUrl: item.sourceUrl,
  });
  window.open(`${APP}#/ajouter?${params}`, '_blank', 'noopener');
}

function sendBatch(items, status) {
  if (!items.length) return;
  const win = window.open(`${APP}#/ajouter?batch=1`, '_blank', 'noopener');
  if (!win) { status.textContent = 'Autorise les fenêtres pop-up pour Oobega, puis réessaie.'; return; }
  let sent = false;
  const onMessage = (event) => {
    if (event.origin !== APP_ORIGIN || event.source !== win) return;
    if (event.data?.type !== 'oobega-ready') return;
    sent = true;
    win.postMessage({ type: 'oobega-batch', items }, APP_ORIGIN);
    removeEventListener('message', onMessage);
    status.textContent = `${items.length} lien${items.length > 1 ? 's' : ''} envoyé${items.length > 1 ? 's' : ''} à Oobega. Confirme dans le nouvel onglet.`;
  };
  addEventListener('message', onMessage);
  setTimeout(() => {
    if (sent) return;
    removeEventListener('message', onMessage);
    status.textContent = 'Oobega n’a pas répondu. Vérifie que le nouvel onglet est ouvert, puis réessaie.';
  }, 15000);
}

const el = (tag, props = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'style') node.style.cssText = value;
    else if (key.startsWith('on')) node[key] = value;
    else node.setAttribute(key, value);
  }
  for (const kid of kids.flat()) if (kid != null) node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return node;
};

const host = document.createElement('div');
host.id = 'oobega-keeper';
host.style.cssText = 'position:fixed;left:0;bottom:0;z-index:2147483647;';
const shadow = host.attachShadow({ mode: 'closed' });
shadow.append(el('style', {}, `
  :host { all: initial; }
  .wrap { font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: #141044; }
  .launcher { position: fixed; left: 16px; bottom: 16px; padding: 12px 18px; border: 0; border-radius: 999px;
    background: #c6f226; color: #141044; font: 700 14px system-ui, sans-serif; cursor: pointer; box-shadow: 0 6px 18px #0004; }
  .panel { position: fixed; left: 16px; bottom: 70px; width: min(370px, calc(100vw - 32px)); max-height: 72vh; overflow: auto;
    display: none; background: #fff; color: #141044; border-radius: 18px; padding: 16px; box-shadow: 0 18px 50px #0005; }
  .panel.open { display: block; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; }
  .head strong { font-size: 16px; }
  .x { border: 0; background: #f1f1f6; color: #141044; width: 32px; height: 32px; border-radius: 50%; font-size: 18px; cursor: pointer; }
  .page { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
  .thumb { width: 52px; height: 66px; object-fit: contain; border-radius: 8px; background: #f5f5fb; flex: none; }
  .page span { display: flex; flex-direction: column; min-width: 0; }
  .page small, .status, .list small { color: #5a5a70; }
  .page strong { overflow-wrap: anywhere; }
  .btn { width: 100%; padding: 10px 14px; border: 0; border-radius: 10px; background: #141044; color: #fff; font: 700 14px system-ui, sans-serif; cursor: pointer; }
  .btn.alt { background: #c6f226; color: #141044; margin-top: 8px; }
  .sep { border: 0; border-top: 1px solid #e6e6ee; margin: 14px 0; }
  .label { font-weight: 700; margin: 0 0 6px; }
  .list { list-style: none; margin: 0 0 8px; padding: 0; max-height: 230px; overflow: auto; }
  .list li { border-bottom: 1px solid #eee; padding: 6px 0; }
  .list label { display: flex; gap: 8px; align-items: flex-start; cursor: pointer; }
  .list span { display: flex; flex-direction: column; min-width: 0; }
  .list strong { font-weight: 600; overflow-wrap: anywhere; font-size: 13px; }
  .status { margin: 8px 0 0; min-height: 1.2em; font-size: 12px; }
`));

const launcher = el('button', { type: 'button', class: 'launcher', 'aria-expanded': 'false' }, 'Garder dans Oobega');
const panel = el('div', { class: 'panel', role: 'dialog', 'aria-label': 'Garder dans Oobega' });
const wrap = el('div', { class: 'wrap' }, launcher, panel);
shadow.append(wrap);

function openPanel() {
  const page = readPage();
  const found = collectLinks();
  const status = el('p', { class: 'status', role: 'status' });
  const close = el('button', { type: 'button', class: 'x', 'aria-label': 'Fermer' }, '×');
  close.addEventListener('click', () => { panel.classList.remove('open'); launcher.setAttribute('aria-expanded', 'false'); });
  const head = el('div', { class: 'head' }, el('strong', {}, 'Garder dans Oobega'), close);
  const preview = el('div', { class: 'page' },
    page.cover ? el('img', { class: 'thumb', alt: '', src: page.cover }) : null,
    el('span', {}, el('strong', {}, page.title), el('small', {}, page.creator || 'Créateur non détecté')));
  const keepPage = el('button', { type: 'button', class: 'btn' }, 'Garder cette page');
  keepPage.addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    sendSingle(readPage());
    status.textContent = 'Oobega s’ouvre dans un nouvel onglet. Vérifie puis ajoute au coffre.';
  });
  const detected = (page.title && page.title !== 'Sans titre') || page.creator || page.cover;
  const parts = [head, preview, keepPage];
  if (!detected) {
    parts.splice(2, 0, el('p', { class: 'status', role: 'status' }, 'Métadonnées non détectées sur cette page : seule l’URL sera envoyée. Tu pourras compléter dans Oobega.'));
  }
  if (found.length) {
    parts.push(el('hr', { class: 'sep' }));
    const boxes = [];
    const list = el('ul', { class: 'list' }, found.map((item) => {
      const box = el('input', { type: 'checkbox', checked: '' });
      boxes.push({ box, item });
      let hostName = '';
      try { hostName = new URL(item.url).hostname.replace(/^www\./, ''); } catch { /* ignore */ }
      return el('li', {}, el('label', {}, box, el('span', {},
        el('strong', {}, item.title || item.url), el('small', {}, hostName))));
    }));
    const batchBtn = el('button', { type: 'button', class: 'btn alt' }, `Garder les ${found.length} liens`);
    const refresh = () => {
      const n = boxes.filter((b) => b.box.checked).length;
      batchBtn.textContent = n > 1 ? `Garder les ${n} liens` : `Garder le lien`;
      batchBtn.disabled = n === 0;
    };
    for (const b of boxes) b.box.addEventListener('change', refresh);
    batchBtn.addEventListener('click', (event) => {
      if (!event.isTrusted) return;
      const items = boxes.filter((b) => b.box.checked).map((b) => b.item);
      sendBatch(items, status);
    });
    parts.push(el('p', { class: 'label' }, `Liens trouvés sur cette page (${found.length})`), list, batchBtn);
  }
  parts.push(status);
  panel.replaceChildren(...parts);
  panel.classList.add('open');
  launcher.setAttribute('aria-expanded', 'true');
}

launcher.addEventListener('click', (event) => {
  if (!event.isTrusted) return;
  if (panel.classList.contains('open')) {
    panel.classList.remove('open'); launcher.setAttribute('aria-expanded', 'false');
  } else openPanel();
});
document.body.append(host);
