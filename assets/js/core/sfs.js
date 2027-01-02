// Téléchargement direct SimFileShare : adresse construite depuis l’id vérifié.
const SFS_ID = /^[1-9][0-9]{0,9}$/;

export function sfsDownloadUrl(id) {
  const value = String(id ?? '').trim();
  return SFS_ID.test(value) ? `https://simfileshare.net/download/${value}/?dl` : '';
}

/* Champ sfs du catalogue → objet sûr, ou null si l’id manque ou si l’adresse est douteuse. */
export function sfsOf(record) {
  const sfs = record?.sfs;
  if (!sfs || typeof sfs !== 'object') return null;
  const id = String(sfs.id ?? '').trim();
  const url = sfsDownloadUrl(id);
  if (!url) return null;
  if (sfs.url && sfs.url !== url) return null;
  const source = sfs.source === 'creator' || sfs.source === 'third-party' ? sfs.source : '';
  if (!source) return null;
  const archive = sfs.archive === true;
  const format = archive && (sfs.format === 'zip' || sfs.format === 'rar') ? sfs.format : '';
  if (archive && !format) return null;
  return { id, source, url, archive, format };
}

export function sfsLabel(sfs) {
  if (!sfs) return '';
  return sfs.archive ? `Télécharger le ${sfs.format === 'rar' ? 'RAR' : 'ZIP'}` : 'Télécharger';
}

export function sfsSourceNote(sfs) {
  return sfs?.source === 'creator' ? 'Fichier du créateur sur SimFileShare' : 'Fichier partagé par un tiers sur SimFileShare';
}
