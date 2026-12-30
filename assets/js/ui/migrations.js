// Migrations de l’état : réparations après chargement.
import * as db from '../core/db.js';

export async function runMigrations(state, store, dbMod) {
  const database = dbMod || db;
  const broken = state.entries.filter((e) => e.userSource && e.origin === 'manual' && !e.pinUrl && e.url === e.sourceUrl);
  let fixed = 0;
  for (const e of broken) {
    const twins = [...state.items.values()].filter((i) => !i.entry && !i.pageUrl && i.title === e.title);
    if (twins.length !== 1) continue;
    state.pages.set(twins[0].id, [e.sourceUrl]);
    state.entries = state.entries.filter((x) => x !== e);
    await database.del('entries', e.id);
    fixed++;
  }
  if (!fixed) return false;
  await store.save('pages', [...state.pages]);
  return true;
}

// repairLinks kept for backward compat (delegates to runMigrations)
export async function repairLinks(state, store, dbMod) {
  return runMigrations(state, store, dbMod);
}