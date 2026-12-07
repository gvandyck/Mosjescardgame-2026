/* Bench v2 app shell: #dashboard, screen 2. Design: the Lobby board, theme E · Midnight Glass (canvas UW11RnyEi3uB8tsBtGzC4A).
   Desktop (≥1100px): top nav + Battle hero + three tiles on the left, Shop / packs and the Daily spin on the right.
   Phone: a top bar, the same blocks stacked, the nav as a row of buttons along the bottom (Gandalf, 29 Nov).
   Every number comes from MosjesSave.me(); nothing here is invented. The Daily spin (js/app/wheel.js) took the place of "Daily goals: coming soon" (Gandalf, 4 Dec). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const ART = (p) => (global.UI ? global.UI.ART_BASE : '../../') + p;
  const HERO_ART = 'assets/mosje-art/gandoe-the-destroyer.jpg';   // the design's hero; Gandalf: "keep Gandoe for now"
  const cards = () => (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
  const cardById = (id) => cards().find((c) => c.id === id) || null;

  const COIN = '<svg class="coin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v10M9 9.5h4.5a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3H15"></path></svg>';

  /* Dutch thousands dot, like the design (1.250). */
  const num = (n) => String(Math.max(0, Math.floor(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  /* Your deck is named after the starter deck it began as; "edited" once it differs (deck-builder, 2 Dec). */
  function deckName(me) {
    const st = me.starterDeck && me.starterDeck.id && me.starterDeck.name, D = global.MosjesDeck;
    if (!st) return 'No deck yet';
    if (!Array.isArray(me.deck) || !D) return st;
    const d = (global.MOSJES_DECK.decks || []).find((x) => x.id === me.starterDeck.id), n = D.counts(me);
    const same = d && Object.keys(d.cards).length === Object.keys(n).length && Object.keys(d.cards).every((id) => n[id] === d.cards[id]);
    return same ? st : st + ' (edited)';
  }
  /* What the dashboard shows, worked out from the save (pure: player in, numbers out). */
  function summary(me) {
    const all = cards();
    const owned = all.filter((c) => (me.collection[c.id] || 0) > 0).length;
    const packs = Object.keys(me.packs).reduce((s, k) => s + Math.max(0, +me.packs[k] || 0), 0);
    const slabs = me.slabs.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    const grading = ((me.slabVault && me.slabVault.grading) || []).map((g) => g.back);   // cards at the grader: when each is back (6 Dec)
    return { coins: me.coins, owned, total: all.length, packs, slabs: slabs.length, latest: slabs[0] || null, grading,
      deckName: deckName(me),
      deckSize: Array.isArray(me.deck) && global.MosjesDeck ? global.MosjesDeck.size(me) : 30,
      deckCheck: Array.isArray(me.deck) && global.MosjesDeck ? global.MosjesDeck.check(me) : { ok: true, reasons: [] },
      stats: me.stats };
  }

  const coinChip = (n) => '<span class="coins" data-k="coins" aria-label="' + num(n) + ' coins">' + COIN + num(n) + '</span>';
  /* The main menu: one list for every screen (js/app/app-nav.js). */
  const nav = () => global.MosjesNav.html('dashboard');

  function topbar(p, s) {
    return '<header class="glass topbar dash-top">' +
      '<span class="dash-logo">MOSJES</span>' + nav() + (global.MosjesCardIndex ? global.MosjesCardIndex.link() : '') +
      coinChip(s.coins) +
      '<a class="who" href="#profile" aria-label="Your profile: ' + esc(p.name) + '"><span class="avatar you">' + esc(Shell.initials(p.name)) + '</span>' +
      '<span class="who-name"><b>' + esc(p.name) + '</b><small>Profile · collection worth</small></span></a>' +
      '<button class="btn ghost" data-do="switch">' + (Save.mode === 'cloud' ? 'Sign out' : 'Switch player') + '</button></header>';
  }

  function hero(p, s) {
    const st = s.stats.games ? plural(s.stats.wins, 'win', 'wins') + ' · ' + plural(s.stats.losses, 'loss', 'losses') : 'No games played yet';
    return '<section class="dash-hero hero-battle">' +
      '<img class="hero-art" src="' + ART(HERO_ART) + '" alt="Gandoe, The Destroyer">' +
      '<div class="hero-copy"><p class="eyebrow">Battle</p><h2>Hi, ' + esc(p.name) + '</h2>' +
      '<p class="hero-big">Klaar voor de strijd?</p>' +
      '<p class="hero-sub">Your deck: <b>' + esc(s.deckName) + '</b> · ' + s.deckSize + ' cards' + (s.deckCheck.ok ? '' : ' · <span class="deck-bad">can’t play yet</span>') + '<br><span data-k="record">' + st + '</span></p>' +
      '<div class="hero-btns"><button class="btn primary big" data-do="play" aria-label="Play: pick a game mode">Play</button>' +
      '<button class="btn hero-ghost" data-do="bot">Vs bot</button>' +
      '<button class="btn hero-ghost" data-do="auto">Auto battle</button>' +
      '<button class="btn hero-ghost" data-do="deck">Edit deck</button></div>' +
      '<div class="deck-note" role="status"></div></div></section>';
  }

  function tile(href, title, sub, art, key) {
    const tag = href ? 'a' : 'div';
    return '<' + tag + ' class="glass dtile' + (href ? '' : ' soon') + '"' + (href ? ' href="' + href + '"' : '') + ' data-tile="' + key + '">' +
      (art ? '<img src="' + ART(art) + '" alt="">' : '<span class="dtile-blank" aria-hidden="true"></span>') +
      '<span class="dtile-t"><b>' + title + '</b><small data-k="' + key + '">' + sub + '</small></span></' + tag + '>';
  }
  /* "3 slabs · 1 back from grading!" / "3 slabs · 2 at the grader" (grading takes a day, 6 Dec). */
  function slabLine(s) {
    const now = Date.now(), back = (s.grading || []).filter((t) => t <= now).length, away = (s.grading || []).length - back;
    return (s.slabs ? plural(s.slabs, 'slab', 'slabs') : 'No slabs yet') + (back ? ' · ' + back + ' back from grading!' : away ? ' · ' + away + ' at the grader' : '');
  }
  function tiles(s) {
    const latestCard = s.latest && cardById(s.latest.cardId);
    return '<div class="dtiles">' +
      tile('#deck', 'Decks', esc(s.deckName) + ' · ' + s.deckSize + ' cards' + (s.deckCheck.ok ? '' : ' · can’t play yet'), 'assets/mosje-art/Jeffrey-The-Strongman.JPG', 'decks') +
      tile('#collection', 'Collection', s.owned + ' / ' + s.total + ' cards', 'assets/piecie-art/kannetje-melk.jpeg', 'collection') +
      tile('#slabs', 'Slab Vault', slabLine(s),
        latestCard && latestCard.art ? latestCard.art : 'assets/place-art/Place The Gym.jpeg', 'slabs') + '</div>';
  }

  function shop(s) {
    const packs = s.packs
      ? '<div class="dpacks"><span><b data-k="packs">' + plural(s.packs, 'pack', 'packs') + '</b> to open</span>' +
        '<a class="btn primary" href="#packs">Open</a></div>'
      : '<div class="dpacks none"><span data-k="packs">No packs to open yet</span></div>';
    return '<section class="glass dpanel dshop"><div class="dpanel-hd"><h3>Shop</h3><a href="#store">All boosters</a></div>' +
      '<p class="dmuted">Boosters, and a free pack every week, are in the shop.</p>' +
      '<a class="btn dshop-go" href="#store">' + COIN + 'Go to the shop</a>' + packs + '</section>';
  }

  /* Your latest slab, under the Daily spin. */
  function latestSlab(s) {
    const c = s.latest && cardById(s.latest.cardId);
    const slab = s.latest
      ? (c && c.art ? '<img src="' + ART(c.art) + '" alt="">' : '') +
        '<span>Latest slab: <b data-k="latest">' + esc(c ? c.name : s.latest.cardId) + ' · ' + esc(typeof s.latest.grade === 'number' ? 'Grade ' + s.latest.grade : s.latest.grade) + '</b></span>'
      : '<span data-k="latest">No slabs yet. Grade a card to see it here.</span>';
    return '<a class="dslab" href="#slabs">' + slab + '</a>';
  }
  /* The Daily spin (Gandalf, 4 Dec 2026): after a win, the coins and the Shop's packs line show the new numbers. */
  function mountWheel(el, s) {
    const box = el.querySelector('[data-wheel-box]');
    if (!box || !global.MosjesWheel) return;
    global.MosjesWheel.mount(box, { foot: latestSlab(s), onWon() {
      const now = summary(Save.me()), c = el.querySelector('.dash-top [data-k=coins]'), sh = el.querySelector('.dshop');
      if (c) c.outerHTML = coinChip(now.coins);
      if (sh) sh.outerHTML = shop(now);
    } });
  }

  /* Slab Market (2 Dec): a lobby panel, plus banners for Trending and a Confetti 10 Weekly Deal. Filled when the market answers. */
  function market() {
    return '<section class="glass dpanel dmarket"><div class="dpanel-hd"><h3>Market</h3><a href="#market">Open</a></div>' +
      '<p class="dmuted" data-market-news>Live slab prices, Daily Deals and Trade offers.</p>' +
      '<a class="btn dmarket-go" href="#market">' + COIN + 'Go to the Market</a></section>';
  }
  function fillMarket(el) {
    if (!global.MarketService) return;
    const U = global.MosjesMarketUI;
    global.MarketService.getNews(U.lastVisit(Save.me().id)).then((n) => {
      if (Shell.current() !== 'dashboard' || n.error) return;
      const left = (t) => U.left(t - n.now), bits = [];
      /* The big slabs for sale now, with the rival's clock (Gandalf, 7 Dec: "someone just put a 10/10 Coert for sale"). */
      const hot = (n.hot || []).slice(0, 1).map((o) => '<a class="glass mk-banner hot" href="#market"><b>⚡ ' + Shell.esc(U.cardName(o.cardId)) + ' · ' + Shell.esc(U.gradeText(o.grade, o.finish || 'normal')) + ' is for sale</b>' +
        '<span>' + U.num(o.price) + ' coins · ' + Shell.esc(o.ownerName || 'The Market') + (U.eye(o, n.now) ? ' · ' + U.eye(o, n.now) : '') + '</span></a>').join('');
      if (n.fresh) bits.push(n.fresh + ' new on the shelf');
      if (n.sold) bits.push(n.sold + ' sold while you were away');
      if (n.newDeals) bits.push(plural(n.newDeals, 'new Daily Deal', 'new Daily Deals'));
      if (n.newOffers) bits.push(plural(n.newOffers, 'new Trade offer', 'new Trade offers'));
      const news = el.querySelector('[data-market-news]');
      if (news && bits.length) { news.innerHTML = '<b>' + bits.join(' · ') + '</b>'; news.closest('.dmarket').classList.add('is-new'); }
      const top = el.querySelector('[data-market-banners]');
      if (!top) return;
      top.innerHTML = hot + (n.grail ? '<a class="glass mk-banner grail" href="#market"><b>✦ OBBY GRAIL DEAL ✦</b><span>A Confetti 10 ' + esc(U.cardName(n.grail.cardId)) + ' is on the Market today. First come, first served!</span></a>' : '') +
        (n.trending ? '<a class="glass mk-banner trend" href="#market"><b>🔥 ' + esc(n.trending.friend) + ' is trending</b><span>Every ' + esc(n.trending.friend) + ' card ×1.5 on the Market for ' + left(n.trending.ends) + '</span></a>' : '');
    });
  }

  function render(el) {
    const p = Save.current(), me = Save.me(), s = summary(me);
    el.innerHTML = '<div class="shell-page dash dash2">' + topbar(p, s) + '<div class="mk-banners" data-market-banners></div>' +
      '<div class="dash-main"><div class="dash-left">' + hero(p, s) + tiles(s) + '</div>' +
      '<div class="dash-right">' + (global.MarketService ? market() : '') + shop(s) + '<div class="dgoals" data-wheel-box></div></div></div></div>';
    fillMarket(el);
    if (global.MosjesSupply && global.MosjesSupply.publish) global.MosjesSupply.publish();   // 7 Dec: how many of each card you hold, for market prices
    if (global.MosjesShare) global.MosjesShare.publish();   // 6 Dec: friends show up in each other's Profile as soon as they open the Lobby
    mountWheel(el, s);
    if (global.MosjesAutoPool) global.MosjesAutoPool.publish();   // your deck online for friends' Auto battles (cloud only)
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b || b.disabled) return;
      // Play = the game's start screen, where you pick a mode (Gandalf, 29 Nov; hot-seat was dropped).
      // Vs bot = #game/bot, which starts Player vs Bot straight away (screen 4's link).
      if (b.dataset.do === 'play') Shell.go('game');
      if (b.dataset.do === 'bot') vsBot(el);
      if (b.dataset.do === 'auto') Shell.go('autobattle');
      if (b.dataset.do === 'deck') global.MosjesCollection.editDeck();
      if (b.dataset.do === 'bot-random') { if (global.UI) global.UI.st.deckMode = 'random'; Shell.go('game/bot'); }
      if (b.dataset.do === 'switch') { Save.logout(); Shell.go('login'); }
    };
  }

  /* Vs bot plays your deck. A deck that can't be played (empty, no Mosje, too many of a card): say why and offer a way out. */
  function vsBot(el) {
    const D = global.MosjesDeck;
    if (D) D.sync();
    const k = D && Array.isArray(Save.me().deck) ? D.check(Save.me()) : { ok: true };
    if (k.ok) { if (global.UI) global.UI.st.deckMode = 'mine'; Shell.go('game/bot'); return; }
    const box = el.querySelector('.deck-note');
    box.innerHTML = '<p><b>Your deck can’t be played yet.</b> ' + k.reasons.map(esc).join(' ') + '</p>' +
      '<button class="btn primary" data-do="deck">Fix my deck</button><button class="btn" data-do="bot-random">Play with a random deck</button>';
  }

  Shell.route('dashboard', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
