/* Bench v2: hotkeys on #packs (Gandalf, 7 Dec 2026): Space = Rip it open, A = Reveal all, Space on the haul = the next pack.
   So Space → A → Space loops through your packs. Z = the Auto button, on and off (Gandalf, 26 Dec 2026).
   A key only presses the button that is on screen (same animation, same save);
   no button, disabled, or the pack is still coming out (step 'opening') → nothing. Held-key repeat, a field being typed in,
   Ctrl/Alt/Meta and any pop-up on top (aria-modal) are ignored. Space never scrolls the page or presses a focused button here. */
(function (global) {
  'use strict';
  const onPacks = () => document.body.dataset.route === 'packs' && !!document.querySelector('.packs-page');
  const typing = (t) => !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  const popup = () => !!document.querySelector('[aria-modal="true"]');
  const isSpace = (ev) => ev.code === 'Space' || ev.key === ' ';

  const letter = (ev) => (ev.key || '').toLowerCase();   // Shift and Caps Lock don't matter

  /* The on-screen button for this key in this step, or null. */
  function target(ev) {
    if (letter(ev) === 'z') return '[data-do="auto"]';   // in every step, like the button itself
    const P = global.MosjesPacks, st = P && P.state();
    if (!st) return null;
    if (isSpace(ev)) {
      if (st.step === 'sealed') { const r = P.rip(); const m = r && r.mode(); return m === 'idle' || m === 'back' ? '.ripgo' : null; }   // mid-drag or already ripping: no
      if (st.step === 'summary') return '[data-do="again"]';   // "Back to the shop" (no packs left) is not on Space
      return null;
    }
    if (letter(ev) === 'a' && st.step === 'reveal') return '[data-do="all"]';
    return null;
  }

  function onKey(ev) {
    if (ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey || !onPacks() || typing(ev.target) || popup()) return;
    const space = isSpace(ev);
    if (!space && letter(ev) !== 'a' && letter(ev) !== 'z') return;
    if (space) ev.preventDefault();   // no scroll, no keyboard press on a focused button
    if (ev.repeat) return;
    const sel = target(ev), b = sel && document.querySelector('.packs-page ' + sel);
    if (!b || b.disabled || b.hidden) return;
    ev.preventDefault();
    b.click();
  }
  /* A focused button fires its click on Space's keyup: stop that here too. */
  function onUp(ev) {
    if (!isSpace(ev) || ev.ctrlKey || ev.altKey || ev.metaKey || !onPacks() || typing(ev.target) || popup()) return;
    ev.preventDefault();
  }

  global.addEventListener('keydown', onKey);
  global.addEventListener('keyup', onUp);
})(window);
