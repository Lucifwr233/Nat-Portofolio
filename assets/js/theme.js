// Run before the stylesheets so a saved theme is applied before the first paint.
(() => {
  'use strict';
  const root = document.documentElement;
  const preference = window.matchMedia('(prefers-color-scheme: light)');
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('portfolio-theme'); } catch (_) { /* Storage may be blocked. */ }
  const applyTheme = theme => {
    root.dataset.theme = theme;
    const light = theme === 'light';
    document.querySelector('meta[name="theme-color"]').content = light ? '#f5f7fc' : '#20242f';
    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      toggle.setAttribute('aria-checked', String(!light));
      toggle.toggleAttribute('data-on', !light);
      toggle.title = light ? 'Switch to dark mode' : 'Switch to light mode';
      toggle.hidden = false;
    }
    window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: { theme } }));
  };
  applyTheme(['light', 'dark'].includes(savedTheme) ? savedTheme : (preference.matches ? 'light' : 'dark'));
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(root.dataset.theme);
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    toggle.addEventListener('squish-change', event => {
      savedTheme = event.detail.checked ? 'dark' : 'light';
      try { localStorage.setItem('portfolio-theme', savedTheme); } catch (_) { /* Theme still works without storage. */ }
      applyTheme(savedTheme);
    });
  });
  preference.addEventListener('change', event => {
    if (!['light', 'dark'].includes(savedTheme)) applyTheme(event.matches ? 'light' : 'dark');
  });
})();
