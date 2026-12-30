// PROTOTYPE — Refonte de l'en-tête (jetable, jamais fusionné dans le code de production).
// Variantes : ?h=a | b | c | d. Le sélecteur en bas de page permet de comparer.
(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const variant = ['a', 'b', 'c', 'd'].includes(params.get('h')) ? params.get('h') : 'a';
  root.dataset.protoHeader = variant;

  const header = document.querySelector('.masthead');
  const aisleBar = document.querySelector('.aisle-bar');
  if (!header || !aisleBar) return;

  const wordmark = header.querySelector('.wordmark');
  const nav = header.querySelector('.main-nav');
  const search = header.querySelector('#searchForm');
  const cart = header.querySelector('.cart-open');
  const connect = header.querySelector('.connect-link');
  const aisleLinks = [...aisleBar.querySelectorAll('a')];

  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const icon = (id) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', id); svg.append(use); return svg;
  };
  const addHint = () => { if (search && !search.querySelector('.proto-kbd')) search.append(make('kbd', 'proto-kbd', 'Ctrl K')); };
  const aisleNav = () => { const n = make('nav', 'proto-aisles'); n.setAttribute('aria-label', 'Rayons'); n.append(...aisleLinks); return n; };

  // Panneau Rayons (variantes B et D).
  const dropRayons = () => {
    const wrap = make('div', 'proto-rayons');
    const btn = make('button', 'proto-rayons-btn');
    btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'protoRayonsPanel');
    btn.append(make('span', '', 'Rayons'), icon('#i-chevron-down'));
    const panel = aisleNav(); panel.classList.add('proto-rayons-panel'); panel.id = 'protoRayonsPanel'; panel.hidden = true;
    wrap.append(btn, panel);

    const setOpen = (open) => { panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', () => setOpen(panel.hidden));
    document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !wrap.contains(e.target)) setOpen(false); });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
    window.addEventListener('hashchange', () => setOpen(false));
    if (search) {
      search.addEventListener('click', (e) => {
        const input = search.querySelector('#globalSearch');
        if (input && e.target !== input && !e.target.closest('#suggest')) { e.preventDefault(); input.focus(); }
      });
    }
    return wrap;
  };

  if (variant === 'a') {
    header.className = 'masthead proto-a';
    const row = make('div', 'proto-row');
    row.append(wordmark, nav, search, cart, connect);
    const aisles = aisleNav();
    aisles.prepend(make('span', 'proto-aisles-label', 'Rayons'));
    header.replaceChildren(row, aisles);
    addHint();
  }

  if (variant === 'b' || variant === 'd') {
    header.className = `masthead proto-${variant}`;
    const center = make('div', 'proto-b-center');
    center.append(nav, dropRayons());
    const right = make('div', 'proto-b-right');
    right.append(search, cart, connect);
    header.replaceChildren(wordmark, center, right);
  }

  if (variant === 'c') {
    header.className = 'masthead proto-c';
    const divider = make('span', 'proto-c-divider'); divider.setAttribute('aria-hidden', 'true');
    header.replaceChildren(wordmark, nav, divider, aisleNav(), search, cart, connect);
  }

  aisleBar.remove();

  // État « défilé » : le verre s'opacifie et prend de l'ombre.
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 6);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Rayon actif quand l'URL de la boutique porte la même catégorie.
  const markAisles = () => {
    const hash = location.hash || '';
    const qIndex = hash.indexOf('?');
    const cat = qIndex >= 0 ? new URLSearchParams(hash.slice(qIndex + 1)).get('category') : null;
    for (const a of aisleLinks) {
      const own = new URLSearchParams((a.hash.split('?')[1]) || '');
      const on = !!cat && own.get('category') === cat;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
  };
  window.addEventListener('hashchange', markAisles);
  markAisles();

  // Le badge du panier rebondit quand le nombre change.
  const count = document.getElementById('cartCount');
  if (count) {
    new MutationObserver(() => {
      count.classList.remove('proto-bump');
      void count.offsetWidth;
      count.classList.add('proto-bump');
    }).observe(count, { childList: true, characterData: true, subtree: true });
  }

  // Sélecteur de variante, marqué PROTOTYPE.
  const sw = make('div', 'proto-switch');
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'PROTOTYPE : variantes de l’en-tête');
  sw.append(make('span', 'proto-switch-tag', 'PROTOTYPE'));
  for (const [key, label] of [['a', 'A · Verre fusionné'], ['b', 'B · Commande centrale'], ['c', 'C · Capsule flottante'], ['d', 'D · Capsule + commande']]) {
    const link = make('a', 'proto-switch-link', label);
    link.href = `?h=${key}${location.hash || '#/decouvrir'}`;
    if (key === variant) link.setAttribute('aria-current', 'true');
    sw.append(link);
  }
  document.body.append(sw);
})();
