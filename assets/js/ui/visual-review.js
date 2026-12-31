import { html, set } from './dom.js';

const STORAGE_KEY = 'oobega.visual-review.v1';
const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_TEXT = 220;
let root = null;
let guide = null;
let guideShape = null;
let canvas = null;
let panel = null;
let enabled = false;
let mode = 'select';
let selected = null;
let annotation = null;
let captureData = '';
let drawingStart = null;
let keyboardStart = null;
let drawCursor = { x: .5, y: .5 };
let savedNotes = {};
let noteDraft = '';
let previousFocus = null;

export function reviewPageKey(locationLike = globalThis.location) {
  const url = new URL(locationLike.href);
  url.searchParams.delete('review');
  const hash = new URLSearchParams(url.hash.split('?')[1] || '');
  hash.delete('review');
  const route = url.hash.split('?')[0];
  const params = hash.toString();
  return `${url.pathname}${route}${params ? `?${params}` : ''}`;
}

export function selectorFor(element) {
  if (!(element instanceof Element)) return '';
  const segments = [];
  for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
    if (node.id) return `#${CSS.escape(node.id)}${segments.length ? ` > ${segments.reverse().join(' > ')}` : ''}`;
    let segment = node.localName || node.tagName.toLowerCase();
    if (node.classList.length) segment += [...node.classList].slice(0, 4).map((name) => `.${CSS.escape(name)}`).join('');
    const siblings = node.parentElement ? [...node.parentElement.children].filter((child) => child.localName === node.localName) : [];
    if (siblings.length > 1) segment += `:nth-of-type(${siblings.indexOf(node) + 1})`;
    segments.push(segment);
    if (node === document.body) break;
  }
  return segments.reverse().join(' > ');
}

const textOf = (element) => String(element?.innerText || element?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
const elementLabel = (element) => {
  if (!element) return 'Aucun élément sélectionné';
  const tag = element.localName || element.tagName.toLowerCase();
  const classes = [...element.classList].map((name) => `.${name}`).join('');
  const text = textOf(element);
  return `${tag}${classes}${text ? ` — ${text}` : ''}`;
};
const readStore = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
};
const writeStore = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedNotes)); return true; }
  catch { return false; }
};

export function annotationSummary(mark) {
  if (!mark) return '';
  const x1 = Math.round(mark.x1 * 100), y1 = Math.round(mark.y1 * 100);
  const x2 = Math.round(mark.x2 * 100), y2 = Math.round(mark.y2 * 100);
  return `${mark.kind === 'arrow' ? 'Pointe' : 'Zone entourée'} : (${x1} %, ${y1} %) → (${x2} %, ${y2} %) de l’écran`;
}

export function buildReviewMarkdown({ page, selector, element, note, notes = [], annotation: mark, capture = false } = {}) {
  const tidy = (value) => String(value || '').replace(/\r/g, '').trim();
  const rows = [...notes];
  if (note && !rows.some((row) => row.selector === selector && row.note === note)) rows.unshift({ selector, element, note, annotation: mark });
  return [
    `## Revue visuelle — ${tidy(page)}`,
    '',
    `- Sélecteur CSS : \`${tidy(selector) || 'non sélectionné'}\``,
    `- Élément : ${tidy(element) || 'non sélectionné'}`,
    `- Note : ${tidy(note) || 'aucune note saisie'}`,
    ...(mark ? [`- Repère : ${annotationSummary(mark)}`] : []),
    ...(capture ? ['- Capture : image locale disponible dans le panneau de revue.'] : []),
    '',
    '### Notes de la page',
    ...(rows.length ? rows.map((row, index) => `${index + 1}. \`${tidy(row.selector)}\` — ${tidy(row.element)} — ${tidy(row.note)}${row.annotation ? ` (${annotationSummary(row.annotation)})` : ''}`) : ['Aucune autre note enregistrée.']),
  ].join('\n');
}

function pageNotes() { return savedNotes[reviewPageKey()] || []; }
function selectionInfo() { return selected ? { selector: selectorFor(selected), element: elementLabel(selected), text: textOf(selected) } : { selector: '', element: 'Aucun élément sélectionné', text: '' }; }

function button(action, label, attrs = '') { return html`<button type="button" class="btn small ${action === 'save' ? 'primary' : ''}" data-review-action="${action}" ${attrs}>${label}</button>`; }

function renderPanel(status = '') {
  if (!panel) return;
  const info = selectionInfo();
  const notes = pageNotes();
  const active = notes.find((item) => item.selector === info.selector) || null;
  set(panel, html`<header class="visual-review-head"><div><p class="visual-review-kicker">Revue locale</p><h2>Élément à corriger</h2></div>${button('close', 'Fermer', 'aria-label="Fermer la revue visuelle"')}</header>
    <p class="visual-review-help">Clique ou tabule vers un élément pour le sélectionner. Alt + Maj + R active ou ferme cet outil hors d’un champ de saisie.</p>
    <div class="visual-review-tools" role="group" aria-label="Outils de revue">
      ${button('select', 'Sélectionner', `aria-pressed="${String(mode === 'select')}"`)}
      ${button('draw-circle', 'Entourer', `aria-pressed="${String(mode === 'circle')}"`)}
      ${button('draw-arrow', 'Pointer', `aria-pressed="${String(mode === 'arrow')}"`)}
    </div>
    <section class="visual-review-selection" aria-label="Élément sélectionné">
      <p class="visual-review-label">Sélecteur CSS</p><code>${info.selector || 'Aucun élément'}</code>
      <p class="visual-review-label">Élément</p><p class="visual-review-element" data-i18n-skip>${info.element}</p>
    </section>
    <label for="visualReviewNote">Note</label><textarea id="visualReviewNote" maxlength="2000" placeholder="Décris le changement souhaité…">${noteDraft}</textarea>
    <p class="visual-review-mark" aria-live="polite">${annotationSummary(annotation || active?.annotation) || (mode === 'circle' || mode === 'arrow' ? 'Trace sur la page, ou déplace le repère au clavier puis appuie deux fois sur Entrée.' : '')}</p>
    <div class="visual-review-actions">${button('capture', 'Capturer la zone', annotation ? '' : 'disabled')}${button('save', 'Enregistrer la note')}${button('copy', 'Copier pour l’agent')}</div>
    ${captureData ? html`<a class="visual-review-capture-download" href="${captureData}" download="oobega-revue-zone.jpg">Télécharger la capture de zone</a>` : ''}
    <p class="visual-review-status" role="status" aria-live="polite">${status || `${notes.length} note${notes.length === 1 ? '' : 's'} sur cette page`}</p>
    <section class="visual-review-notes" aria-label="Notes enregistrées sur cette page">
      <h3>Notes de cette page</h3>
      ${notes.length ? html`<ul>${notes.map((item, index) => html`<li><button type="button" data-review-action="load-note" data-review-index="${index}"><strong data-i18n-skip>${item.element}</strong><span data-i18n-skip>${item.note}</span></button><button type="button" class="visual-review-delete" data-review-action="delete-note" data-review-index="${index}" aria-label="Supprimer la note ${index + 1}">×</button></li>`)}</ul>` : html`<p class="note">Aucune note enregistrée sur cette page.</p>`}
    </section>`);
}

function drawGuide() {
  updateHighlight();
}

function drawCanvas() {
  if (!canvas) return;
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * ratio); canvas.height = Math.round(innerHeight * ratio);
  const context = canvas.getContext('2d');
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, innerWidth, innerHeight);
  const point = annotation || drawingStart;
  if (!point && (mode === 'circle' || mode === 'arrow')) {
    const x = drawCursor.x * innerWidth, y = drawCursor.y * innerHeight;
    context.strokeStyle = '#E5389A'; context.lineWidth = 2;
    context.beginPath(); context.moveTo(x - 9, y); context.lineTo(x + 9, y); context.moveTo(x, y - 9); context.lineTo(x, y + 9); context.stroke();
    return;
  }
  if (!point) return;
  const x1 = point.x1 * innerWidth, y1 = point.y1 * innerHeight;
  const x2 = (point.x2 ?? point.x1) * innerWidth, y2 = (point.y2 ?? point.y1) * innerHeight;
  context.strokeStyle = '#E5389A'; context.fillStyle = '#E5389A'; context.lineWidth = 3; context.lineCap = 'round';
  if (point.kind === 'arrow') {
    context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1), head = 13;
    context.beginPath(); context.moveTo(x2, y2); context.lineTo(x2 - head * Math.cos(angle - .45), y2 - head * Math.sin(angle - .45));
    context.moveTo(x2, y2); context.lineTo(x2 - head * Math.cos(angle + .45), y2 - head * Math.sin(angle + .45)); context.stroke();
  } else {
    context.beginPath(); context.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.max(3, Math.abs(x2 - x1) / 2), Math.max(3, Math.abs(y2 - y1) / 2), 0, 0, Math.PI * 2); context.stroke();
  }
}

function updateHighlight() {
  if (!guide || !guideShape) return;
  if (!selected?.isConnected) { guideShape.setAttribute('visibility', 'hidden'); return; }
  const rect = selected.getBoundingClientRect();
  guide.setAttribute('viewBox', `0 0 ${Math.max(1, innerWidth)} ${Math.max(1, innerHeight)}`);
  guideShape.setAttribute('x', String(rect.left)); guideShape.setAttribute('y', String(rect.top));
  guideShape.setAttribute('width', String(Math.max(1, rect.width))); guideShape.setAttribute('height', String(Math.max(1, rect.height)));
  guideShape.setAttribute('visibility', 'visible');
}

function onResize() { if (enabled) { updateHighlight(); drawCanvas(); } }

function selectElement(element) {
  if (!(element instanceof Element) || root?.contains(element) || element === document.documentElement) return;
  selected = element;
  const saved = pageNotes().find((item) => item.selector === selectorFor(selected));
  noteDraft = saved?.note || '';
  annotation = saved?.annotation || null;
  captureData = saved?.capture || '';
  updateHighlight(); drawGuide(); drawCanvas(); renderPanel();
}

function onPageClick(event) {
  if (!enabled || mode !== 'select' || root?.contains(event.target)) return;
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  if (!target) return;
  event.preventDefault(); event.stopImmediatePropagation();
  selectElement(target);
}

function onFocus(event) {
  if (enabled && mode === 'select' && !root?.contains(event.target)) selectElement(event.target);
}

function setMode(nextMode) {
  mode = nextMode;
  annotation = null; keyboardStart = null; drawCursor = { x: .5, y: .5 };
  if (canvas) canvas.classList.toggle('is-drawing', nextMode === 'circle' || nextMode === 'arrow');
  drawCanvas(); drawGuide(); renderPanel();
  if (nextMode === 'circle' || nextMode === 'arrow') canvas?.focus({ preventScroll: true });
}

function saveNote() {
  const info = selectionInfo();
  const note = panel?.querySelector('#visualReviewNote')?.value.trim() || '';
  if (!selected) return renderPanel('Sélectionne un élément avant d’enregistrer.');
  if (!note) return renderPanel('Ajoute une note avant de l’enregistrer.');
  const key = reviewPageKey();
  const notes = [...(savedNotes[key] || [])];
  const found = notes.findIndex((item) => item.selector === info.selector);
  const record = { id: found >= 0 ? notes[found].id : crypto.randomUUID(), page: key, selector: info.selector, element: info.element, text: info.text, note, annotation: annotation ? { ...annotation } : null, capture: captureData, savedAt: new Date().toISOString() };
  if (found >= 0) notes[found] = record; else notes.unshift(record);
  savedNotes[key] = notes;
  if (!writeStore()) return renderPanel('Le stockage local est indisponible.');
  renderPanel('Note enregistrée dans ce navigateur.');
}

async function copyForAgent() {
  const info = selectionInfo();
  const note = panel?.querySelector('#visualReviewNote')?.value.trim() || '';
  const text = buildReviewMarkdown({ page: reviewPageKey(), selector: info.selector, element: info.element, note, notes: pageNotes(), annotation, capture: !!captureData });
  try {
    await navigator.clipboard.writeText(text);
    renderPanel('Bloc Markdown copié.');
  } catch {
    const input = document.createElement('textarea'); input.value = text; input.className = 'visual-review-copy-buffer'; input.setAttribute('aria-hidden', 'true');
    panel.append(input); input.select();
    const copied = document.execCommand('copy'); input.remove();
    renderPanel(copied ? 'Bloc Markdown copié.' : 'Copie refusée par le navigateur.');
  }
}

function loadNote(index) {
  const record = pageNotes()[index];
  if (!record) return;
  try { selected = document.querySelector(record.selector); } catch { selected = null; }
  annotation = record.annotation || null;
  captureData = record.capture || '';
  noteDraft = record.note || '';
  updateHighlight(); drawGuide(); drawCanvas(); renderPanel();
  panel?.querySelector('#visualReviewNote')?.focus({ preventScroll: true });
}

function removeNote(index) {
  const key = reviewPageKey();
  const removed = pageNotes()[index];
  savedNotes[key] = pageNotes().filter((_, i) => i !== index);
  if (!savedNotes[key].length) delete savedNotes[key];
  if (removed && selected && selectorFor(selected) === removed.selector) { annotation = null; captureData = ''; noteDraft = ''; }
  writeStore(); renderPanel('Note supprimée.');
}

async function captureZone() {
  if (!annotation || !navigator.mediaDevices?.getDisplayMedia) return renderPanel('La capture d’écran n’est pas disponible dans ce navigateur.');
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser' }, audio: false, preferCurrentTab: true });
    const track = stream.getVideoTracks()[0];
    const surface = track?.getSettings?.().displaySurface;
    if (surface && surface !== 'browser') throw new Error('Choisis l’onglet du site pour capturer la zone.');
    const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
    await video.play();
    await new Promise((resolve) => { if (video.readyState >= 2) resolve(); else video.addEventListener('loadeddata', resolve, { once: true }); });
    root.classList.add('is-capturing');
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const left = Math.min(annotation.x1, annotation.x2), top = Math.min(annotation.y1, annotation.y2);
    const right = Math.max(annotation.x1, annotation.x2), bottom = Math.max(annotation.y1, annotation.y2);
    const scaleX = video.videoWidth / innerWidth, scaleY = video.videoHeight / innerHeight;
    const padX = 24 * scaleX, padY = 24 * scaleY;
    const sx = Math.max(0, left * video.videoWidth - padX), sy = Math.max(0, top * video.videoHeight - padY);
    const sw = Math.max(1, Math.min(video.videoWidth - sx, (right - left) * video.videoWidth + padX * 2));
    const sh = Math.max(1, Math.min(video.videoHeight - sy, (bottom - top) * video.videoHeight + padY * 2));
    const ratio = Math.min(1, 800 / Math.max(sw, sh));
    const output = document.createElement('canvas'); output.width = Math.max(1, Math.round(sw * ratio)); output.height = Math.max(1, Math.round(sh * ratio));
    output.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, output.width, output.height);
    captureData = output.toDataURL('image/jpeg', .76);
    root.classList.remove('is-capturing');
    renderPanel('Capture prête. Enregistre la note pour la garder sur cette page.');
  } catch (error) {
    root?.classList.remove('is-capturing');
    renderPanel(error?.name === 'NotAllowedError' ? 'Capture refusée par le navigateur.' : error?.message || 'La capture a échoué.');
  } finally { stream?.getTracks().forEach((track) => track.stop()); }
}

function pointerDown(event) {
  if (!canvas || !canvas.classList.contains('is-drawing')) return;
  event.preventDefault(); canvas.setPointerCapture(event.pointerId);
  drawingStart = { kind: mode, x1: event.clientX / innerWidth, y1: event.clientY / innerHeight, x2: event.clientX / innerWidth, y2: event.clientY / innerHeight };
  annotation = drawingStart; drawCanvas(); drawGuide();
}
function pointerMove(event) {
  if (!drawingStart) return;
  annotation = { ...drawingStart, x2: event.clientX / innerWidth, y2: event.clientY / innerHeight };
  drawCanvas(); drawGuide();
}
function pointerUp(event) {
  if (!drawingStart) return;
  pointerMove(event); drawingStart = null; renderPanel();
}

function onCanvasKey(event) {
  if (!canvas?.classList.contains('is-drawing')) return;
  const step = event.shiftKey ? .05 : .01;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    const dx = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0;
    const dy = event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0;
    drawCursor = { x: Math.max(0, Math.min(1, drawCursor.x + dx)), y: Math.max(0, Math.min(1, drawCursor.y + dy)) };
    if (keyboardStart) annotation = { kind: mode, x1: keyboardStart.x, y1: keyboardStart.y, x2: drawCursor.x, y2: drawCursor.y };
    drawCanvas(); drawGuide();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (!keyboardStart) { keyboardStart = { x: drawCursor.x, y: drawCursor.y }; annotation = { kind: mode, x1: drawCursor.x, y1: drawCursor.y, x2: drawCursor.x, y2: drawCursor.y }; renderPanel('Début du repère choisi. Déplace le point puis appuie sur Entrée.'); }
    else { annotation = { kind: mode, x1: keyboardStart.x, y1: keyboardStart.y, x2: drawCursor.x, y2: drawCursor.y }; keyboardStart = null; drawCanvas(); drawGuide(); renderPanel('Repère ajouté.'); }
  }
}

function onPanelClick(event) {
  const button = event.target.closest('[data-review-action]');
  if (!button) return;
  const action = button.dataset.reviewAction;
  if (action === 'close') deactivate();
  else if (action === 'select') setMode('select');
  else if (action === 'draw-circle') setMode('circle');
  else if (action === 'draw-arrow') setMode('arrow');
  else if (action === 'save') saveNote();
  else if (action === 'capture') void captureZone();
  else if (action === 'copy') void copyForAgent();
  else if (action === 'load-note') loadNote(Number(button.dataset.reviewIndex));
  else if (action === 'delete-note') removeNote(Number(button.dataset.reviewIndex));
}

function activate() {
  if (enabled) return;
  enabled = true; mode = 'select'; previousFocus = document.activeElement; selected = null; annotation = null; captureData = ''; noteDraft = '';
  savedNotes = readStore();
  root = document.createElement('div'); root.id = 'visualReviewRoot'; root.className = 'visual-review-root';
  guide = document.createElementNS(SVG_NS, 'svg'); guide.classList.add('visual-review-guide'); guide.setAttribute('aria-hidden', 'true');
  guideShape = document.createElementNS(SVG_NS, 'rect'); guideShape.classList.add('visual-review-outline'); guide.append(guideShape);
  guideShape.setAttribute('visibility', 'hidden');
  canvas = document.createElement('canvas'); canvas.className = 'visual-review-canvas'; canvas.setAttribute('aria-label', 'Dessine le repère. Flèches pour déplacer le point, Entrée pour choisir le début puis la fin.'); canvas.tabIndex = 0;
  panel = document.createElement('aside'); panel.className = 'visual-review-panel'; panel.setAttribute('aria-label', 'Outil de revue visuelle'); panel.setAttribute('aria-live', 'off');
  root.append(guide, canvas, panel); document.body.append(root);
  canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('pointermove', pointerMove); canvas.addEventListener('pointerup', pointerUp); canvas.addEventListener('pointercancel', () => { drawingStart = null; });
  panel.addEventListener('input', (event) => { if (event.target.id === 'visualReviewNote') noteDraft = event.target.value; });
  canvas.addEventListener('keydown', onCanvasKey); panel.addEventListener('click', onPanelClick);
  document.addEventListener('click', onPageClick, true); document.addEventListener('focusin', onFocus, true);
  addEventListener('resize', onResize);
  renderPanel(); drawCanvas();
  panel.querySelector('[data-review-action="close"]')?.focus({ preventScroll: true });
}

function deactivate() {
  if (!enabled) return;
  enabled = false; document.removeEventListener('click', onPageClick, true); document.removeEventListener('focusin', onFocus, true);
  removeEventListener('resize', onResize);
  root?.remove(); root = null; guide = null; guideShape = null; canvas = null; panel = null; selected = null; annotation = null; captureData = ''; drawingStart = null; keyboardStart = null; noteDraft = '';
  if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
}

export function startVisualReview() {
  document.addEventListener('keydown', (event) => {
    if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'r' && !event.repeat) {
      if (event.target.matches?.('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault(); enabled ? deactivate() : activate(); return;
    }
    if (enabled && event.key === 'Escape' && !event.target.closest?.('textarea, input, select')) { event.preventDefault(); deactivate(); }
  }, true);
  addEventListener('hashchange', () => { if (!enabled) return; selected = null; annotation = null; renderPanel(); drawGuide(); });
  addEventListener('scroll', () => { if (enabled) updateHighlight(); }, { passive: true, capture: true });
  if (new URL(location.href).searchParams.get('review') === '1') activate();
}
