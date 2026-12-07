/* Bench v2: "Sell bulk" in the Collection (Gandalf, 7 Dec 2026: "sells all lowest quality cards").
   One tap, one yes: every SPARE plain copy of grade 8.5 or lower goes to the shop. Always kept: your best copy of every
   card, the copies in your deck, every shiny copy (any finish that isn't 'normal') and every 9, 9.5 and 10 (worth slabbing).
   It pays the single-sell prices (js/app/sell-raw.js) added up, no fee.
   MosjesSellBulk.picks(p) / .quote(p) / .sell(uids) / .ask(). The button: js/app/sell-pick-ui.js. */
(function (global) {
  'use strict';
  const C = () => global.MosjesCopies;

  /* The copies Sell bulk takes: [{ id, uid, coins }] (coins = what that copy pays when sold on its own). */
  function picks(p) {
    const out = [];
    global.MOSJES_DECK.cards.forEach(({ id }) => {
      const best = C().bestIndex(p, id), deck = global.MosjesDeck ? global.MosjesDeck.copiesOf(p, id) : [];
      C().list(p, id).forEach((c, i) => {
        if (i === best || (c.finish && c.finish !== 'normal') || deck.indexOf(c.uid) >= 0) return;
        if (C().gradeOfCopy(c) >= 9) return;   // a good copy is worth slabbing: never sold in one go
        out.push({ id, uid: c.uid, coins: global.MosjesSellRaw.price(id, c) });
      });
    });
    return out;
  }
  /* { copies, coins, uids } for a list of picks. */
  const sum = (list) => ({ copies: list.length, coins: list.reduce((a, x) => a + x.coins, 0), uids: list.map((x) => x.uid) });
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

  const KEEP = 'your best copy of every card, your deck, your shiny cards and your 9s and 10s';
  const row = (label, value, cls) => '<div class="' + (cls || '') + '"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  /* The yes/no step. Resolves to the sale (sum), { copies: 0 } when there is nothing to sell, or null on Cancel. */
  async function ask() {
    if (global.MosjesDeck) global.MosjesDeck.sync();   // old saves: every copy needs its id before we can tell deck copies apart
    const q = quote(global.MosjesSave.me());
    if (!q.copies) return q;
    const yes = await global.MosjesConfirm.open({
      title: 'Sell ' + q.copies + ' spare card' + (q.copies === 1 ? '' : 's') + '?', ok: 'Sell for ' + q.coins,
      html: '<dl class="bulk-sum">' + row('Cards', q.copies) + row('You get', q.coins, 'get') + '</dl>' +
        '<p class="bulk-note">You keep ' + KEEP + '. Sold cards are gone for good.</p>'
    });
    return yes ? sell(q.uids) : null;
  }

  global.MosjesSellBulk = { picks, quote, sell, ask, KEEP };
})(globalThis);
