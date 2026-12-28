// Panier : la liste de ce qu’on veut télécharger, et le partage d’une liste de liens.
import { html, set, $, icon, toast, plural } from './dom.js';
import { media } from './card.js';
import { state, link } from './state.js';
import { siteOf } from '../core/sites.js';
import * as db from '../core/db.js';

const items = () => [...state.cart].map((id) => state.items.get(id)).filter(Boolean);

export function paintCart() {
  const list = items();
  $('#cartCount').textContent = list.length || '';
  if (!$('#cartDialog').open) return;
  set($('#cartBody'), list.length ? html`<p class="note">${plural(list.length, 'pièce')}. Chaque bouton ouvre la page du créateur.</p>
    <ul class="cart-list">${list.map((it) => {
      const stored = state.blobs.find((b) => b.itemId === it.id);
      return html`<li><a class="cart-thumb card-media" href="${link({ item: it.id })}" data-close-cart>${media(it)}</a>
        <div><strong>${it.title}</strong><small>${it.creator || 'Créateur inconnu'}</small><span class="row">
          ${stored ? html`<button type="button" class="btn small primary" data-action="download-stored" data-id="${stored.id}">${icon('download-01')} Mon coffre</button>` : ''}
          ${it.pages.map((url) => html`<a class="btn small" href="${url}" target="_blank" rel="noopener noreferrer">${icon(siteOf(url).icon)} ${siteOf(url).name}</a>`)}
          ${!stored && !it.pages.length ? html`<span class="note">Aucune page connue</span>` : ''}</span></div>
        <button type="button" class="site" data-action="cart" data-id="${it.id}" aria-label="Retirer : ${it.title}">${icon('cancel-01')}</button></li>`;
    })}</ul>
    <div class="row"><button type="button" class="btn" data-action="copy-list">Copier la liste</button><button type="button" class="btn danger" data-action="empty-cart">Vider</button></div>`
    : html`<p>Ton panier est vide. Touche l’icône panier d’une pièce.</p>`);
}
async function save() { await db.setPref('cart', [...state.cart]); state.rerender(); }
export const toggleCart = (id) => { state.cart.has(id) ? state.cart.delete(id) : state.cart.add(id); return save(); };
export const emptyCart = () => { state.cart.clear(); return save(); };
export function openCart() { $('#cartDialog').showModal(); paintCart(); }

/* Partager une liste = partager des liens. Les fichiers restent chez leurs créateurs. */
export async function copyList(collectionId) {
  const collection = state.collections.find((c) => c.id === collectionId);
  const list = collection ? collection.itemIds.map((id) => state.items.get(id)).filter(Boolean) : items();
  const text = [collection?.name || 'Ma liste Oobega', ...list.map((i) => `- ${i.title}${i.creator ? ` (${i.creator})` : ''} : ${i.pages[0] || 'page inconnue'}`)].join('\n');
  try { await navigator.clipboard.writeText(text); toast('Liste copiée.'); } catch { toast('Copie refusée par le navigateur.'); }
}
