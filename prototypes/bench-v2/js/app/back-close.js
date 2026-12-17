/* Bench v2: Android's Back button closes an open panel before it leaves the page (Gandalf, 17 Dec 2026).
   While the panel is open there is one extra history entry with the same address, so the router (hashchange) does nothing
   when Back removes it. One panel at a time.
     MosjesBack.arm(close)  the player just opened the panel: Back will call close()
     MosjesBack.drop()      the panel is closed another way: take the extra entry away (safe to call when there is none) */
(function (global) {
  'use strict';
  let onBack = null, dropping = false;
  const armed = () => !!(history.state && history.state.backClose);
  function push() {
    if (armed()) return;
    history.scrollRestoration = 'manual';   // the list stays where it is when the entry goes
    history.pushState({ backClose: true }, '', location.hash);
  }
  function arm(close) {
    onBack = close;
    if (!dropping) push();   // else the old entry is just leaving: popstate adds the new one
  }
  function drop() {
    onBack = null;
    if (dropping || !armed()) return;
    dropping = true;
    history.back();
  }
  global.addEventListener('popstate', () => {
    if (armed()) return;   // came back to a page that was left with its panel open: its render calls drop()
    history.scrollRestoration = 'auto';
    const close = onBack, ours = dropping;
    dropping = false;
    if (ours) { if (close) push(); return; }
    onBack = null;
    if (close) close();
  });
  global.addEventListener('hashchange', () => { if (!armed()) { dropping = false; onBack = null; } });
  global.MosjesBack = { arm, drop };
})(window);
