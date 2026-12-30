/* ObbyCasino: your coins, the real ones. This page lives in a frame of the game, and the game keeps them (js/app/casino/wallet.js).
   Opened on its own it goes to the game. */
(function (G) {
  'use strict';
  let home = null;
  try { home = G.parent !== G && G.parent.MosjesCasino; } catch (e) { /* somebody else's page around it */ }
  if (!home) { G.location.replace('./#casino'); return; }
  const KEY = 'mosjes.bench.casinoPrice';
  let price = 20;
  try { price = +localStorage.getItem(KEY) || price; } catch (e) { /* private mode */ }
  G.MGHome = home;
  G.MGWallet = {
    get coins() { return home.wallet.coins(); },
    get price() { return price; },
    set price(v) { price = v; try { localStorage.setItem(KEY, v); } catch (e) { /* same */ } },
    get sound() { return home.sound(); },
    set sound(v) { home.sound(v); },
    get level() { return home.level(); },
    add: (n) => home.wallet.add(n),
    result: (n, game) => home.wallet.result(n, game),
    results: () => home.wallet.results()
  };
})(window);
