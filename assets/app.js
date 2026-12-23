'use strict';

const DB_NAME = 'cc-vault-local';
const DB_VERSION = 1;
const TYPE_CASP = 0x034AEECB;
const TYPE_COBJ = 0x319E4F1D;
const THUMB_TYPES = new Set([0x3C1AF1F2, 0x3C2A8647, 0x5B282D45, 0x8E71065D, 0x9C925813, 0xCD9DE247]);
const TYPE_CAS_THUMB = 0x3C1AF1F2;
const TYPE_BUY_THUMB = 0x3C2A8647;
const PAGE_SIZE = 48;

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
let activeQuick = 'all';
let visibleItems = [];
let shown = PAGE_SIZE;
let toastTimer;

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat('fr-FR');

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
    },(done,total)=>setProgress(`Extraction des aperçus · ${nf.format(done)} / ${nf.format(total)}`,done/total*100));
    if (!extracted.length) throw new Error('Les ressources images n’ont pas pu être décodées.');
    await idbClear('thumbs');
    for (let i=0;i<extracted.length;i+=160) await idbPutBatch('thumbs',extracted.slice(i,i+160));
    await loadLocalData();
    await rematchStoredPackages();
    const cas=extracted.filter(e=>e.type===TYPE_CAS_THUMB).length;
    $('cacheStatus').textContent=`${nf.format(extracted.length)} miniatures importées · ${nf.format(cas)} CAS`;
    $('cacheStep').classList.add('complete');
    finishProgress(); updateStats(); render();
    showToast(`${nf.format(extracted.length)} aperçus importés dans le navigateur.`);
  } catch(err) {
    finishProgress(); $('cacheStatus').textContent='Échec de l’import'; showToast(`Import impossible : ${err.message}`);
  }
}

async function scanMods(fileList) {
  const files=Array.from(fileList).filter(f=>/\.(package|ts4script)$/i.test(f.name));
  if (!files.length) { showToast('Aucun fichier .package ou .ts4script trouvé dans le dossier choisi.'); return; }
  const known=files.filter(f=>byFilename.has(normName(f.name)));
  const uniqueFiles=Array.from(new Map(known.map(f=>[normName(f.name),f])).values());
  if (!uniqueFiles.length) {
    $('modsStatus').textContent=`${nf.format(files.length)} fichiers lus · aucun nom ne correspond au catalogue`;
    showToast('Aucun nom de fichier du dossier ne correspond aux 5 084 fiches du catalogue.'); return;
  }
  $('modsStatus').textContent=`Scan de ${nf.format(uniqueFiles.length)} fichiers indexés…`;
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
  },(done,total)=>setProgress(`Scan du dossier Mods · ${nf.format(done)} / ${nf.format(total)}`,done/total*100));
  for (let i=0;i<toSave.length;i+=200) await idbPutBatch('matches',toSave.slice(i,i+200));
  await loadLocalData(); finishProgress();
  $('modsStatus').textContent=`${nf.format(matchedNames)} fichiers reconnus · ${nf.format(withImages)} avec aperçu${parseErrors?` · ${parseErrors} erreurs`:''}`;
  $('modsStep').classList.add('complete');
  updateStats(); render();
  showToast(`${nf.format(matchedNames)} fichiers du catalogue reconnus, ${nf.format(withImages)} avec aperçu.`);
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
function escapeHtml(s) { return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function escapeAttr(s) { return escapeHtml(s).replace(/`/g,'&#96;'); }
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
function itemHasPreview(item) { return (matches.get(item.id)?.thumbIds||[]).some(id=>thumbsById.has(id)); }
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
      const hay=normName([item.title,item.filename,item.creator,item.category,item.subcategory,item.description].join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort=$('sortSelect').value;
  rows.sort((a,b)=>{
    const av=sort==='creator'?a.creator:sort==='category'?a.category:sort==='filename'?a.filename:a.title;
    const bv=sort==='creator'?b.creator:sort==='category'?b.category:sort==='filename'?b.filename:b.title;
    return String(av).localeCompare(String(bv),'fr',{sensitivity:'base',numeric:true});
  });
  return rows;
}
function cardMarkup(item) {
  const match=matches.get(item.id); const ids=(match?.thumbIds||[]).filter(id=>thumbsById.has(id));
  const first=ids[0]; const img=first?`<img src="${getThumbUrl(first)}" alt="Aperçu de ${escapeAttr(item.title)}" loading="lazy">`:`<div class="placeholder"><div class="placeholder-mark">${escapeHtml((item.category||'CC').slice(0,1))}</div><small>${match?'PAS D’APERÇU DANS LE CACHE':'APERÇU NON ASSOCIÉ'}</small></div>`;
  const statusLabel=item.status==='confirmed'?'Confirmé':item.status==='lead'?'Piste':'À vérifier';
  return `<article class="cc-card">
    <button class="card-open" data-open="${item.id}" aria-label="Ouvrir la fiche ${escapeAttr(item.title)}">
      <div class="card-media">${img}${match?'<span class="installed-tag">DANS MODS</span>':''}${ids.length>1?`<span class="media-counter">${ids.length} aperçus</span>`:''}</div>
      <div class="card-content"><div class="card-meta"><span>${escapeHtml(item.category)}</span><span>${escapeHtml(item.creator||'Non identifié')}</span></div><h3>${escapeHtml(item.title)}</h3><div class="card-filename">${escapeHtml(item.filename)}</div><div class="card-bottom"><span class="status ${escapeAttr(item.status)}">${statusLabel}</span><span class="card-preview-state">${ids.length?'Aperçu disponible':'Sans aperçu'}</span></div></div>
    </button>
    <button class="favorite-button ${favorites.has(item.id)?'is-favorite':''}" data-fav="${item.id}" aria-label="${favorites.has(item.id)?'Retirer des':'Ajouter aux'} favoris">${favorites.has(item.id)?'★':'☆'}</button>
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
  $('favoritesCount').textContent=nf.format(favorites.size);
  $('withPreviewCount').textContent=nf.format(catalog.filter(itemHasPreview).length);
  $('withInstalledCount').textContent=nf.format(matches.size);
  $('reviewCount').textContent=nf.format(catalog.filter(x=>x.status!=='confirmed').length);
}
function updateStats() {
  $('totalStat').textContent=nf.format(catalog.length);
  $('previewStat').textContent=nf.format(catalog.filter(itemHasPreview).length);
  $('installedStat').textContent=nf.format(matches.size);
}
function openDetail(id) {
  const item=byId.get(id); if (!item) return;
  const match=matches.get(id); const ids=(match?.thumbIds||[]).filter(x=>thumbsById.has(x));
  const first=ids[0];
  const links=item.links||[];
  const body=$('detailBody');
  body.innerHTML=`<div class="detail-layout">
    <div class="detail-gallery"><div class="detail-main-image" id="detailMainImage">${first?`<img src="${getThumbUrl(first)}" alt="Aperçu ${escapeAttr(item.title)}">`:'<div class="placeholder"><div class="placeholder-mark">'+escapeHtml((item.category||'CC').slice(0,1))+'</div><small>APERÇU NON DISPONIBLE</small></div>'}</div><div class="detail-thumbs">${ids.map((x,i)=>`<button data-thumb="${escapeAttr(x)}" class="${i===0?'active':''}" aria-label="Afficher l’aperçu ${i+1}"><img src="${getThumbUrl(x)}" alt=""></button>`).join('')}</div></div>
    <div class="detail-info"><p class="eyebrow">FICHE DU CONTENU</p><h2>${escapeHtml(item.title)}</h2><p class="detail-description">${escapeHtml(item.description||'Aucune description renseignée.')}</p><div class="detail-tags"><span class="detail-tag">${escapeHtml(item.category)}</span><span class="detail-tag">${escapeHtml(item.subcategory||'Sous-catégorie inconnue')}</span><span class="detail-tag">${escapeHtml(item.creator||'Non identifié')}</span><span class="detail-tag">${match?(match.script?'Script .ts4script détecté':'Présent dans Mods'):'Non détecté dans le scan'}</span></div><div class="detail-filename">${escapeHtml(item.filename)}</div><div class="detail-actions">${links.map((x)=>`<a href="${escapeAttr(x.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.label)} ↗</a>`).join('')||'<span class="detail-footnote">Aucune source associée à cette fiche.</span>'}</div><label class="notes-label" for="detailNotes">Mes notes</label><textarea class="notes-area" id="detailNotes" placeholder="Version, recolor, priorité de mise à jour…">${escapeHtml(notes.get(id)||'')}</textarea><div class="detail-footnote">${ids.length?`${ids.length} aperçu(s) retrouvé(s) dans le cache.`:'Aucun identifiant de miniature correspondant dans le cache importé.'} Les noms de fichiers originaux ne sont jamais modifiés.</div></div>
  </div>`;
  body.querySelectorAll('[data-thumb]').forEach(btn=>btn.addEventListener('click',()=>{
    body.querySelectorAll('[data-thumb]').forEach(x=>x.classList.remove('active')); btn.classList.add('active');
    $('detailMainImage').innerHTML=`<img src="${getThumbUrl(btn.dataset.thumb)}" alt="Aperçu ${escapeAttr(item.title)}">`;
  }));
  $('detailNotes').addEventListener('change',async e=>{ notes.set(id,e.target.value); await saveNotes(); showToast('Note enregistrée localement.'); });
  $('detailDialog').showModal();
}
function resetFilters() {
  $('searchInput').value=''; $('categoryFilter').value=''; $('creatorFilter').value=''; $('statusFilter').value=''; $('sortSelect').value='title'; activeQuick='all'; shown=PAGE_SIZE;
  document.querySelectorAll('[data-quick]').forEach(b=>b.classList.toggle('active',b.dataset.quick==='all')); render();
}
function initEvents() {
  $('cacheInput').addEventListener('change',e=>{ const file=e.target.files?.[0]; if(file) importCache(file); e.target.value=''; });
  $('modsInput').addEventListener('change',e=>{ const files=e.target.files; if(files?.length) scanMods(files); });
  for (const id of ['searchInput','categoryFilter','creatorFilter','statusFilter','sortSelect']) $(id).addEventListener(id==='searchInput'?'input':'change',()=>{shown=PAGE_SIZE;render();});
  document.querySelectorAll('[data-quick]').forEach(btn=>btn.addEventListener('click',()=>{activeQuick=btn.dataset.quick;shown=PAGE_SIZE;document.querySelectorAll('[data-quick]').forEach(x=>x.classList.toggle('active',x===btn));render();}));
  $('cardGrid').addEventListener('click',e=>{
    const fav=e.target.closest('[data-fav]');
    if(fav){const id=fav.dataset.fav; favorites.has(id)?favorites.delete(id):favorites.add(id); saveFavorites(); render(); return;}
    const open=e.target.closest('[data-open]'); if(open) openDetail(open.dataset.open);
  });
  $('loadMore').addEventListener('click',()=>{shown+=PAGE_SIZE;render();});
  $('resetFilters').addEventListener('click',resetFilters);
  $('backupButton').addEventListener('click',exportBackup);
  $('restoreButton').addEventListener('click',()=>$('restoreInput').click());
  $('restoreInput').addEventListener('change',restoreBackup);
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('searchInput').focus();}});
}
async function exportBackup() {
  const [thumbRows,matchRows]=await Promise.all([idbGetAll('thumbs'),idbGetAll('matches')]);
  const payload={version:1,exportedAt:new Date().toISOString(),favorites:[...favorites],notes:[...notes],matches:matchRows,thumbnailInfo:thumbRows.map(({id,type,group,instance,bytes})=>({id,type,group,instance,bytes}))};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='cc-vault-sauvegarde.json'; a.click(); URL.revokeObjectURL(url);
  showToast('Sauvegarde JSON exportée. Pour les images, garde aussi le cache du jeu.');
}
async function restoreBackup(e) {
  const file=e.target.files?.[0]; e.target.value=''; if(!file) return;
  try {
    const data=JSON.parse(await file.text());
    if(data.version!==1) throw new Error('Version de sauvegarde inconnue');
    favorites=new Set(data.favorites||[]); notes=new Map(data.notes||[]);
    await idbPut('prefs',{key:'favorites',value:[...favorites]}); await idbPut('prefs',{key:'notes',value:[...notes]});
    if(Array.isArray(data.matches)){await idbClear('matches'); for(let i=0;i<data.matches.length;i+=200) await idbPutBatch('matches',data.matches.slice(i,i+200));}
    await loadLocalData(); updateStats(); render(); showToast('Sauvegarde restaurée. Réimporte le cache si les images ne sont pas présentes dans ce navigateur.');
  } catch(err) { showToast(`Sauvegarde impossible : ${err.message}`); }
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
    byFilename=new Map(catalog.map(x=>[normName(x.filename),x])); byId=new Map(catalog.map(x=>[x.id,x]));
    await loadLocalData(); populateFilters(); initEvents(); updateStats(); render();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});
  } catch(err) {
    console.error(err); document.body.innerHTML=`<main style="padding:40px;font-family:system-ui"><h1>CC Vault n’a pas pu démarrer</h1><p>${escapeHtml(err.message)}</p><p>Ouvre le site via son serveur local ou son adresse HTTPS, et vérifie que le dossier <code>assets</code> est présent.</p></main>`;
  }
}
start();