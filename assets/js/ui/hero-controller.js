// Contrôleur du héro de la page Découvrir : turn, montée, animation de transition.
import { discoverModel } from '../core/discover.js';
import { $, set } from './dom.js';

const HERO_OUT = 1000;
const HERO_SHRINK = 0.45;

function noMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createHeroController({ getItems, getConnected, renderSlide, getCollage }) {
  let turn = 0;
  let heroMounted = false;

  const collageGetter = getCollage || (() => {
    if (typeof document === 'undefined') return null;
    return document.querySelector('#discover .discover-collage');
  });

  const heroConnected = () => (typeof getConnected === 'function' ? !!getConnected() : false);
  const heroPicked = (t) => discoverModel({ items: getItems(), turn: t, connected: heroConnected() }).picked;

  function aspire(ghost, edge) {
    for (const card of ghost.querySelectorAll('.loge-item')) {
      const box = card.getBoundingClientRect();
      const x = Math.min(0, edge - box.left - (box.width * (1 - HERO_SHRINK)) / 2);
      card.style.animation = 'none';
      card.animate?.([
        { translate: '0 0', scale: 1, opacity: 1, filter: 'blur(0px)' },
        { opacity: 0, offset: 0.9 },
        { translate: `${x}px 30px`, scale: HERO_SHRINK, opacity: 0, filter: 'blur(8px)' },
      ], { duration: HERO_OUT, easing: 'cubic-bezier(.45, .05, .5, 1)', fill: 'both' });
    }
  }

  function swapHero(picked, dir) {
    const collage = collageGetter();
    const current = collage?.querySelector('.loge-slide');
    if (!collage || !current) return;
    const box = document.createElement('div');
    set(box, renderSlide(picked));
    const next = box.firstElementChild;
    if (!next) return;
    collage.querySelector('.loge-ghost')?.remove();
    if (noMotion()) { current.replaceWith(next); return; }
    const ghost = current.cloneNode(true);
    ghost.classList.remove('enter-next', 'enter-prev');
    ghost.classList.add('loge-ghost', ...(dir > 0 ? [] : ['leave-prev']));
    ghost.setAttribute('aria-hidden', 'true');
    for (const el of ghost.querySelectorAll('a, button')) el.tabIndex = -1;
    next.classList.add(dir > 0 ? 'enter-next' : 'enter-prev');
    const settle = () => next.classList.remove('enter-next', 'enter-prev');
    next.addEventListener('animationend', (e) => { if (e.target === next) settle(); });
    setTimeout(settle, 1100);
    current.replaceWith(next);
    collage.append(ghost);
    if (dir > 0) aspire(ghost, collage.getBoundingClientRect().left);
    setTimeout(() => ghost.remove(), HERO_OUT);
  }

  function stepHero(dir) {
    const collage = collageGetter();
    if (!collage) return;
    const before = heroPicked(turn).map((it) => it.id).join();
    const nextTurn = turn + dir;
    const picked = heroPicked(nextTurn);
    if (!picked.length || picked.map((it) => it.id).join() === before) return;
    turn = nextTurn;
    swapHero(picked, dir);
  }

  const controller = {
    get turn() { return turn; },
    get heroMounted() { return heroMounted; },
    set heroMounted(v) { heroMounted = v; },
    currentPicks() { return heroPicked(turn); },
    nextHero() { stepHero(1); },
    prevHero() { stepHero(-1); },
    stepHero,
  };

  return controller;
}