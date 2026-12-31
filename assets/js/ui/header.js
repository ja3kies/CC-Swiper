// En-tête : header visible en permanence, ombre au scroll.
import { $ } from './dom.js';

export function bindHeader() {
  const header = $('.masthead');
  if (!header) return;

  const items = [...header.querySelectorAll('.nav-item')];
  const setOpen = (item, on) => {
    if (on) {
      item.dataset.open = 'true';
    } else item.removeAttribute('data-open');
    item.querySelector('[aria-haspopup]')?.setAttribute('aria-expanded', String(on));
  };
  const closeAll = (except) => {
    for (const item of items) if (item !== except) setOpen(item, false);
  };
  const wide = () => window.matchMedia('(min-width: 860px)').matches;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const item of items) {
    const trigger = item.querySelector('[aria-haspopup]');
    if (!trigger) continue;
    const settings = item.dataset.menu === 'settings';
    if (settings) {
      // Réglages : un clic ou un appui ouvre le menu, sur ordinateur comme sur mobile.
      trigger.addEventListener('click', () => {
        const next = item.dataset.open !== 'true';
        closeAll(item);
        setOpen(item, next);
      });
      document.addEventListener('pointerdown', (event) => {
        if (item.dataset.open === 'true' && !item.contains(event.target)) setOpen(item, false);
      });
    } else {
      // Boutique : le menu suit le survol et le focus sur ordinateur (voir CSS) ; aria-expanded suit l'état.
      item.addEventListener('pointerenter', () => { closeAll(item); setOpen(item, true); });
      item.addEventListener('pointerleave', () => { if (!item.matches(':focus-within')) setOpen(item, false); });
    }
    item.addEventListener('focusin', () => {
      if (settings) {
        if (item.dataset.open === 'true') closeAll(item);
        return;
      }
      if (!wide()) return;
      closeAll(item);
      setOpen(item, true);
    });
    item.addEventListener('focusout', (event) => {
      if (item.contains(event.relatedTarget)) return;
      if (!settings || item.dataset.open === 'true') setOpen(item, false);
    });
    item.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        if (!settings && !wide()) return;
        const first = item.querySelector('.nav-menu a, .nav-menu button, .nav-menu select');
        if (!first) return;
        event.preventDefault();
        closeAll(item);
        setOpen(item, true);
        first.focus();
        return;
      }
      if (event.key !== 'Escape' || item.dataset.open !== 'true') return;
      setOpen(item, false);
      trigger.focus();
    });
  }
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeAll(); });

  const links = [...header.querySelectorAll('.nav-menu a')];
  for (const a of links) {
    // Un lien choisi ferme le menu, même si le focus reste dans l'en-tête.
    a.addEventListener('click', () => {
      closeAll();
      a.blur();
    });
  }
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
  window.addEventListener('hashchange', () => {
    closeAll();
    if (header.contains(document.activeElement) && document.activeElement.closest('.nav-menu')) document.activeElement.blur();
    mark();
  });
  mark();

  // Défilement : ombre au-delà de 6 px ; le header reste visible en permanence.
  let lastY = 0;
  let ticking = false;
  const applyScroll = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY);
    header.classList.toggle('is-scrolled', y > 6);
    lastY = y;
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(applyScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  applyScroll();

  const count = $('#cartCount');
  if (count) {
    new MutationObserver(() => {
      count.classList.remove('bump');
      void count.offsetWidth;
      if (count.textContent) count.classList.add('bump');
    }).observe(count, { childList: true, characterData: true, subtree: true });
  }
}
