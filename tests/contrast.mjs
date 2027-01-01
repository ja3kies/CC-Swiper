// Contraste (WCAG AA), thème sombre complet et accents en clair : texte 4.5:1, grands textes 3:1, icônes, bordures et anneaux de focus 3:1.
// Lancement : node tests/contrast.mjs (Playwright + Chromium requis, comme tests/smoke.mjs ; PLAYWRIGHT_DIR possible).
import { createServer } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.ndjson': 'application/x-ndjson',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let file = normalize(join(ROOT, path));
    if (file !== ROOT.replace(new RegExp(`${sep}$`), '') && !file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); }
});

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* essaie le dossier fourni */ }
  const dir = process.env.PLAYWRIGHT_DIR;
  if (!dir) throw new Error('Playwright absent : installe-le (npm install playwright) ou définis PLAYWRIGHT_DIR.');
  return createRequire(join(dir, 'package.json'))('playwright');
}

const { chromium } = await loadPlaywright();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const failures = [];
const fail = (where, text) => failures.push(`${where} : ${text}`);

/* Mesures faites dans la page : contraste réel des styles calculés. */
const audit = () => {
  const parse = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0 && !el.closest('.visually-hidden') && !el.closest('[hidden]'); };
  const bgOf = (el) => {
    let bg = parse(getComputedStyle(document.documentElement).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    const layers = [];
    for (let n = el; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) layers.push(c); }
    layers.reverse();
    for (const l of layers) bg = blend(l, bg);
    let grad = false;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none' && (s.backgroundImage.includes('gradient') || s.backgroundImage.includes('url('))) { grad = true; break; }
      const c = parse(s.backgroundColor);
      if (c && c.a >= 1) break;
    }
    let op = 1;
    for (let n = el; n; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity) || 1;
    return { bg, grad, op };
  };
  const out = [];
  const seen = new Set();
  const add = (kind, o) => { const k = kind + '|' + o.el + '|' + o.fg + '|' + o.bg + '|' + Math.round(o.ratio * 100); if (!seen.has(k)) { seen.add(k); out.push({ kind, ...o }); } };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const t = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || t.length < 2) continue;
    const el = node.parentElement;
    if (!el || !vis(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION'].includes(el.tagName)) continue;
    const s = getComputedStyle(el); const fg0 = parse(s.color); if (!fg0) continue;
    const { bg, grad, op } = bgOf(el); if (grad) continue;
    const fg = fg0.a < 1 || op < 1 ? blend({ ...fg0, a: fg0.a * op }, bg) : fg0;
    const size = parseFloat(s.fontSize), wt = parseInt(s.fontWeight, 10) || 400;
    const need = size >= 24 || (size >= 18.66 && wt >= 700) ? 3 : 4.5;
    const r = ratio(fg, bg);
    if (r + 0.001 < need) add('texte', { text: t.slice(0, 50), el: el.tagName.toLowerCase() + '.' + String(el.className).split(' ').filter(Boolean).slice(0, 2).join('.'), fg: hex(fg), bg: hex(bg), ratio: Math.round(r * 100) / 100, need });
  }
  for (const svg of document.querySelectorAll('button svg, a svg, .theme-toggle svg, summary svg')) {
    const ctl = svg.closest('button,a,summary'); if (!ctl || !vis(ctl) || !vis(svg)) continue;
    const fg0 = parse(getComputedStyle(svg).color); if (!fg0) continue;
    const { bg, grad, op } = bgOf(ctl); if (grad) continue;
    const fg = blend({ ...fg0, a: fg0.a * op }, bg); const r = ratio(fg, bg);
    if (r + 0.001 < 3) add('icône', { text: (ctl.getAttribute('aria-label') || ctl.textContent || '').trim().slice(0, 40), el: 'svg dans ' + ctl.tagName.toLowerCase() + '.' + String(ctl.className).split(' ').slice(0, 2).join('.'), fg: hex(fg), bg: hex(bg), ratio: Math.round(r * 100) / 100, need: 3 });
  }
  for (const el of document.querySelectorAll('input:not([type=checkbox]):not([type=file]):not([type=hidden]), select, textarea, .btn, .chip, .pill, .fav, .cart-btn, .site, .theme-toggle')) {
    if (!vis(el)) continue; const s = getComputedStyle(el);
    if ((parseFloat(s.borderTopWidth) || 0) <= 0) continue;
    const bc = parse(s.borderTopColor); if (!bc || bc.a === 0) continue;
    const parentBg = bgOf(el.parentElement || el).bg; const fg = bc.a < 1 ? blend(bc, parentBg) : bc; const r = ratio(fg, parentBg);
    if (r + 0.001 < 3) add('bordure', { text: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40), el: el.tagName.toLowerCase() + '.' + String(el.className).split(' ').filter(Boolean).slice(0, 2).join('.'), fg: hex(fg), bg: hex(parentBg), ratio: Math.round(r * 100) / 100, need: 3 });
  }
  for (const el of document.querySelectorAll('input:not([type=checkbox]):not([type=file]):not([type=hidden]), select, textarea')) {
    if (!vis(el)) continue; const fg0 = parse(getComputedStyle(el).color); if (!fg0 || fg0.a === 0) continue;
    const { bg, grad, op } = bgOf(el); if (grad) continue; const fg = blend({ ...fg0, a: fg0.a * op }, bg); const r = ratio(fg, bg);
    if (r + 0.001 < 4.5) add('champ', { text: (el.value || el.getAttribute('aria-label') || '').slice(0, 40), el: el.tagName.toLowerCase() + '.' + String(el.className).split(' ').slice(0, 2).join('.'), fg: hex(fg), bg: hex(bg), ratio: Math.round(r * 100) / 100, need: 4.5 });
  }
  for (const el of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (!vis(el)) continue; const c = parse(getComputedStyle(el, '::placeholder').color); if (!c || c.a === 0) continue;
    const { bg, grad } = bgOf(el); if (grad) continue; const fg = blend(c, bg); const r = ratio(fg, bg);
    if (r + 0.001 < 4.5) add('placeholder', { text: el.getAttribute('placeholder').slice(0, 40), el: el.tagName.toLowerCase() + '.' + String(el.className), fg: hex(fg), bg: hex(bg), ratio: Math.round(r * 100) / 100, need: 4.5 });
  }
  return out;
};

/* Contrôles sur fonds dégradés, paires de la palette, états et composants isolés. */
const checks = () => {
  const parse = (s) => {
    const raw = String(s).trim();
    if (raw.startsWith('#')) { let h = raw.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 }; }
    const m = raw.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const out = [];
  const need = (label, fg, bg, min) => { const r = ratio(fg, bg); if (r + 0.001 < min) out.push({ label, ratio: Math.round(r * 100) / 100, need: min }); };
  const cs = getComputedStyle(document.documentElement); const v = (name) => parse(cs.getPropertyValue(name));
  const ink = v('--ink'), soft = v('--ink-soft'), paper = v('--paper'), white = v('--white'), line = v('--line'), cobalt = v('--cobalt');
  for (const [name, c] of [['--ink', ink], ['--ink-soft', soft], ['--cobalt', cobalt], ['--danger', v('--danger')], ['--live', v('--live')], ['--pink', v('--pink')], ['--sun', v('--sun')]]) {
    need(`${name} sur --paper`, c, paper, 4.5);
    need(`${name} sur --white`, c, white, 4.5);
  }
  need('--line sur --paper', line, paper, 3); need('--line sur --white', line, white, 3);
  // Pire cas de la capsule en verre sombre : dégradé posé sur un contenu blanc au défilement.
  const header = [parse('rgb(28, 24, 49)'), parse('rgb(56, 42, 129)')];
  const footer = [parse('rgb(11, 7, 32)'), parse('rgb(26, 16, 72)')];
  const gradChecks = [
    ['.wordmark', header, 4.5], ['.main-nav a:not([aria-current="true"])', header, 4.5], ['.connect-link', header, 4.5],
    ['.cart-open', header, 4.5], ['.search > .icon', header, 3], ['.catalog-lang', header, 4.5],
    ['.footer h2', footer, 4.5], ['.footer p', footer, 4.5], ['.footer-nav a', footer, 4.5], ['.footer-bottom p', footer, 4.5],
  ];
  for (const [sel, bgs, min] of gradChecks) {
    const el = document.querySelector(sel); if (!el) continue;
    const fg = parse(getComputedStyle(el).color); for (const bg of bgs) need(`${sel} sur dégradé`, fg, bg, min);
  }
  // Composants isolés (mêmes règles CSS que sur les pages).
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:-9999px;display:flex;flex-direction:column;';
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  box.append(
    el('span', 'warn', 'Alerte'), el('span', 'selection', 'Sélection'), el('span', 'pill on', 'Connecté'), el('span', 'maker-mine', 'Dans ton jeu'),
    ...Array.from({ length: 6 }, (_, i) => el('span', `t${i}`, `t${i}`)),
  );
  const nav = el('div', 'nav-menu'); const navLink = el('a', '', 'Créer'); navLink.setAttribute('aria-current', 'true'); navLink.href = '#'; nav.append(navLink);
  const toast = el('span', 'toast show', 'Message'); toast.append(el('button', '', 'Annuler'));
  const skeleton = el('span', 'sk'); skeleton.style.cssText = 'display:block;width:20px;height:8px;';
  const disabled = el('button', 'btn', 'Désactivé'); disabled.type = 'button'; disabled.disabled = true;
  const primary = el('button', 'btn primary', 'Principal'); primary.type = 'button';
  const shelf = el('ul', 'shelf-files'); const row = el('li', 'off'); const link = el('a'); link.href = '#';
  const file = el('span'); file.append(el('strong', '', 'Fichier'), el('small', '', 'Créateur')); link.append(file); row.append(link); shelf.append(row);
  box.append(nav, toast, skeleton, disabled, primary, shelf);

  document.body.append(box);
  const pairs = [['.warn', '.warn'], ['.selection', '.selection'], ['.pill.on', '.pill.on'], ['.maker-mine', '.maker-mine'], ['.nav-menu a[aria-current]', '.nav-menu a[aria-current]'], ['.toast', '.toast'], ['.toast button', '.toast'], ['.btn.primary', '.btn.primary']];
  for (const [fgSel, bgSel] of pairs) {
    const a = box.querySelector(fgSel), b = box.querySelector(bgSel);
    const fg = parse(getComputedStyle(a).color), bg = parse(getComputedStyle(b).backgroundColor);
    need(`${fgSel}`, fg, bg, 4.5);
  }
  box.querySelectorAll('.t0,.t1,.t2,.t3,.t4,.t5').forEach((el) => need(el.className, parse(getComputedStyle(el).color), parse(getComputedStyle(el).backgroundColor), 4.5));
  const sk = box.querySelector('.sk'); const skColors = [...getComputedStyle(sk).backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map((m) => parse(m[0]));
  for (const c of skColors) need('squelette sur --paper', c, paper, 3);
  const dis = box.querySelector('.btn:disabled'); const disColor = parse(getComputedStyle(dis).color); const disOpacity = parseFloat(getComputedStyle(dis).opacity);
  need('bouton désactivé', blend({ ...disColor, a: disOpacity }, paper), paper, 4.5);
  const off = box.querySelector('.shelf-files li.off a'); const offOpacity = parseFloat(getComputedStyle(off).opacity); const offSmall = box.querySelector('.shelf-files small');
  const offColor = parse(getComputedStyle(offSmall).color); const offBg = parse(getComputedStyle(box.querySelector('.shelf-files li')).backgroundColor);
  need('ligne désactivée (petit texte)', blend({ ...offColor, a: offColor.a * offOpacity }, offBg), offBg, 4.5);
  box.remove();
  return out;
};

const gradientElements = ({ selectors, bgs }) => {
  const parse = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const out = []; const candidates = bgs.map(parse);
  for (const sel of selectors) for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); const st = getComputedStyle(el);
    if (!r.width || !r.height || st.visibility === 'hidden' || st.display === 'none' || parseFloat(st.opacity) === 0) continue;
    const own = parse(st.backgroundColor); const inner = own && own.a >= 1 ? [own] : own && own.a > 0 ? candidates.map((b) => blend(own, b)) : candidates;
    const fg0 = parse(st.color); if (fg0 && fg0.a > 0) { const fg = fg0.a < 1 ? blend(fg0, inner[0]) : fg0; const min = Math.min(...inner.map((b) => ratio(fg, b))); if (min < 4.5) out.push({ label: sel, kind: 'texte', ratio: Math.round(min * 100) / 100, need: 4.5 }); }
    const svg = el.querySelector('svg'); if (svg) { const ic = parse(getComputedStyle(svg).color); if (ic) { const min = Math.min(...inner.map((b) => ratio(ic, b))); if (min < 3) out.push({ label: sel + ' svg', kind: 'icône', ratio: Math.round(min * 100) / 100, need: 3 }); } }
    const bc = parse(st.borderTopColor); const bw = parseFloat(st.borderTopWidth) || 0;
    if (bw > 0 && bc && bc.a > 0) { const min = Math.min(...candidates.map((b) => ratio(bc, b))); if (min < 3) out.push({ label: sel, kind: 'bordure', ratio: Math.round(min * 100) / 100, need: 3 }); }
  }
  return out;
};

const hoverCheck = ({ sel, bgs }) => {
  const el = document.querySelector(sel); if (!el) return null;
  const parse = (s) => {
    const raw = String(s).trim();
    if (raw.startsWith('#')) { let h = raw.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 }; }
    const m = raw.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    const c = raw.match(/color\(srgb ([^)]+)\)/); if (c) { const p = c[1].split(/[ \/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    return null;
  };
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgOf = (start) => { let bg = parse(getComputedStyle(document.documentElement).backgroundColor); const layers = []; for (let n = start; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) layers.push(c); } layers.reverse(); for (const c of layers) bg = blend(c, bg); return bg; };
  const s = getComputedStyle(el); const own = parse(s.backgroundColor);
  const outer = bgs ? bgs.map(parse) : [bgOf(el.parentElement)];
  const bg = bgs ? bgs.map((b) => { const base = parse(b); return own && own.a > 0 ? blend(own, base) : base; }) : [bgOf(el)];
  const fg0 = parse(s.color); const fg = fg0 && fg0.a < 1 ? blend(fg0, bg[0]) : fg0;
  const r = Math.min(...bg.map((b) => ratio(fg, b)));
  const icon = el.querySelector('svg'); const ir = icon ? Math.min(...bg.map((b) => ratio(parse(getComputedStyle(icon).color), b))) : null;
  const bc = parse(s.borderTopColor); const bw = parseFloat(s.borderTopWidth) || 0; const br = bw > 0 && bc && bc.a > 0 ? Math.min(...outer.map((b) => ratio(bc, b))) : null;
  return { ratio: Math.round(r * 100) / 100, icon: ir ? Math.round(ir * 100) / 100 : null, border: br ? Math.round(br * 100) / 100 : null, fg: s.color, bg: s.backgroundColor };
};

const focusInfo = () => {
  const el = document.activeElement; if (!el || el === document.body) return null;
  const s = getComputedStyle(el); const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
  const parse = (v) => { const m = String(v).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const oc = parse(s.outlineColor); const ow = parseFloat(s.outlineWidth) || 0; if (!oc || ow <= 0 || s.outlineStyle === 'none') return { label: el.tagName + '.' + el.className, ratio: 0, width: ow };
  let bgs;
  if (el.closest('.masthead')) bgs = ['rgb(13, 9, 36)', 'rgb(42, 26, 120)'];
  else if (el.closest('.footer')) bgs = ['rgb(11, 7, 32)', 'rgb(26, 16, 72)'];
  else { let bg = parse(getComputedStyle(document.documentElement).backgroundColor); for (let n = el.parentElement; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) bg = blend(c, bg); } bgs = [bg]; }
  return { label: el.tagName.toLowerCase() + '.' + String(el.className).split(' ').slice(0, 2).join('.'), width: ow, ratio: Math.round(Math.min(...bgs.map((b) => ratio(oc, typeof b === 'string' ? parse(b) : b))) * 100) / 100 };
};

const contextFor = async (viewport, mobile = false, theme = 'dark', accent = 'violet') => {
  const ctx = await browser.newContext({ viewport, locale: 'fr-FR', reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile, bypassCSP: true }); // la sonde injecte du HTML ; la CSP est vérifiée par smoke.mjs
  await ctx.addInitScript(({ theme, accent }) => { try { localStorage.setItem('oobega.theme', theme); localStorage.setItem('oobega.accent', accent); } catch { /* navigation privée */ } }, { theme, accent });
  await ctx.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.abort()));
  return ctx;
};

async function scan(page, label) {
  const rows = await page.evaluate(audit);
  for (const f of rows) fail(label, `${f.kind} ${f.ratio}:1 (min ${f.need}) ${f.el} ${f.fg} sur ${f.bg} « ${f.text} »`);
}
async function go(page, hash) {
  await page.goto(`${origin}/${hash}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('.boot-sk'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
}
async function hover(page, label, sel, bgs) {
  const loc = page.locator(sel).first();
  if (!(await loc.count()) || !(await loc.isVisible())) return;
  await loc.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' })).catch(() => {});
  await page.waitForTimeout(80);
  await loc.hover(); await page.waitForTimeout(300);
  const m = await page.evaluate(hoverCheck, { sel, bgs });
  if (!m) return;
  if (m.ratio < 4.5) fail(label, `survol texte ${m.ratio}:1 « ${sel} »`);
  if (m.icon !== null && m.icon < 3) fail(label, `survol icône ${m.icon}:1 « ${sel} »`);
  if (m.border !== null && m.border < 3) fail(label, `survol bordure ${m.border}:1 « ${sel} »`);
}

// Bureau : pages et états.
const ctx = await contextFor({ width: 1440, height: 900 });
const page = await ctx.newPage();
for (const [name, hash] of [['Découvrir', '#/decouvrir'], ['Boutique', '#/boutique'], ['Créateurs', '#/createurs'], ['Mon coffre', '#/vault'], ['Mes Mods', '#/mods'], ['Connexions', '#/connexions'], ['Cabine', '#/cabine'], ['Confidentialité', 'confidentialite.html'], ['Signalement', 'signaler.html'], ['Catalogue', 'catalogue/index.html'], ['Catalogue créateur', 'catalogue/148dazed-7369f7.html'], ['Catalogue EN', 'catalogue/en/148dazed-7369f7.html'], ['Catalogue Serenity-cc', 'catalogue/serenity-cc-20e66e.html'], ['Catalogue EN Serenity-cc', 'catalogue/en/serenity-cc-20e66e.html'], ['Fiche créateur Serenity-cc', '#/createurs?name=Serenity-cc']]) {
  await go(page, hash); await scan(page, name);
}
// Mes Mods : la comparaison remplie (compteurs, listes, kits) en thème sombre.
await go(page, '#/mods');
await page.waitForSelector('.mods-inventory');
await page.fill('#modsInventoryNames', 'fichier_inconnu.package\nDossier\\fichier_inconnu.package');
await page.getByRole('button', { name: 'Comparer la liste' }).click();
await page.waitForSelector('.mods-inventory-status');
await page.evaluate(() => { for (const d of document.querySelectorAll('.mods-inventory details')) d.open = true; });
await page.waitForTimeout(200);
await scan(page, 'Mes Mods (import)');
for (const f of await page.evaluate(checks)) fail('Palette et composants', `${f.label} ${f.ratio}:1 (min ${f.need})`);

const header = ['rgb(28, 24, 49)', 'rgb(56, 42, 129)']; const footer = ['rgb(11, 7, 32)', 'rgb(26, 16, 72)'];
await go(page, '#/decouvrir');
for (const sel of ['.connect-link', '.main-nav a:not([aria-current="true"])', '.cart-open']) await hover(page, 'Découvrir (survol)', sel, header);
// Menus de la capsule (Boutique au survol, Réglages au clic) : fond dégradé, pire cas sur contenu clair.
const menuBg = ['rgb(17, 14, 35)', 'rgb(47, 33, 112)'];
const menuFail = (label, rows) => { for (const r of rows) fail(label, `${r.kind} ${r.ratio}:1 (min ${r.need}) « ${r.label} »`); };
await page.locator('.nav-item.has-menu').hover(); await page.waitForTimeout(350);
menuFail('Menu Rayons', await page.evaluate(gradientElements, { selectors: ['.nav-menu a'], bgs: menuBg }));
await hover(page, 'Menu Rayons (survol)', '.nav-menu a:not([aria-current="true"])', menuBg);
await page.mouse.move(5, 5); await page.waitForTimeout(250);
await page.locator('.nav-item.settings .connect-link').click(); await page.waitForTimeout(350);
menuFail('Menu Réglages', await page.evaluate(gradientElements, { selectors: ['.settings-menu .setting-row', '.settings-menu select', '.settings-menu .theme-toggle'], bgs: menuBg }));
await hover(page, 'Menu Réglages (survol)', '.settings-menu select', menuBg);
await hover(page, 'Menu Réglages (survol)', '.settings-menu .theme-toggle', menuBg);
await page.keyboard.press('Escape'); await page.mouse.move(700, 500); await page.waitForTimeout(250);
for (const sel of ['.main-nav a[aria-current="true"]', '.btn.go', '.quickstart > a', '.rayon', '.casting-card', '.discover-quick .chip', '.chip', '.fav', '.cart-btn']) await hover(page, 'Découvrir (survol)', sel);
await hover(page, 'Découvrir (survol)', '.footer-nav a', footer);
await go(page, '#/boutique');
for (const sel of ['.main-nav a[aria-current="true"]', '.chip', '.card-link', '.fav', '.cart-btn']) await hover(page, 'Boutique (survol)', sel);
await go(page, '#/boutique?category=CAS');
await page.locator('.nav-item.has-menu').hover(); await page.waitForTimeout(350);
menuFail('Menu Rayons (actif)', await page.evaluate(gradientElements, { selectors: ['.nav-menu a[aria-current="true"]'], bgs: menuBg }));
await page.mouse.move(700, 500); await page.waitForTimeout(200);
await go(page, '#/boutique?preview=1'); await scan(page, 'Boutique filtrée sombre');
await go(page, '#/boutique?q=robe'); await page.fill('#globalSearch', 'robe'); await page.waitForTimeout(600); await scan(page, 'Boutique (recherche)');
await page.locator('#results .card-link').first().click(); await page.waitForSelector('#detailDialog[open]'); await page.waitForTimeout(400); await scan(page, 'Fiche');
const collection = page.locator('#detailDialog [data-action="new-collection"]').first();
if (await collection.count()) { await collection.click(); await page.waitForSelector('#collectionDialog[open]'); await page.waitForTimeout(300); await scan(page, 'Nouvelle collection'); await page.keyboard.press('Escape'); }
for (const sel of ['#detailDialog .btn', '#detailDialog .close']) await hover(page, 'Fiche (survol)', sel);
const cartBtn = page.locator('#detailDialog [data-action="cart"]').first();
if (await cartBtn.count()) { await cartBtn.click(); await page.waitForTimeout(300); await scan(page, 'Message (toast)'); await hover(page, 'Fiche (survol)', '#detailDialog .btn[aria-pressed="true"]'); }
await page.keyboard.press('Escape'); await page.waitForTimeout(200);
await page.locator('.cart-open').click(); await page.waitForSelector('#cartDialog[open]'); await page.waitForTimeout(300); await scan(page, 'Panier');
for (const sel of ['#cartDialog .btn.danger', '#cartDialog .btn']) await hover(page, 'Panier (survol)', sel);
await page.keyboard.press('Escape');
await go(page, '#/vault');
const addLink = page.locator('[data-action="add-link"]:visible').first();
if (await addLink.count()) { await addLink.click(); await page.waitForSelector('#linkDialog[open]'); await page.waitForTimeout(300); await scan(page, 'Ajouter un lien'); await page.keyboard.press('Escape'); }
await go(page, '#/connexions');
await hover(page, 'Connexions (survol)', '.connect-link[aria-current="true"]', header);
for (const sel of ['#connectionsBody .btn.primary', '#connectionsBody .btn.danger', '#connectionsBody .btn']) await hover(page, 'Connexions (survol)', sel);
// Focus clavier : contour visible et contrasté.
for (const hash of ['#/boutique', '#/connexions']) {
  await go(page, hash); await page.mouse.click(5, 5);
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(focusInfo);
    if (info && (info.width <= 0 || info.ratio < 3)) fail(`Focus ${hash}`, `anneau ${info.ratio}:1 « ${info.label} »`);
  }
}
await ctx.close();

// Le parcours Découvrir et ses filtres sont audités aussi en thème clair.
const lctx = await contextFor({ width: 390, height: 844 }, true, 'light');
const light = await lctx.newPage();
await go(light, '#/decouvrir'); await scan(light, 'Découvrir clair');
await go(light, '#/boutique');
if (!await light.locator('.shop-filters details').evaluate((node) => node.open)) await light.locator('.shop-filters summary').click();
await scan(light, 'Boutique claire');
await go(light, '#/boutique?preview=1');
if (!await light.locator('.shop-filters details').evaluate((node) => node.open)) await light.locator('.shop-filters summary').click();
await scan(light, 'Boutique filtrée claire');
await lctx.close();

// Mobile : pages principales.
const mctx = await contextFor({ width: 390, height: 844 }, true);
const mobile = await mctx.newPage();
for (const [name, hash] of [['Découvrir mobile', '#/decouvrir'], ['Boutique mobile', '#/boutique'], ['Connexions mobile', '#/connexions'], ['Cabine mobile', '#/cabine'], ['Catalogue mobile', 'catalogue/index.html'], ['Catalogue créateur mobile', 'catalogue/148dazed-7369f7.html'], ['Catalogue Serenity-cc mobile', 'catalogue/serenity-cc-20e66e.html']]) {
  await go(mobile, hash); await scan(mobile, name);
}
await mctx.close();

/* Couleur d'accent : les 3 combos en clair et en sombre. */
for (const theme of ['light', 'dark']) {
  for (const accent of ['violet', 'blue', 'raspberry']) {
    const actx = await contextFor({ width: 1440, height: 900 }, false, theme, accent);
    const apage = await actx.newPage();
    await go(apage, '#/connexions');
    // En clair, seuls les éléments réellement affichés ou imposés par WCAG comptent : les jetons isolés,
    // le squelette (décor), le désactivé (exempté) et le dégradé sombre du header ne s'appliquent pas.
    const optional = /^--|squelette|désactivé|sur dégradé/;
    for (const f of await apage.evaluate(checks)) if (theme === 'dark' || !optional.test(f.label)) fail(`Accent ${accent} ${theme}`, `${f.label} ${f.ratio}:1 (min ${f.need})`);
    for (const f of await apage.evaluate(audit)) {
      if (theme === 'light' && f.kind === 'bordure' && f.el.startsWith('span.')) continue; // pastille d'état : pas un contrôle
      fail(`Accent ${accent} ${theme} — Connexions`, `${f.kind} ${f.ratio}:1 (min ${f.need}) ${f.el} ${f.fg} sur ${f.bg} « ${f.text} »`);
    }
    await actx.close();
  }
}

await browser.close(); server.close();
if (failures.length) {
  console.error(`${failures.length} défaut(s) de contraste :`);
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log('OK : contraste clair et sombre conforme (texte 4.5:1, grands textes, icônes, bordures et focus 3:1).');
