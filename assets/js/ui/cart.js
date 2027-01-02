// Panier : la liste de ce qu’on veut télécharger, et le partage d’une liste de liens.
import { html, set, $, icon, toast, plural, askConfirm } from './dom.js';
import { media } from './card.js';
import { state, link, store } from './state.js';
import { siteOf } from '../core/sites.js';

const items = () => [...state.cart].map((id) => state.items.get(id)).filter(Boolean);

export function paintCart() {
  const list = items();
  $('#cartCount').textContent = list.length || '';
  const open = $('.cart-open');
  const label = list.length ? `Ouvrir le panier (${plural(list.length, 'pièce')})` : 'Ouvrir le panier';
  open.setAttribute('aria-label', label);
  open.title = label;
  if (!$('#cartDialog').open) return;
  set($('#cartBody'), list.length ? html`<p class="note">${plural(list.length, 'pièce')}. Ouvre la page du créateur ou télécharge le fichier du coffre.</p>
    <ul class="cart-list">${list.map((it) => {
      const stored = state.blobs.find((b) => b.itemId === it.id);
      return html`<li><a class="cart-thumb card-media" href="${link({ item: it.id })}" data-close-cart aria-label="Ouvrir la fiche de ${it.title}">${media(it)}</a>
        <div><strong>${it.title}</strong><small>${it.creator || 'Créateur inconnu'}</small><span class="row">
          ${stored ? html`<button type="button" class="btn small primary" data-action="download-stored" data-id="${stored.id}" title="Télécharger depuis mon coffre">${icon('download-01')} Télécharger ce fichier</button>` : ''}
          ${it.pages.map((url) => html`<a class="btn small" href="${url}" target="_blank" rel="noopener noreferrer">${icon(siteOf(url).icon)} Télécharger sur ${siteOf(url).name}</a>`)}
          ${!stored && !it.pages.length ? html`<span class="note">Aucune page connue</span>` : ''}</span></div>
        <button type="button" class="site" data-action="cart" data-id="${it.id}" aria-label="Retirer du panier : ${it.title}" title="Retirer du panier">${icon('cancel-01')}</button></li>`;
    })}</ul>
    <div class="row cart-actions"><button type="button" class="btn" data-action="copy-list">Copier la liste à partager</button><button type="button" class="btn danger" data-action="empty-cart">Vider le panier</button></div>`
    : html`<div class="empty"><h2>Ton panier est vide</h2><p>Choisis une pièce dans la boutique, puis ajoute-la avec l’icône panier.</p><div class="row"><a class="btn primary" href="#/boutique" data-close-cart>Voir la boutique</a></div></div>`);
}
export async function toggleCart(id) {
  const added = await store.toggleCart(id);
  const title = state.items.get(id)?.title;
  toast(title ? `Pièce ${added ? 'ajoutée au' : 'retirée du'} panier : « ${title} ».` : added ? 'Pièce ajoutée au panier.' : 'Pièce retirée du panier.');
}
export async function emptyCart() {
  if (!state.cart.size) return;
  const ok = await askConfirm({
    title: 'Vider le panier ?',
    body: 'Les pièces seront retirées du panier. Les pièces restent dans le coffre.',
    ok: 'Vider le panier',
    cancel: 'Annuler',
    danger: true,
    run: () => store.emptyCart(),
  });
  if (!ok) return;
  toast('Panier vidé.');
}
export function openCart() { $('#cartDialog').showModal(); paintCart(); }

/* Partager une liste = partager des liens. Les fichiers restent chez leurs créateurs. */
export async function copyList(collectionId) {
  const collection = state.collections.find((c) => c.id === collectionId);
  const list = collection ? collection.itemIds.map((id) => state.items.get(id)).filter(Boolean) : items();
  const text = [collection?.name || 'Ma liste Oobega', ...list.map((i) => `- ${i.title}${i.creator ? ` (${i.creator})` : ''} : ${i.pages[0] || 'page inconnue'}`)].join('\n');
  try { await navigator.clipboard.writeText(text); toast('Liste copiée dans le presse-papiers.'); } catch { toast('Copie refusée par le navigateur. Sélectionne la liste et copie-la manuellement.'); }
}
