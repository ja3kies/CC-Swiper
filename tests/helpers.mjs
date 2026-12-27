// Faux dossier en mémoire, calqué sur FileSystemDirectoryHandle.
const missing = () => Object.assign(new Error('introuvable'), { name: 'NotFoundError' });
export class Dir {
  constructor(name = '') { this.name = name; this.kind = 'directory'; this.children = new Map(); this.lockRemove = new Set(); }
  async *values() { yield* this.children.values(); }
  async getDirectoryHandle(n, { create } = {}) {
    if (!this.children.has(n)) { if (!create) throw missing(); this.children.set(n, new Dir(n)); }
    return this.children.get(n);
  }
  async getFileHandle(n, { create } = {}) {
    if (!this.children.has(n)) { if (!create) throw missing(); this.children.set(n, new FileH(n, new Uint8Array())); }
    return this.children.get(n);
  }
  async removeEntry(n) { if (this.lockRemove.has(n)) throw new Error('verrouillé'); if (!this.children.delete(n)) throw missing(); }
  put(path, data) {
    const parts = path.split('/'); const name = parts.pop(); let d = this;
    for (const p of parts) { if (!d.children.has(p)) d.children.set(p, new Dir(p)); d = d.children.get(p); }
    d.children.set(name, new FileH(name, data)); return d;
  }
  paths(prefix = '') {
    return [...this.children.values()].flatMap((c) => c.kind === 'directory' ? c.paths(prefix + c.name + '/') : [prefix + c.name]).sort();
  }
}
class FileH {
  constructor(name, data) { this.name = name; this.kind = 'file'; this.data = new Blob([data]); }
  async getFile() { const f = new File([this.data], this.name, { lastModified: 1 }); return f; }
  async createWritable() { let next; return { write: async (b) => { next = b; }, close: async () => { this.data = new Blob([next]); } }; }
}

// Construit un petit package DBPF valide.
export function dbpf(resources) {
  const header = new Uint8Array(96); header.set([68, 66, 80, 70]);
  let cursor = 96; const bodies = [], rows = [];
  for (const r of resources) {
    const data = r.data || new Uint8Array([1, 2, 3, 4]);
    rows.push([r.type, r.group || 0, r.hi || 0, r.lo, cursor, (data.length | 0x80000000) >>> 0, data.length, (r.compression || 0) | 0x10000]);
    bodies.push(data); cursor += data.length;
  }
  const index = new Uint32Array([0, ...rows.flat()]);
  const view = new DataView(header.buffer);
  view.setUint32(0x24, resources.length, true); view.setUint32(0x28, cursor, true); view.setUint32(0x2c, index.byteLength, true);
  return new Uint8Array(Buffer.concat([header, ...bodies, new Uint8Array(index.buffer)]));
}
