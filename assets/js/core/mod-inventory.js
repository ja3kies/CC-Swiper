const fold = (value) => String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const basename = (value) => {
  let name = String(value || '').trim().split(/[\\/]/).pop().trim();
  return name.replace(/^[•*]\s*/, '').replace(/^\d+\s*[.)]\s*/, '').trim();
};
const keyOf = (value) => fold(basename(value)).replace(/\.(?:package)(?:\.(?:disabled|off))?$/i, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const titleKey = (value) => fold(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function parseInventoryNames(input) {
  const values = typeof input === 'string' ? input.split(/\r?\n/) : [...(input || [])].map((file) => file?.name || '');
  return values.map(basename).filter((name) => /\.package(?:\.(?:disabled|off))?$/i.test(name));
}

export function normalizeInventoryName(value) {
  return keyOf(basename(value));
}

function titlePrefix(title) {
  const clean = String(title || '').replace(/^\s*(?:\[[^\]]+\]|【[^】]+】)\s*/, '').replace(/^création\s+[^—–-]+\s*[—–-]\s*/i, '');
  const words = titleKey(clean).split(' ').filter(Boolean);
  while (words.length && (/^v\d+$/i.test(words.at(-1)) || /^\d+$/.test(words.at(-1)) || ['recolor', 'recolour', 'retexture', 'override', 'version'].includes(words.at(-1)))) words.pop();
  const generic = new Set(['accessoire', 'accessoires', 'cheveu', 'cheveux', 'coiffure', 'hair', 'makeup', 'maquillage', 'mod', 'mods', 'pose', 'poses', 'preset', 'presets', 'robe', 'sim', 'sims', 'skin', 'skins', 'collection', 'pack', 'set']);
  const meaningful = words.filter((word) => word.length >= 3);
  return meaningful.length >= 2 && !generic.has(meaningful[0]) ? meaningful.slice(0, 2).join(' ') : '';
}

function kitTitle(items) {
  const words = (items[0]?.title || '').trim().split(/\s+/);
  let common = 0;
  while (words[common] && items.every((item) => fold(item.title).split(/\s+/)[common] === fold(words[common]))) common++;
  if (common >= 2) return words.slice(0, common).join(' ');
  const prefix = titlePrefix(items[0]?.title);
  return prefix || `Kit · ${items[0]?.creator || 'Pièces liées'}`;
}

export function groupInventoryKits(catalog = []) {
  const groups = new Map();
  const assigned = new Set();
  const byPage = new Map();
  for (const item of catalog) {
    const pages = (item.links || []).filter((link) => link.kind === 'cc-page' && link.url).map((link) => link.url);
    for (const url of new Set(pages)) {
      const rows = byPage.get(url) || [];
      rows.push(item); byPage.set(url, rows);
    }
  }
  for (const [url, items] of byPage) {
    if (items.length < 2) continue;
    groups.set(`page:${url}`, { id: `page:${url}`, title: kitTitle(items), officialUrl: url, items });
    for (const item of items) assigned.add(item.id);
  }
  const byTitle = new Map();
  for (const item of catalog) {
    if (assigned.has(item.id)) continue;
    const prefix = titlePrefix(item.title);
    if (!prefix) continue;
    const rows = byTitle.get(prefix) || [];
    rows.push(item); byTitle.set(prefix, rows);
  }
  for (const [prefix, items] of byTitle) {
    if (items.length < 2) continue;
    groups.set(`title:${prefix}`, { id: `title:${prefix}`, title: kitTitle(items), officialUrl: '', items });
  }
  return [...groups.values()].sort((a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base', numeric: true }));
}

export function compareInventory(catalog = [], names = []) {
  const filenameIndex = new Map();
  const titleIndex = new Map();
  for (const item of catalog) {
    if (item.filename) filenameIndex.set(keyOf(item.filename), item);
    if (item.title) titleIndex.set(titleKey(item.title), item);
  }
  const files = names.map((name, index) => {
    const key = keyOf(name);
    const title = titleKey(basename(name).replace(/\.package(?:\.(?:disabled|off))?$/i, ''));
    return { id: `${index}:${key}`, name: basename(name), item: filenameIndex.get(key) || titleIndex.get(title) || null };
  });
  const duplicateMap = new Map();
  for (const file of files) {
    const key = keyOf(file.name);
    const rows = duplicateMap.get(key) || [];
    rows.push(file); duplicateMap.set(key, rows);
  }
  const duplicates = [...duplicateMap.values()].filter((rows) => rows.length > 1);
  const ownedIds = new Set(files.map((file) => file.item?.id).filter(Boolean));
  const owned = catalog.filter((item) => ownedIds.has(item.id));
  const missing = catalog.filter((item) => !ownedIds.has(item.id));
  const kits = groupInventoryKits(catalog).map((kit) => ({
    ...kit,
    owned: kit.items.filter((item) => ownedIds.has(item.id)).length,
  }));
  return {
    files,
    recognized: files.filter((file) => file.item),
    unknown: files.filter((file) => !file.item),
    duplicates,
    owned,
    missing,
    kits,
  };
}
