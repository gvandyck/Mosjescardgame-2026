/* The Underground ObbyCasino (Gandalf, 27 Dec 2026): #casino and #casino/<game>. The games are a page of their own (casino.html,
   js/casino/) in a frame over the whole screen, loaded the first time you go down there; it stays, so a running game waits for you.
   MosjesCasino is what that page may use: your coins, the shared table, where to go. */
(function (G, Shell, Save) {
  'use strict';
  const GAMES = ['reels', 'knockout', 'tumble', 'schuif', 'roulette', 'blackjack', 'hoger', 'punto', 'stud'];
  const doc = G.document;
  let frame = null, owner = null;

  const at = () => { const m = /^#casino(?:\/(.+))?$/.exec(G.location.hash); return m ? m[1] || '' : null; };
  const page = () => { try { return frame && frame.contentWindow.MG && frame.contentWindow.MG.show ? frame.contentWindow.MG : null; } catch (e) { return null; } };

  function enter(screen) {
    screen.innerHTML = '<h1 class="casino-h">ObbyCasino</h1>';
    const me = Save.current().id;
    if (frame && owner !== me) { frame.remove(); frame = null; }                  // somebody else signed in
    if (!frame) {
      const build = (doc.querySelector('meta[name="build"]') || {}).content;
      frame = doc.createElement('iframe'); frame.id = 'casino'; frame.title = 'ObbyCasino'; frame.src = 'casino.html' + (build ? '?v=' + build : '');
      doc.body.append(frame); owner = me;
    }
    frame.hidden = false; doc.body.classList.add('in-casino');
    if (page()) page().show(at() || ''); frame.focus();
  }
  function leave() {
    G.setTimeout(() => {                                                          // from one game to the next is not leaving
      if (at() !== null && String(Shell.current()).indexOf('casino') === 0) return;
      if (page()) page().leave();
      G.MosjesCasinoWallet.flush();
      if (frame) frame.hidden = true;
      doc.body.classList.remove('in-casino');
    }, 0);
  }
  ['casino', ...GAMES.map((g) => 'casino/' + g)].forEach((name) => Shell.route(name, { render: enter, leave, needsPlayer: true, instead: () => (G.MosjesCasinoOpening.left() ? 'dashboard' : null) }));
  G.addEventListener('pagehide', () => { if (page()) page().cash(); G.MosjesCasinoWallet.flush(); });

  G.MosjesCasino = {
    GAMES, wallet: G.MosjesCasinoWallet, table: G.MosjesCasinoTable, rules: G.MosjesCasinoRules,
    game: () => at() || '',
    go: (game) => Shell.go(game ? 'casino/' + game : 'casino'),
    home: () => Shell.go('dashboard'),
    calm: () => !!(G.UI && G.UI.animMode && G.UI.animMode() === 'off'),
    sound: (v) => (v === undefined ? G.MosjesSfx.on() : G.MosjesSfx.setting(v ? 'on' : 'off')),
    level: () => G.MosjesSfx.level(),                                            // your Volume, 0-1
    look: () => (G.MosjesLiveSide && G.MosjesLiveSide.look()) || {},
    picture: (id) => (id && G.MosjesPics && G.MosjesPics.art(id)) || ''
  };
})(window, window.Shell, window.MosjesSave);
