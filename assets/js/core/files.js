// Opérations sur les dossiers (File System Access). Règles : jamais d’écrasement,
// jamais de suppression définitive, déplacement = copie vérifiée puis retrait de l’original.
import { analyzePackage } from './dbpf.js';

export const INSTALL_DIR = 'Oobega';
export const REMOVED_DIR = '_Oobega retirés';
/* Caractères de contrôle et d’inversion de sens : ils maquillent un nom de fichier. */
export const spoofed = (name) => /[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(name);
const FILE_RE = /^(.*\.(package|ts4script))(\.(disabled|off))?$/i;

export function parseName(name) {
  const m = FILE_RE.exec(name);
  if (!m) return /\.zip$/i.test(name) ? { name, type: 'zip', disabled: false } : null;
  return { name: m[1], type: m[2].toLowerCase() === 'ts4script' ? 'script' : 'package', disabled: !!m[3] };
}

export async function sha256(blob) {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function* walk(dir, prefix = '') {
  for await (const handle of dir.values()) {
    const path = prefix + handle.name;
    if (handle.kind === 'directory') yield* walk(handle, path + '/');
    else yield { path, handle };
  }
}

export async function scan(dir, { root, previous = [], onProgress } = {}) {
  const before = new Map(previous.filter((f) => f.root === root).map((f) => [f.path, f]));
  const found = [];
  for await (const { path, handle } of walk(dir)) {
    const parsed = parseName(path.split('/').pop());
    if (parsed && (parsed.type !== 'zip' || root === 'downloads')) found.push({ path, handle, parsed });
  }
  const records = [];
  let done = 0;
  for (const { path, handle, parsed } of found) {
    let record = { key: `${root}:${path}`, root, path, name: parsed.name, type: parsed.type, disabled: parsed.disabled,
      removed: path.startsWith(REMOVED_DIR + '/'), size: 0, mtime: 0, casInstances: [], buyInstances: [], error: '' };
    try {
      const file = await handle.getFile();
      record.size = file.size;
      record.mtime = file.lastModified;
      const old = before.get(path);
      if (old && old.size === file.size && old.mtime === file.lastModified && !old.error) {
        Object.assign(record, { casInstances: old.casInstances, buyInstances: old.buyInstances, hash: old.hash });
      } else if (parsed.type === 'package') {
        Object.assign(record, await analyzePackage(file));
      }
    } catch (err) {
      record.error = err.message || 'Lecture impossible';
    }
    records.push(record);
    onProgress?.(++done, found.length);
  }
  return records;
}

export async function findDuplicates(dir, records) {
  const active = records.filter((r) => !r.removed);
  const bySize = groupBy(active, (r) => r.size);
  const exact = [];
  for (const group of bySize.values()) {
    if (group.length < 2) continue;
    for (const r of group) r.hash ||= await sha256(await (await fileHandle(dir, r.path)).getFile());
    for (const same of groupBy(group, (r) => r.hash).values()) if (same.length > 1) exact.push(same);
  }
  const sameName = [...groupBy(active, (r) => r.name.toLowerCase()).values()]
    .filter((g) => g.length > 1 && new Set(g.map((r) => r.hash || r.size)).size > 1);
  return { exact, sameName };
}

/* Le jeu lit les .package jusqu’à 5 sous-dossiers, les .ts4script jusqu’à 1 seul. */
export function tooDeep(record) {
  return record.root === 'mods' && !record.removed && !record.disabled
    && record.path.split('/').length - 1 > (record.type === 'script' ? 1 : 5);
}

function groupBy(list, fn) {
  const map = new Map();
  for (const x of list) { const k = fn(x); if (!map.has(k)) map.set(k, []); map.get(k).push(x); }
  return map;
}

async function parentOf(dir, path, create = false) {
  const parts = path.split('/');
  const name = parts.pop();
  if (!name || parts.concat(name).some((p) => p === '..' || p === '.' || p === '')) throw new Error(`Chemin refusé : ${path}`);
  let current = dir;
  for (const part of parts) current = await current.getDirectoryHandle(part, { create });
  return { parent: current, name };
}
async function fileHandle(dir, path) {
  const { parent, name } = await parentOf(dir, path);
  return parent.getFileHandle(name);
}
export async function exists(dir, path) {
  try { await fileHandle(dir, path); return true; }
  catch (err) { if (err.name === 'NotFoundError') return false; throw err; }
}

async function writeNew(dir, path, blob) {
  if (await exists(dir, path)) throw new Error(`Un fichier existe déjà : ${path}`);
  const { parent, name } = await parentOf(dir, path, true);
  const handle = await parent.getFileHandle(name, { create: true });
  try {
    const out = await handle.createWritable();
    await out.write(blob);
    await out.close();
    if (await sha256(await handle.getFile()) !== await sha256(blob)) throw new Error(`Copie incomplète : ${path}`);
  } catch (err) {
    await parent.removeEntry(name).catch(() => {});
    throw err;
  }
}

export async function move(dir, from, to) {
  const source = await (await fileHandle(dir, from)).getFile();
  await writeNew(dir, to, source);
  const { parent, name } = await parentOf(dir, from);
  try { await parent.removeEntry(name); }
  catch (err) {
    // L’original ne peut pas être retiré (jeu ouvert) : on annule la copie.
    const copy = await parentOf(dir, to);
    await copy.parent.removeEntry(copy.name).catch(() => {});
    throw new Error(`Impossible de déplacer ${from}. Ferme le jeu puis réessaie.`, { cause: err });
  }
}

export async function freePath(dir, path) {
  if (!(await exists(dir, path))) return path;
  const m = /^(.*?)(\.(?:package|ts4script)(?:\.(?:disabled|off))?)$/i.exec(path);
  for (let n = 2; n < 1000; n++) {
    const candidate = `${m[1]} (${n})${m[2]}`;
    if (!(await exists(dir, candidate))) return candidate;
  }
  throw new Error('Trop de fichiers du même nom');
}

export async function disable(dir, path) {
  const to = await freePath(dir, `${path}.disabled`);
  await move(dir, path, to);
  return { type: 'disable', from: path, to };
}
export async function enable(dir, path) {
  const target = path.replace(/\.(disabled|off)$/i, '');
  if (target === path) throw new Error('Ce fichier est déjà actif');
  if (await exists(dir, target)) throw new Error(`Une version active existe déjà : ${target}`);
  await move(dir, path, target);
  return { type: 'enable', from: path, to: target };
}
export async function remove(dir, path) {
  const base = `${REMOVED_DIR}/${path.replace(/\.(disabled|off)$/i, '')}.disabled`;
  const to = await freePath(dir, base);
  await move(dir, path, to);
  return { type: 'remove', from: path, to };
}
export async function install(dir, file) {
  const parsed = parseName(file.name);
  if (!parsed || parsed.type === 'zip' || parsed.disabled || /[\\/]/.test(file.name) || spoofed(file.name)) throw new Error(`Type de fichier non pris en charge : ${file.name}`);
  let path = `${INSTALL_DIR}/${file.name}`;
  if (await exists(dir, path)) {
    const current = await (await fileHandle(dir, path)).getFile();
    if (await sha256(current) === await sha256(file)) return null; // déjà installé à l’identique
    path = await freePath(dir, path);
  }
  await writeNew(dir, path, file);
  return { type: 'install', from: '', to: path };
}
export async function undo(dir, op) {
  if (op.type === 'install') return remove(dir, op.to);
  if (await exists(dir, op.from)) throw new Error(`Annulation impossible : ${op.from} existe déjà`);
  await move(dir, op.to, op.from);
  return { type: 'undo', from: op.to, to: op.from };
}
