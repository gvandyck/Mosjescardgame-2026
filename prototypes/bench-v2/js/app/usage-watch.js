/* Bench v2: the admin's side of our own Firebase usage check and brake (Gandalf, 21 Dec 2026: "checked ... so we can catch
   them in time"; "admin gets popup 'do you want to pay as you go?' and i can click yes/no").
   The check runs on GitHub every 5 minutes (tools/usage/watch.cjs, started by cron-job.org) and writes site/usage { at, alert, title, lines, ask };
   only the admin may read it (firestore.rules). Shown to the admin only, on top of any screen:
   - a warning when the check found something, and when the check itself stopped (no run for 2 hours: never silent);
   - when the brake closed the game: "Pay as you go?" (the one confirm dialog). Yes = site/brake { day, allow, level, at },
     and the check opens the game again at its next run. Not now = nothing is written; it asks again on your next visit.
   The admin's game listens to site/usage (one read per change). Looks: css/usage-watch.css.
   Test: tests/proto-bench-v2/usage-watch.spec.js (show() and ask() with made-up data). */
(function (global) {
  'use strict';
  const doc = global.document, HOUR = 3600000, STALE = 2 * HOUR;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clock = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  let closed = false, asked = '', want = '';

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

  const pause = (ms) => new Promise((done) => global.setTimeout(done, ms));

  /* The brake closed the game: ask until there is an answer, once per visit. A page change or another dialog closes ours; that
     is no answer (27 Dec 2026), so it comes back. save(answer) writes site/brake (the test passes its own). */
  async function ask(u, save) {
    const q = u && u.ask, C = global.MosjesConfirm, id = q ? q.day + '/' + q.level : '';
    if (!q && doc.querySelector('.mk-confirm[data-uw]')) C.close(false);   // open again: no question left
    want = id;
    if (!q) asked = '';   // open again: a new brake later in this visit asks again
    if (!q || !C || asked === id) return null;
    asked = id;
    for (;;) {
      while (C.isOpen()) await pause(500);
      if (want !== id) return null;
      const a = await question(u, q, C);
      if (want !== id) return null;
      if (a.yes) break;
      if (a.answered) return false;   // Not now: nothing written, asked again next visit
      await pause(1000);
    }
    await save({ day: q.day, allow: true, level: q.level, at: Date.now() });
    show({ at: Date.now(), alert: true, title: 'You said Yes: the game opens again within about 5 minutes', lines: [] });
    return true;
  }

  /* → { yes, answered }: answered = a tap on the dialog or Esc, not closed by the game. */
  async function question(u, q, C) {
    let answered = false;
    const esc1 = (ev) => { if (ev.key === 'Escape') answered = true; };
    global.addEventListener('keydown', esc1, true);
    const first = q.level === 1;
    const yes = await C.open({ title: 'Pay as you go?', ok: 'Yes, open the game', cancel: 'Not now',
      onOpen: (el) => { el.dataset.uw = ''; el.addEventListener('click', (ev) => { if (ev.target === el || ev.target.closest('[data-c]')) answered = true; }, true); },
      html: '<p>' + esc(u.title || 'Firebase use is past the limit') + ' until ' + clock(q.opens) + '.</p>' +
        '<p>' + (first ? 'Open it for today and pay for what goes over the free amount: one Yes costs at most about 40 cents.'
          : 'Allow one more step today: at most about 40 cents more.') + ' It opens again within about 5 minutes.</p>' });
    global.removeEventListener('keydown', esc1, true);
    return { yes, answered };
  }

  function follow() {
    const S = global.MosjesSave, api = S && S.cloud && S.cloud.api && S.cloud.api();
    if (!api) return;
    const save = (d) => api.fs.setDoc(api.fs.doc(api.db, 'site', 'brake'), d).catch((e) => console.warn('[usage] answer', e && e.code));
    api.fs.onSnapshot(api.fs.doc(api.db, 'site', 'usage'), (s) => {
      const u = s.exists() ? s.data() : null;
      global.MosjesMeAdmin.setUsage(u);   // the counter in your menu
      show(u);
      ask(u, save);
    }, (e) => console.warn('[usage] check', e && e.code));
  }

  /* Wait until the game knows it is the admin (cloud only), then listen. */
  let tries = 0;
  const wait = global.setInterval(() => {
    const S = global.MosjesSave;
    if (++tries > 120 || !S || S.mode !== 'cloud') { global.clearInterval(wait); return; }
    if (!S.cloud || !S.cloud.isAdmin || !S.cloud.isAdmin() || !S.cloud.api || !S.cloud.api()) return;
    global.clearInterval(wait);
    follow();
  }, 2000);

  global.MosjesUsageWatch = { message, show, ask };
})(window);
