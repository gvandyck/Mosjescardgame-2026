/* Bench v2: "Sell bulk" in the Collection (Gandalf, 7 Dec 2026: "sells all lowest quality cards for a price -10%").
   One tap, one yes: every SPARE plain copy goes to the shop. Always kept (Gandalf's picks): your best copy of every card,
   the copies in your deck, every shiny copy (any finish that isn't 'normal') and every 10/10. It pays the single-sell prices
   (js/app/sell-raw.js) added up, minus config.rawSell.bulkFee (10%), rounded to whole coins once, over the total.
   MosjesSellBulk.picks(p) / .quote(p) / .after(full) / .sell(uids) / .ask(). The button: js/app/sell-pick-ui.js. */
(function (global) {
  'use strict';
  const C = () => global.MosjesCopies;
  const fee = () => { const k = (global.MosjesMarketConfig || {}).rawSell || {}; return k.bulkFee != null ? k.bulkFee : 0.1; };
  const after = (full) => Math.round(full * (1 - fee()));

  /* The copies Sell bulk takes: [{ id, uid, coins }] (coins = what that copy pays when sold on its own). */
  function picks(p) {
    const out = [];
    global.MOSJES_DECK.cards.forEach(({ id }) => {
      const best = C().bestIndex(p, id), deck = global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id) : [];
      C().list(p, id).forEach((c, i) => {
        if (i === best || (c.finish && c.finish !== 'normal') || deck.indexOf(c.uid) >= 0) return;
        if (C().gradeOfCopy(c) >= 10) return;   // a perfect copy is never sold in bulk (Gandalf, 7 Dec)
        out.push({ id, uid: c.uid, coins: global.MosjesSellRaw.price(id, c) });
      });
    });
    return out;
  }
  /* { copies, full, fee, coins, uids } for a list of picks. */
  function sum(list) {
    const full = list.reduce((a, x) => a + x.coins, 0);
    return { copies: list.length, full, fee: full - after(full), coins: after(full), uids: list.map((x) => x.uid) };
  }
  const quote = (p) => sum(picks(p));

  /* Sell the copies the player said yes to, in one save (only those that are still spare). Returns the sum() of what went. */
  function sell(uids) {
    let out = sum([]);
    global.MosjesSave.changeMe((p) => {
      C().sync(p);
      const go = picks(p).filter((x) => uids.indexOf(x.uid) >= 0);
      go.forEach((x) => C().take(p, x.id, C().list(p, x.id).findIndex((c) => c.uid === x.uid)));
      out = sum(go);
      p.coins = (p.coins | 0) + out.coins;
    });
    return out;
  }

  const KEEP = 'your best copy of every card, your deck, your shiny cards and your 10/10s';
  const row = (label, value, cls) => '<div class="' + (cls || '') + '"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  /* The yes/no step. Resolves to the sale (sum), { copies: 0 } when there is nothing to sell, or null on Cancel. */
  async function ask() {
    if (global.MosjesDeck) global.MosjesDeck.sync();   // old saves: every copy needs its id before we can tell deck copies apart
    const q = quote(global.MosjesSave.me());
    if (!q.copies) return q;
    const yes = await global.MosjesConfirm.open({
      title: 'Sell ' + q.copies + ' spare card' + (q.copies === 1 ? '' : 's') + '?', ok: 'Sell · ' + q.coins + ' coins',
      html: '<dl class="bulk-sum">' + row('Cards', q.copies) + row('Normal price', q.full) +
        row('Bulk fee (' + Math.round(fee() * 100) + '%)', '−' + q.fee) + row('You get', q.coins, 'get') + '</dl>' +
        '<p class="bulk-note">You keep ' + KEEP + '. Sold cards are gone for good.</p>'
    });
    return yes ? sell(q.uids) : null;
  }

  global.MosjesSellBulk = { picks, quote, after, sell, ask, KEEP };
})(globalThis);
