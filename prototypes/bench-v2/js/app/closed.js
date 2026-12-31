/* Bench v2: "Take a break" (Gandalf, 7 Dec 2026: "restrict access for now while we work on balance eco").
   The switch is in the database: site/status (js/app/cloud/cloud-save.js reads and watches it, js/app/launch.js says when
   it opens by itself; firestore.rules refuse Market writes while closed). While closed, the router sends every address here, except for the accounts in
   allowlist (Gandalf): they sign in with the small link at the bottom and get the whole game. Looks: css/screens/closed.css. */
(function (global, Shell, Save) {
  'use strict';

  let timer = 0;

  /* 14:59, or 1:02:03 when it is more than an hour. */
  function clock(ms) {
    const s = Math.ceil(ms / 1000), two = (n) => String(n).padStart(2, '0');
    return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
  }
  function tick(el) {
    const out = el.querySelector('.closed-count');
    if (!out) { global.clearInterval(timer); return; }
    const ms = Save.cloud.countdown();
    out.hidden = ms === null;
    const ready = Save.cloud.ready(), look = el.querySelector('.closed-look');
    el.querySelector('.closed-open').hidden = !ready;
    look.hidden = ready || !Save.cloud.canLook();   // only while the usage brake is on (js/app/look-only.js)
    if (ms !== null) out.textContent = clock(ms);
  }

  function render(el) {
    const email = Save.cloud.email();
    const paused = Save.cloud.paused();   // 20 Dec: no Firebase at all until 09:00, so no sign-in either (cloud-save.js)
    el.innerHTML = '<div class="shell-page closed-page">' +
      '<section class="glass closed-card"><p class="eyebrow">MOSJES</p>' +
      '<h1 class="title">Take a break, people.</h1><p class="closed-sub">' + (paused ? 'We’re back at 09:00.' : 'We will be back shortly.') + '</p>' +
      '<p class="closed-count" role="timer" hidden></p>' +
      '<button type="button" class="btn primary closed-open" data-do="open" hidden>OPEN</button>' +
      '<button type="button" class="btn closed-look" data-do="' + (email ? 'look' : 'google') + '" hidden>' + (email ? 'Look at my cards' : 'Sign in to look at your cards') + '</button></section>' +
      (global.MosjesBreakCarousel ? global.MosjesBreakCarousel.html() : '') +
      (paused ? '' : '<p class="closed-way">' + (email
        ? 'Signed in as ' + Shell.esc(email) + ' · <button type="button" class="closed-link" data-do="signout">Use another account</button>'
        : '<button type="button" class="closed-link" data-do="google">Owner sign-in</button>') + '</p>') + '</div>';
    global.clearInterval(timer);
    timer = global.setInterval(() => tick(el), 200);
    tick(el);
    if (global.MosjesBreakCarousel) global.MosjesBreakCarousel.mount(el);
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'open') { b.disabled = true; b.textContent = 'Opening…'; Save.cloud.open(); return; }   // confetti on the new page (js/app/open-party.js)
      if (b.dataset.do === 'look') {
        b.disabled = true;
        global.MosjesLook.start().then((r) => { b.disabled = false; if (r.error) b.textContent = r.error; });
        return;
      }
      if (b.dataset.do === 'signout') { Save.cloud.signOut(); return; }
      b.disabled = true;
      Save.cloud.signIn().catch(() => { b.disabled = false; });
    };
  }

  Shell.route('closed', { render });
})(window, window.Shell, window.MosjesSave);
