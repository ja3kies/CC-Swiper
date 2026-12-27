// Lecture DBPF (format .package) : index, ressources et vignettes. Lecture seule.
export const TYPE = { CASP: 0x034AEECB, COBJ: 0x319E4F1D, CAS_THUMB: 0x3C1AF1F2, BUY_THUMB: 0x3C2A8647 };
export const CAS_THUMB_TYPES = new Set([TYPE.CAS_THUMB, 0x5B282D45, 0x9C925813]);
export const THUMB_TYPES = new Set([...CAS_THUMB_TYPES, TYPE.BUY_THUMB, 0x8E71065D, 0xCD9DE247]);

export const hex32 = (n) => (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
export const instanceHex = (hi, lo) => hex32(hi) + hex32(lo);

export async function readIndex(file) {
  const headerBuf = await file.slice(0, 96).arrayBuffer();
  if (headerBuf.byteLength < 96) throw new Error('En-tête DBPF incomplet');
  if (String.fromCharCode(...new Uint8Array(headerBuf, 0, 4)) !== 'DBPF') throw new Error('Ce fichier n’est pas un package DBPF');
  const h = new DataView(headerBuf);
  const count = h.getUint32(0x24, true);
  const indexSize = h.getUint32(0x2c, true);
  let indexOffset = h.getUint32(0x28, true);
  if (!indexOffset) indexOffset = Number(h.getBigUint64(0x40, true));
  if (!count) return [];
  if (!indexSize || indexOffset < 96 || indexOffset + indexSize > file.size) throw new Error('Index DBPF incohérent');
  const v = new DataView(await file.slice(indexOffset, indexOffset + indexSize).arrayBuffer());
  let p = 0;
  const u32 = () => {
    if (p + 4 > v.byteLength) throw new Error('Index DBPF tronqué');
    const n = v.getUint32(p, true); p += 4; return n;
  };
  const flags = u32();
  const fields = [[1, 'type'], [2, 'group'], [4, 'hi']];
  const constants = {};
  for (const [bit, name] of fields) if (flags & bit) constants[name] = u32();
  const entries = [];
  for (let i = 0; i < count; i++) {
    const e = {};
    for (const [bit, name] of fields) e[name] = flags & bit ? constants[name] : u32();
    e.lo = u32();
    e.offset = u32();
    const size = u32();
    e.compressedSize = size & 0x7fffffff;
    e.uncompressedSize = u32();
    e.compression = size >>> 31 ? u32() & 0xffff : 0;
    entries.push(e);
  }
  return entries;
}

/* Décompresse sans jamais dépasser la taille annoncée : une « bombe » s’arrête tout de suite. */
export async function inflate(blob, format, max) {
  const chunks = [];
  let size = 0;
  for await (const chunk of blob.stream().pipeThrough(new DecompressionStream(format))) {
    if ((size += chunk.length) > max) throw new Error('Données compressées plus grosses qu’annoncé');
    chunks.push(chunk);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

export async function readResource(file, e) {
  const raw = await file.slice(e.offset, e.offset + e.compressedSize).arrayBuffer();
  if (e.compression === 0) return new Uint8Array(raw);
  if (e.compression !== 0x5A42) throw new Error(`Compression non prise en charge : 0x${e.compression.toString(16)}`);
  return inflate(new Blob([raw]), 'deflate', Math.min(e.uncompressedSize, 64 * 1024 * 1024));
}

export function imageMime(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  return '';
}

/* Vignettes du jeu : JFIF avec un segment APP0 « ALFA » (octet 24) qui contient
   un masque PNG, longueur big-endian à l’octet 28. Renvoie le masque ou null. */
export function alfaMask(b) {
  if (b.length < 40 || String.fromCharCode(b[24], b[25], b[26], b[27]) !== 'ALFA') return null;
  const length = new DataView(b.buffer, b.byteOffset).getUint32(28, false);
  const png = b.subarray(32, 32 + length);
  return png.length === length && imageMime(png) === 'image/png' ? png : null;
}

export function thumbIdsFor(record, thumbsByInstance) {
  const ids = [];
  for (const i of record.casInstances || []) for (const t of thumbsByInstance.get(i) || []) if (CAS_THUMB_TYPES.has(t.type)) ids.push(t.id);
  for (const i of record.buyInstances || []) for (const t of thumbsByInstance.get(i) || []) if (t.type === TYPE.BUY_THUMB) ids.push(t.id);
  return [...new Set(ids)].slice(0, 10);
}

export async function analyzePackage(file) {
  const cas = new Set(), buy = new Set();
  for (const e of await readIndex(file)) {
    if (e.type === TYPE.CASP) cas.add(instanceHex(e.hi, e.lo));
    if (e.type === TYPE.COBJ) buy.add(instanceHex(e.hi, e.lo));
  }
  return { casInstances: [...cas], buyInstances: [...buy] };
}
