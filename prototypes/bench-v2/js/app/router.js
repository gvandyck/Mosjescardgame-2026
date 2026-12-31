/* Bench v2 app shell: a tiny hash router. #login, #dashboard, #game (later: #collection, #store…).
   Shell screens render into #screen; the game keeps its own #app (and #layer, #popup, #toast). */
(function (global, Save) {
  'use strict';
  const routes = {};
  let currentName = null;

  const Shell = global.Shell = {
    /* name → { render(el) for #screen, or game: true; needsPlayer: true → no player = go to Login;
       guestOnly: true → a logged-in player goes to the dashboard instead; instead() → another route name, or null;
       leave() when going away } */
    route(name, def) { routes[name] = def; },
    current: () => currentName,
    /* Go to a route (adds a history entry). */
    go(name) {
      if (global.MosjesLook && global.MosjesLook.blocked(name)) return;   // looking around while the game is closed
      if (location.hash === '#' + name) show(name);
      else location.hash = name;
    },
    /* Show a route without a hashchange (used by test hooks that start a game directly). */
    showNow(name) {
      if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
      show(name);
    },
    home: () => (Save.current() ? 'dashboard' : 'login'),
    /* A "coming soon" screen for a route whose real screen isn't built yet. */
    placeholder(name, title, screenNo) {
      Shell.route(name, {
        needsPlayer: true,
        render(el) {
          el.innerHTML = '<div class="shell-page dash"><section class="glass dash-hero"><p class="eyebrow">Screen ' + screenNo + '</p>' +
            '<h2>' + Shell.esc(title) + '</h2><p>This screen is being built.</p>' +
            '<button class="btn primary big" data-do="home">Back to Home</button></section></div>';
          el.onclick = (ev) => { if (ev.target.closest('[data-do=home]')) Shell.go('dashboard'); };
        }
      });
    },
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  };

  function resolve(name) {
    /* "Take a break" (js/app/closed.js): while the game is closed, players get that page whatever they ask for. */
    if (Save.mode === 'cloud' && Save.cloud.shut()) return !Save.cloud.looking() ? 'closed' : global.MosjesLook.may(name) ? name : 'profile';   // or look around (look-only.js)
    if (name === 'closed') return Shell.home();
    const r = routes[name];
    if (!r) return Shell.home();
    if (r.needsPlayer && !Save.current()) return 'login';
    if (r.guestOnly && Save.current()) return 'dashboard';
    const other = r.instead && r.instead();   // a route that may send you elsewhere (js/app/boot.js)
    if (other) return other;
    /* No starter deck yet: pick one first (Gandalf, 2 Dec), whatever screen was asked for. */
    const pick = Save.current() && global.MosjesCollection && global.MosjesCollection.needsStarter();
    if (r.needsPlayer && pick && name !== 'starter') return 'starter';
    if (name === 'starter' && !pick) return 'dashboard';
    return name;
  }

  function show(wanted) {
    const name = resolve(wanted);
    if (name !== wanted) { history.replaceState(null, '', '#' + name); }
    const fromName = currentName;
    /* The DOM swap. js/app/transitions.js (ShellFx) decides when it runs: at once (Animations Off, reduced motion,
       first boot), under a depth slide between shell screens, or under the red wipe into battle (Phase 75, D-12). */
    function swap() {
      const prev = currentName && routes[currentName];
      if (prev && prev.leave && currentName !== name) prev.leave();
      currentName = name;
      upgradeSave();
      const r = routes[name], screen = document.getElementById('screen'), app = document.getElementById('app');
      screen.hidden = !!r.game;
      app.hidden = !r.game;
      document.body.dataset.route = name;
      if (global.UI && global.UI.applyAnim) global.UI.applyAnim();   // the Shop and packs ignore the Animations setting (fx-settings.js)
      if (global.MosjesTheme) global.MosjesTheme.apply(name);   // battle and pack opening stay dark (theme.js)
      if (r.game) { if (global.MosjesLevelUp) global.MosjesLevelUp.check(name); screen.innerHTML = ''; if (global.MosjesNav) global.MosjesNav.mount(name, r); r.enter && r.enter(); return; }
      screen.innerHTML = '';
      screen.onclick = null; screen.onsubmit = null;
      r.render(screen);
      if (global.MosjesNav) global.MosjesNav.mount(name, r);   // the main menu on every screen (app-nav.js)
      global.scrollTo(0, 0);
      if (global.MosjesLevelUp) global.MosjesLevelUp.check(name);
    }
    if (global.ShellFx) global.ShellFx.run(fromName, name, routes, swap);
    else swap();
  }

  /* Card condition v2 (2 Dec): an old save's copies and slabs get their flaws once, keeping their grade (js/app/copies.js). */
  function upgradeSave() {
    const C = global.MosjesCopies, me = Save.current() && C && Save.me();
    if (me && C.needsUpgrade(me)) Save.changeMe((p) => { C.upgradeAll(p); });
    const O = global.MosjesPacksOpened;   // 7 Dec: a save from before the count gets it once, from its cards
    if (me && O && !O.has(me)) Save.changeMe((p) => { O.ensure(p); });
    const V = global.MosjesLevel;   // 8 Dec: your starting XP once, and XP for a bought card once its undo is over
    if (me && V && V.pending(Save.me())) Save.changeMe((p) => { V.settle(p); });
  }

  Shell.upgradeSave = upgradeSave;
  global.addEventListener('hashchange', () => show(location.hash.slice(1)));
  Shell.boot = () => show(location.hash.slice(1));
})(window, window.MosjesSave);
