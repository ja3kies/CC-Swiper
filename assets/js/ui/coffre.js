// Ajouter, télécharger et retirer les fichiers du coffre.
import { toast, askConfirm } from './dom.js';
import { state, changed } from './state.js';
import { refusal } from '../core/coffre.js';
import { allowed } from './mods.js';
import * as db from '../core/db.js';

function save(blob, name) {
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function add(itemId, file) {
  const problem = refusal(file);
  if (problem) return toast(problem);
  await navigator.storage?.persist?.();
  try { await db.put('blobs', { id: `${itemId}/${file.name}`, itemId, name: file.name, size: file.size, blob: file }); }
  catch { return toast('Pas assez de place dans ce navigateur.'); }
  await changed();
  toast('Gardé dans ton coffre.');
}

export async function download(id) {
  const row = state.blobs.find((b) => b.id === id);
  if (row) { save(row.blob, row.name); toast('Téléchargement lancé.'); }
}

/* Fichier d’un dossier suivi (Mods ou téléchargements). */
export async function downloadLocal(key) {
  const f = state.files.find((x) => x.key === key);
  const root = f && state.handles.get(f.root);
  try {
    if (!root || !(await allowed(root))) return toast('Reconnecte le dossier dans Mes Mods.');
    const parts = f.path.split('/');
    let dir = root;
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    save(await (await dir.getFileHandle(parts.at(-1))).getFile(), f.name);
    toast('Téléchargement lancé.');
  } catch { toast('Fichier introuvable : actualise Mes Mods.'); }
}

export async function removeStored(id) {
  const row = state.blobs.find((b) => b.id === id);
  const name = row?.name || 'ce fichier';
  const ok = await askConfirm({
    title: `Retirer le fichier « ${name} » du coffre ?`,
    body: 'Le fichier sera retiré du coffre. Sans autre copie, il sera perdu. Cette action est définitive.',
    ok: 'Retirer le fichier',
    cancel: 'Annuler',
    danger: true,
    run: async () => {
      await db.del('blobs', id);
      await changed();
    },
  });
  if (!ok) return;
  toast('Fichier retiré du coffre.');
}
