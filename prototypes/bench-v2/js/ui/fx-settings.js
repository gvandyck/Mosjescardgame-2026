/* Bench v2 (Phase 75): the "Animations" setting and motion helpers.
   D-09: menu setting Normal / Fast / Off, saved per device (same pattern as mosjes.bench.popups).
   D-10: Fast = the same moments at about half the duration. D-11: Off behaves like reduced motion, and the system
   prefers-reduced-motion forces Off whatever the setting says. D-13: UI.buzz vibrates only when animations are on.
   Durations live in css/mosjes-ui.css :root (--dur-*); UI.fxMs reads them and scales them. */
(function (UI) {
  'use strict';
  const KEY = 'mosjes.bench.anim';
  const VALID = ['normal', 'fast', 'off'];
  const RMQ = '(prefers-reduced-motion: reduce)';
  UI.ANIM_NAMES = [['normal', 'Normal'], ['fast', 'Fast'], ['off', 'Off']];

  /* Playwright (navigator.webdriver) defaults to Off so specs never depend on animation timing. */
  const fallback = () => (typeof navigator !== 'undefined' && navigator.webdriver ? 'off' : 'normal');

  UI.animSetting = function (v) {
    const save = VALID.indexOf(v) >= 0;
    if (save) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }
    let s = null; try { s = localStorage.getItem(KEY); } catch (e) { s = null; }
    const out = VALID.indexOf(s) >= 0 ? s : (save ? v : fallback());
    if (save) UI.applyAnim();
    return out;
  };

  UI.reducedMotion = () => !!(window.matchMedia && window.matchMedia(RMQ).matches);

  UI.animMode = () => (UI.reducedMotion() ? 'off' : UI.animSetting());

  /* Speed factor of the Animations setting (shell screen transitions). */
  UI.fxBaseK = function () {
    const m = UI.animMode();
    return m === 'normal' ? 1 : m === 'fast' ? 0.5 : 0;
  };

  /* Battle and pack moments. The Bot vs Bot Speed never touches them (Gandalf, 24 Dec): it only sets how long a pop-up stays. */
  UI.fxK = () => UI.fxBaseK() / UI.autoK;

  /* The Auto pack opener's speed (js/app/pack-auto.js, 23 Dec): while it runs at 2x, 3x…, the animations of the pack screen
     go that many times faster. 1 otherwise. Only the pack screen sets it. */
  UI.autoK = 1;
  UI.setAutoK = (m) => { UI.autoK = m > 0 ? m : 1; UI.applyAnim(); };

  /* A --dur-<name> token in milliseconds, scaled. base = true skips the Auto opener's speed. 0 for an unknown token. */
  UI.fxMs = function (name, base) {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--dur-' + name);
    const ms = parseFloat(raw);
    if (!isFinite(ms)) return 0;
    return ms * (base ? UI.fxBaseK() : UI.fxK());
  };

  UI.applyAnim = function () {
    const root = document.documentElement;
    root.dataset.anim = UI.animMode();
    root.style.setProperty('--fx-k', String(UI.fxBaseK() / UI.autoK));
  };

  UI.buzz = function (pattern) {
    if (UI.animMode() === 'off') return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try { navigator.vibrate(pattern); } catch (e) { /* unsupported */ }
  };

  UI.applyAnim();
  if (window.matchMedia) {
    const mq = window.matchMedia(RMQ);
    if (mq.addEventListener) mq.addEventListener('change', UI.applyAnim);
    else if (mq.addListener) mq.addListener(UI.applyAnim);
  }
})(window.UI);
