/* Bench v2 Slab Market screens (Gandalf's prompt, 2 Dec 2026), part 1:
   #market        the Market board (20 Dec, direction B): the Today card (Prime slab, Daily Deals, trending, riser), then All cards
                  with kind tabs, subtype chips, friend faces, search, sort and a Filters sheet; your listings, while you were away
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
  const ui = { card: null, msg: '', since: 0, visit: false, dealsX: 0 };
  /* The one header (js/app/app-head.js): ‹ back · title · coins. back 'home' = Play. */
  function bar(heading, back) {
    return global.MosjesHead.bar({ title: heading, back: back === 'home' ? 'dashboard' : back, cls: 'slab-bar mk-bar', coins: Save.me().coins });
  }
  function tabs(here, offersNew, swapsNew) {
    const t = [['market', 'Board'], ['market-swap', 'Swap' + (swapsNew ? ' <i class="mk-dot">' + swapsNew + '</i>' : '')], ['market-trades', 'Trade offers' + (offersNew ? ' <i class="mk-dot">' + offersNew + '</i>' : '')], ['market-history', 'Sales'], ['trader', 'Daggoe']];   // Daggoe Van Obby, the Weekend Trader (#trader): a tab too (Gandalf, 20 Dec)
    return '<nav class="mk-tabs" aria-label="Market">' + t.map(([r, l]) => '<a class="chip' + (r === here ? ' on' : '') + '" href="#' + r + '"' + (r === here ? ' aria-current="page"' : '') + '>' + l + '</a>').join('') + '</nav>';
  }
  function trendBanner(t, now) {
    if (!t || now >= t.ends || now < t.starts) return '';
    return U().bar('trend', 'section', 'role="status"', '🔥 ' + esc(t.friend) + ' is trending', 'Every ' + esc(t.friend) + ' card ×1.5 for ' + U().left(t.ends - now));
  }
  /* Online the market is shared: redraw a screen quietly when a friend buys, sells or lists (Gandalf, 3 Dec: "updates by itself").
     Not while a confirm dialog is open or you are using a filter or typing. */
  let unwatch = null;
  const busy = () => { const a = document.activeElement; return !!document.querySelector('.mk-confirm, .mk-look, .mk-fsheet') || !!(a && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)); };
  function live(route, redraw) {
    if (unwatch) { unwatch(); unwatch = null; }
    if (!M().watch) return;
    unwatch = M().watch(() => {
      if (Shell.current() !== route) { if (unwatch) { unwatch(); unwatch = null; } return; }
      if (busy()) return;
      redraw();
    });
  }
  const msg = () => (ui.msg ? '<p class="mk-msg" role="status">' + esc(ui.msg) + '</p>' : '');
  const say = (t) => { ui.msg = t; };

  /* Not enough coins: Buy is switched off (Gandalf, 7 Dec: "disabling the buy button should be plenty"). */
  const short = (price) => ((Save.me() || {}).coins < price ? ' disabled' : '');
  /* A rival's clock under a slab (js/market/rivals.js). */
  const sub = (o, now) => { const e = U().eye(o, now); return e ? '<small class="mk-eye">' + e + '</small>' : ''; };

  function awayBlock(news, now) {
    if (!news.away || !news.away.length) return '';
    return '<section class="glass mk-mine mk-away" aria-label="While you were away"><div class="mk-hd"><h2>While you were away</h2><small>' + news.sold + ' sold to traders' + (news.fresh ? ' · ' + news.fresh + ' new on the shelf' : '') + '</small></div><ul>' +
      news.away.map((s) => '<li><span class="mk-li-n"><b>' + esc(U().cardName(s.cardId)) + '</b><small>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + ' · ' + esc(s.buyerName || 'A trader') + ' bought it, ' + U().ago(now - s.t) + '</small></span>' +
        U().coins(s.price) + '</li>').join('') + '</ul></section>';
  }
  const RL = () => global.MosjesRawListing;   // a raw card for sale (21 Dec): js/market/raw-listing.js, js/app/raw-list.js
  const RW = () => global.MosjesRawList;
  function myListings(list) {
    if (!list.length) return '';
    return '<section class="glass mk-mine"><div class="mk-hd"><h2>Your listings</h2></div><ul>' +
      list.map((l) => '<li><span class="mk-li-n"><b>' + esc(U().cardName(RL().cardIdOf(l))) + '</b><small>' + esc(l.slab ? U().gradeText(l.slab.grade, l.slab.finish) : RW().text(l)) + '</small></span>' +
        U().coins(l.price) + '<button class="btn small" data-cancel="' + esc(l.id) + '"' + (l.slab ? '' : ' data-raw="1"') + '>Cancel</button></li>').join('') + '</ul></section>';
  }

  /* ---------- the board (Gandalf, 20 Dec 2026, direction B: kind tabs + chips, a bigger Today card) ----------
     Today (Prime slab, Daily Deals, trending friend, riser) · All cards (js/app/market-all.js, -filters.js, -sheet.js) ·
     your listings and while you were away · Track. Loose copies and slabs for sale are on each card's own page. */
  const AF = () => global.MosjesMarketFilters;
  const AL = () => global.MosjesMarketAll;
  let rows = [];   // the last board's rows, for the filters (no fetch on a tap)
  function paintAll(el) {
    const a = el.querySelector('.mk-all-a'), b = el.querySelector('.mk-all-b'), t = el.querySelector('.mk-all-t');
    if (!a || !b) return;
    a.innerHTML = AL().top(rows);
    b.innerHTML = AL().bottom(rows);
    const n = AF().sheetOn(), btn = t && t.querySelector('[data-filters]');
    if (btn) btn.innerHTML = 'Filters' + (n ? ' <i class="mk-dot" data-fcount>' + n + '</i>' : '');
  }
  const scrollToAll = (el) => { const s = el.querySelector('.mk-board'); if (s) s.scrollIntoView({ block: 'start', behavior: global.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  async function renderBoard(el, quiet) {
    if (!quiet) el.innerHTML = '<div class="shell-page market-page">' + bar('Market', 'home') + '<p class="mk-loading">Loading the Market…</p></div>';
    if (ui.visit) { ui.since = U().lastVisit(Save.me().id); ui.visit = false; }   // once per visit, not on every redraw
    const st = AF().st;
    const [board, wd, tr, stock, news, sw] = await Promise.all([M().getBoard({ grade: +st.show || 10, finish: 'normal' }), M().getWeeklyDeals(), M().getTradeOffers(), M().getStock(), M().getNews(ui.since), M().getSwaps()]);
    const P = global.MosjesMarketPrime, prime = P ? await P.find(board, Save.me().id) : null;   // js/app/market-prime.js
    if (Shell.current() !== 'market') return;
    live('market', () => renderBoard(el, true));
    const p = Save.me(), now = board.now, offersNew = tr.offers.filter((o) => o.isNew).length;
    const today = { prime, deals: wd.deals, ends: wd.ends, now, cards: board.cards, trending: board.trending };
    rows = AF().rows(board.cards, AF().forSale(stock.stock, board.players, stock.loose));
    const keepY = global.scrollY;
    el.innerHTML = '<div class="shell-page market-page">' + bar('Market', 'home') + tabs('market', offersNew, sw.fresh) + msg() +
      global.MosjesMarketToday.html(today) +   // no Daggoe banner: he has his own Market tab (Gandalf, 21 Dec)
      '<section class="mk-board" aria-labelledby="mk-all-h"><div class="mk-hd"><h2 id="mk-all-h">All cards</h2><small>every card in the game, slabs and loose copies on one tile</small></div>' +
      '<div class="mk-all-a"></div><div class="mk-all-t">' + AL().tools() + '</div><div class="mk-all-b"></div></section>' +
      '<div class="mk-pair">' + myListings(board.mine) + awayBlock(news, now) + '</div>' + global.MosjesTrackUI.strip() + '</div>';
    paintAll(el);
    if (quiet) global.scrollTo(0, keepY);
    ui.msg = '';
    const row = el.querySelector('.mk-t-row');   // a phone swipes the deals: a redraw leaves them where they were
    if (row) {
      row.scrollLeft = ui.dealsX; row.onscroll = () => { ui.dealsX = row.scrollLeft; };
      /* With the keyboard: a deal half off the screen slides in. Not on a tap: the tile would move away from the finger. */
      row.addEventListener('focusin', (ev) => { if (row.scrollWidth > row.clientWidth && ev.target.matches(':focus-visible')) ev.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    }
    if (!board.error) U().visited(p.id, now);
    tick(el);
    const fresh = wd.deals.filter((d) => d.isNew).map((d) => d.id);
    if (fresh.length) M().markSeen(fresh);
    const redraw = () => renderBoard(el);
    const buy = { prime: (pr) => P.buy(pr, redraw), deal: (d) => buyDeal(d, redraw) };
    let typing = null;
    el.oninput = (ev) => {
      if (!ev.target.matches('[data-q]')) return;
      clearTimeout(typing);
      typing = setTimeout(() => { st.q = ev.target.value.trim(); st.shown = 0; paintAll(el); }, 150);
    };
    el.onchange = (ev) => { if (ev.target.matches('[data-sort]')) { st.sort = ev.target.value; st.shown = 0; paintAll(el); } };
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-today],[data-trendshow],[data-kind],[data-sub],[data-tool],[data-friend],[data-clear],[data-filters],[data-more],[data-card],[data-cancel],[data-go]');
      if (!b) return;
      const d = b.dataset;
      if (d.today) return global.MosjesMarketToday.look(d.today, today, buy);
      if (d.trendshow) { AF().reset({ show: st.show, sort: st.sort, friend: d.trendshow }); el.querySelector('[data-q]').value = ''; paintAll(el); return scrollToAll(el); }
      if (d.kind != null) { st.kind = d.kind; st.sub = ''; st.tool = ''; st.shown = 0; if (!AL().friendIn(rows, st.friend)) st.friend = ''; return paintAll(el); }
      if (d.sub != null) { st.sub = d.sub; st.tool = ''; st.shown = 0; return paintAll(el); }
      if (d.tool != null) { st.tool = d.tool; st.shown = 0; return paintAll(el); }
      if (d.friend != null) { st.friend = st.friend === d.friend ? '' : d.friend; st.shown = 0; return paintAll(el); }
      if (d.clear) return clearFilter(el, d.clear);
      if (b.hasAttribute('data-filters')) return global.MosjesMarketSheet.open(rows, (draft) => { const showWas = st.show; Object.assign(st, draft); st.shown = 0; return +showWas !== +st.show ? renderBoard(el, true) : paintAll(el); });
      if (b.hasAttribute('data-more')) { st.shown += AL().PAGE(); return paintAll(el); }
      if (d.go === 'home') return Shell.go('dashboard');
      if (d.card) { ui.card = d.card; return Shell.go('market-card'); }
      if (d.cancel) return cancel(d.cancel, redraw, !!d.raw);
    };
  }
  /* A chip ✕ or "Clear all" (kind, subtype and sort stay). Clearing the grade the tiles price fetches the board again. */
  function clearFilter(el, k) {
    const st = AF().st, showWas = st.show;
    if (k === 'all') AF().reset({ kind: st.kind, sub: st.sub, tool: st.tool, sort: st.sort });
    else st[k] = AF().DEF[k];
    st.shown = 0;
    if (k === 'all' || k === 'q') { const q = el.querySelector('[data-q]'); if (q) q.value = ''; }
    return +showWas !== +st.show ? renderBoard(el, true) : paintAll(el);
  }

  /* The clocks keep running (deals, rivals): redraw the board once a minute (not under an open pop-up or while typing). */
  let timer = null;
  function tick(el) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (Shell.current() !== 'market') return;
      if (busy()) return tick(el);
      renderBoard(el, true);
    }, 60000);
  }

  /* ---------- buying (shared confirm dialog) ---------- */
  function buyBox(slab, price, extra) {
    const p = Save.me();
    return '<div class="mk-buybox">' + (slab.rawFace || S().slab(slab, { width: '150px' })) + '<div><p>' + U().coins(price) + '</p>' + (extra || '') +
      '<p class="mk-sub">You have ' + U().num(p.coins) + ' → ' + U().num(p.coins - price) + ' after.</p></div></div>';
  }
  async function confirmBuy(title, slab, price, extra, run, redraw) {
    if (Save.me().coins < price) { say('You need ' + price + ' coins; you have ' + Save.me().coins + '.'); return redraw(); }
    const yes = await global.MosjesConfirm.open({ title, html: buyBox(slab, price, extra), ok: 'Buy for ' + U().num(price) });
    if (!yes) return;
    const r = await run();
    say(r.error ? r.error : r.card ? 'Bought! It is in your Collection.' : 'Bought! It is in your Slab Vault.');
    redraw();
    if (r.slab && global.MosjesBuyUI) global.MosjesBuyUI.bought(r.slab);   // "Undo" for 2 minutes (7 Dec)
  }
  const buyStock = (o, redraw) => confirmBuy('Buy from ' + (o.ownerName || 'the Market') + '?', U().asSlab(o), o.price, sub(o, M().now()), () => M().buy(o.id), redraw);
  const buyDeal = (d, redraw) => confirmBuy('Buy this Daily Deal?', U().asSlab(d, 'Daily Deal'), d.price, '', () => M().buyDeal(d.id), redraw);
  async function cancel(id, redraw, raw) {
    const yes = await global.MosjesConfirm.open({ title: 'Cancel this listing?', html: '<p>' + (raw ? 'The card goes back to your collection.' : 'The slab goes back to your vault.') + ' No fee.</p>', ok: 'Cancel listing', cancel: 'Keep it listed' });
    if (!yes) return;
    const r = await M().cancelListing(id);
    say(r.error || (raw ? 'Listing cancelled. The card is back in your collection.' : 'Listing cancelled. The slab is back in your vault.'));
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
      if (o.kind === 'listing' && RL().isRaw(o)) return rawRow(o);
      const mine = o.kind === 'listing' && o.seller === p.id, s = o.kind === 'listing' ? o.slab : o;
      const who = mine ? 'You' : esc(o.sellerName || 'A player');
      const btn = mine ? '<button class="btn small" data-cancel="' + esc(o.id) + '">Cancel</button>' : '<button class="btn small" data-' + (o.kind === 'stock' ? 'stock' : 'listing') + '="' + esc(o.id) + '"' + short(o.price) + '>Buy for ' + U().num(o.price) + '</button>';
      return '<li class="glass mk-offer"><button class="mk-look-btn" data-lookoffer="' + esc(o.kind + ':' + o.id) + '" aria-label="' + esc('Look closer: grade ' + s.grade) + '">' + S().slab(U().asSlab(s), { width: 'var(--offer-w)' }) + '</button>' + '<span class="mk-li-n"><b>' + esc(U().gradeText(s.grade, s.finish || 'normal')) + '</b>' +
        (o.kind === 'listing' ? '<small>' + who + '</small>' : sub(o, now)) + '</span>' + (mine ? U().coins(o.price) : '') + btn + '</li>';
    };
    /* A raw card a player sells (21 Dec): the card in its finish, who sells it, Buy (or Cancel when it is yours). */
    const rawRow = (o) => {
      const mine = o.seller === p.id, who = mine ? 'You' : esc(o.sellerName || 'A player');
      const btn = mine ? '<button class="btn small" data-cancel="' + esc(o.id) + '" data-raw="1">Cancel</button>' : '<button class="btn small" data-listing="' + esc(o.id) + '"' + short(o.price) + '>Buy for ' + U().num(o.price) + '</button>';
      return '<li class="glass mk-offer mk-raw-offer"><button class="mk-look-btn" data-lookoffer="' + esc('listing:' + o.id) + '" aria-label="' + esc('Look closer: raw card') + '">' + RW().face(o, 'var(--offer-w)') + '</button>' +
        '<span class="mk-li-n"><b>' + esc(RW().text(o)) + '</b><small>' + who + '</small></span>' + (mine ? U().coins(o.price) : '') + btn + '</li>';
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
      if (b.dataset.cancel) return cancel(b.dataset.cancel, redraw, !!b.dataset.raw);
      if (b.dataset.stock) return buyStock(c.stock.find((x) => x.id === b.dataset.stock), redraw);
      return global.MosjesMarketPlayers.buy(c.listings.find((x) => x.id === b.dataset.listing), redraw);
    };
  }

  Shell.route('market', { render: (el) => { ui.visit = true; ui.dealsX = 0; global.MosjesMarketFilters.st.shown = 0; return renderBoard(el); }, needsPlayer: true });
  Shell.route('market-card', { render: renderCard, needsPlayer: true });
  global.MosjesMarketScreens = { ui, live, bar, tabs, trendBanner, msg, say, buyBox, confirmBuy, open: (cardId) => { ui.card = cardId; Shell.go('market-card'); } };
})(window, window.Shell, window.MosjesSave);
