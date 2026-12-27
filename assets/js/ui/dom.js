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
export const nf = new Intl.NumberFormat('fr-FR');
export const plural = (n, one, many = one + 's') => `${nf.format(n)} ${n > 1 ? many : one}`;
export const fileSize = (b) => b < 1024 ? `${b} o` : b < 1048576 ? `${nf.format(Math.round(b / 1024))} Ko` : `${nf.format(Math.round(b / 104857.6) / 10)} Mo`;

let timer;
export function toast(message, action) {
  const el = $('#toast');
  set(el, html`<span>${message}</span>${action ? html`<button type="button">${action.label}</button>` : ''}`);
  if (action) $('button', el).onclick = () => { el.classList.remove('show'); action.run(); };
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), action ? 8000 : 4200);
}
