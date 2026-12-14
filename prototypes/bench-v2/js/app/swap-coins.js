/* Coins on top of a swap (Gandalf, 14 Dec 2026): both players may add any amount they have.
   MosjesSwapCoins.ask({ title, html, ok, have }) → Promise<coins (0 or more) | null when cancelled>: the "are you sure"
   box with one field for the coins. MosjesSwapCoins.tag(n) → "+ 500" with the coin, '' for none. */
(function (global, Shell) {
  'use strict';
  const num = (n) => global.MosjesMarketUI.num(n);

  async function ask(o) {
    let typed = '';
    const yes = await global.MosjesConfirm.open({ title: o.title, ok: o.ok,
      html: (o.html || '') + '<label class="mk-f sw-coinfld"><span>' + Shell.esc(o.label || 'Add coins') + ' (you have ' + num(o.have) + ')</span>' +
        '<input type="number" inputmode="numeric" min="0" max="' + Math.floor(o.have) + '" step="1" placeholder="0" data-swap-coins></label>',
      onOpen: (el) => { el.querySelector('[data-swap-coins]').addEventListener('input', (ev) => { typed = ev.target.value; }); } });
    return yes ? Math.max(0, Math.floor(Number(typed) || 0)) : null;
  }
  const tag = (n) => (n > 0 ? '<span class="sw-coins" aria-label="plus ' + n + ' coins">+ <i class="coin" aria-hidden="true"></i>' + num(n) + '</span>' : '');

  global.MosjesSwapCoins = { ask, tag };
})(window, window.Shell);
