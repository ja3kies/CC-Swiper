'use strict';

const DB_NAME = 'cc-vault-local';
const DB_VERSION = 1;
const TYPE_CASP = 0x034AEECB;
const TYPE_COBJ = 0x319E4F1D;
const THUMB_TYPES = new Set([0x3C1AF1F2, 0x3C2A8647, 0x5B282D45, 0x8E71065D, 0x9C925813, 0xCD9DE247]);
const TYPE_CAS_THUMB = 0x3C1AF1F2;
const TYPE_BUY_THUMB = 0x3C2A8647;
const PAGE_SIZE = 48;
const CF_API = 'https://api.curseforge.com/v1';
const CF_GAME_ID = 78062;
const CF_CLASSES = [
  { id: 5339, category: 'CAS' },
  { id: 5437, category: 'Build & Buy' }
];

let db;
let catalog = [];
let byFilename = new Map();
let byId = new Map();
let matches = new Map();
let thumbsByInstance = new Map();
let thumbsById = new Map();
let urlCache = new Map();
let favorites = new Set();
let notes = new Map();
let previewIndex = new Map();
let previewIds = new Set();
let reviewCountValue = 0;
let curseforgeKey = '';
let cfItems = [];
let cfImporting = false;
let cfLoadedOnce = false;
let cfClassFilter = 'all';
let cfQueryTimer;
let creatorProfileByCreator = new Map();
let activeQuick = 'all';
let visibleItems = [];
let shown = PAGE_SIZE;
let toastTimer;

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat('fr-FR');
const collator = new Intl.Collator('fr-FR',{sensitivity:'base',numeric:true});
let searchTimer;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const d = request.result;
      if (!d.objectStoreNames.contains('thumbs')) {
        const s = d.createObjectStore('thumbs', { keyPath: 'id' });
        s.createIndex('instance', 'instance', { unique: false });
      }
      if (!d.objectStoreNames.contains('matches')) d.createObjectStore('matches', { keyPath: 'itemId' });
      if (!d.objectStoreNames.contains('prefs')) d.createObjectStore('prefs', { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function store(name, mode='readonly') { return db.transaction(name, mode).objectStore(name); }
function idbGetAll(name) { return new Promise((resolve,reject) => { const r=store(name).getAll(); r.onsuccess=()=>resolve(r.result||[]); r.onerror=()=>reject(r.error); }); }
function idbGet(name,key) { return new Promise((resolve,reject) => { const r=store(name).get(key); r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error); }); }
function idbPut(name,value) { return new Promise((resolve,reject)=>{ const tx=db.transaction(name,'readwrite'); tx.objectStore(name).put(value); tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error); }); }
function idbClear(name) { return new Promise((resolve,reject)=>{ const tx=db.transaction(name,'readwrite'); tx.objectStore(name).clear(); tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error); }); }
function idbPutBatch(name, rows) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(name,'readwrite'); const s=tx.objectStore(name);
    for (const row of rows) s.put(row);
    tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error||new Error('Transaction annulée'));
  });
}
function showToast(message) {
  const el=$('toast'); el.textContent=message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),3600);
}
function setProgress(label, percent) {
  $('progressWrap').hidden=false; $('progressLabel').textContent=label;
  $('progressPercent').textContent=`${Math.round(percent)} %`; $('progressBar').style.width=`${Math.max(0,Math.min(100,percent))}%`;
}
function finishProgress() { $('progressWrap').hidden=true; $('progressBar').style.width='0%'; }
function normName(value) { return String(value||'').normalize('NFC').trim().toLocaleLowerCase('fr-FR'); }
function hex32(n) { return (n>>>0).toString(16).toUpperCase().padStart(8,'0'); }
function instanceHex(hi,lo) { return hex32(hi)+hex32(lo); }
function resourceId(type,group,instance) { return `${hex32(type)}-${hex32(group)}-${instance}`; }
function typeLabel(t) { return t===TYPE_CAS_THUMB?'CAS':t===TYPE_BUY_THUMB?'BUILD':'AUTRE'; }

async function readIndex(file) {
  const headerBuf=await file.slice(0,96).arrayBuffer();
  if (headerBuf.byteLength<96) throw new Error('En-tête DBPF incomplet');
  const h=new DataView(headerBuf);
  const magic=String.fromCharCode(...new Uint8Array(headerBuf,0,4));
  if (magic!=='DBPF') throw new Error('Ce fichier ne semble pas être un package DBPF valide');
  const count=h.getUint32(0x24,true);
  const shortOffset=h.getUint32(0x28,true);
  const indexSize=h.getUint32(0x2c,true);
  let indexOffset=shortOffset;
  if (!indexOffset) {
    const long= h.getBigUint64(0x40,true);
    if (long>BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Index trop volumineux pour ce navigateur');
    indexOffset=Number(long);
  }
  if (!count || !indexSize || indexOffset<96 || indexOffset+indexSize>file.size) throw new Error('Index DBPF incohérent');
  const indexBuffer=await file.slice(indexOffset,indexOffset+indexSize).arrayBuffer();
  const v=new DataView(indexBuffer);
  if (v.byteLength<4) throw new Error('Index vide');
  const flags=v.getUint32(0,true); let p=4;
  const constants={};
  for (const [bit,name] of [[1,'type'],[2,'group'],[4,'hi']]) {
    if (flags&bit) { if (p+4>v.byteLength) throw new Error('Index tronqué'); constants[name]=v.getUint32(p,true); p+=4; }
  }
  const entries=[];
  for (let i=0;i<count;i++) {
    const e={};
    for (const [bit,name] of [[1,'type'],[2,'group'],[4,'hi']]) {
      if (Object.hasOwn(constants,name)) e[name]=constants[name];
      else { if (p+4>v.byteLength) throw new Error('Entrées d’index tronquées'); e[name]=v.getUint32(p,true); p+=4; }
    }
    if (p+16>v.byteLength) throw new Error('Entrée DBPF tronquée');
    e.lo=v.getUint32(p,true); p+=4;
    e.offset=v.getUint32(p,true); p+=4;
    const compressed=v.getUint32(p,true); p+=4;
    e.compressedSize=compressed&0x7fffffff;
    e.extended=!!(compressed&0x80000000);
    e.uncompressedSize=v.getUint32(p,true); p+=4;
    if (e.extended) { if (p+4>v.byteLength) throw new Error('Métadonnées de compression tronquées'); e.compression=v.getUint16(p,true); e.committed=v.getUint16(p+2,true); p+=4; }
    else { e.compression=0; e.committed=0; }
    entries.push(e);
  }
  return entries;
}
function mimeFromBytes(bytes) {
  if (bytes.length>=3 && bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff) return 'image/jpeg';
  if (bytes.length>=8 && bytes[0]===0x89 && bytes[1]===0x50 && bytes[2]===0x4e && bytes[3]===0x47) return 'image/png';
  if (bytes.length>=6 && String.fromCharCode(...bytes.slice(0,3))==='GIF') return 'image/gif';
  if (bytes.length>=12 && String.fromCharCode(...bytes.slice(0,4))==='RIFF') return 'image/webp';
  return 'application/octet-stream';
}
async function maybeDecompress(buffer, compression) {
  if (compression===0) return buffer;
  if (compression!==0x5A42) throw new Error(`Compression non prise en charge : 0x${compression.toString(16)}`);
  if (!('DecompressionStream' in window)) throw new Error('Ce navigateur ne sait pas décompresser cette ressource');
  const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('deflate'));
  return await new Response(stream).arrayBuffer();
}
async function extractResource(file,e) {
  const raw=await file.slice(e.offset,e.offset+e.compressedSize).arrayBuffer();
  const data=await maybeDecompress(raw,e.compression);
  return new Blob([data],{type:mimeFromBytes(new Uint8Array(data))});
}
async function runPool(list, limit, worker, onProgress) {
  let next=0, done=0;
  const workers=Array.from({length:Math.min(limit,list.length)},async()=>{
    while (true) {
      const i=next++; if (i>=list.length) return;
      await worker(list[i],i); done++; if (onProgress) onProgress(done,list.length);
    }
  });
  await Promise.all(workers);
}

async function importCache(file) {
  $('cacheStatus').textContent='Lecture de l’index…';
  try {
    const entries=await readIndex(file);
    const images=entries.filter(e=>THUMB_TYPES.has(e.type) && e.compressedSize>0 && e.offset+e.compressedSize<=file.size);
    if (!images.length) throw new Error('Aucune miniature connue trouvée dans ce cache.');
    const extracted=[]; let errors=0;
    await runPool(images,8,async(e)=>{
      try {
        const blob=await extractResource(file,e);
        if (!blob.type.startsWith('image/')) return;
        const instance=instanceHex(e.hi,e.lo);
        extracted.push({id:resourceId(e.type,e.group,instance),type:e.type,group:hex32(e.group),instance,blob,bytes:blob.size});
      } catch { errors++; }
    },(done,total)=>setProgress(`Extraction des aperçus : ${nf.format(done)} / ${nf.format(total)}`,done/total*100));
    if (!extracted.length) throw new Error('Les ressources images n’ont pas pu être décodées.');
    revokeUrls();
    await idbClear('thumbs');
    for (let i=0;i<extracted.length;i+=160) await idbPutBatch('thumbs',extracted.slice(i,i+160));
    await loadLocalData();
    await rematchStoredPackages();
    const cas=extracted.filter(e=>e.type===TYPE_CAS_THUMB).length;
    $('cacheStatus').textContent=`${nf.format(extracted.length)} miniatures importées, ${nf.format(cas)} CAS${errors?`, ${nf.format(errors)} ignorées`:''}`;
    $('cacheStep').classList.add('complete');
    finishProgress(); updateStats(); render();
    showToast(`${nf.format(extracted.length)} aperçus importés${errors?`, ${nf.format(errors)} ressources ignorées`:''}.`);
  } catch(err) {
      /* Erreurs categorisees pour un meilleur feedback user */
      let errorMsg = err.message || 'Erreur inconnue';
      let recovery = '';
      if (err.message && err.message.includes('En-tete DBPF incomplet')) {
        errorMsg = 'Le fichier selectionne n\'est pas un cache DBPF valide';
        recovery = 'Verifiez que localthumbcache.package est presente';
      } else if (err.message && err.message.includes('Aucune miniature connue')) {
        errorMsg = 'Aucune miniature trouvee dans le cache';
        recovery = 'Assurez-vous que le cache contient des fichiers CAS';
      } else if (err.message && err.message.includes('Compression non prise en charge')) {
        errorMsg = 'Type de compression non supporté';
        recovery = 'Mise a jour du navigateur recommandee';
      }
      finishProgress();
      $('cacheStatus').textContent = 'Echec de l\'import';
      showToast(`Import impossible : ${errorMsg}${recovery ? ' • ' + recovery : ''}`);
  }
}

async function scanMods(fileList) {
  const files=Array.from(fileList).filter(f=>/\.(package|ts4script)$/i.test(f.name));
  if (!files.length) { showToast('Aucun fichier .package ou .ts4script trouvé dans le dossier choisi.'); return; }
  const known=files.filter(f=>byFilename.has(normName(f.name)));
  const groups=new Map();
  for (const file of known) {
    const key=normName(file.name);
    const group=groups.get(key)||[];
    group.push(file); groups.set(key,group);
  }
  const ambiguousNames=[...groups.values()].filter(group=>group.length>1).length;
  const uniqueFiles=[...groups.values()].filter(group=>group.length===1).map(group=>group[0]);
  if (!uniqueFiles.length) {
    $('modsStatus').textContent=`${nf.format(files.length)} fichiers lus, aucun nom unique ne correspond${ambiguousNames?`, ${nf.format(ambiguousNames)} noms ambigus`:''}`;
    showToast('Aucun nom de fichier unique du dossier ne correspond au catalogue. Les doublons sont ignorés pour éviter les fausses associations.'); return;
  }
  $('modsStatus').textContent=`Scan de ${nf.format(uniqueFiles.length)} fichiers indexés${ambiguousNames?`, ${nf.format(ambiguousNames)} noms dupliqués ignorés`:''}…`;
  await idbClear('matches'); matches.clear();
  const toSave=[]; let matchedNames=0, withImages=0, parseErrors=0;
  await runPool(uniqueFiles,5,async(file)=>{
    const item=byFilename.get(normName(file.name));
    if (!item) return;
    if (/\.ts4script$/i.test(file.name)) {
      toSave.push({itemId:item.id,filename:file.name,installed:true,thumbIds:[],casInstances:[],buyInstances:[],casCount:0,buyCount:0,script:true});
      matchedNames++;
      return;
    }
    try {
      const entries=await readIndex(file);
      const casInstances=new Set(); const buyInstances=new Set();
      for (const e of entries) {
        if (e.type===TYPE_CASP) casInstances.add(instanceHex(e.hi,e.lo));
        if (e.type===TYPE_COBJ) buyInstances.add(instanceHex(e.hi,e.lo));
      }
      const refs=[];
      for (const instance of casInstances) {
        const list=thumbsByInstance.get(instance)||[];
        for (const t of list) if (t.type===TYPE_CAS_THUMB || t.type===0x5B282D45 || t.type===0x9C925813) refs.push(t.id);
      }
      for (const instance of buyInstances) {
        const list=thumbsByInstance.get(instance)||[];
        for (const t of list) if (t.type===TYPE_BUY_THUMB) refs.push(t.id);
      }
      const unique=[...new Set(refs)].slice(0,10);
      const record={itemId:item.id,filename:file.name,installed:true,thumbIds:unique,casInstances:[...casInstances],buyInstances:[...buyInstances],casCount:casInstances.size,buyCount:buyInstances.size};
      toSave.push(record); matchedNames++;
      if (unique.length) withImages++;
    } catch { parseErrors++; }
  },(done,total)=>setProgress(`Scan du dossier Mods : ${nf.format(done)} / ${nf.format(total)}`,done/total*100));
  for (let i=0;i<toSave.length;i+=200) await idbPutBatch('matches',toSave.slice(i,i+200));
  await loadLocalData(); finishProgress();
  $('modsStatus').textContent=`${nf.format(matchedNames)} fichiers reconnus, ${nf.format(withImages)} avec aperçu${ambiguousNames?`, ${nf.format(ambiguousNames)} doublons ignorés`:''}${parseErrors?`, ${nf.format(parseErrors)} erreurs`:''}`;
  $('modsStep').classList.add('complete');
  updateStats(); render();
  showToast(`${nf.format(matchedNames)} fichiers reconnus, ${nf.format(withImages)} avec aperçu${ambiguousNames?`, ${nf.format(ambiguousNames)} noms en doublon ignorés`:''}.`);
}

async function loadLocalData() {
  const [thumbRows,matchRows,prefRows]=await Promise.all([idbGetAll('thumbs'),idbGetAll('matches'),idbGetAll('prefs')]);
  thumbsById=new Map(thumbRows.map(t=>[t.id,t]));
  thumbsByInstance=new Map();
  for (const t of thumbRows) {
    const arr=thumbsByInstance.get(t.instance)||[]; arr.push(t); thumbsByInstance.set(t.instance,arr);
  }
  matches=new Map(matchRows.map(m=>[m.itemId,m]));
  const f=prefRows.find(x=>x.key==='favorites'); favorites=new Set(f?.value||[]);
  const n=prefRows.find(x=>x.key==='notes'); notes=new Map(n?.value||[]);
  const cfKey=prefRows.find(x=>x.key==='curseforgeApiKey'); curseforgeKey=cfKey?.value||'';
  const cfRows=prefRows.find(x=>x.key==='curseforgeItems'); cfItems=Array.isArray(cfRows?.value)?cfRows.value:[];
  rebuildPreviewIds();
}
function saveFavorites() { return idbPut('prefs',{key:'favorites',value:[...favorites]}); }
function saveNotes() { return idbPut('prefs',{key:'notes',value:[...notes]}); }
function getThumbUrl(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const row=thumbsById.get(id); if (!row) return '';
  const url=URL.createObjectURL(row.blob); urlCache.set(id,url); return url;
}
function revokeUrls() { for (const u of urlCache.values()) URL.revokeObjectURL(u); urlCache.clear(); }

function populateFilters() {
  const cats=[...new Set(catalog.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'fr'));
  const creators=[...new Set(catalog.map(x=>x.creator).filter(x=>x && x!=='Non identifié'))].sort((a,b)=>a.localeCompare(b,'fr'));
  $('categoryFilter').innerHTML='<option value="">Toutes les catégories</option>'+cats.map(x=>`<option value="${escapeAttr(x)}">${escapeHtml(x)}</option>`).join('');
  $('creatorFilter').innerHTML='<option value="">Tous les créateurs</option>'+creators.map(x=>`<option value="${escapeAttr(x)}">${escapeHtml(x)}</option>`).join('');
}
const HTML_ESCAPES={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
function escapeHtml(s) { return String(s??'').replace(/[&<>"']/g,c=>HTML_ESCAPES[c]); }
function escapeAttr(s) { return escapeHtml(s).replace(/`/g,'&#96;'); }
function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ''), location.href);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}
function previewSourceLabel(domain) {
  const d=String(domain||'').toLowerCase();
  if (d.includes('patreon')) return 'Patreon';
  if (d.includes('tumblr.com')) return 'Tumblr';
  if (d.includes('curseforge.com')||d.includes('forgecdn.net')) return 'CurseForge';
  if (d.includes('seoul-soul.com')) return 'SEOULSOUL';
  if (d.includes('wixstatic.com')||d.includes('wixsite.com')) return 'Site du créateur';
  if (d.includes('kijiko-catfood.com')) return 'Kijiko';
  return d||'source';
}
function sourceLabel(link) {
  const kind = link?.kind || '';
  const url = safeHttpUrl(link?.url);
  if (kind === 'creator-profile' && url.includes('.tumblr.com/')) return 'Tumblr du créateur';
  if (kind === 'creator-profile') return 'Profil du créateur';
  if (kind === 'cc-page') return 'Page du CC';
  if (kind === 'preview-source') return 'Source de l’aperçu';
  if (kind === 'creator-shop') return 'Boutique du créateur';
  if (kind === 'creator-downloads') return 'Téléchargements';
  if (kind === 'collection') return 'Collection source';
  return link?.label || 'Source';
}
const CATEGORY_ICON = {
  'CAS': 'tshirt',
  'Build & Buy': 'box',
  'Gameplay': 'controller',
  'Interface': 'monitor',
  'À examiner': 'help-circle'
};;
function iconUse(name,cls='icon',ariaLabel=""){const ariaAttr = ariaLabel ? ` aria-label="${ariaLabel}" ` : ' aria-hidden="true" '; return `<svg class="${cls}"${ariaAttr}><use href="#i-${name}"></use></svg>`;}
function placeholderMarkup(item, message='Aperçu non disponible', hidden=false) {
  const icon=CATEGORY_ICON[item.category];
  // Utiliser le nom Hugeicons ou fallback vers le titre du CC
  const iconName = icon || (item.title || 'CC').replace(/^[^0-9A-Za-zÀ-ÿ]+/,'').slice(0,1) || 'CC';
  const mark = icon ? iconUse(icon, 'icon', `Catégorie ${item.category}`) : escapeHtml(iconName);
  return `<div class="placeholder" data-image-fallback="true"${hidden?' hidden':''}><div class="placeholder-mark">${mark}</div><small>${escapeHtml(message)}</small></div>`;
}
function previewImageMarkup(src, alt, fallbackSrc='') {
  if (!src) return '';
  return `<img class="preview-image" data-preview-image="true"${fallbackSrc?` data-fallback-src="${escapeAttr(fallbackSrc)}"`:''} src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" width="400" height="300" loading="lazy" decoding="async">`;
}
function resolveThumbIds(record) {
  const refs=[];
  for (const instance of record.casInstances||[]) {
    const list=thumbsByInstance.get(instance)||[];
    for (const t of list) if (t.type===TYPE_CAS_THUMB || t.type===0x5B282D45 || t.type===0x9C925813) refs.push(t.id);
  }
  for (const instance of record.buyInstances||[]) {
    const list=thumbsByInstance.get(instance)||[];
    for (const t of list) if (t.type===TYPE_BUY_THUMB) refs.push(t.id);
  }
  return [...new Set(refs)].slice(0,10);
}
async function rematchStoredPackages() {
  const rows=[...matches.values()].map(record=>({...record,thumbIds:resolveThumbIds(record)}));
  if (!rows.length) return;
  for (let i=0;i<rows.length;i+=200) await idbPutBatch('matches',rows.slice(i,i+200));
  await loadLocalData();
}
function itemHasPreview(item) { return previewIds.has(item.id); }
function rebuildPreviewIds() {
  previewIds=new Set();
  for (const item of catalog) {
    if (safeHttpUrl(item.previewUrl)) { previewIds.add(item.id); continue; }
    const thumbIds=matches.get(item.id)?.thumbIds||[];
    let hasThumb=false;
    for (const id of thumbIds) if (thumbsById.has(id)) { hasThumb=true; break; }
    if (hasThumb || candidatePreview(item)) previewIds.add(item.id);
  }
}
function rebuildCreatorProfiles() {
  creatorProfileByCreator=new Map();
  for (const item of catalog) {
    if (!item.creator || item.creator==='Non identifié') continue;
    if (creatorProfileByCreator.has(item.creator)) continue;
    for (const link of item.links||[]) {
      if (link.kind!=='creator-profile') continue;
      const url=safeHttpUrl(link.url);
      if (url) { creatorProfileByCreator.set(item.creator,url); break; }
    }
  }
}
function creatorPageUrl(item) {
  for (const link of item.links||[]) {
    if (link.kind!=='creator-profile') continue;
    const url=safeHttpUrl(link.url);
    if (url) return url;
  }
  if (item.creator && item.creator!=='Non identifié') return creatorProfileByCreator.get(item.creator)||'';
  return '';
}
function mergeCurseForgeIntoCatalog() {
  catalog=catalog.filter(x=>x.source!=='curseforge');
  for (const item of cfItems) {
    if (!item||!item.id) continue;
    item._searchText=normName([item.title,item.filename,item.creator,item.category,item.subcategory,item.description].join(' '));
    catalog.push(item);
  }
  byFilename=new Map();
  for (const item of catalog) {
    const key=normName(item.filename);
    if (!byFilename.has(key)) byFilename.set(key,item);
  }
  byId=new Map(catalog.map(x=>[x.id,x]));
  reviewCountValue=catalog.filter(x=>x.status!=='confirmed').length;
  rebuildCreatorProfiles();
  rebuildPreviewIds();
}
function mapCurseForgeMod(mod, cls) {
  if (!mod || mod.id==null) return null;
  const author=Array.isArray(mod.authors)&&mod.authors[0];
  const creator=author?.name||'Non identifié';
  const authorUrl=author?.url?safeHttpUrl(author.url):'';
  const pageUrl=safeHttpUrl(mod.links?.websiteUrl||mod.links?.sourceUrl||'');
  const logoUrl=safeHttpUrl(mod.logo?.thumbnailUrl||mod.logo?.url||'');
  const links=[];
  if (pageUrl) links.push({label:'Page du CC',url:pageUrl,kind:'cc-page'});
  if (authorUrl) links.push({label:'Profil du créateur',url:authorUrl,kind:'creator-profile'});
  const category=(Array.isArray(mod.categories)&&mod.categories[0]?.name)||'CurseForge';
  const slug=String(mod.slug||`curseforge-${mod.id}`).replace(/[^\w.-]+/g,'-');
  return {
    id:`cf-${mod.id}`,
    filename:`${slug}.package`,
    title:String(mod.name||'CC CurseForge'),
    description:String(mod.summary||''),
    category:cls.category,
    subcategory:category,
    creator,
    status:'lead',
    links,
    previewUrl:logoUrl,
    previewAlt:`${String(mod.name||'CC CurseForge')} (aperçu CurseForge)`,
    previewCredit:`CurseForge (${creator})`,
    releaseDate:mod.dateReleased||mod.dateCreated||'',
    modifiedDate:mod.dateModified||'',
    downloads:Number(mod.downloadCount||0),
    cfClassId:cls.id,
    source:'curseforge'
  };
}
const CF_SORTS={ recent:11, updated:3, popular:2, downloads:6 };
async function cfFetch(path) {
  const res=await fetch(`${CF_API}${path}`, { headers:{ 'x-api-key':curseforgeKey, 'Accept':'application/json' } });
  if (res.status===401 || res.status===403) throw new Error('Clé API CurseForge refusée (401/403).');
  if (!res.ok) throw new Error(`Erreur API CurseForge (${res.status}).`);
  return res.json();
}
async function saveCurseForgeKey() {
  const input=$('curseforgeKeyInput');
  const value=input.value.trim();
  if (!value) {
    $('curseforgeStatus').textContent=curseforgeKey?'Clé déjà enregistrée localement.':'Saisis une clé API CurseForge.';
    return false;
  }
  curseforgeKey=value;
  await idbPut('prefs',{key:'curseforgeApiKey',value});
  input.value='';
  input.placeholder='Clé enregistrée localement';
  $('curseforgeStatus').textContent='Clé enregistrée localement.';
  showToast('Clé API CurseForge enregistrée sur cet appareil.');
  return true;
}
async function loadCurseForge() {
  if (cfImporting) return;
  if (!curseforgeKey) { cfSyncUI(); $('curseforgeStatus').textContent='Ajoute une clé API CurseForge pour voir les nouveautés.'; return; }
  cfImporting=true;
  const btn=$('curseforgeRefresh'); btn.disabled=true;
  $('curseforgeStatus').textContent='Chargement des CC récents sur CurseForge…';
  try {
    const query=$('curseforgeQueryInput').value.trim();
    const sortField=CF_SORTS[$('curseforgeSortSelect').value]||CF_SORTS.recent;
    const classes=cfClassFilter==='all'?CF_CLASSES:CF_CLASSES.filter(c=>String(c.id)===cfClassFilter);
    const results=await Promise.all(classes.map(async cls=>{
      const params=new URLSearchParams({gameId:String(CF_GAME_ID),classId:String(cls.id),index:'0',pageSize:'50',sortField:String(sortField),sortOrder:'desc'});
      if (query) params.set('searchFilter',query);
      const json=await cfFetch(`/mods/search?${params.toString()}`);
      return (json.data||[]).map(mod=>mapCurseForgeMod(mod,cls)).filter(Boolean);
    }));
    const seen=new Set();
    const mapped=results.flat().filter(item=>!seen.has(item.id)&&seen.add(item.id));
    if (sortField===11) mapped.sort((a,b)=>Date.parse(b.releaseDate||0)-Date.parse(a.releaseDate||0));
    else if (sortField===3) mapped.sort((a,b)=>Date.parse(b.modifiedDate||0)-Date.parse(a.modifiedDate||0));
    else if (sortField===6) mapped.sort((a,b)=>(b.downloads||0)-(a.downloads||0));
    cfItems=mapped;
    cfLoadedOnce=true;
    await idbPut('prefs',{key:'curseforgeItems',value:cfItems});
    mergeCurseForgeIntoCatalog();
    populateFilters(); updateStats(); render(); renderCurseForge();
    $('curseforgeStatus').textContent=mapped.length?`${nf.format(mapped.length)} CC récents affichés depuis CurseForge.`:'Aucun CC trouvé sur CurseForge.';
    if (mapped.length) showToast(`${nf.format(mapped.length)} CC récents chargés depuis CurseForge.`);
  } catch(err) {
    $('curseforgeStatus').textContent=err.message||'Chargement CurseForge impossible.';
    renderCurseForge();
    showToast(`CurseForge : ${err.message||'chargement impossible'}`);
  } finally { cfImporting=false; btn.disabled=false; }
}
function cfSyncUI() {
  const hasKey=!!curseforgeKey;
  $('cfSetup').hidden=hasKey;
  $('cfControls').hidden=!hasKey;
  $('cfClassChips').hidden=!hasKey;
  $('curseforgeChangeKey').hidden=!hasKey;
  $('curseforgeRefresh').hidden=!hasKey;
  if (hasKey) $('curseforgeStatus').textContent=cfItems.length?`${nf.format(cfItems.length)} CC CurseForge enregistrés sur cet appareil.`:'Prêt à charger les CC récents.';
}
function renderCurseForge() {
  $('cfGrid').innerHTML=cfItems.map(cfCardMarkup).join('');
  $('cfEmpty').hidden=!curseforgeKey||cfItems.length!==0;
}
function setShopView(view) {
  const cf=view==='curseforge';
  $('catalogView').hidden=cf;
  $('curseforgeShop').hidden=!cf;
  $('tabCatalog').classList.toggle('active',!cf);
  $('tabCurseforge').classList.toggle('active',cf);
  $('tabCatalog').setAttribute('aria-selected',String(!cf));
  $('tabCurseforge').setAttribute('aria-selected',String(cf));
  if (cf) {
    cfSyncUI(); renderCurseForge();
    if (curseforgeKey && !cfLoadedOnce) loadCurseForge();
  } else {
    render();
  }
}
function cfCardMarkup(item) {
  const src=safeHttpUrl(item.previewUrl);
  const alt=item.previewAlt||`Aperçu de ${item.title}`;
  const image=src?`${previewImageMarkup(src,alt)}${placeholderMarkup(item,'Aperçu indisponible',true)}`:placeholderMarkup(item,'Aperçu non disponible');
  const stamp=item.releaseDate||item.modifiedDate||'';
  const stampMs=stamp?Date.parse(stamp):NaN;
  const isNew=Number.isFinite(stampMs)&&(Date.now()-stampMs)<45*86400000;
  const dateText=Number.isFinite(stampMs)?new Date(stampMs).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}):'';
  const meta=[dateText?`Publié le ${dateText}`:'',item.downloads?`${nf.format(item.downloads)} téléchargements`:''].filter(Boolean).join(' · ');
  const fav=favorites.has(item.id);
  return `<article class="cc-card shop-card">
    <button type="button" class="card-open" data-open="${escapeAttr(item.id)}" aria-label="Ouvrir la fiche ${escapeAttr(item.title)}">
      <div class="card-media">${image}<span class="preview-credit">Aperçu : CurseForge</span>${isNew?'<span class="new-tag">Nouveau</span>':''}<span class="media-counter">${escapeHtml(item.category)}</span></div>
      <div class="card-content"><div class="card-meta"><span>${escapeHtml(item.subcategory||'CurseForge')}</span><span>${escapeHtml(item.creator||'Non identifié')}</span></div><h3>${escapeHtml(item.title)}</h3><div class="card-filename">${escapeHtml(meta||item.description||'CC CurseForge')}</div><div class="card-bottom"><span class="shop-source">CurseForge</span><span class="shop-cta">Voir la fiche</span></div></div>
    </button>
    <button type="button" class="favorite-button ${fav?'is-favorite':''}" data-fav="${escapeAttr(item.id)}" aria-pressed="${fav}" aria-label="${fav?'Retirer des':'Ajouter aux'} favoris">${iconUse('heart','icon fav-icon')}</button>
  </article>`;
}
/* Static build-time preview index (scripts/extract_previews.py). Optional by
   design: a missing or partial index must never break catalogue rendering. */
async function loadPreviewIndex() {
  try {
    const res = await fetch('./assets/preview-index.ndjson', { cache: 'no-cache' });
    if (!res.ok) return;
    const text = await res.text();
    const map = new Map();
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      try { const e = JSON.parse(line); if (e && e.itemId) map.set(e.itemId, e); } catch {}
    }
    previewIndex = map;
    rebuildPreviewIds();
  } catch { /* offline or absent: index stays optional (#47) */ }
}
function candidatePreview(item) {
  /* Only a high-confidence, automatically accepted candidate may surface as an
     image; anything ambiguous stays hidden until manual review (#27, #32, #48). */
  if (item.previewUrl) return null;
  const entry = previewIndex.get(item.id);
  if (!entry || entry.error || entry.confidence !== 'high' || entry.review !== 'accepted') return null;
  const url = safeHttpUrl(entry.imageUrl);
  return url ? { url, entry } : null;
}
function filteredItems() {
  const q=normName($('searchInput').value);
  const cat=$('categoryFilter').value, creator=$('creatorFilter').value, state=$('statusFilter').value;
  let rows=catalog.filter(item=>{
    if (cat && item.category!==cat) return false;
    if (creator && item.creator!==creator) return false;
    if (state && item.status!==state) return false;
    if (activeQuick==='favorites' && !favorites.has(item.id)) return false;
    if (activeQuick==='withPreview' && !itemHasPreview(item)) return false;
    if (activeQuick==='installed' && !matches.has(item.id)) return false;
    if (activeQuick==='review' && item.status==='confirmed') return false;
    if (q) {
      const hay=item._searchText || normName([item.title,item.filename,item.creator,item.category,item.subcategory,item.description].join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort=$('sortSelect').value;
  const key=sort==='creator'?'creator':sort==='category'?'category':sort==='filename'?'filename':'title';
  rows.sort((a,b)=>collator.compare(String(a[key]),String(b[key])));
  return rows;
}
function cardMarkup(item) {
  const match=matches.get(item.id);
  const ids=(match?.thumbIds||[]).filter(id=>thumbsById.has(id));
  const localSrc=ids.length?getThumbUrl(ids[0]):'';
  const remoteSrc=safeHttpUrl(item.previewUrl);
  const cand=(!localSrc&&!remoteSrc)?candidatePreview(item):null;
  const src=localSrc||remoteSrc||(cand?cand.url:'');
  const alt=item.previewAlt||`Aperçu de ${item.title}`;
  const image=src
    ? `${previewImageMarkup(src,alt,localSrc?remoteSrc:'')}${placeholderMarkup(item,'Aperçu indisponible',true)}`
    : placeholderMarkup(item,match?'Pas d’aperçu dans le cache':'Aperçu non associé');
  const creditText=!localSrc&&src?(cand?previewSourceLabel(cand.entry.domain):(String(item.previewCredit||'').includes('SEOULSOUL')?'SEOULSOUL':previewSourceLabel(safeHttpUrl(item.previewUrl)||item.previewCredit||''))):'';
  const creditBadge=creditText?`<span class="preview-credit">${cand?'Aperçu candidat':'Aperçu'} : ${escapeHtml(creditText)}</span>`:'';
  const statusLabel=item.status==='confirmed'?'Confirmé':item.status==='lead'?'Piste':'À vérifier';
  const previewLabel=localSrc?'Aperçu local':remoteSrc?'Aperçu source':cand?'Aperçu candidat':'Sans aperçu';
  const previewCount=ids.length+(remoteSrc?1:0)+(cand?1:0);
  return `<article class="cc-card">
    <button type="button" class="card-open" data-open="${escapeAttr(item.id)}" aria-label="Ouvrir la fiche ${escapeAttr(item.title)}">
      <div class="card-media">${image}${creditBadge}${match?'<span class="installed-tag">DANS MODS</span>':''}${previewCount>1?`<span class="media-counter">${previewCount} aperçus</span>`:''}</div>
      <div class="card-content"><div class="card-meta"><span>${escapeHtml(item.category)}</span><span>${escapeHtml(item.creator||'Non identifié')}</span></div><h3>${escapeHtml(item.title)}</h3><div class="card-filename">${escapeHtml(item.filename)}</div><div class="card-bottom"><span class="status ${escapeAttr(item.status)}">${statusLabel}</span><span class="card-preview-state">${previewLabel}</span></div></div>
    </button>
    <button type="button" class="favorite-button ${favorites.has(item.id)?'is-favorite':''}" data-fav="${escapeAttr(item.id)}" aria-pressed="${favorites.has(item.id)}" aria-label="${favorites.has(item.id)?'Retirer des':'Ajouter aux'} favoris">${iconUse('heart','icon fav-icon')}</button>
  </article>`;
}
function render() {
  visibleItems=filteredItems();
  const slice=visibleItems.slice(0,shown);
  $('cardGrid').innerHTML=slice.map(cardMarkup).join('');
  $('resultCount').textContent=`${nf.format(visibleItems.length)} résultat${visibleItems.length>1?'s':''}`;
  $('emptyState').hidden=visibleItems.length!==0;
  $('loadMore').hidden=shown>=visibleItems.length || visibleItems.length===0;
  $('allCount').textContent=nf.format(catalog.length);
  $('favoritesStat').textContent=nf.format(favorites.size);
  $('favoritesCount').textContent=nf.format(favorites.size);
  $('withPreviewCount').textContent=nf.format(previewIds.size);
  $('withInstalledCount').textContent=nf.format(matches.size);
  $('reviewCount').textContent=nf.format(reviewCountValue);
}
function updateStats() {
  $('totalStat').textContent=nf.format(catalog.length);
  $('previewStat').textContent=nf.format(previewIds.size);
  $('installedStat').textContent=nf.format(matches.size);
}
function openDetail(id) {
  const item=byId.get(id); if (!item) return;
  const match=matches.get(id);
  const ids=(match?.thumbIds||[]).filter(x=>thumbsById.has(x));
  const remoteSrc=safeHttpUrl(item.previewUrl);
  const links=item.links||[];
  const cand=(!ids.length&&!remoteSrc)?candidatePreview(item):null;
  const gallery=[];
  for (const thumbId of ids) gallery.push({kind:'local',id:thumbId,src:getThumbUrl(thumbId),alt:`Aperçu ${item.title}`});
  if (remoteSrc && !gallery.some(x=>x.src===remoteSrc)) gallery.push({kind:'remote',src:remoteSrc,alt:item.previewAlt||`Aperçu de ${item.title}`});
  if (cand && !gallery.some(x=>x.src===cand.url)) gallery.push({kind:'candidate',src:cand.url,alt:item.previewAlt||`Aperçu de ${item.title}`});
  const first=gallery[0];
  const body=$('detailBody');
  const firstImage=first?`${previewImageMarkup(first.src,first.alt,first.kind==='local'?remoteSrc:'')}${placeholderMarkup(item,'Aperçu indisponible',true)}`:placeholderMarkup(item,'Aperçu non disponible');
  const safeLinks=links.map(link=>({link,url:safeHttpUrl(link.url)})).filter(x=>x.url);
  const ver=previewIndex.get(id);
  const verConfirmed=ver&&!ver.error&&ver.review==='confirmed';
  const verUrl=verConfirmed?safeHttpUrl(ver.sourcePage):'';
  const verLink=verUrl?`<a href="${escapeAttr(verUrl)}" target="_blank" rel="noopener noreferrer" data-source-kind="preview-verified">Aperçu vérifié sur ${escapeHtml(ver.domain||'la source')} ${iconUse('external-link','icon ext-icon')}</a>`:'';
  const creatorUrl=creatorPageUrl(item);
  const creatorHtml=creatorUrl?`<a class="creator-redirect" href="${escapeAttr(creatorUrl)}" target="_blank" rel="noopener noreferrer" data-source-kind="creator-profile">Page du créateur ${iconUse('external-link','icon ext-icon')}</a>`:'';
  const otherLinks=safeLinks.filter(({link,url})=>{
    if (url===creatorUrl && link.kind==='creator-profile') return false;
    if (creatorUrl && link.kind==='cc-page') return false;
    return true;
  });
  const linksHtml=creatorHtml+otherLinks.map(({link,url})=>`<a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" data-source-kind="${escapeAttr(link.kind||'source')}">${escapeHtml(sourceLabel(link))} ${iconUse('external-link','icon ext-icon')}</a>`).join('')+verLink;
  const verNote=verConfirmed?` Aperçu vérifié le ${new Date(ver.checkedAt).toLocaleDateString('fr-FR')} sur la page source.`:'';
  const candNote=cand?` Aperçu proposé par ${escapeHtml(previewSourceLabel(cand.entry.domain))} après analyse de la page source : ouvre la fiche du créateur pour le confirmer.`:'';
  body.innerHTML=`<div class="detail-layout">
    <div class="detail-gallery"><div class="detail-main-image" id="detailMainImage">${firstImage}</div><div class="detail-thumbs">${gallery.map((x,i)=>`<button type="button" data-gallery-index="${i}" class="${i===0?'active':''}" aria-label="Afficher l’aperçu ${i+1}"><img src="${escapeAttr(x.src)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div>
    <div class="detail-info"><h2 id="detailTitle">${escapeHtml(item.title)}</h2><p class="detail-description">${escapeHtml(item.description||'Aucune description renseignée.')}</p><div class="detail-tags"><span class="detail-tag">${escapeHtml(item.category)}</span><span class="detail-tag">${escapeHtml(item.subcategory||'Sous-catégorie inconnue')}</span><span class="detail-tag">${escapeHtml(item.creator||'Non identifié')}</span><span class="detail-tag">${match?(match.script?'Script .ts4script détecté':'Présent dans Mods'):'Non détecté dans le scan'}</span></div><div class="detail-filename">${escapeHtml(item.filename)}</div><div class="detail-actions">${linksHtml||'<span class="detail-footnote">Aucune source associée à cette fiche.</span>'}${match?recolorButtonMarkup(item):''}</div><label class="notes-label" for="detailNotes">Mes notes</label><textarea class="notes-area" id="detailNotes" placeholder="Version, recolor, priorité de mise à jour…">${escapeHtml(notes.get(id)||'')}</textarea><div class="detail-footnote">${gallery.length?`${gallery.length} aperçu(s) disponible(s), dont ${ids.length} issu(s) du cache local.`:'Aucun aperçu actuellement associé.'}${verNote}${candNote} Les aperçus issus de sources externes sont crédités et renvoient à leur page ; les noms originaux ne sont jamais modifiés.</div></div>
  </div>`;
  body.querySelectorAll('[data-gallery-index]').forEach(btn=>btn.addEventListener('click',()=>{
    body.querySelectorAll('[data-gallery-index]').forEach(x=>x.classList.remove('active'));
    btn.classList.add('active');
    const selected=gallery[Number(btn.dataset.galleryIndex)];
    $('detailMainImage').innerHTML=`${previewImageMarkup(selected.src,selected.alt,selected.kind==='local'?remoteSrc:'')}${placeholderMarkup(item,'Aperçu indisponible',true)}`;
  }));
  const notesArea=$('detailNotes');
  const initialNote=notes.get(id)||'';
  let noteTimer;
  notesArea.addEventListener('input',()=>{ notes.set(id,notesArea.value); clearTimeout(noteTimer); noteTimer=setTimeout(()=>saveNotes(),400); });
  $('detailDialog').addEventListener('close',()=>{
    clearTimeout(noteTimer);
    if (notes.get(id)!==initialNote) { saveNotes(); showToast('Note enregistrée localement.'); }
  },{once:true});
  $('detailDialog').showModal();
}
function resetFilters() {
  $('searchInput').value=''; $('categoryFilter').value=''; $('creatorFilter').value=''; $('statusFilter').value=''; $('sortSelect').value='title'; activeQuick='all'; shown=PAGE_SIZE;
  document.querySelectorAll('[data-quick]').forEach(b=>{const active=b.dataset.quick==='all';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}); render();
}
function initEvents() {
  $('cacheInput').addEventListener('change',e=>{ const file=e.target.files?.[0]; if(file) importCache(file); e.target.value=''; });
  $('modsInput').addEventListener('change',e=>{ const files=e.target.files; if(files?.length) scanMods(files); });
  $('quickCache').addEventListener('click',()=>$('cacheInput').click());
  $('quickMods').addEventListener('click',()=>$('modsInput').click());
  $('searchInput').addEventListener('input',()=>{ clearTimeout(searchTimer); searchTimer=setTimeout(()=>{shown=PAGE_SIZE;render();},90); });
  for (const id of ['categoryFilter','creatorFilter','statusFilter','sortSelect']) $(id).addEventListener('change',()=>{shown=PAGE_SIZE;render();});
  document.addEventListener('error',event=>{
    const img=event.target;
    if (!(img instanceof HTMLImageElement) || !img.matches('[data-preview-image]')) return;
    const fallback=safeHttpUrl(img.dataset.fallbackSrc);
    if (fallback && img.src!==fallback) { img.dataset.fallbackSrc=''; img.src=fallback; return; }
    img.hidden=true;
    const placeholder=img.parentElement?.querySelector('[data-image-fallback]');
    if (placeholder) placeholder.hidden=false;
  },true);
  document.querySelectorAll('[data-quick]').forEach(btn=>btn.addEventListener('click',()=>{activeQuick=btn.dataset.quick;shown=PAGE_SIZE;document.querySelectorAll('[data-quick]').forEach(x=>{const active=x===btn;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});render();}));
  const handleGridClick=e=>{
    const fav=e.target.closest('[data-fav]');
    if(fav){
      const id=fav.dataset.fav; const nowFav=!favorites.has(id);
      if(nowFav) favorites.add(id); else favorites.delete(id);
      saveFavorites();
      fav.classList.toggle('is-favorite',nowFav);
      fav.setAttribute('aria-pressed',String(nowFav));
      fav.setAttribute('aria-label',`${nowFav?'Retirer des':'Ajouter aux'} favoris`);
      $('favoritesStat').textContent=nf.format(favorites.size);
      $('favoritesCount').textContent=nf.format(favorites.size);
      if(activeQuick==='favorites') render();
      return;
    }
    const open=e.target.closest('[data-open]'); if(open) openDetail(open.dataset.open);
  };
  $('cardGrid').addEventListener('click',handleGridClick);
  $('cfGrid').addEventListener('click',handleGridClick);
  document.addEventListener('click',e=>{
    const recolorBtn=e.target.closest('[data-recolor]');
    if(recolorBtn){const id=recolorBtn.dataset.recolor; const item=byId.get(id); if(item) openRecolor(item);}
  });
  $('loadMore').addEventListener('click',()=>{shown+=PAGE_SIZE;render();});
  $('resetFilters').addEventListener('click',resetFilters);
  $('backupButton').addEventListener('click',exportBackup);
  $('restoreButton').addEventListener('click',()=>$('restoreInput').click());
  $('restoreInput').addEventListener('change',restoreBackup);
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('searchInput').focus();}});
  const detailDialog=$('detailDialog');
  detailDialog.addEventListener('click',e=>{
    if (e.target!==detailDialog) return;
    const r=detailDialog.getBoundingClientRect();
    const inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    if (!inside) detailDialog.close();
  });
  $('tabCatalog').addEventListener('click',()=>setShopView('catalog'));
  $('tabCurseforge').addEventListener('click',()=>setShopView('curseforge'));
  $('curseforgeSaveBtn').addEventListener('click',async()=>{ const ok=await saveCurseForgeKey(); if(ok){ cfSyncUI(); await loadCurseForge(); } });
  $('curseforgeKeyInput').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); $('curseforgeSaveBtn').click(); } });
  $('curseforgeRefresh').addEventListener('click',()=>{ cfLoadedOnce=false; loadCurseForge(); });
  $('curseforgeChangeKey').addEventListener('click',()=>{
    $('cfSetup').hidden=false; $('cfControls').hidden=true; $('cfClassChips').hidden=true;
    $('curseforgeChangeKey').hidden=true; $('curseforgeRefresh').hidden=true;
    const input=$('curseforgeKeyInput'); input.placeholder='Colle une nouvelle clé API ici'; input.focus();
  });
  $('curseforgeSortSelect').addEventListener('change',()=>{ cfLoadedOnce=false; loadCurseForge(); });
  $('curseforgeQueryInput').addEventListener('input',()=>{ clearTimeout(cfQueryTimer); cfQueryTimer=setTimeout(()=>{ if(curseforgeKey){ cfLoadedOnce=false; loadCurseForge(); } },350); });
  document.querySelectorAll('[data-cf-class]').forEach(btn=>btn.addEventListener('click',()=>{
    cfClassFilter=btn.dataset.cfClass;
    document.querySelectorAll('[data-cf-class]').forEach(x=>{const active=x===btn;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});
    cfLoadedOnce=false; loadCurseForge();
  }));
}
async function exportBackup() {
  const [thumbRows,matchRows]=await Promise.all([idbGetAll('thumbs'),idbGetAll('matches')]);
  const payload={version:1,exportedAt:new Date().toISOString(),favorites:[...favorites],notes:[...notes],matches:matchRows,thumbnailInfo:thumbRows.map(({id,type,group,instance,bytes})=>({id,type,group,instance,bytes}))};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='oobega-sauvegarde.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1500);
  showToast('Sauvegarde JSON exportée. Pour les images, garde aussi le cache du jeu.');
}
async function restoreBackup(e) {
  const file=e.target.files?.[0]; e.target.value=''; if(!file) return;
  try {
    if (file.size > 25 * 1024 * 1024) throw new Error('La sauvegarde dépasse la limite de 25 Mo.');
    const data=JSON.parse(await file.text());
    if(data.version!==1) throw new Error('Version de sauvegarde inconnue');
    const validIds=new Set(byId.keys());
    favorites=new Set((Array.isArray(data.favorites)?data.favorites:[]).filter(id=>validIds.has(id)));
    notes=new Map((Array.isArray(data.notes)?data.notes:[]).filter(entry=>Array.isArray(entry)&&entry.length===2&&validIds.has(entry[0])&&typeof entry[1]==='string').map(([id,note])=>[id,note.slice(0,4000)]));
    await idbPut('prefs',{key:'favorites',value:[...favorites]}); await idbPut('prefs',{key:'notes',value:[...notes]});
    if(Array.isArray(data.matches)){const valid=data.matches.filter(m=>m&&byId.has(m.itemId)&&byId.get(m.itemId).filename===m.filename&&Array.isArray(m.thumbIds));await idbClear('matches'); for(let i=0;i<valid.length;i+=200) await idbPutBatch('matches',valid.slice(i,i+200));}
    await loadLocalData(); updateStats(); render(); showToast('Sauvegarde restaurée. Réimporte le cache si les images ne sont pas présentes dans ce navigateur.');
  } catch(err) { showToast(`Sauvegarde impossible : ${err.message}`); }
}

// ============================================================================
// OUTIL RECOLORER — inspiré par Mod Collective Recolor Tool
// Choisir une création → ajuster les couleurs → exporter .package
// Tout reste local, aucun fichier n'est modifié ni téléversé.
// ============================================================================

const TYPE_COLOR_SWATCH = 0x00B2D882; // Sims 4 color swatch resource type

let recolorFile = null;
let recolorEntries = [];
let recolorSwatches = [];
let recolorModifiedBlobs = new Map();
let recolorPreviewUrl = null;
let recolorColorTimer = null;

async function openRecolor(item) {
  const match = matches.get(item.id);
  if (!match) { showToast('Ce CC doit être détecté dans tes Mods pour être recoloré.'); return; }

  $('recolorBody').innerHTML = `
    <div class="recolor-header">
      <div>
        <h3 class="recolor-title">Recolorer « ${escapeHtml(item.title)} »</h3>
        <p class="recolor-subtitle">Sélectionne le fichier .package d'origine, ajuste les couleurs et exporte ton look.</p>
      </div>
    </div>
    <div class="recolor-body">
      <div class="recolor-sidebar">
        <div class="recolor-panel">
          <h4>Fichier source</h4>
          <div class="recolor-file-wrap">
            <label class="recolor-file-label" for="recolorFileInput">
              <svg class="icon" aria-hidden="true"><use href="#i-folder-01"></use></svg> Choisir le .package
            </label>
            <input id="recolorFileInput" type="file" accept=".package" hidden>
            <div class="recolor-file-name" id="recolorFileName">Aucun fichier sélectionné</div>
          </div>
          <div class="recolor-swatches" id="recolorSwatchesList"></div>
          <div class="recolor-empty" id="recolorEmpty" hidden>
            <svg class="icon" aria-hidden="true"><use href="#i-help-circle"></use></svg>
            <p>Aucune couleur détectée</p>
          </div>
        </div>
      </div>
      <div class="recolor-preview">
        <div class="recolor-preview-wrap" id="recolorPreviewWrap">
          <div class="recolor-preview-label">Aperçu du fichier modifié</div>
          <img class="recolor-preview-image" id="recolorPreviewImage" src="" alt="Aperçu">
          <div class="recolor-actions">
            <button type="button" class="recolor-btn recolor-btn-secondary" id="recolorResetBtn" disabled>Réinitialiser</button>
            <button type="button" class="recolor-btn recolor-btn-primary" id="recolorExportBtn" disabled>Exporter .package</button>
          </div>
          <div class="recolor-status" id="recolorStatus">Prêt</div>
        </div>
      </div>
    </div>
  `;

  $('recolorFileInput').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    await loadRecolorPackage(file);
  });
  $('recolorResetBtn').addEventListener('click', resetRecolor);
  $('recolorExportBtn').addEventListener('click', exportRecolorPackage);

  // Cleanup on dialog close
  $('recolorDialog').addEventListener('close', cleanupRecolor, { once: true });

  $('recolorDialog').showModal();
}

function cleanupRecolor() {
  if (recolorPreviewUrl) { URL.revokeObjectURL(recolorPreviewUrl); recolorPreviewUrl = null; }
  if (recolorColorTimer) { clearTimeout(recolorColorTimer); recolorColorTimer = null; }
  recolorModifiedBlobs.clear();
  recolorFile = null;
  recolorEntries = [];
  recolorSwatches = [];
}

async function loadRecolorPackage(file) {
  recolorFile = file;
  $('recolorFileName').textContent = file.name;
  $('recolorStatus').textContent = 'Lecture du fichier…';

  try {
    const entries = await readIndex(file);
    recolorEntries = entries;

    // Detect color swatches by Sims 4 resource type
    const swatchEntries = entries.filter(e => e.type === TYPE_COLOR_SWATCH && e.compressedSize > 0);
    recolorSwatches = swatchEntries.map((e, i) => ({
      resourceId: resourceId(e.type, e.group, instanceHex(e.hi, e.lo)),
      type: e.type, group: hex32(e.group), instance: instanceHex(e.hi, e.lo),
      blob: null, originalColor: null, currentColor: null, index: i, entry: e
    }));

    // Extract each swatch blob and detect its color
    for (const swatch of recolorSwatches) {
      const entry = swatch.entry;
      if (entry) {
        const blob = await extractResource(file, entry);
        swatch.blob = blob;
        const arrayBuffer = await blob.arrayBuffer();
        const color = detectColorFromBytes(new Uint8Array(arrayBuffer));
        swatch.originalColor = color;
        swatch.currentColor = color;
      }
    }

    recolorModifiedBlobs.clear();
    renderRecolor();
    $('recolorStatus').textContent = `${recolorSwatches.length} couleur(s) détectée(s)`;

  } catch (err) {
    showToast(`Impossible de lire le fichier : ${err.message}`);
    $('recolorStatus').textContent = 'Erreur de lecture.';
  }
}

function detectColorFromBytes(bytes) {
  if (bytes.length < 4) return null;
  // Look for the first meaningful non-black/non-white RGB triplet
  const limit = Math.min(bytes.length - 3, 128);
  for (let offset = 0; offset < limit; offset++) {
    const r = bytes[offset], g = bytes[offset + 1], b = bytes[offset + 2];
    // Skip black, white, and common null padding
    if ((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) continue;
    if (r > 240 && g > 240 && b > 240) continue; // near-white
    if (r < 15 && g < 15 && b < 15) continue; // near-black
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }
  return null;
}

function renderRecolor() {
  const list = $('recolorSwatchesList');
  const empty = $('recolorEmpty');

  if (!recolorSwatches.length) {
    list.hidden = true;
    empty.hidden = false;
    return;
  }
  list.hidden = false;
  empty.hidden = true;

  list.innerHTML = recolorSwatches.map((swatch, i) => {
    const isModified = recolorModifiedBlobs.has(swatch.resourceId);
    const color = swatch.currentColor || '#ffffff';
    return `
      <div class="recolor-swatch ${isModified ? 'modified' : ''}">
        <label class="recolor-swatch-label">
          <span class="recolor-swatch-visually-hidden">Nuance #${i + 1}, couleur actuelle ${color}</span>
          <input type="color" class="recolor-color-input" value="${color}" data-index="${i}"
            aria-label="Couleur de la nuance #${i + 1}">
        </label>
        <div class="recolor-swatch-info">
          <div class="recolor-swatch-name">Nuance #${i + 1}</div>
          <div class="recolor-swatch-type">Type ${hex32(swatch.type)}, ${(swatch.blob?.size || 0)} octets</div>
        </div>
        <button type="button" class="recolor-reset-btn" data-index="${i}" title="Réinitialiser cette nuance" aria-label="Réinitialiser la nuance #${i + 1}">
          <svg class="icon" aria-hidden="true"><use href="#i-refresh"></use></svg>
        </button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.recolor-color-input').forEach(input => {
    input.addEventListener('input', e => {
      const idx = Number(e.target.dataset.index);
      const color = e.target.value;
      recolorSwatches[idx].currentColor = color;
      if (recolorColorTimer) clearTimeout(recolorColorTimer);
      recolorColorTimer = setTimeout(() => {
        applyRecolorColor(idx, color);
        updateRecolorUI();
      }, 150);
    });
  });

  list.querySelectorAll('.recolor-reset-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const idx = Number(e.target.dataset.index);
      const swatch = recolorSwatches[idx];
      swatch.currentColor = swatch.originalColor || '#ffffff';
      recolorModifiedBlobs.delete(swatch.resourceId);
      e.target.closest('.recolor-swatch').querySelector('.recolor-color-input').value = swatch.currentColor;
      if (recolorColorTimer) clearTimeout(recolorColorTimer);
      updateRecolorUI();
    });
  });

  updateRecolorUI();
}

async function applyRecolorColor(index, colorHex) {
  const swatch = recolorSwatches[index];
  if (!swatch.blob) return;

  const r = parseInt(colorHex.slice(1, 3), 16);
  const g = parseInt(colorHex.slice(3, 5), 16);
  const b = parseInt(colorHex.slice(5, 7), 16);

  const blob = swatch.blob;
  const type = blob.type || '';

  if (type.startsWith('image/')) {
    const modifiedBlob = await applyColorTintToImage(blob, r, g, b);
    recolorModifiedBlobs.set(swatch.resourceId, modifiedBlob);
  } else {
    const modifiedBlob = await modifyColorBytes(blob, r, g, b);
    recolorModifiedBlobs.set(swatch.resourceId, modifiedBlob);
  }

  // Update preview with first modified image
  const firstModified = [...recolorModifiedBlobs.values()][0];
  if (firstModified && firstModified.type.startsWith('image/')) {
    if (recolorPreviewUrl) URL.revokeObjectURL(recolorPreviewUrl);
    recolorPreviewUrl = URL.createObjectURL(firstModified);
    $('recolorPreviewImage').src = recolorPreviewUrl;
  }
}

async function applyColorTintToImage(blob, r, g, b) {
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 64;
      canvas.height = img.naturalHeight || 64;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = Math.min(255, Math.floor(data[i] * r / 255));
        data[i + 1] = Math.min(255, Math.floor(data[i + 1] * g / 255));
        data[i + 2] = Math.min(255, Math.floor(data[i + 2] * b / 255));
      }
      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob(modBlob => {
        URL.revokeObjectURL(url);
        resolve(modBlob || blob);
      }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(blob); };
    img.src = url;
  });
}

async function modifyColorBytes(blob, r, g, b) {
  const ab = await blob.arrayBuffer();
  const modified = new Uint8Array(ab);
  let replaced = false;
  // Replace all non-black/non-white RGB triplets with the target color
  for (let i = 0; i < modified.length - 2; i++) {
    const cr = modified[i], cg = modified[i + 1], cb = modified[i + 2];
    if ((cr === 0 && cg === 0 && cb === 0) || (cr === 255 && cg === 255 && cb === 255)) continue;
    if (cr > 240 && cg > 240 && cb > 240) continue;
    if (cr < 15 && cg < 15 && cb < 15) continue;
    modified[i] = r; modified[i + 1] = g; modified[i + 2] = b;
    replaced = true;
  }
  if (!replaced) {
    // Fallback: set first 3 bytes
    modified[0] = r; modified[1] = g; modified[2] = b;
  }
  return new Blob([modified], { type: blob.type || 'application/octet-stream' });
}

function updateRecolorUI() {
  const hasModifications = recolorModifiedBlobs.size > 0;
  $('recolorResetBtn').disabled = !hasModifications;
  $('recolorExportBtn').disabled = !hasModifications;

  document.querySelectorAll('.recolor-swatch').forEach((el, i) => {
    const swatch = recolorSwatches[i];
    if (recolorModifiedBlobs.has(swatch.resourceId)) el.classList.add('modified');
    else el.classList.remove('modified');
  });
}

function resetRecolor() {
  recolorModifiedBlobs.clear();
  recolorSwatches.forEach(swatch => {
    swatch.currentColor = swatch.originalColor || '#ffffff';
  });
  if (recolorPreviewUrl) { URL.revokeObjectURL(recolorPreviewUrl); recolorPreviewUrl = null; }
  $('recolorPreviewImage').src = '';
  renderRecolor();
  showToast('Modifications réinitialisées.');
}

async function exportRecolorPackage() {
  if (!recolorFile || recolorModifiedBlobs.size === 0) return;
  $('recolorStatus').textContent = 'Création du fichier…';

  try {
    const newPackage = await buildModifiedPackage();
    const url = URL.createObjectURL(newPackage);
    const a = document.createElement('a');
    a.href = url;
    a.download = recolorFile.name.replace(/\.package$/i, '_recolore.package');
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Fichier .package recoloré exporté.');
    $('recolorStatus').textContent = 'Export terminé.';
  } catch (err) {
    showToast(`Erreur lors de l'export : ${err.message}`);
    $('recolorStatus').textContent = 'Erreur d\'export.';
  }
}

async function buildModifiedPackage() {
  // Read original file fully
  const originalData = await recolorFile.arrayBuffer();
  const headerBytes = new Uint8Array(originalData.slice(0, 96));
  const h = new DataView(headerBytes.buffer, headerBytes.byteOffset, headerBytes.byteLength);

  const count = h.getUint32(0x24, true);
  const shortOffset = h.getUint32(0x28, true);
  const indexSize = h.getUint32(0x2c, true);

  // Re-read index from original to get entry details
  const indexBuffer = await recolorFile.slice(shortOffset, shortOffset + indexSize).arrayBuffer();
  const v = new DataView(indexBuffer);
  const flags = v.getUint32(0, true);
  let p = 4;
  const constants = {};
  for (const [bit, name] of [[1, 'type'], [2, 'group'], [4, 'hi']]) {
    if (flags & bit) { constants[name] = v.getUint32(p, true); p += 4; }
  }

  // Collect all resources (original or modified)
  const resources = [];
  for (let i = 0; i < count; i++) {
    const e = {};
    for (const [bit, name] of [[1, 'type'], [2, 'group'], [4, 'hi']]) {
      if (Object.hasOwn(constants, name)) e[name] = constants[name];
      else { e[name] = v.getUint32(p, true); p += 4; }
    }
    e.lo = v.getUint32(p, true); p += 4;
    e.offset = v.getUint32(p, true); p += 4;
    const compressed = v.getUint32(p, true); p += 4;
    e.compressedSize = compressed & 0x7fffffff;
    e.extended = !!(compressed & 0x80000000);
    e.uncompressedSize = v.getUint32(p, true); p += 4;
    if (e.extended) { e.compression = v.getUint16(p, true); e.committed = v.getUint16(p + 2, true); p += 4; }
    else { e.compression = 0; e.committed = 0; }

    const resourceIdStr = resourceId(e.type, e.group, instanceHex(e.hi, e.lo));
    const modifiedBlob = recolorModifiedBlobs.get(resourceIdStr);

    if (modifiedBlob) {
      resources.push({ entry: e, data: await modifiedBlob.arrayBuffer(), isModified: true });
    } else {
      // Write unmodified resources as raw bytes from the file (preserves original compression)
      const raw = await recolorFile.slice(e.offset, e.offset + e.compressedSize).arrayBuffer();
      resources.push({ entry: e, data: raw, isModified: false });
    }
  }

  // Build new DBPF
  const newResources = [];
  let dataCursor = 96; // After header
  const indexChunks = [uint32ToBytes(flags)];

  for (const res of resources) {
    // Type, group, hi (skip if constant)
    for (const [bit, name] of [[1, 'type'], [2, 'group'], [4, 'hi']]) {
      if (Object.hasOwn(constants, name)) continue;
      const val = res.entry[name];
      indexChunks.push(uint32ToBytes(val));
    }
    // lo
    indexChunks.push(uint32ToBytes(res.entry.lo));
    // offset
    indexChunks.push(uint32ToBytes(dataCursor));
    const dataLen = res.data.byteLength;
    const isModified = res.isModified;

    // For modified resources: write uncompressed (compression=0, no extended)
    // For unmodified: preserve original compression flags
    let compFlag;
    let compression;
    let committed;
    if (isModified) {
      compFlag = 0; // uncompressed
      compression = 0;
      committed = 0;
    } else {
      compFlag = res.entry.extended ? 0x80000000 : 0;
      compression = res.entry.compression || 0;
      committed = res.entry.committed || 0;
    }

    // compressed size + extended flag
    indexChunks.push(uint32ToBytes(dataLen | compFlag));
    // uncompressed size
    indexChunks.push(uint32ToBytes(dataLen));
    // extended metadata (only if extended flag is set)
    if (res.entry.extended && !isModified) {
      indexChunks.push(uint16ToBytes(compression));
      indexChunks.push(uint16ToBytes(committed));
    }

    newResources.push(res.data);
    dataCursor += dataLen;
  }
  const indexPayload = concatChunks(indexChunks);

  // Update header: count and index size
  const newHeader = new Uint8Array(headerBytes);
  newHeader[0x24] = count & 0xff; newHeader[0x25] = (count >> 8) & 0xff;
  newHeader[0x26] = (count >> 16) & 0xff; newHeader[0x27] = (count >> 24) & 0xff;
  newHeader[0x28] = 0x60 & 0xff; newHeader[0x29] = (0x60 >> 8) & 0xff;
  newHeader[0x2a] = (0x60 >> 16) & 0xff; newHeader[0x2b] = (0x60 >> 24) & 0xff;
  newHeader[0x2c] = indexPayload.length & 0xff; newHeader[0x2d] = (indexPayload.length >> 8) & 0xff;
  newHeader[0x2e] = (indexPayload.length >> 16) & 0xff; newHeader[0x2f] = (indexPayload.length >> 24) & 0xff;

  // Concatenate: header + index + resources
  const parts = [newHeader, indexPayload, ...newResources];
  const totalSize = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const result = new Uint8Array(totalSize);
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.byteLength; }

  return new Blob([result], { type: 'application/octet-stream' });
}

function uint32ToBytes(n) {
  return new Uint8Array([n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff]);
}
function uint16ToBytes(n) {
  return new Uint8Array([n & 0xff, (n >> 8) & 0xff]);
}
function concatChunks(chunks) {
  let total = 0;
  for (const chunk of chunks) total += chunk.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.length; }
  return out;
}

// Add "Recolorer" button to detail view for installed items
function recolorButtonMarkup(item) {
  const match = matches.get(item.id);
  if (!match) return '';
  return `<button type="button" class="recolor-detail-btn" data-recolor="${escapeHtml(item.id)}" title="Ouvrir l'outil Recolorer" aria-label="Ouvrir l'outil Recolorer pour ${escapeHtml(item.title)}">${iconUse('refresh','icon recolor-icon')}<span>Recolorer</span></button>`;
}

async function start() {
  try {
    db=await openDB();
    const catalogueParts = Array.from({length:6}, (_,i)=>`./assets/catalogue-${String(i+1).padStart(2,'0')}.ndjson`);
    const responses = await Promise.all(catalogueParts.map(url=>fetch(url)));
    const failed = responses.findIndex(r=>!r.ok);
    if (failed >= 0) throw new Error(`Catalogue incomplet : ${catalogueParts[failed]} introuvable`);
    const lines = await Promise.all(responses.map(r=>r.text()));
    catalog = lines.flatMap(part=>part.split('\n').filter(Boolean).map(line=>JSON.parse(line)));
    if (catalog.length !== 5084) throw new Error(`Catalogue incomplet : ${catalog.length} entrées chargées au lieu de 5 084`);
    const filenames=catalog.map(x=>normName(x.filename));
    const ids=catalog.map(x=>x.id);
    if (new Set(filenames).size!==catalog.length || new Set(ids).size!==catalog.length) throw new Error('Le catalogue contient des noms de fichiers ou des identifiants en doublon.');
    for (const item of catalog) item._searchText=normName([item.title,item.filename,item.creator,item.category,item.subcategory,item.description].join(' '));
    reviewCountValue=catalog.filter(x=>x.status!=='confirmed').length;
    byFilename=new Map(catalog.map(x=>[normName(x.filename),x])); byId=new Map(catalog.map(x=>[x.id,x]));
    await loadLocalData(); mergeCurseForgeIntoCatalog(); populateFilters(); initEvents(); updateStats(); render(); cfSyncUI(); renderCurseForge();
    loadPreviewIndex().then(()=>{ if (previewIndex.size) { updateStats(); render(); } }).catch(()=>{});
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js?v=20261227-3', { updateViaCache: 'none' }).then(registration => registration.update()).catch(()=>{});
  } catch(err) {
    console.error(err); document.body.innerHTML=`<main style="padding:40px;font-family:system-ui"><h1>Oobega n’a pas pu démarrer</h1><p>${escapeHtml(err.message)}</p><p>Ouvre le site via son serveur local ou son adresse HTTPS, et vérifie que le dossier <code>assets</code> est présent.</p></main>`;
  }
}
start();