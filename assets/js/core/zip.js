// Lecture ZIP minimale (stocké ou deflate) avec vérification CRC32. Les chemins de
// l’archive sont ignorés : seul le nom du fichier est gardé (pas de « zip slip »).
import { inflate } from './dbpf.js';

const MAX_ENTRY = 500 * 1024 * 1024;
const MAX_TOTAL = 1024 * 1024 * 1024;
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export async function unzipMods(file) {
  const tailStart = Math.max(0, file.size - 65557);
  const tail = new DataView(await file.slice(tailStart).arrayBuffer());
  let end = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('Archive ZIP illisible');
  const count = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const offset = tail.getUint32(end + 16, true);
  if (count === 0xffff || offset === 0xffffffff) throw new Error('Archive ZIP64 non prise en charge : extrais-la d’abord');
  const dir = new DataView(await file.slice(offset, offset + size).arrayBuffer());
  const files = [], skipped = [];
  let p = 0, total = 0;
  for (let i = 0; i < count; i++) {
    if (dir.getUint32(p, true) !== 0x02014b50) throw new Error('Archive ZIP corrompue');
    const flags = dir.getUint16(p + 8, true), method = dir.getUint16(p + 10, true), crc = dir.getUint32(p + 16, true);
    const csize = dir.getUint32(p + 20, true), usize = dir.getUint32(p + 24, true);
    const nameLen = dir.getUint16(p + 28, true), extra = dir.getUint16(p + 30, true), comment = dir.getUint16(p + 32, true);
    const local = dir.getUint32(p + 42, true);
    const full = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nameLen));
    p += 46 + nameLen + extra + comment;
    const name = full.split(/[\\/]/).pop();
    if (!/\.(package|ts4script)$/i.test(name) || full.startsWith('__MACOSX/')) { if (name) skipped.push(name); continue; }
    if (flags & 1) throw new Error('Archive protégée par mot de passe');
    if (method !== 0 && method !== 8) throw new Error(`Compression ZIP non prise en charge pour ${name}`);
    if (usize > MAX_ENTRY) throw new Error(`${name} dépasse 500 Mo`);
    if ((total += usize) > MAX_TOTAL) throw new Error('L’archive dépasse 1 Go une fois extraite');
    const head = new DataView(await file.slice(local, local + 30).arrayBuffer());
    const start = local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    let body = file.slice(start, start + csize);
    const bytes = method === 8 ? await inflate(body, 'deflate-raw', usize) : new Uint8Array(await body.arrayBuffer());
    if (bytes.length !== usize || crc32(bytes) !== crc) throw new Error(`Fichier endommagé dans l’archive : ${name}`);
    files.push(new File([bytes], name));
  }
  return { files, skipped };
}
