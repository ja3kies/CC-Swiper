// Jetons : en clair par défaut, ou chiffrés (AES-GCM, clé tirée du mot de passe par PBKDF2).
// Le mot de passe ne reste qu’en mémoire : à ressaisir après rechargement.
import * as db from './db.js';
export const NAMES = ['raindropToken', 'curseforgeKey'];
const bytes = (s) => new TextEncoder().encode(s);
let password = '';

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
export async function status() {
  const values = await Promise.all(NAMES.map((n) => db.pref(n, '')));
  const sealed = values.some((v) => typeof v === 'object');
  return { sealed, locked: sealed && !password, has: Object.fromEntries(NAMES.map((n, i) => [n, !!values[i]])) };
}
export async function get(name) {
  const v = await db.pref(name, '');
  if (typeof v !== 'object') return v;
  return password ? open(v, password).catch(() => '') : '';
}
export async function set(name, value) {
  if ((await status()).locked) throw new Error('Déverrouille d’abord tes jetons.');
  await db.setPref(name, password ? await seal(value, password) : value);
}
export async function protect(secret) {
  if (secret.length < 8) throw new Error('8 caractères au minimum.');
  const plain = await Promise.all(NAMES.map(get));
  if (!plain.some(Boolean)) throw new Error('Enregistre d’abord un jeton ou une clé.');
  password = secret;
  for (const [i, name] of NAMES.entries()) if (plain[i]) await db.setPref(name, await seal(plain[i], secret));
}
export async function unlock(secret) {
  const box = (await Promise.all(NAMES.map((n) => db.pref(n, '')))).find((v) => typeof v === 'object');
  try { if (box) await open(box, secret); } catch { throw new Error('Mot de passe incorrect.'); }
  password = secret;
}
export const lock = () => { password = ''; };
