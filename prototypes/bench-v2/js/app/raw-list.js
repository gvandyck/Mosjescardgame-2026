/* Bench v2: "Sell to players" for a raw card (Gandalf, 21 Dec 2026: "offer it to players for X coins, any price, like 100k,
   no limits"). The rules: js/market/raw-listing.js. Here the screens:
   - MosjesRawList.ask(cardId, copy) → the price dialog from the Collection's card pop-up, then MarketService.listCard;
     resolves to { listed, price } or { error } or null (cancelled).
   - .face(l, width) / .text(l): a raw card listing drawn on the Market (the card in its finish, never its scores).
   - .button(p, cardId, i, inDeck): the pop-up's button (off for a copy in your deck). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const CFG = () => global.MosjesMarketConfig;
  const RL = () => global.MosjesRawListing;
  const MOST = () => global.MosjesResale.CEILING;

  function face(l, width) {
    const d = global.MosjesEngine.def(RL().cardIdOf(l));
    return global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: width || 'var(--mk-card-w)', finish: RL().finishOf(l) });
  }
  const text = (l) => { const f = U().FIN[RL().finishOf(l)]; return 'Raw card' + (f ? ' · ' + f : ''); };

  function button(cardId, i, deck) {
    return '<button class="btn big sell-players" data-list-raw="' + i + '"' + (deck ? ' disabled' : '') + '>Sell to players</button>';
  }

  async function ask(cardId, i) {
    const c = global.MosjesCopies.list(Save.me(), cardId)[i];
    if (!c) return null;
    const lo = CFG().minListPrice, shop = global.MosjesSellRaw ? global.MosjesSellRaw.price(cardId, c) : lo;
    let price = Math.max(lo, shop);
    const youGet = (box) => {
      const out = box.querySelector('[data-youget]'), n = Math.floor(+price || 0);
      if (!out) return;
      out.innerHTML = n > MOST() ? 'The highest price is ' + U().num(MOST()) + ' coins.'
        : n >= lo ? 'You get ' + U().coins(n) + ' when someone buys it.' : 'The lowest price is ' + lo + (lo === 1 ? ' coin.' : ' coins.');
    };
    const yes = await global.MosjesConfirm.open({ title: 'Sell to players', ok: 'List for players',
      html: '<label class="mk-f mk-pricefld"><span>Your price (any price, from ' + lo + ')</span>' +
        '<input type="number" inputmode="numeric" min="' + lo + '" max="' + MOST() + '" step="1" value="' + esc(price) + '" data-raw-price></label>' +
        '<p class="mk-sub" data-youget></p>' +
        '<p class="mk-sub">The card leaves your collection until a player buys it. Cancel any time under Your listings on the Market and it comes back.</p>',
      onOpen(box) {
        const inp = box.querySelector('[data-raw-price]');
        youGet(box);
        inp.addEventListener('input', () => { price = inp.value; youGet(box); });
        inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); box.querySelector('[data-c=yes]').click(); } });
        setTimeout(() => { inp.focus({ preventScroll: true }); inp.select(); }, 0);
      } });
    if (!yes) return null;
    const n = Math.floor(+price || 0);
    if (!(n >= lo)) return { error: 'The lowest price is ' + lo + (lo === 1 ? ' coin.' : ' coins.') };
    if (n > MOST()) return { error: 'The highest price is ' + U().num(MOST()) + ' coins.' };
    const r = await global.MarketService.listCard(cardId, c.uid, n);
    return r.error ? r : { listed: true, price: n };
  }

  global.MosjesRawList = { ask, face, text, button };
})(window, window.Shell, window.MosjesSave);
