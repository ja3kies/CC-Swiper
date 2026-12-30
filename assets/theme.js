// Thème clair / sombre. Script bloquant placé dans <head> : le thème est posé avant le premier rendu.
// Par défaut, suit le réglage du système ; un choix manuel est gardé dans localStorage.
(function () {
  'use strict';
  var KEY = 'oobega.theme';
  var root = document.documentElement;
  var media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var button = null;

  function saved() {
    try {
      var value = window.localStorage.getItem(KEY);
      return value === 'light' || value === 'dark' ? value : '';
    } catch (error) {
      return '';
    }
  }

  function system() {
    return media && media.matches ? 'dark' : 'light';
  }

  function current() {
    return saved() || system();
  }

  function label(theme) {
    // Un bouton peut fournir ses libellés (pages anglaises) ; sinon, texte français par défaut.
    if (button && button.dataset) {
      var custom = theme === 'dark' ? button.dataset.labelLight : button.dataset.labelDark;
      if (custom) return custom;
    }
    return theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre';
  }

  function paintButton() {
    if (!button) return;
    var theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
    var text = label(theme);
    button.setAttribute('aria-pressed', String(theme === 'dark'));
    button.setAttribute('aria-label', text);
    button.setAttribute('title', text);
  }

  function apply(theme) {
    root.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0D0924' : '#170B42');
    paintButton();
  }

  apply(current());

  function bind() {
    button = document.getElementById('themeToggle');
    if (button) {
      paintButton();
      button.addEventListener('click', function () {
        var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try {
          window.localStorage.setItem(KEY, next);
        } catch (error) {
          // Navigation privée : le choix s’applique pour cette page, sans être gardé.
        }
        apply(next);
      });
    }
    if (media) {
      // Sans choix manuel, un changement de thème du système s’applique tout de suite.
      var onChange = function () {
        if (!saved()) apply(system());
      };
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
