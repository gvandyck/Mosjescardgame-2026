/* Bench v2: the admin's warning from our own Firebase usage check (Gandalf, 21 Dec 2026: "checked each 12 hours if we see
   any abnormalities so we can catch them in time"). The check itself runs on GitHub every 12 hours (tools/usage/watch.cjs)
   and writes site/usage { at, alert, title, lines }; only the admin may read it (firestore.rules).
   Shown to the admin only, on top of any screen: when the last check found something, and when the check itself stopped
   (no run for 26 hours), so a broken watchdog is never silent. One read per visit, again every 6 hours.
   Looks: css/usage-watch.css. Test: tests/proto-bench-v2/usage-watch.spec.js (show() with made-up data). */
(function (global) {
  'use strict';
  const doc = global.document, HOUR = 3600000, STALE = 26 * HOUR;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let closed = false;

  /* site/usage (or null: never ran) → what to say, or null when all is well (pure). */
  function message(u, now) {
    if (!u || !u.at) return { level: 'stale', title: 'The Firebase usage check has not run yet', lines: ['Setup: docs/proto-bench-v2/USAGE-WATCH.md'] };
    if (now - u.at > STALE) return { level: 'stale', title: 'The Firebase usage check last ran ' + Math.floor((now - u.at) / HOUR) + ' hours ago', lines: ['Look at GitHub → Actions → "Bench v2 usage check".'] };
    if (u.alert) return { level: 'alert', title: '⚠ ' + (u.title || 'Firebase use is high'), lines: (u.lines || []).filter((l) => String(l)[0] === '⚠').map((l) => String(l).replace(/^⚠ /, '')) };
    return null;
  }

  function show(u, now) {
    const m = message(u, now || Date.now());
    let box = doc.getElementById('usage-watch');
    if (!m || closed) { if (box) box.remove(); return; }
    if (!box) { box = doc.createElement('div'); box.id = 'usage-watch'; box.setAttribute('role', 'alert'); doc.body.appendChild(box); }
    box.className = 'glass usage-watch ' + m.level;
    box.innerHTML = '<div class="uw-t"><b>' + esc(m.title) + '</b>' + m.lines.map((l) => '<small>' + esc(l) + '</small>').join('') + '</div>' +
      '<button type="button" class="btn small" data-uw-close>OK</button>';
    box.querySelector('[data-uw-close]').onclick = () => { closed = true; box.remove(); };
  }

  async function load() {
    const S = global.MosjesSave, api = S && S.cloud && S.cloud.api && S.cloud.api();
    if (!api) return;
    try {
      const s = await api.fs.getDoc(api.fs.doc(api.db, 'site', 'usage'));
      show(s.exists() ? s.data() : null);
    } catch (e) { console.warn('[usage] check', e && e.code); }
  }

  /* Wait until the game knows it is the admin (cloud only), then read; again every 6 hours. */
  let tries = 0;
  const wait = global.setInterval(() => {
    const S = global.MosjesSave;
    if (++tries > 120 || !S || S.mode !== 'cloud') { global.clearInterval(wait); return; }
    if (!S.cloud || !S.cloud.isAdmin || !S.cloud.isAdmin() || !S.cloud.api || !S.cloud.api()) return;
    global.clearInterval(wait);
    load();
    global.setInterval(load, 6 * HOUR);
  }, 2000);

  global.MosjesUsageWatch = { message, show };
})(window);
