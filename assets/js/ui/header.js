// En-tête : état au défilement, rayon actif quand la boutique est filtrée, badge du panier qui rebondit.
import { $ } from './dom.js';

export function bindHeader() {
  const header = $('.masthead');
  if (!header) return;
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 6);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const links = [...header.querySelectorAll('.aisles a')];
  if (links.length) {
    const mark = () => {
      const hash = location.hash || '';
      const q = hash.indexOf('?');
      const cat = q >= 0 ? new URLSearchParams(hash.slice(q + 1)).get('category') : null;
      for (const a of links) {
        const own = new URLSearchParams(a.hash.split('?')[1] || '');
        if (cat && own.get('category') === cat) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      }
    };
    window.addEventListener('hashchange', mark);
    mark();
  }

  const count = $('#cartCount');
  if (count) {
    new MutationObserver(() => {
      count.classList.remove('bump');
      void count.offsetWidth;
      if (count.textContent) count.classList.add('bump');
    }).observe(count, { childList: true, characterData: true, subtree: true });
  }
}
