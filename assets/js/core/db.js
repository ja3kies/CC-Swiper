// IndexedDB « cc-vault-local ». Les v2 et v3 ajoutent des magasins sans toucher aux trois d’origine.
const NAME = 'cc-vault-local';
const STORES = {
  thumbs: { keyPath: 'id' }, matches: { keyPath: 'itemId' }, prefs: { keyPath: 'key' },
  entries: { keyPath: 'id' }, files: { keyPath: 'key' }, collections: { keyPath: 'id' },
  handles: { keyPath: 'key' }, blobs: { keyPath: 'id' }, journal: { keyPath: 'id', autoIncrement: true },
};
let db;

export function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 3);
    req.onupgradeneeded = () => {
      for (const [name, options] of Object.entries(STORES)) {
        if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, options);
      }
    };
    req.onblocked = () => reject(new Error('Ferme les autres onglets Oobega pour terminer la mise à jour.'));
    req.onsuccess = () => {
      db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}
function tx(name, mode, work) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(name, mode);
    const result = work(t.objectStore(name));
    t.oncomplete = () => resolve(result?.result);
    t.onerror = t.onabort = () => reject(t.error || new Error('Écriture locale annulée'));
  });
}
export const getAll = (name) => tx(name, 'readonly', (s) => s.getAll());
export const get = (name, key) => tx(name, 'readonly', (s) => s.get(key));
export const put = (name, value) => tx(name, 'readwrite', (s) => s.put(value));
export const del = (name, key) => tx(name, 'readwrite', (s) => s.delete(key));
export const putMany = (name, rows) => tx(name, 'readwrite', (s) => { for (const r of rows) s.put(r); });
/* Remplacement atomique : en cas d’échec, l’ancien contenu reste. */
export const replaceWhere = (name, predicate, rows) => tx(name, 'readwrite', (s) => {
  const req = s.getAll();
  req.onsuccess = () => {
    for (const old of req.result) if (predicate(old)) s.delete(old[s.keyPath]);
    for (const r of rows) s.put(r);
  };
});
export const pref = async (key, fallback) => (await get('prefs', key))?.value ?? fallback;
export const setPref = (key, value) => put('prefs', { key, value });
/* Plusieurs préférences dans une seule transaction : tout passe ou rien. */
export const setPrefs = (entries) => tx('prefs', 'readwrite', (s) => { for (const [key, value] of entries) s.put({ key, value }); });
/* Vide chaque magasin : plus sûr que supprimer la base, qui attend les autres onglets. */
export const wipe = () => Promise.all(Object.keys(STORES).map((name) => tx(name, 'readwrite', (s) => s.clear())));
