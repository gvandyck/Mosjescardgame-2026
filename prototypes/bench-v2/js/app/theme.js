/* Bench v2: Dark / Light (Gandalf, 7 Dec 2026). Dark is the default; the switch is on the Profile page, saved per device.
   Battle and pack opening are always dark, so glows and foils still pop. Loaded in <head> before the page is drawn, so a
   light player never sees a dark flash; the router calls apply() on every screen. Colours: css/theme-light.css. */
(function (global) {
  'use strict';
  const KEY = 'mosjes.bench.theme';
  const BAR = { dark: '#0c0b11', light: '#f6f5fa' };   // the phone browser's own bar = --ui-bg-base
  const doc = global.document;
  let route = String(global.location.hash || '').slice(1);
  let memory = 'dark';

  const darkOnly = (name) => name === 'packs' || name.indexOf('game') === 0;

  function read() {
    let s = null;
    try { s = global.localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    return s === 'light' || s === 'dark' ? s : memory;
  }

  function apply(name) {
    if (name != null) route = name;
    const theme = darkOnly(route) ? 'dark' : read();
    doc.documentElement.dataset.theme = theme;
    const meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', BAR[theme]);
  }

  function setting(v) {
    if (v === 'dark' || v === 'light') {
      memory = v;
      try { global.localStorage.setItem(KEY, v); } catch (e) { /* private mode */ }
      apply();
    }
    return read();
  }

  global.MosjesTheme = { NAMES: [['dark', 'Dark'], ['light', 'Light']], setting, apply };
  apply();
})(window);
