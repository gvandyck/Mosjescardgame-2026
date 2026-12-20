/* Bench v2: a tab nobody looks at stops listening (20 Dec 2026, the free daily reads ran out two nights running; Gandalf:
   "fix the always-on listeners so tabs don't eat reads"). Firestore bills every listener one read per document that changes
   under it, in every open tab, also in a tab in the background or a phone's game left open. So:
   - hidden for AFTER (a minute): every part that signed up here stops its listeners; what it read stays in memory;
   - looked at again: they listen again. Within 30 minutes Firestore then sends (and bills) only what changed.
   Not paused: your own save, the break switch and friend matches (js/app/cloud/cloud.js, js/app/live/): they must stay live.
   Never while a sale runs or a Market move is on its way (busy): it waits for the next check.
   MosjesTabPause.add(name, pause, resume) · .busy(fn) · .paused() · .AFTER (ms; tests set it shorter). */
(function (global) {
  'use strict';
  const doc = global.document;
  if (!doc) return;
  const parts = [], busy = [];
  let hiddenAt = doc.visibilityState === 'hidden' ? Date.now() : null, paused = false;
  const hidden = () => doc.visibilityState === 'hidden';
  const each = (fn, what) => parts.forEach((p) => { try { p[fn](); } catch (e) { console.warn('[pause] ' + what, p.name, e); } });
  const working = () => busy.some((f) => { try { return !!f(); } catch (e) { return false; } }) ||
    !!(global.MosjesSellRun && global.MosjesSellRun.busy && global.MosjesSellRun.busy()) ||
    !!(global.MosjesVaultSellRun && global.MosjesVaultSellRun.busy && global.MosjesVaultSellRun.busy());

  /* Every few seconds while hidden: pause (again: a move made in the background may have started a listener). */
  function check() {
    if (!hidden() || hiddenAt === null || Date.now() - hiddenAt < T.AFTER || working()) return;
    each('pause', 'pause');
    paused = true;
  }
  doc.addEventListener('visibilitychange', () => {
    if (hidden()) { if (hiddenAt === null) hiddenAt = Date.now(); return; }
    hiddenAt = null;
    if (!paused) return;
    paused = false;
    each('resume', 'resume');
  });
  global.setInterval(check, 5000);

  const T = {
    AFTER: 60 * 1000,
    add(name, pause, resume) { parts.push({ name, pause, resume }); },
    busy(fn) { busy.push(fn); },
    paused: () => paused
  };
  global.MosjesTabPause = T;
})(window);
