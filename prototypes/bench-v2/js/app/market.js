/* Bench v2 Slab Market screens (Gandalf's prompt, 2 Dec 2026), part 1:
   #market        the Market board: Daily Deals on top (countdown), slabs from players, your listings, every card with what it sells for,
                  ▲/▼ today, high / low right now and a 7-day line; filters (Mosje, type, grade, finish, for sale now) and sort
   #market-card   one card: its 7-day line, what each grade sells for, the slabs for sale; Buy (shared confirm dialog)
   One number to sell, one number to buy (Gandalf, 7 Dec): no offers to compare, no small print about other prices.
   Everything goes through window.MarketService (js/market/service.js). Other market screens: market-sell.js, market-trades.js. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const S = () => global.MosjesSlabs;
  const R = () => global.MosjesCards;
  const E = () => global.MosjesEngine;
  const H = () => global.MosjesMarketHeat;
  const GRADES = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6, 5];
  const ui = { grade: '', finish: '', friend: '', type: '', forSale: false, sort: 'name', card: null, msg: '', all: false, fold: null, shelfAll: false, since: 0, visit: false, looseX: 0, playersX: 0, dealsX: 0 };
  /* The board is long (71 cards): show the first few, then "Show all" (Gandalf, 4 Dec). */
  const FIRST = () => (global.matchMedia && global.matchMedia('(min-width: 1100px)').matches ? 24 : 12);
  const DEFAULTS = { grade: '', finish: '', friend: '', type: '', forSale: false, sort: 'name' };
  const changed = () => Object.keys(DEFAULTS).filter((k) => String(ui[k]) !== String(DEFAULTS[k])).length;
  /* The one header (js/app/app-head.js): ‹ back · title · coins. back 'home' = Play. */
  function bar(heading, back) {
    return global.MosjesHead.bar({ title: heading, back: back === 'home' ? 'dashboard' : back, cls: 'slab-bar mk-bar', coins: Save.me().coins });
  }
  function tabs(here, offersNew, swapsNew) {
    const t = [['market', 'Board'], ['market-swap', 'Swap' + (swapsNew ? ' <i class="mk-dot">' + swapsNew + '</i>' : '')], ['market-trades', 'Trade offers' + (offersNew ? ' <i class="mk-dot">' + offersNew + '</i>' : '')], ['market-history', 'Sales']];
    return '<nav class="mk-tabs" aria-label="Market">' + t.map(([r, l]) => '<a class="chip' + (r === here ? ' on' : '') + '" href="#' + r + '"' + (r === here ? ' aria-current="page"' : '') + '>' + l + '</a>').join('') + '</nav>';
  }
  function trendBanner(t, now) {
    if (!t || now >= t.ends || now < t.starts) return '';
    return U().bar('trend', 'section', 'role="status"', '🔥 ' + esc(t.friend) + ' is trending', 'Every ' + esc(t.friend) + ' card ×1.5 for ' + U().left(t.ends - now));
  }
  /* Online the market is shared: redraw a screen quietly when a friend buys, sells or lists (Gandalf, 3 Dec: "updates by itself").
     Not while a confirm dialog is open or you are using a filter or typing. */
  let unwatch = null;
  function live(route, redraw) {
    if (unwatch) { unwatch(); unwatch = null; }
    if (!M().watch) return;
    unwatch = M().watch(() => {
      if (Shell.current() !== route) { if (unwatch) { unwatch(); unwatch = null; } return; }
      const a = document.activeElement;
      if (document.querySelector('.mk-confirm, .mk-look') || (a && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName))) return;
      redraw();
    });
  }
  const msg = () => (ui.msg ? '<p class="mk-msg" role="status">' + esc(ui.msg) + '</p>' : '');
  const say = (t) => { ui.msg = t; };

  /* Not enough coins: Buy is switched off (Gandalf, 7 Dec: "disabling the buy button should be plenty"). */
  const short = (price) => ((Save.me() || {}).coins < price ? ' disabled' : '');

  /* ---------- Weekly Deals ---------- */
  function dealTile(d, now, p) {
    const sold = !!d.soldTo, ended = d.ends <= now;
    const btn = sold ? '<p class="mk-sold">Sold to ' + esc(d.soldTo === p.id ? 'you' : d.soldName || 'a player') + '</p>'
      : ended ? '<p class="mk-sold">Ended</p>'
        : '<button class="btn" data-deal="' + esc(d.id) + '"' + short(d.price) + '>Buy for ' + U().num(d.price) + '</button>';
    return '<article class="glass mk-deal' + (d.isNew && !sold ? ' is-new' : '') + '">' +
      '<button class="mk-look-btn" data-lookdeal="' + esc(d.id) + '" aria-label="' + esc('Look closer: ' + U().cardName(d.cardId)) + '">' + S().slab(U().asSlab(d, 'Daily Deal'), { width: 'var(--deal-w)' }) + '</button>' +
      '<div class="mk-deal-t">' + global.MosjesTopTier.tag(d.cardId) + '<b>' + esc(U().cardName(d.cardId)) + '</b><small>' + esc(U().gradeText(d.grade, d.finish)) + '</small>' + btn + '</div></article>';
  }
  function dealsBlock(deals, ends, now, p) {
    return '<section class="mk-deals" aria-label="Daily Deals"><div class="mk-hd"><h2>Daily Deals</h2><small>New deals in ' + U().left(ends - now) + '</small></div>' +
      '<div class="mk-deal-row">' + deals.map((d) => dealTile(d, now, p)).join('') + '</div></section>';
  }
  /* ---------- On the shelf (Gandalf, 6 + 7 Dec 2026) ----------
     Room to read (7 Dec): the name, the grade, the rival's clock and one Buy button with the price on it; no seller, no "x min ago".
     The Daily Deals row is always the 3 house deals and midnight swaps them. Below it: what traders and friends put up. The big
     ones first, then newest. A rival may be after one: buy it before the clock runs out (js/market/rivals.js). */
  /* A phone starts with 4, then "Show all" (Gandalf, 15 Dec: a shorter page). */
  const SHELF = () => (global.matchMedia && global.matchMedia('(max-width: 699px)').matches ? 4 : 6);
  const loud = (o) => !!global.MosjesRivals && global.MosjesRivals.big(o, o.price);
  const sub = (o, now) => { const e = U().eye(o, now); return e ? '<small class="mk-eye">' + e + '</small>' : ''; };
  function shelfBlock(stock, now) {
    if (!stock.length) return '';
    const sorted = stock.slice().sort((a, b) => loud(b) - loud(a)), list = ui.shelfAll ? sorted : sorted.slice(0, SHELF());
    const long = stock.length > SHELF();   // open and shut from the header; open, also from the bottom (7 Dec)
    const toggle = (cls) => '<button class="btn ' + cls + '" data-shelf aria-expanded="' + ui.shelfAll + '">' + (ui.shelfAll ? 'Show less' : 'Show all ' + stock.length) + '</button>';
    return '<section class="mk-shelf" aria-label="On the shelf"><div class="mk-hd"><h2>On the shelf</h2>' + (long ? toggle('small') : '<small>' + stock.length + (stock.length === 1 ? ' slab' : ' slabs') + '</small>') + '</div><ul>' +
      list.map((o) => '<li class="glass mk-offer mk-shelf-item"><button class="mk-look-btn" data-lookstock="' + esc(o.id) + '" aria-label="' + esc('Look closer: ' + U().cardName(o.cardId)) + '">' + S().slab(U().asSlab(o), { width: 'var(--offer-w)' }) + '</button>' +
        '<span class="mk-li-n">' + global.MosjesTopTier.tag(o.cardId) + '<b>' + (ui.since && o.inAt > ui.since ? '<i class="mk-new">New</i> ' : '') + esc(U().cardName(o.cardId)) + '</b><small>' + esc(U().gradeText(o.grade, o.finish || 'normal')) + '</small>' + sub(o, now) + '</span>' +
        '<button class="btn small" data-stockbuy="' + esc(o.id) + '"' + short(o.price) + '>Buy for ' + U().num(o.price) + '</button></li>').join('') + '</ul>' +
      (long && ui.shelfAll ? toggle('mk-more') : '') + '</section>';
  }
  /* The loudest slab for sale now: tap to look and buy. */
  function hotBanner(news, now, prime) {
    const o = news.hot && news.hot[0];
    if (!o || (prime && prime.id === o.id)) return '';   // already the Prime slab, with its clock
    return U().hotBar(o, now, 'button', 'data-lookstock="' + esc(o.id) + '"');
  }
  function awayBlock(news, now) {
    if (!news.away || !news.away.length) return '';
    return '<section class="glass mk-mine mk-away" aria-label="While you were away"><div class="mk-hd"><h2>While you were away</h2><small>' + news.sold + ' sold to traders' + (news.fresh ? ' · ' + news.fresh + ' new on the shelf' : '') + '</small></div><ul>' +
      news.away.map((s) => '<li><span class="mk-li-n"><b>' + esc(U().cardName(s.cardId)) + '</b><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + ' · ' + esc(s.buyerName || 'A trader') + ' bought it, ' + U().ago(now - s.t) + '</small></span>' +
        U().coins(s.price) + '</li>').join('') + '</ul></section>';
  }
  function myListings(list, now) {
    if (!list.length) return '';
    return '<section class="glass mk-mine"><div class="mk-hd"><h2>Your listings</h2></div><ul>' +
      list.map((l) => '<li><span class="mk-li-n"><b>' + esc(U().cardName(l.slab.cardId)) + '</b><small>' + esc(U().gradeText(l.slab.grade, l.slab.finish)) + ' · ' + U().left(l.ends - now) + ' left</small></span>' +
        U().coins(l.price) + '<button class="btn small" data-cancel="' + esc(l.id) + '">Cancel</button></li>').join('') + '</ul></section>';
  }

  /* ---------- the board ---------- */
  function filters(board) {
    const friends = Array.from(new Set(board.cards.map((c) => c.friend).filter(Boolean))).sort();
    const sel = (k, label, opts) => '<label class="mk-f"><span>' + label + '</span><select data-f="' + k + '">' +
      opts.map(([v, t]) => '<option value="' + esc(v) + '"' + (String(ui[k]) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
    /* Folded behind one button; open by itself while a filter is on (or after you opened it). */
    const n = changed(), open = ui.fold != null ? ui.fold : n > 0;
    return '<details class="mk-fold"' + (open ? ' open' : '') + '><summary class="btn">Filter &amp; sort' + (n ? ' <i class="mk-dot">' + n + '</i>' : '') + '</summary><div class="glass mk-filters">' +
      sel('friend', 'Mosje', [['', 'All']].concat(friends.map((f) => [f, f]))) +
      sel('type', 'Type', [['', 'All'], ['Physical', 'Physical'], ['Digital', 'Digital'], ['Creative', 'Creative']]) +
      sel('grade', 'Grade', [['', 'Any']].concat(GRADES.map((g) => [g, String(g)]))) +
      sel('finish', 'Finish', [['', 'Any'], ['normal', 'Common'], ['holo', 'Holo'], ['confetti', 'Confetti'], ['wavey', 'Wavey'], ['dubbel', 'Fuzzy']]) +
      sel('sort', 'Sort', [['name', 'Name'], ['price-down', 'Price: high first'], ['price-up', 'Price: low first'], ['up', 'Biggest rise today'], ['down', 'Biggest drop today']]) +
      '<label class="mk-f mk-check"><input type="checkbox" data-f="forSale"' + (ui.forSale ? ' checked' : '') + '><span>For sale now</span></label></div></details>';
  }
  /* Picking a Grade or a Finish shows only the cards that have exactly that for sale; "N for sale" counts those. */
  const picked = () => !!(ui.grade || ui.finish);
  const onSale = (c) => (picked() ? c.match : c.stock + c.listings + (c.loose || 0));
  function shown(cards) {
    const list = cards.filter((c) => (!ui.friend || c.friend === ui.friend) && (!ui.type || c.type === ui.type) && (!(ui.forSale || picked()) || onSale(c) > 0));
    const by = { name: (a, b) => a.name.localeCompare(b.name) || a.epithet.localeCompare(b.epithet), 'price-down': (a, b) => b.sell - a.sell, 'price-up': (a, b) => a.sell - b.sell,
      up: (a, b) => b.change - a.change, down: (a, b) => a.change - b.change }[ui.sort];
    return list.sort(by);
  }
  function tile(c) {
    const d = E().def(c.cardId);
    return '<div class="mk-cell"><button class="glass mk-tile' + (c.trending ? ' trending' : '') + '" data-card="' + esc(c.cardId) + '" aria-label="' + esc(U().cardName(c.cardId) + ', sells for ' + c.sell + ' coins' + (c.mark ? ', ' + c.mark + ' right now' : '')) + '">' +
      '<span class="mk-tile-card">' + R().renderCard(d, { art: global.UI.art(d), width: 'var(--mk-card-w)' }) + '</span>' +
      '<span class="mk-tile-t"><b>' + esc(c.name) + '</b><small>' + esc(c.epithet || (c.kind.charAt(0).toUpperCase() + c.kind.slice(1))) + '</small></span>' + global.MosjesTopTier.tag(c.cardId) +
      '<span class="mk-tile-p">' + U().coins(c.sell) + U().change(c.change) + '</span>' + U().spark(c.line, 120, 30) + U().markTag(c.mark, true) +
      '<span class="mk-tile-s">' + (c.trending ? '<i class="mk-hot">🔥 ×1.5</i>' : '') + (onSale(c) ? '<i>' + onSale(c) + ' for sale</i>' : '<i class="none">none for sale</i>') + '</span></button>' + global.MosjesTrackUI.button(c.cardId) + '</div>';
  }
  async function renderBoard(el, quiet) {
    if (!quiet) el.innerHTML = '<div class="shell-page market-page">' + bar('Market', 'home') + '<p class="mk-loading">Loading the Market…</p></div>';
    if (ui.visit) { ui.since = U().lastVisit(Save.me().id); ui.visit = false; }   // once per visit, not on every redraw
    const [board, wd, tr, st, news, sw] = await Promise.all([M().getBoard({ grade: +ui.grade || 10, finish: ui.finish || 'normal', onlyGrade: +ui.grade || 0, onlyFinish: ui.finish }), M().getWeeklyDeals(), M().getTradeOffers(), M().getStock(), M().getNews(ui.since), M().getSwaps()]);
    const P = global.MosjesMarketPrime, prime = P ? await P.find(board, Save.me().id) : null;   // js/app/market-prime.js
    if (Shell.current() !== 'market') return;
    live('market', () => renderBoard(el, true));
    const p = Save.me(), now = board.now, list = shown(board.cards), offersNew = tr.offers.filter((o) => o.isNew).length;
    el.innerHTML = '<div class="shell-page market-page">' + bar('Market', 'home') + tabs('market', offersNew, sw.fresh) + msg() +
      '<div class="mk-top">' + global.MosjesTraderBanner.html(true) + trendBanner(board.trending, now) + hotBanner(news, now, prime) + '</div>' +
      '<div class="mk-lead">' + (P ? P.block(prime) : '') + dealsBlock(wd.deals, wd.ends, now, p) + '</div>' + global.MosjesMarketPlayers.block(board.players, now) + shelfBlock(st.stock, now) + global.MosjesMarketLoose.block(st.loose, true) +
      '<div class="mk-pair">' + awayBlock(news, now) + myListings(board.mine, now) + '</div>' +
      global.MosjesTrackUI.strip() +
      '<section class="mk-board"><div class="mk-hd"><h2>All cards</h2><small>what a grade ' + esc(ui.grade || 10) + ' slab' + (ui.finish && ui.finish !== 'normal' ? ', ' + esc(U().FIN[ui.finish]) : '') + ' sells for · ' + list.length + ' cards</small></div>' +
      filters(board) + (list.length ? '<div class="mk-grid">' + list.slice(0, ui.all ? list.length : FIRST()).map(tile).join('') + '</div>' +
        (!ui.all && list.length > FIRST() ? '<button class="btn mk-more" data-all>Show all ' + list.length + ' cards</button>' : '') : '<p class="mk-empty">' + (ui.forSale || picked() ? 'Nothing like that is for sale right now.' : 'No cards match these filters.') + '</p>') + '</section></div>';
    ui.msg = '';
    global.MosjesSideRow.wire(el.querySelector('.mk-loose'), ui.looseX, (x) => { ui.looseX = x; });
    global.MosjesSideRow.wire(el.querySelector('.mk-players'), ui.playersX, (x) => { ui.playersX = x; });
    const deals = el.querySelector('.mk-deal-row');   // a phone swipes the deals: a redraw leaves them where they were
    if (deals) {
      deals.scrollLeft = ui.dealsX; deals.onscroll = () => { ui.dealsX = deals.scrollLeft; };
      /* With the keyboard: a deal that is half off the screen slides in. Not on a tap: the button would move away from the finger. */
      deals.addEventListener('focusin', (ev) => { if (deals.scrollWidth > deals.clientWidth && ev.target.matches(':focus-visible')) ev.target.closest('.mk-deal').scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    }
    if (!board.error) U().visited(p.id, now);
    tick(el);
    const fresh = wd.deals.filter((d) => d.isNew).map((d) => d.id);
    if (fresh.length) M().markSeen(fresh);
    el.onchange = (ev) => {
      const f = ev.target.dataset.f;
      if (!f) return;
      ui[f] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
      renderBoard(el);
    };
    const fold = el.querySelector('.mk-fold');
    if (fold) fold.addEventListener('toggle', () => { ui.fold = fold.open; });
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-go],[data-card],[data-deal],[data-cancel],[data-lookdeal],[data-buyprime],[data-lookprime],[data-all],[data-shelf],[data-stockbuy],[data-lookstock],[data-loosebuy],[data-buyplayer],[data-lookplayer]');
      if (!b) return;
      const listed = (id) => board.players.find((x) => x.id === id), PL = global.MosjesMarketPlayers;
      if (b.dataset.buyplayer) return PL.buy(listed(b.dataset.buyplayer), () => renderBoard(el));
      if (b.dataset.lookplayer) return PL.look(listed(b.dataset.lookplayer), now, () => renderBoard(el));
      if (b.hasAttribute('data-all')) { ui.all = true; return renderBoard(el, true); }
      if (b.hasAttribute('data-shelf')) return toggleShelf(el);
      if (b.dataset.loosebuy) return global.MosjesMarketLoose.buy(global.MosjesMarketLoose.find(st.loose, b.dataset.loosebuy), () => renderBoard(el));
      if (b.dataset.stockbuy) return buyStock(st.stock.find((x) => x.id === b.dataset.stockbuy), () => renderBoard(el));
      if (b.dataset.lookstock) {
        const o = st.stock.find((x) => x.id === b.dataset.lookstock);
        return global.MosjesMarketLook.open(o, { title: 'Sold by ' + (o.ownerName || 'the Market'), price: o.price, note: U().eye(o, now),
          action: { label: 'Buy for ' + U().num(o.price), run: () => buyStock(o, () => renderBoard(el)) } });
      }
      if (prime && b.hasAttribute('data-buyprime')) return P.buy(prime, () => renderBoard(el));
      if (prime && b.hasAttribute('data-lookprime')) return P.look(prime, () => renderBoard(el));
      if (b.dataset.lookdeal) {
        const d = wd.deals.find((x) => x.id === b.dataset.lookdeal), open = !d.soldTo && d.ends > now;
        return global.MosjesMarketLook.open(d, { title: 'Daily Deal', price: d.price, note: d.soldTo ? 'Sold.' : open ? 'First come, first served.' : 'Ended.',
          action: open ? { label: 'Buy for ' + U().num(d.price), run: () => buyDeal(d, () => renderBoard(el)) } : null });
      }
      if (b.dataset.go === 'home') return Shell.go('dashboard');
      if (b.dataset.go === 'slabs') return Shell.go('slabs');
      if (b.dataset.card) { ui.card = b.dataset.card; return Shell.go('market-card'); }
      if (b.dataset.deal) return buyDeal(wd.deals.find((d) => d.id === b.dataset.deal), () => renderBoard(el));
      if (b.dataset.cancel) return cancel(b.dataset.cancel, () => renderBoard(el));
    };
  }

  /* Shutting the shelf from far down brings it back into view, not the page under it. */
  async function toggleShelf(el) {
    ui.shelfAll = !ui.shelfAll;
    await renderBoard(el, true);
    const s = !ui.shelfAll && el.querySelector('.mk-shelf');
    if (s && s.getBoundingClientRect().top < 90) s.scrollIntoView({ block: 'start' });
  }

  /* The rivals' clocks keep running: redraw the board once a minute (not under an open pop-up). */
  let timer = null;
  function tick(el) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (Shell.current() !== 'market') return;
      if (document.querySelector('.mk-confirm, .mk-look') || /^(SELECT|INPUT)$/.test((document.activeElement || {}).tagName || '')) return tick(el);
      renderBoard(el, true);
    }, 60000);
  }

  /* ---------- buying (shared confirm dialog) ---------- */
  function buyBox(slab, price, extra) {
    const p = Save.me();
    return '<div class="mk-buybox">' + S().slab(slab, { width: '150px' }) + '<div><p>' + U().coins(price) + '</p>' + (extra || '') +
      '<p class="mk-sub">You have ' + U().num(p.coins) + ' → ' + U().num(p.coins - price) + ' after.</p></div></div>';
  }
  async function confirmBuy(title, slab, price, extra, run, redraw) {
    if (Save.me().coins < price) { say('You need ' + price + ' coins; you have ' + Save.me().coins + '.'); return redraw(); }
    const yes = await global.MosjesConfirm.open({ title, html: buyBox(slab, price, extra), ok: 'Buy for ' + U().num(price) });
    if (!yes) return;
    const r = await run();
    say(r.error ? r.error : 'Bought! It is in your Slab Vault.');
    redraw();
    if (r.slab && global.MosjesBuyUI) global.MosjesBuyUI.bought(r.slab);   // "Undo" for 2 minutes (7 Dec)
  }
  const buyStock = (o, redraw) => confirmBuy('Buy from ' + (o.ownerName || 'the Market') + '?', U().asSlab(o), o.price, sub(o, M().now()), () => M().buy(o.id), redraw);
  const buyDeal = (d, redraw) => confirmBuy('Buy this Daily Deal?', U().asSlab(d, 'Daily Deal'), d.price, '', () => M().buyDeal(d.id), redraw);
  async function cancel(id, redraw) {
    const yes = await global.MosjesConfirm.open({ title: 'Cancel this listing?', html: '<p>The slab goes back to your vault. No fee.</p>', ok: 'Cancel listing', cancel: 'Keep it listed' });
    if (!yes) return;
    const r = await M().cancelListing(id);
    say(r.error || 'Listing cancelled. The slab is back in your vault.');
    redraw();
  }

  /* ---------- #market-card ---------- */
  async function renderCard(el, quiet) {
    const id = ui.card;
    if (!id || !E().def(id)) return Shell.showNow('market');
    const d = E().def(id);
    if (!quiet) el.innerHTML = '<div class="shell-page market-page">' + bar(U().cardName(id), 'market') + '<p class="mk-loading">Loading…</p></div>';
    const c = await M().getCard(id);
    if (Shell.current() !== 'market-card') return;
    live('market-card', () => renderCard(el, true));
    const p = Save.me(), now = M().now();
    const top = c.bands[0] || { line: [] };
    const bands = '<ul class="mk-bands">' + c.bands.map((b) => '<li><span>' + esc(b.label === 'under 7' ? 'Grade 6' : 'Grade ' + b.grade) + ' sells for</span>' + U().coins(b.sell) + '</li>').join('') + '</ul>';
    const row = (o) => {
      const mine = o.kind === 'listing' && o.seller === p.id, s = o.kind === 'listing' ? o.slab : o;
      const who = mine ? 'You' : esc(o.sellerName || 'A player');
      const btn = mine ? '<button class="btn small" data-cancel="' + esc(o.id) + '">Cancel</button>' : '<button class="btn small" data-' + (o.kind === 'stock' ? 'stock' : 'listing') + '="' + esc(o.id) + '"' + short(o.price) + '>Buy for ' + U().num(o.price) + '</button>';
      return '<li class="glass mk-offer"><button class="mk-look-btn" data-lookoffer="' + esc(o.kind + ':' + o.id) + '" aria-label="' + esc('Look closer: grade ' + s.grade) + '">' + S().slab(U().asSlab(s), { width: 'var(--offer-w)' }) + '</button>' + '<span class="mk-li-n"><b>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + '</b>' +
        (o.kind === 'listing' ? '<small>' + who + ' · ' + U().left(o.ends - now) + ' left</small>' : sub(o, now)) + '</span>' + (mine ? U().coins(o.price) : '') + btn + '</li>';
    };
    const all = c.stock.map((x) => row(x)).concat(c.listings.map((l) => row(Object.assign({ kind: 'listing' }, l))));
    el.innerHTML = '<div class="shell-page market-page mk-card-page">' + bar(U().cardName(id), 'market') + msg() +
      '<div class="mk-card-cols"><div class="mk-card-big">' + R().renderCard(d, { art: global.UI.art(d), width: 'var(--mk-big-w)' }) + global.MosjesTopTier.tag(id) + global.MosjesTrackUI.button(id) + global.MosjesTrackUI.elsewhere(id) +
      '<p>' + U().change(c.change) + ' today' + (c.trending ? ' · <i class="mk-hot">🔥 trending ×1.5</i>' : '') + '</p></div>' +
      '<div class="mk-card-side"><section class="glass mk-pricebox"><div class="mk-hd"><h2>Last 7 days</h2>' + U().markTag(H().mark(top.line)) + '</div>' +
      '<div class="mk-graph">' + U().spark(top.line, 320, 72) + '</div>' + bands + '</section>' +
      (all.length || !(c.loose || []).length ? '<section class="mk-forsale"><div class="mk-hd"><h2>For sale</h2><small>' + all.length + '</small></div>' +
      (all.length ? '<ul>' + all.join('') + '</ul>' : '<p class="mk-empty">Nobody is selling this card right now. Sell one of yours from the Slab Vault.</p>') + '</section>' : '') +
      global.MosjesMarketLoose.block(c.loose) + '</div></div></div>';
    ui.msg = '';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-go],[data-stock],[data-listing],[data-cancel],[data-lookoffer],[data-loosebuy]');
      if (!b) return;
      const redraw = () => renderCard(el);
      if (b.dataset.loosebuy) return global.MosjesMarketLoose.buy(global.MosjesMarketLoose.find(c.loose, b.dataset.loosebuy), redraw);
      if (b.dataset.lookoffer) {
        const [kind, oid] = b.dataset.lookoffer.split(':');
        if (kind === 'stock') {
          const o = c.stock.find((x) => x.id === oid);
          return global.MosjesMarketLook.open(o, { title: 'Sold by ' + (o.ownerName || 'the Market'), price: o.price, note: U().eye(o, now),
            action: { label: 'Buy for ' + U().num(o.price), run: () => buyStock(o, redraw) } });
        }
        return global.MosjesMarketPlayers.look(c.listings.find((x) => x.id === oid), now, redraw);
      }
      if (b.dataset.go) return Shell.go(b.dataset.go === 'home' ? 'dashboard' : b.dataset.go);
      if (b.dataset.cancel) return cancel(b.dataset.cancel, redraw);
      if (b.dataset.stock) return buyStock(c.stock.find((x) => x.id === b.dataset.stock), redraw);
      return global.MosjesMarketPlayers.buy(c.listings.find((x) => x.id === b.dataset.listing), redraw);
    };
  }

  Shell.route('market', { render: (el) => { ui.visit = true; ui.all = false; ui.shelfAll = false; ui.looseX = 0; ui.playersX = 0; ui.dealsX = 0; ui.fold = null; return renderBoard(el); }, needsPlayer: true });
  Shell.route('market-card', { render: renderCard, needsPlayer: true });
  global.MosjesMarketScreens = { ui, live, bar, tabs, trendBanner, msg, say, buyBox, confirmBuy, open: (cardId) => { ui.card = cardId; Shell.go('market-card'); } };
})(window, window.Shell, window.MosjesSave);
