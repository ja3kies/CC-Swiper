import { invoke } from '@tauri-apps/api/tauri';
import { listen } from '@tauri-apps/api/event';
const $=id=>document.getElementById(id);
let bytes=null,items=[],selected=null,original='#7AC943',name='';
const say=(s,t='info')=>{$('status').textContent=s;$('status').dataset.type=t};
const valid=s=>/^#[0-9a-f]{6}$/i.test(s);
function setColor(c){if(!valid(c))return;$('picker').value=c;$('hexinput').value=c.toUpperCase();$('hex').textContent=c.toUpperCase();$('preview').style.background=c}
function render(){$('swatches').replaceChildren();$('count').textContent=items.length+' ressource(s)';if(!items.length){$('swatches').textContent='Aucun swatch de couleur détecté.';return}for(const s of items){const b=document.createElement('button');b.className='swatch'+(selected===s.index?' active':'');const dot=document.createElement('i');dot.style.background=s.current_color||'#999';const txt=document.createElement('span');const strong=document.createElement('b');strong.textContent='Swatch '+(s.index+1);const small=document.createElement('small');small.textContent=s.resource_id;txt.append(strong,small);b.append(dot,txt);b.onclick=()=>select(s.index);$('swatches').append(b)}}
function select(i){selected=i;const s=items.find(x=>x.index===i);if(!s)return;original=s.current_color||'#FFFFFF';$('empty').hidden=true;$('detail').hidden=false;$('sid').textContent='Swatch '+(i+1);$('rid').textContent=s.resource_id;$('original').textContent='Originale détectée : '+(s.current_color||'indéterminée');setColor(original);render()}
async function load(f){if(!f)return;if(!f.name.toLowerCase().endsWith('.package'))return say('Sélectionne un fichier .package.','error');try{say('Analyse du package…');bytes=Array.from(new Uint8Array(await f.arrayBuffer()));name=f.name;items=await invoke('inspect_package',{bytes});selected=null;$('filename').textContent=name;$('meta').textContent=(f.size/1048576).toFixed(2)+' Mo · Analyse locale';$('workspace').hidden=false;$('empty').hidden=false;$('detail').hidden=true;render();say(items.length+' swatch(s) détecté(s).','success')}catch(e){bytes=null;say('Erreur de lecture : '+String(e),'error')}}
$('open').onclick=()=>$('file').click();$('change').onclick=()=>$('file').click();$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};$('drop').onclick=()=>$('file').click();$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}};$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('drag')};$('drop').ondragleave=()=>$('drop').classList.remove('drag');$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('drag');load(e.dataTransfer.files[0])};$('picker').oninput=e=>setColor(e.target.value);$('hexinput').onchange=e=>valid(e.target.value)?setColor(e.target.value):(say('Format attendu : #RRGGBB','error'),e.target.value=$('picker').value);$('reset').onclick=()=>setColor(original);
$('apply').onclick=async()=>{if(!bytes||selected===null)return say('Sélectionne une nuance.','error');try{$('apply').disabled=true;say('Recoloration en cours…');const out=await invoke('recolor_package_command',{bytes,swatchIndex:selected,color:$('picker').value});const blob=new Blob([new Uint8Array(out)],{type:'application/octet-stream'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name.replace(/\.package$/i,'')+'-recolor-'+$('picker').value.slice(1)+'.package';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);say('Package recoloré exporté. L’original est intact.','success')}catch(e){say('Échec : '+String(e),'error')}finally{$('apply').disabled=false}};


// TSR clipboard intake and catalogue inbox.
let clipboardWatching = false;
function renderTsrInbox(entries) {
  const root = $('tsr-items');
  if (!root) return;
  root.replaceChildren();
  if (!entries?.length) {
    const empty = document.createElement('p');
    empty.className = 'tsr-empty';
    empty.textContent = 'Aucun lien TSR enregistré pour le moment.';
    root.append(empty);
    return;
  }
  for (const item of entries) {
    const row = document.createElement('article');
    row.className = 'tsr-item';
    const title = document.createElement('strong');
    title.textContent = item.title || `The Sims Resource · #${item.itemId}`;
    const meta = document.createElement('small');
    meta.textContent = [item.creator, item.category, item.status === 'downloaded' ? 'Fichier téléchargé' : 'Lien enregistré'].filter(Boolean).join(' · ');
    const link = document.createElement('a');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = 'Voir sur TSR ↗';
    const download = document.createElement('a');
    download.href = item.url + (item.url.includes('?') ? '&' : '?') + 'cc-swiper-download=1';
    download.target = '_blank';
    download.rel = 'noreferrer';
    download.className = 'tsr-download-link';
    download.textContent = item.status === 'downloaded' ? 'Téléchargé · Télécharger à nouveau' : '↓ Télécharger dans CC-Swiper';
    row.append(title, meta, link, download);
    if (item.downloadPath) {
      const file = document.createElement('small');
      file.className = 'tsr-file';
      file.textContent = item.downloadPath;
      row.append(file);
    }
    root.append(row);
  }
}
async function refreshTsrInbox() {
  try { renderTsrInbox(await invoke('get_tsr_inbox')); }
  catch (error) { console.warn('TSR inbox unavailable:', error); }
}
$('clipboard-watch')?.addEventListener('click', async () => {
  const button = $('clipboard-watch');
  try {
    if (!clipboardWatching) {
      await invoke('start_tsr_clipboard_monitor');
      clipboardWatching = true;
      button.textContent = 'Surveillance activée';
      button.classList.add('watching');
      say('Surveillance du presse-papiers activée. Copie un lien TSR.', 'success');
    } else {
      await invoke('stop_tsr_clipboard_monitor');
      clipboardWatching = false;
      button.textContent = 'Activer la surveillance';
      button.classList.remove('watching');
      say('Surveillance du presse-papiers arrêtée.');
    }
  } catch (error) { say('Impossible de surveiller le presse-papiers : ' + String(error), 'error'); }
});
refreshTsrInbox();
setInterval(refreshTsrInbox, 3000);
listen('tsr-item-captured', event => {
  refreshTsrInbox();
  const item = event.payload;
  say(`Lien TSR ajouté à la bibliothèque (#${item.itemId}).`, 'success');
});
