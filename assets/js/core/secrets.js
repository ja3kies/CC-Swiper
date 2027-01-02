// Jetons : toujours chiffrés (AES-GCM 256, clé tirée du mot de passe par PBKDF2 SHA-256, 600 000 tours).
// Le mot de passe ne reste qu’en mémoire : à ressaisir après rechargement.
import * as db from './db.js';
export const NAMES = ['raindropToken', 'curseforgeKey'];
const bytes = (s) => new TextEncoder().encode(s);
let password = '';
let prompter = null;

async function keyFrom(secret, salt) {
  const base = await crypto.subtle.importKey('raw', bytes(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(text, secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return { salt, iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(secret, salt), bytes(text)) };
}
export async function open(box, secret) {
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, await keyFrom(secret, box.salt), box.data));
}
const readValues = () => Promise.all(NAMES.map((n) => db.pref(n, '')));
const isBox = (v) => !!v && typeof v === 'object';
const isPlain = (v) => typeof v === 'string' && v !== '';

/* L’interface pose ici sa boîte de dialogue ; le module reste sans DOM pour les tests. */
export function setPasswordPrompt(fn) { prompter = fn; }

export async function status() {
  const values = await readValues();
  const plain = NAMES.filter((n, i) => isPlain(values[i]));
  const sealed = values.some(isBox);
  return {
    sealed,
    plain,
    locked: !password && (sealed || plain.length > 0),
    unlocked: !!password,
    has: Object.fromEntries(NAMES.map((n, i) => [n, !!values[i] || isPlain(values[i])])),
  };
}

async function verifySealed(secret, values) {
  for (const box of values.filter(isBox)) {
    try { await open(box, secret); } catch { throw new Error('Mot de passe incorrect.'); }
  }
}
/* Remplace chaque jeton en clair par sa version chiffrée dans une seule transaction. */
async function encryptPlaintext(secret, values) {
  const entries = [];
  for (const [i, name] of NAMES.entries()) {
    if (isPlain(values[i])) entries.push([name, await seal(values[i], secret)]);
  }
  if (entries.length) await db.setPrefs(entries);
}

async function ask(mode) {
  if (!prompter) {
    throw new Error(mode === 'unlock' ? 'Déverrouille d’abord tes jetons.' : 'Choisis d’abord un mot de passe pour chiffrer tes jetons.');
  }
  const secret = await prompter(mode);
  if (typeof secret !== 'string') throw new Error('Mot de passe requis.');
  return secret;
}

/* Mot de passe en mémoire, ou demande à l’utilisateur (création, migration, déverrouillage). */
export async function ensureUnlocked() {
  if (password) {
    const values = await readValues();
    if (values.some(isPlain)) await encryptPlaintext(password, values);
    return password;
  }
  const st = await status();
  const mode = st.sealed ? 'unlock' : st.plain.length ? 'migrate' : 'create';
  const secret = await ask(mode);
  if (mode === 'unlock') await unlock(secret); else await protect(secret);
  return password;
}

/* Choisit le mot de passe initial (ou chiffre les jetons en clair trouvés au chargement). */
export async function protect(secret) {
  if (String(secret || '').length < 8) throw new Error('8 caractères au minimum.');
  const values = await readValues();
  await verifySealed(secret, values);
  await encryptPlaintext(secret, values);
  password = secret;
}

export async function unlock(secret) {
  if (String(secret || '').length < 8) throw new Error('Mot de passe incorrect.');
  const values = await readValues();
  if (!values.some(isBox) && !values.some(isPlain)) throw new Error('Aucun jeton à déverrouiller.');
  await verifySealed(secret, values);
  await encryptPlaintext(secret, values);
  password = secret;
}

export async function get(name) {
  if (!NAMES.includes(name)) throw new Error('Jeton inconnu.');
  let value = await db.pref(name, '');
  if (!value) return '';
  if (isPlain(value)) {
    // Jeton en clair (ancienne version) : jamais renvoyé tel quel. On demande le mot de passe,
    // on chiffre, l’ancienne valeur est écrasée, puis on relit le coffre chiffré.
    await ensureUnlocked();
    value = await db.pref(name, '');
    if (!value) return '';
  }
  if (!isBox(value)) return '';
  if (!password) await ensureUnlocked();
  try { return await open(value, password); } catch { throw new Error('Mot de passe incorrect.'); }
}

export async function set(name, value) {
  if (!NAMES.includes(name)) throw new Error('Jeton inconnu.');
  if (!password) throw new Error('Choisis d’abord un mot de passe pour chiffrer tes jetons.');
  const values = await readValues();
  if (values.some(isPlain)) await encryptPlaintext(password, values);
  await db.setPref(name, await seal(value, password));
}

export const lock = () => { password = ''; };
export const isUnlocked = () => !!password;
