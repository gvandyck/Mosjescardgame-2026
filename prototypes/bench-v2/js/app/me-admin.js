/* Bench v2: Admin in your menu (js/app/me-menu.js), under Settings, for the owner only (Gandalf, 26 Dec 2026: "just add these
   as a sub menu 'admin', same for the new changelist"): Card index and Battles (they were in the top bar) and the Changelist,
   every change with its time and what is different, in plain English. The list is changelist.json, made from the commits at
   every build (tools/changelist/make.cjs), and is only fetched when you open it. Looks: css/me-menu.css.
   The counter at the bottom of the menu (Gandalf, 31 Dec 2026: "a small counter of firebase reads/writes ... plain simple
   texts"): today's counts from our own usage check, about every 5 minutes, handed over by js/app/usage-watch.js. No extra reads.
   MosjesMeAdmin: canSee(), html(arrow), load(), changes(), setUsage(site/usage), usage(). */
(function (global) {
  'use strict';
  const esc = (s) => global.Shell.esc(s);
  const canSee = () => !!(global.MosjesSave.current() && global.MosjesCardIndex && global.MosjesCardIndex.canSee());
  let list = null, failed = false;

  const html = (arrow) => '<a class="me-item" href="#card-index" data-me-link>Card index</a>' +
    '<a class="me-item" href="#battles" data-me-link>Battles</a>' +
    '<button type="button" class="me-item" data-me="changes">Changelist' + arrow + '</button>';

  /* "26 Dec 2026, 01:16", Dutch time. */
  const stamp = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });

  async function load() {
    failed = false;
    try {
      const r = await fetch('changelist.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      list = await r.json();
    } catch (e) { failed = !list; }
  }
  function changes() {
    if (failed) return '<p>The list could not be loaded.</p>';
    if (!list) return '<p>Loading…</p>';
    return '<ol>' + list.map((c) => '<li><time datetime="' + esc(c.at) + '">' + esc(stamp(c.at)) + '</time><p>' + esc(c.text) + '</p></li>').join('') + '</ol>';
  }

  let used = null;   // the last site/usage { at, today, free }
  const num = (n) => Math.round(+n || 0).toLocaleString('nl-NL');
  const clock = (at) => new Date(at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
  function usage() {
    if (!used || !used.today || !used.free || !canSee()) return '';
    const row = (name, k) => '<p>' + name + ' <span>' + num(used.today[k]) + ' of ' + num(used.free[k]) + ' free</span></p>';
    return '<p>Firebase today <span>' + clock(used.at) + '</span></p>' + row('Reads', 'reads') + row('Writes', 'writes');
  }
  function setUsage(u) {
    used = u;
    const box = global.document.getElementById('me-usage');
    if (box) box.innerHTML = usage();
  }

  global.MosjesMeAdmin = { canSee, html, load, changes, setUsage, usage };
})(window);
