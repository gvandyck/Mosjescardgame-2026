/* Bench v2: the admin's side of our own Firebase usage check and brake (Gandalf, 21 Dec 2026: "checked ... so we can catch
   them in time"; "admin gets popup 'do you want to pay as you go?' and i can click yes/no").
   The check runs on GitHub every 5 minutes (tools/usage/watch.cjs, started by cron-job.org) and writes site/usage { at, alert, title, lines, ask };
   only the admin may read it (firestore.rules). Shown to the admin only, on top of any screen:
   - a warning when the check found something, and when the check itself stopped (no run for 2 hours: never silent);
   - when the brake closed the game: "Pay as you go?" (the one confirm dialog). Yes = site/brake { day, allow, level, at },
     and the check opens the game again at its next run. Not now = nothing is written; it asks again on your next visit.
     It lies on top of every other pop-up, only its buttons and Esc are an answer, and the warning's button "Open the game"
     asks again for as long as the game is closed (31 Dec 2026: Gandalf did not see the question).
   The admin's game listens to site/usage (one read per change). Looks: css/usage-watch.css.
   Test: tests/proto-bench-v2/usage-watch.spec.js (show() and ask() with made-up data). */
(function (global) {
  'use strict';
  const doc = global.document, HOUR = 3600000, STALE = 2 * HOUR;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clock = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  let closed = false, asked = '', want = '', turn = 0, yes = '';   // yes: the question you said Yes to
  const saidYes = (u) => !!(u && u.ask) && yes === u.ask.day + '/' + u.ask.level;

  /* site/usage (or null: never ran) → what to say, or null when all is well (pure). */
  function message(u, now) {
    if (!u || !u.at) return { level: 'stale', title: 'The Firebase usage check has not run yet', lines: ['Setup: docs/proto-bench-v2/USAGE-WATCH.md'] };
    if (now - u.at > STALE) return { level: 'stale', title: 'The Firebase usage check last ran ' + Math.floor((now - u.at) / HOUR) + ' hours ago', lines: ['Look at GitHub → Actions → "Bench v2 usage check".'] };
    if (u.alert) return { level: 'alert', title: '⚠ ' + (u.title || 'Firebase use is high'), lines: (u.lines || []).filter((l) => String(l)[0] === '⚠').map((l) => String(l).replace(/^⚠ /, '')) };
    return null;
  }

  function show(u, now, save) {
    const m = message(u, now || Date.now());
    let box = doc.getElementById('usage-watch');
    const q = save && u && u.ask;   // the brake closed the game: the bar stays, with the way to open it
    if (!m || (closed && !q)) { if (box) box.remove(); return; }
    if (!box) { box = doc.createElement('div'); box.id = 'usage-watch'; box.setAttribute('role', 'alert'); doc.body.appendChild(box); }
    box.className = 'glass usage-watch ' + m.level;
    box.innerHTML = '<div class="uw-t"><b>' + esc(m.title) + '</b>' + m.lines.map((l) => '<small>' + esc(l) + '</small>').join('') + '</div>' +
      '<button type="button" class="btn small" ' + (q ? 'data-uw-ask>Open the game' : 'data-uw-close>OK') + '</button>';
    box.querySelector('button').onclick = () => { if (q) { asked = ''; ask(u, save); return; } closed = true; box.remove(); };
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
    const mine = ++turn;   // asked again from the bar: the older round stops
    for (;;) {
      while (C.isOpen()) await pause(500);
      if (want !== id || turn !== mine) return null;
      const a = await question(u, q, C);
      if (want !== id) return null;
      if (a.yes) break;
      if (a.answered) return false;   // Not now: nothing written, asked again next visit or from the bar
      await pause(1000);
    }
    try { await save({ day: q.day, allow: true, level: q.level, at: Date.now() }); } catch (e) {
      console.warn('[usage] answer', e && e.code);
      show({ at: Date.now(), alert: true, title: 'Your Yes was not saved. Try again.', lines: [], ask: q }, 0, save);
      return false;
    }
    yes = id;
    show({ at: Date.now(), alert: true, title: 'You said Yes: the game opens again within about 5 minutes', lines: [] });
    return true;
  }

  /* → { yes, answered }: answered = one of its buttons or Esc; a tap beside it or the game closing it is no answer. */
  async function question(u, q, C) {
    let answered = false;
    const esc1 = (ev) => { if (ev.key === 'Escape') answered = true; };
    global.addEventListener('keydown', esc1, true);
    const first = q.level === 1;
    const yes = await C.open({ title: 'Pay as you go?', ok: 'Yes, open the game', cancel: 'Not now',
      onOpen: (el) => { el.dataset.uw = ''; el.addEventListener('click', (ev) => { if (ev.target.closest('[data-c]')) answered = true; }, true); },
      html: '<p>' + esc(u.title || 'Firebase use is past the limit') + ' until ' + clock(q.opens) + '.</p>' +
        '<p>' + (first ? 'Open it for today and pay for what goes over the free amount: one Yes costs at most about 40 cents.'
          : 'Allow one more step today: at most about 40 cents more.') + ' It opens again within about 5 minutes.</p>' });
    global.removeEventListener('keydown', esc1, true);
    return { yes, answered };
  }

  function follow() {
    const S = global.MosjesSave, api = S && S.cloud && S.cloud.api && S.cloud.api();
    if (!api) return;
    const save = (d) => api.fs.setDoc(api.fs.doc(api.db, 'site', 'brake'), d);
    api.fs.onSnapshot(api.fs.doc(api.db, 'site', 'usage'), (s) => {
      const u = s.exists() ? s.data() : null;
      global.MosjesMeAdmin.setUsage(u);   // the counter in your menu
      if (!saidYes(u)) show(u, 0, save);
      ask(u, save);
    }, (e) => console.warn('[usage] check', e && e.code));
  }

  /* Wait until the game knows it is the owner's account, admin switch on or off (31 Dec 2026: his was off, so no question), then listen. */
  const wait = global.setInterval(() => {
    const S = global.MosjesSave;
    if (!S || S.mode !== 'cloud') { global.clearInterval(wait); return; }
    if (!S.cloud || !S.cloud.onAdminList || !S.cloud.onAdminList() || !S.cloud.api || !S.cloud.api()) return;
    global.clearInterval(wait);
    follow();
  }, 2000);

  global.MosjesUsageWatch = { message, show, ask };
})(window);
