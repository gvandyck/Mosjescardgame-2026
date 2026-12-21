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
  /* Counter offers (21 Dec): coins both ways. o.them: the other player's name; o.mine / o.theirs: what is filled in now.
     → Promise<{ mine, theirs } | null>. */
  async function both(o) {
    const v = { mine: String(o.mine || ''), theirs: String(o.theirs || '') };
    const fld = (k, label) => '<label class="mk-f sw-coinfld"><span>' + Shell.esc(label) + '</span><input type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="' +
      Shell.esc(v[k]) + '" data-swap-' + k + '></label>';
    const yes = await global.MosjesConfirm.open({ title: o.title, ok: o.ok,
      html: (o.html || '') + fld('mine', 'You add (you have ' + num(o.have) + ')') + fld('theirs', o.them + ' adds'),
      onOpen: (el) => ['mine', 'theirs'].forEach((k) => el.querySelector('[data-swap-' + k + ']').addEventListener('input', (ev) => { v[k] = ev.target.value; })) });
    const n = (x) => Math.max(0, Math.floor(Number(x) || 0));
    return yes ? { mine: n(v.mine), theirs: n(v.theirs) } : null;
  }
  const tag = (n) => (n > 0 ? '<span class="sw-coins" aria-label="plus ' + n + ' coins">+ ' + global.MosjesCoin.icon('coin-s') + num(n) + '</span>' : '');

  global.MosjesSwapCoins = { ask, both, tag };
})(window, window.Shell);
