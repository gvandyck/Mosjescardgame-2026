/* Bench v2: "Take a break" (Gandalf, 7 Dec 2026: "restrict access for now while we work on balance eco").
   The one switch is in the database: site/status.closed (js/app/cloud/cloud-save.js reads and watches it; firestore.rules
   refuse Market writes while it is true). While closed, the router sends every address here, except for the accounts in
   allowlist (Gandalf): they sign in with the small link at the bottom and get the whole game. Looks: css/screens/closed.css. */
(function (global, Shell, Save) {
  'use strict';

  function render(el) {
    const email = Save.cloud.email();
    el.innerHTML = '<div class="shell-page closed-page">' +
      '<section class="glass closed-card"><p class="eyebrow">MOSJES</p>' +
      '<h1 class="title">Take a break, people.</h1><p class="closed-sub">We will be back shortly.</p></section>' +
      '<p class="closed-way">' + (email
        ? 'Signed in as ' + Shell.esc(email) + ' · <button type="button" class="closed-link" data-do="signout">Use another account</button>'
        : '<button type="button" class="closed-link" data-do="google">Owner sign-in</button>') + '</p></div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'signout') { Save.cloud.signOut(); return; }
      b.disabled = true;
      Save.cloud.signIn().catch(() => { b.disabled = false; });
    };
  }

  Shell.route('closed', { render });
})(window, window.Shell, window.MosjesSave);
