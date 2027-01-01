import { norm, collator } from './library.js';

const VARIANT_WORDS = new Set(['recolour', 'recolor', 'retexture', 'override', 'default', 'replacement', 'version', 'v1', 'v2', 'v3', 'v4', 'v5']);
const GENERIC_PREFIXES = new Set(['accessoire', 'accessoires', 'cheveu', 'cheveux', 'coiffure', 'eyelash', 'eyelashes', 'hair', 'makeup', 'maquillage', 'mod', 'mods', 'pose', 'poses', 'preset', 'presets', 'robe', 'sim', 'sims', 'skin', 'skins', 'year', 'collection', 'pack', 'set']);

function titlePrefix(title) {
  const clean = String(title || '').replace(/^\s*(?:\[[^\]]+\]|【[^】]+】)\s*/, '').replace(/^création\s+[^—–-]+\s*[—–-]\s*/i, '');
  const words = norm(clean).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  while (words.length && (VARIANT_WORDS.has(words.at(-1)) || /^v\d+$/i.test(words.at(-1)) || /^\d+$/.test(words.at(-1)))) words.pop();
  const meaningful = words.filter((word) => word.length >= 3);
  return meaningful.length >= 2 && !GENERIC_PREFIXES.has(meaningful[0]) && !/^\d/.test(meaningful[0])
    ? meaningful.slice(0, 2).join(' ') : '';
}

function commonTitle(items) {
  const names = items.map((item) => String(item.title || '').replace(/^\s*(?:\[[^\]]+\]|【[^】]+】)\s*/, '').replace(/^création\s+[^—–-]+\s*[—–-]\s*/i, ''));
  const tokenRows = names.map((name) => name.trim().split(/\s+/));
  let count = 0;
  while (tokenRows.every((row) => row[count]) && new Set(tokenRows.map((row) => norm(row[count]))).size === 1) count++;
  return count >= 2 ? tokenRows[0].slice(0, count).join(' ') : names[0];
}

export function groupCreatorKits(items) {
  const groups = new Map();
  const assigned = new Set();
  const add = (id, title, rows, officialUrl = '') => {
    const sorted = [...rows].sort((a, b) => collator.compare(a.title || '', b.title || ''));
    groups.set(id, { id, title, items: sorted, officialUrl });
    for (const item of rows) assigned.add(item.id);
  };
  const byPage = new Map();
  for (const item of items) {
    const page = item.pageUrl || item.pages?.[0] || '';
    if (!page) continue;
    const rows = byPage.get(page) || [];
    rows.push(item);
    byPage.set(page, rows);
  }
  for (const [url, rows] of byPage) {
    if (rows.length < 2) continue;
    add(`page:${url}`, commonTitle(rows), rows, url);
  }
  const byTitle = new Map();
  for (const item of items) {
    if (assigned.has(item.id)) continue;
    const prefix = titlePrefix(item.title);
    if (!prefix) continue;
    const rows = byTitle.get(prefix) || [];
    rows.push(item);
    byTitle.set(prefix, rows);
  }
  for (const [prefix, rows] of byTitle) {
    if (rows.length < 2) continue;
    add(`title:${prefix}`, commonTitle(rows), rows);
  }
  for (const item of items) if (!assigned.has(item.id)) add(`item:${item.id}`, item.title || 'Sans titre', [item]);
  return [...groups.values()].sort((a, b) => collator.compare(a.title, b.title) || a.id.localeCompare(b.id));
}
