import { getLang } from '../core/i18n.js';

// Gabarits HTML : toute valeur interpolée est échappée, sauf un autre gabarit.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
const render = (v) => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(render).join('')
  : v === false || v == null ? '' : String(v).replace(/[&<>"'`]/g, (c) => ENTITIES[c]);
export const html = (strings, ...values) => new Raw(strings.reduce((out, s, i) => out + s + (i < values.length ? render(values[i]) : ''), ''));
export const $ = (sel, root = document) => root.querySelector(sel);
// Trusted Types : avec la CSP, le navigateur refuse tout HTML qui ne sort pas de ce gabarit.
export const policy = globalThis.trustedTypes?.createPolicy('oobega', { createHTML: (s) => s, createScriptURL: (s) => s })
  ?? { createHTML: (s) => s, createScriptURL: (s) => s };
export const set = (el, content) => { el.innerHTML = policy.createHTML(render(content)); };
export const icon = (name) => html`<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
/* Nombres au format de la langue choisie (<html lang>, posé par i18n), pas celui du navigateur. */
const formatters = new Map();
export const nf = { format(n) {
  const lang = globalThis.document?.documentElement?.lang || undefined;
  if (!formatters.has(lang)) formatters.set(lang, new Intl.NumberFormat(lang));
  return formatters.get(lang).format(n);
} }
// En français, zéro reste au singulier (« 0 pièce ») ; en anglais, au pluriel (« 0 items »).
export const plural = (n, one, many = one + 's') => {
  const zeroSingular = getLang() === 'fr';
  return `${nf.format(n)} ${n === 1 || (n === 0 && zeroSingular) ? one : many}`;
};
export const fileSize = (b) => b < 1024 ? `${b} o` : b < 1048576 ? `${nf.format(Math.round(b / 1024))} Ko` : `${nf.format(Math.round(b / 104857.6) / 10)} Mo`;

let timer, hideTimer;
export function toast(message, action) {
  const el = $('#toast');
  set(el, html`<span>${message}</span>${action ? html`<button type="button">${action.label}</button>` : ''}`);
  clearTimeout(timer);
  clearTimeout(hideTimer);
  const hide = () => {
    el.classList.remove('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { try { el.hidePopover?.(); } catch { /* ancien navigateur */ } }, 260);
  };
  if (action) $('button', el).onclick = () => { hide(); action.run(); };
  // Une fenêtre modale rend le reste de la page inerte : le message vit dans la modale ouverte.
  const dialog = document.querySelector('dialog[open]');
  if (dialog) {
    try { if (el.matches(':popover-open')) el.hidePopover(); } catch { /* ancien navigateur */ }
    el.removeAttribute('popover');
    if (el.parentElement !== dialog) dialog.append(el);
  } else {
    if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
    if (el.parentElement !== document.body) document.body.append(el);
    try { if (el.showPopover && !el.matches(':popover-open')) el.showPopover(); } catch { /* ancien navigateur */ }
  }
  el.classList.add('show');
  timer = setTimeout(hide, action ? 8000 : 4200);
}
