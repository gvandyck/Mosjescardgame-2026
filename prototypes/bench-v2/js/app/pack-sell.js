/* Bench v2: "Sell cards" on the Pack haul (Gandalf, 20 Dec 2026: "add a sell cards next to it if nothing is your fancy").
   Sells every card you just pulled from that pack (NEW ones too) at the shop's raw-copy price (js/app/sell-raw.js),
   after one "Sell these N cards for X coins?" check. The sale itself: js/app/sell-run.js (the same as the Collection's).
   MosjesPackSell.button(res) → the button's HTML or '' / .sell(res) → the sale result, or null when you said no. */
(function (global) {
  'use strict';
  const Save = () => global.MosjesSave;

  /* The pulled copies that are still in your collection (one may have gone already, e.g. slabbed straight away). */
  function left(res) {
    const p = Save().me();
    return res.cards.filter((c) => c.uid && global.MosjesCopies.list(p, c.id).some((x) => x.uid === c.uid));
  }
  const total = (cards) => cards.reduce((s, c) => s + global.MosjesSellRaw.price(c.id, c), 0);

  const button = (res) => (res && !res.sold && left(res).length ? '<button class="btn" data-do="packsell">Sell cards</button>' : '');

  async function sell(res) {
    const cards = left(res);
    if (!cards.length || global.MosjesSellRun.busy()) return null;
    const n = cards.length, coins = total(cards);
    const what = n === 1 ? 'this card' : 'these ' + n + ' cards';
    const yes = await global.MosjesConfirm.open({ title: 'Sell ' + what + ' for ' + global.MosjesMarketUI.num(coins) + ' coins?', ok: 'Sell for ' + global.MosjesMarketUI.num(coins) + ' coins',
      html: '<p>The shop pays right away. The cards leave your collection.</p>' });
    if (!yes) return null;
    const r = await global.MosjesSellRun.sell(cards.map((c) => ({ id: c.id, uid: c.uid })));
    if (r && r.copies) { res.sold = !r.left; if (global.MosjesSfx) global.MosjesSfx.cash(); }   // js/app/sfx.js
    return r;
  }

  global.MosjesPackSell = { button, sell };
})(window);
