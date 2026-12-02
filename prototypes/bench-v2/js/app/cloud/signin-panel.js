/* Bench v2: the Login panel in cloud mode (Gandalf, 2 Dec: Google sign-in, invited friends only, then the name friends know you by).
   States come from MosjesSave.cloud.state(): signed-out → "Sign in with Google"; not-invited → "ask Gandalf";
   new → type your name once; error → Firebase didn't load. login.js keeps the hero and calls render(). */
(function (global, Save) {
  'use strict';
  const esc = (s) => global.Shell.esc(s);

  function nameForm(Shell) {
    return '<h2>What’s your name?</h2><p class="sub">Pick the name your friends know you by.</p>' +
      '<form class="newplayer" novalidate><label class="fld">Your name' +
      '<input id="name" name="name" maxlength="' + Save.NAME_MAX * 2 + '" autocomplete="nickname" autocapitalize="words" enterkeyhint="go" placeholder="Your name"></label>' +
      '<p class="err" role="alert" hidden></p><button class="btn primary" type="submit">Let’s go</button></form>';
  }
  function body(state) {
    const who = '<p class="note">Signed in as ' + esc(Save.cloud.email()) + ' · <button class="link" data-do="signout">Use another account</button></p>';
    if (state === 'signed-out') {
      return '<h2>Sign in to play</h2><p class="sub">Your cards follow you to every device.</p>' +
        '<button class="btn primary big" data-do="google">Sign in with Google</button><p class="err" role="alert" hidden></p>' +
        '<p class="note">Only for invited friends.</p>';
    }
    if (state === 'not-invited') {
      return '<h2>Not on the list yet</h2><p class="sub">This account isn’t invited. Ask Gandalf for an invite.</p>' + who;
    }
    if (state === 'new') return nameForm() + who;
    if (state === 'error') return '<h2>Can’t reach the save</h2><p class="sub">Check your connection and reload the page.</p>';
    return '<p class="cloud-wait">Connecting…</p>';
  }

  function render(el, panel) {
    panel.innerHTML = body(Save.cloud.state());
    const err = (msg) => { const e = el.querySelector('.err'); if (e) { e.textContent = msg; e.hidden = false; } };
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'google') {
        b.disabled = true;
        Save.cloud.signIn().catch((e) => {
          b.disabled = false;
          if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') err('Sign-in didn’t work. Try again.');
        });
      }
      if (b.dataset.do === 'signout') Save.cloud.signOut();
    };
    el.onsubmit = (ev) => {
      ev.preventDefault();
      const res = Save.create(el.querySelector('#name').value);
      if (res.error) { err(res.error); el.querySelector('#name').focus(); return; }
      global.Shell.go('dashboard');
    };
  }

  global.MosjesSigninPanel = { render };
})(window, window.MosjesSave);
