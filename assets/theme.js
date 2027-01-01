// Thème clair / sombre et couleur d'accent. Script bloquant placé dans <head> :
// le thème et l'accent sont posés avant le premier rendu.
(function () {
  'use strict';
  if (document.documentElement && document.documentElement.classList) document.documentElement.classList.add('js');
  var THEME_KEY = 'oobega.theme';
  var ACCENT_KEY = 'oobega.accent';
  var VALID_ACCENTS = ['violet', 'blue', 'raspberry'];
  var root = document.documentElement;
  var media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var button = null;

  function savedTheme() {
    try {
      var value = window.localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : '';
    } catch (error) {
      return '';
    }
  }

  function savedAccent() {
    try {
      var value = window.localStorage.getItem(ACCENT_KEY);
      return VALID_ACCENTS.indexOf(value) >= 0 ? value : '';
    } catch (error) {
      return '';
    }
  }

  function systemTheme() {
    return media && media.matches ? 'dark' : 'light';
  }

  function currentTheme() {
    return savedTheme() || systemTheme();
  }

  function currentAccent() {
    return savedAccent() || 'violet';
  }

  function label(theme) {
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

  function applyTheme(theme) {
    root.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0D0924' : '#170B42');
    paintButton();
  }

  function applyAccent(accent) {
    if (VALID_ACCENTS.indexOf(accent) < 0) accent = 'violet';
    root.dataset.accent = accent;
  }

  applyTheme(currentTheme());
  applyAccent(currentAccent());

  function bind() {
    button = document.getElementById('themeToggle');
    if (button) {
      paintButton();
      button.addEventListener('click', function () {
        var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try {
          window.localStorage.setItem(THEME_KEY, next);
        } catch (error) {
          // Navigation privée : le choix s’applique pour cette page, sans être gardé.
        }
        applyTheme(next);
      });
    }
    if (media) {
      var onChange = function () {
        if (!savedTheme()) applyTheme(systemTheme());
      };
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  // Expose pour les autres modules (réglages, etc.)
  window.oobegaTheme = {
    applyTheme: applyTheme,
    applyAccent: applyAccent,
    currentTheme: currentTheme,
    currentAccent: currentAccent,
    saveTheme: function (value) { try { window.localStorage.setItem(THEME_KEY, value); } catch (e) {} },
    saveAccent: function (value) { try { window.localStorage.setItem(ACCENT_KEY, value); } catch (e) {} },
    VALID_ACCENTS: VALID_ACCENTS,
  };
})();
