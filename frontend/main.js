import { invoke } from '@tauri-apps/api/tauri';

const $ = id => document.getElementById(id);
let bytes = null;
let items = [];
let selected = null;
let original = '#7AC943';
let name = '';

const say = (message, type = 'info') => {
  $('status').textContent = message;
  $('status').dataset.type = type;
};
const validColor = value => /^#[0-9a-f]{6}$/i.test(value);

function setColor(color) {
  if (!validColor(color)) return;
  $('picker').value = color;
  $('hexinput').value = color.toUpperCase();
  $('hex').textContent = color.toUpperCase();
  $('preview').style.background = color;
}

function renderSwatches() {
  $('swatches').replaceChildren();
  $('count').textContent = `${items.length} found`;
  if (!items.length) {
    $('swatches').textContent = 'No color swatches found in this package.';
    return;
  }
  for (const item of items) {
    const button = document.createElement('button');
    button.className = `swatch-row${selected === item.index ? ' selected' : ''}`;
    button.type = 'button';
    const dot = document.createElement('i');
    dot.style.background = item.current_color || '#999';
    const text = document.createElement('span');
    const title = document.createElement('b');
    title.textContent = `Swatch ${item.index + 1}`;
    const id = document.createElement('small');
    id.textContent = item.resource_id;
    text.append(title, id);
    button.append(dot, text);
    button.addEventListener('click', () => selectSwatch(item.index));
    $('swatches').append(button);
  }
}

function selectSwatch(index) {
  selected = index;
  const item = items.find(candidate => candidate.index === index);
  if (!item) return;
  original = item.current_color || '#FFFFFF';
  $('empty').hidden = true;
  $('detail').hidden = false;
  $('sid').textContent = `Swatch ${index + 1}`;
  $('rid').textContent = item.resource_id;
  $('original').textContent = `Original detected: ${item.current_color || 'unknown'}`;
  setColor(original);
  renderSwatches();
}

async function loadPackage(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.package')) {
    say('Choose a .package file.', 'error');
    return;
  }
  try {
    say('Inspecting package…');
    bytes = Array.from(new Uint8Array(await file.arrayBuffer()));
    name = file.name;
    items = await invoke('inspect_package', { bytes });
    selected = null;
    $('filename').textContent = name;
    $('meta').textContent = `${(file.size / 1048576).toFixed(2)} MB · Local analysis`;
    $('workspace').hidden = false;
    $('empty').hidden = false;
    $('detail').hidden = true;
    renderSwatches();
    say(`${items.length} color swatch(es) found.`, 'success');
  } catch (error) {
    bytes = null;
    say(`Could not inspect package: ${String(error)}`, 'error');
  }
}

const filePicker = () => $('file').click();
$('open').addEventListener('click', filePicker);
$('change').addEventListener('click', filePicker);
$('file').addEventListener('change', event => {
  loadPackage(event.target.files[0]);
  event.target.value = '';
});
$('drop').addEventListener('click', filePicker);
$('drop').addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    filePicker();
  }
});
$('drop').addEventListener('dragover', event => {
  event.preventDefault();
  $('drop').classList.add('dragging');
});
$('drop').addEventListener('dragleave', () => $('drop').classList.remove('dragging'));
$('drop').addEventListener('drop', event => {
  event.preventDefault();
  $('drop').classList.remove('dragging');
  loadPackage(event.dataTransfer.files[0]);
});
$('picker').addEventListener('input', event => setColor(event.target.value));
$('hexinput').addEventListener('change', event => {
  if (validColor(event.target.value)) setColor(event.target.value);
  else {
    say('Use the #RRGGBB color format.', 'error');
    event.target.value = $('picker').value;
  }
});
$('reset').addEventListener('click', () => setColor(original));
$('apply').addEventListener('click', async () => {
  if (!bytes || selected === null) {
    say('Choose a swatch first.', 'error');
    return;
  }
  try {
    $('apply').disabled = true;
    say('Recoloring package…');
    const output = await invoke('recolor_package_command', {
      bytes,
      swatchIndex: selected,
      color: $('picker').value
    });
    const blob = new Blob([new Uint8Array(output)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${name.replace(/\.package$/i, '')}-recolor-${$('picker').value.slice(1)}.package`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    say('Recolored package exported. The original file is unchanged.', 'success');
  } catch (error) {
    say(`Export failed: ${String(error)}`, 'error');
  } finally {
    $('apply').disabled = false;
  }
});

const destinations = {
  discover: ['Discover', 'A catalogue worth getting lost in.', 'The discovery experience will connect the existing CC catalogue, creator pages and source-aware filters.', 'CATALOGUE CONNECTION NEXT'],
  vault: ['My Vault', 'Your finds, in one place.', 'Saved items, collections and recently viewed CC will live here, with local-first storage.', 'PERSONAL LIBRARY NEXT'],
  mods: ['My Mods', 'A clearer view of your Mods folder.', 'Local scanning, thumbnail matching and reversible file management are being brought into this workspace.', 'LOCAL LIBRARY NEXT'],
  downloads: ['Downloads', 'From discovery to your game.', 'A source-aware download queue will track real files, origins, progress and recovery.', 'DOWNLOAD WORKFLOW NEXT'],
  connections: ['Connections', 'Your CC sources, connected on your terms.', 'External services will only appear here when their official APIs, permissions and account flows are verified.', 'SOURCE INTEGRATIONS NEXT'],
  settings: ['Settings', 'Make the workspace yours.', 'Game location, appearance, privacy and backup preferences will be configured here.', 'PREFERENCES NEXT']
};

function navigate(view) {
  const studio = view === 'studio';
  $('view-studio').hidden = !studio;
  $('view-placeholder').hidden = studio;
  document.querySelectorAll('.nav-item[data-view]').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (!studio) {
    const [title, heading, copy, status] = destinations[view] || destinations.discover;
    $('crumb').textContent = title.toUpperCase();
    $('coming-title').innerHTML = '';
    const words = heading.split(' ');
    const emphasis = document.createElement('em');
    emphasis.textContent = words.pop();
    $('coming-title').append(document.createTextNode(`${words.join(' ')} `), emphasis);
    $('coming-copy').textContent = copy;
    $('coming-status').textContent = status;
  } else {
    $('crumb').textContent = 'STUDIO';
  }
}

document.querySelectorAll('.nav-item[data-view]').forEach(button => {
  button.addEventListener('click', () => navigate(button.dataset.view));
});
