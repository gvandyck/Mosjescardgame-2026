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

  const COIN = global.MosjesTopBar.COIN;
  const coinChip = global.MosjesTopBar.coinChip;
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
    const owned = global.MosjesOwned.count(me, all);
    const packs = Object.keys(me.packs).reduce((s, k) => s + Math.max(0, +me.packs[k] || 0), 0);
    const slabs = me.slabs.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    const grading = ((me.slabVault && me.slabVault.grading) || []).map((g) => global.MosjesSlabs.backAt(g));   // cards at the grader: when each is back (6 Dec)
    return { coins: me.coins, owned, total: all.length, packs, slabs: slabs.length, latest: slabs[0] || null, grading,
      deckName: deckName(me),
      deckSize: Array.isArray(me.deck) && global.MosjesDeck ? global.MosjesDeck.size(me) : 30,
      deckCheck: Array.isArray(me.deck) && global.MosjesDeck ? global.MosjesDeck.check(me) : { ok: true, reasons: [] },
      stats: me.stats };
  }

  const W = () => global.MosjesLobbyWide;
  const packsBtn = (s) => (s.packs ? '<a class="btn hero-ghost dpacks-btn" href="#packs">Open <span data-k="packs">' + plural(s.packs, 'pack', 'packs') + '</span></a>' : '');
  function hero(p, s) {
    const st = s.stats.games ? plural(s.stats.wins, 'win', 'wins') + ' · ' + plural(s.stats.losses, 'loss', 'losses') : 'No games played yet';
    return '<section class="dash-hero hero-battle">' +
      '<img class="hero-art" src="' + ART(HERO_ART) + '" alt="Gandoe, The Destroyer">' +
      '<div class="hero-copy"><p class="eyebrow">Battle</p><h2>Hi, ' + esc(p.name) + '</h2>' + xpLine() +
      '<p class="hero-big">Klaar voor de strijd?</p>' +
      '<p class="hero-sub">Your deck: <b>' + esc(s.deckName) + '</b> · ' + s.deckSize + ' cards' + (s.deckCheck.ok ? '' : ' · <span class="deck-bad">can’t play yet</span>') + '<br><span data-k="record">' + st + '</span></p>' +
      '<div class="hero-btns"><button class="btn primary big" data-do="play" aria-label="Play: pick a game mode">Play</button>' +
      '<button class="btn hero-ghost" data-do="bot">Vs bot</button>' +
      '<button class="btn hero-ghost" data-do="auto">Auto battle</button>' +
      '<button class="btn hero-ghost" data-do="deck">Edit deck</button>' + (W().on() ? packsBtn(s) : '') + '</div>' +
      '<div class="deck-note" role="status"></div></div></section>';
  }

  /* Your level under your name (design-level.md); a tap opens your Profile. */
  const xpLine = () => (global.MosjesLevelUI ? global.MosjesLevelUI.line(global.MosjesLevel.info(Save.me()), '#profile') : '');

  function tile(href, title, sub, art, key) {
    const tag = href ? 'a' : 'div';
    return '<' + tag + ' class="glass dtile' + (href ? '' : ' soon') + '"' + (href ? ' href="' + href + '"' : '') + ' data-tile="' + key + '">' +
      (art ? '<img src="' + ART(art) + '" alt="">' : '<span class="dtile-blank" aria-hidden="true"></span>') +
      '<span class="dtile-t"><b>' + title + '</b><small data-k="' + key + '">' + sub + '</small></span></' + tag + '>';
  }
  /* "3 slabs · 1 back from grading!" / "3 slabs · 2 at the grader" (grading takes time, 6 Dec). */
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
        '<a class="btn" href="#packs">Open</a></div>'
      : '<div class="dpacks none"><span data-k="packs">No packs to open yet</span></div>';
    return '<section class="glass dpanel dshop"><div class="dpanel-hd"><h3>Shop</h3></div>' +
      '<a class="btn dshop-go" href="#store">' + COIN + 'Go to the shop</a>' + packs + '</section>';
  }

  /* Your latest slab, under the Daily spin. A foil one shows as a tiny card, so it shimmers like in the Vault (7 Dec). */
  function slabThumb(c, finish) {
    if (!c || !c.art) return '';
    if (!finish || finish === 'normal') return '<img src="' + ART(c.art) + '" alt="">';
    return '<span class="dslab-card" aria-hidden="true">' + global.MosjesCards.renderCard(c, { art: ART(c.art), width: '34px', finish }) + '</span>';
  }
  function latestSlab(s) {
    const c = s.latest && cardById(s.latest.cardId);
    const slab = s.latest
      ? slabThumb(c, s.latest.finish) +
        '<span>Latest slab: <b data-k="latest">' + esc(c ? c.name : s.latest.cardId) + ' · ' + esc(typeof s.latest.grade === 'number' ? 'Grade ' + s.latest.grade : s.latest.grade) + '</b></span>'
      : '<span data-k="latest">No slabs yet. Grade a card to see it here.</span>';
    return '<a class="dslab" href="#slabs">' + slab + '</a>';
  }
  /* The Daily spin (Gandalf, 4 Dec 2026): after a win, the coins and the Shop's packs line show the new numbers. */
  function mountWheel(el, s) {
    const box = el.querySelector('[data-wheel-box]');
    if (!box || !global.MosjesWheel) return;
    global.MosjesWheel.mount(box, { foot: W().on() ? '' : latestSlab(s), onWon() {
      const now = summary(Save.me()), c = el.querySelector('.dash-top [data-k=coins]'), sh = el.querySelector('.dshop');
      if (c) c.outerHTML = coinChip(now.coins);
      const xp = el.querySelector('[data-lvl-line]');
      if (xp) xp.outerHTML = xpLine();
      if (W().on()) {   // the wide Lobby: the worth line and the packs button follow the win; the wheel keeps its "You won" message
        const w = el.querySelector('.dworth'), pk = el.querySelector('.dpacks-btn'), row = el.querySelector('.hero-battle [data-do=deck]');
        if (w) w.outerHTML = W().worth(Save.me());
        if (pk) pk.outerHTML = packsBtn(now); else if (row) row.insertAdjacentHTML('afterend', packsBtn(now));
        return;
      }
      if (sh) sh.outerHTML = shop(now);
    } });
  }

  /* Slab Market (2 Dec): a lobby panel, plus banners for a big slab for sale and Trending. Filled when the market answers.
     One way in per panel (Gandalf, 7 Dec: "twice the same button?"): the button; no second link in the heading. */
  function market() {
    return '<section class="glass dpanel dmarket"><div class="dpanel-hd"><h3>Market</h3></div>' +
      '<p class="dmuted" data-market-news hidden></p>' +
      '<a class="btn dmarket-go" href="#market">' + COIN + 'Go to the Market</a></section>';
  }
  const traderBar = () => (global.MosjesTraderBanner ? global.MosjesTraderBanner.html(false) : '');   // only while he is in town
  function fillMarket(el) {
    if (!global.MarketService) return;
    const U = global.MosjesMarketUI;
    global.MarketService.getNews(U.lastVisit(Save.me().id)).then((n) => {
      if (Shell.current() !== 'dashboard' || n.error) return;
      const left = (t) => U.left(t - n.now), bits = [];
      /* The big slabs for sale now, with the rival's clock (Gandalf, 7 Dec: "someone just put a 10/10 Coert for sale"). */
      const hot = (n.hot || []).slice(0, 1).map((o) => U.hotBar(o, n.now, 'a', 'href="#market"')).join('');
      if (n.fresh) bits.push(n.fresh + ' new on the shelf');
      if (n.sold) bits.push(n.sold + ' sold while you were away');
      if (n.newDeals) bits.push(plural(n.newDeals, 'new Daily Deal', 'new Daily Deals'));
      const offers = [];   // what is from a person or for you: also what the menu's gold count says
      if (n.newOffers) offers.push(plural(n.newOffers, 'new Trade offer', 'new Trade offers'));
      if (n.newSwaps) offers.push(n.newSwaps + ' new on Swap');
      bits.push(...offers);
      const news = el.querySelector('[data-market-news]');
      if (news && bits.length) { news.innerHTML = '<b>' + bits.join(' · ') + '</b>'; news.hidden = false; news.closest('.dmarket').classList.add('is-new'); }
      /* The wide Lobby has no Market panel: new offers are a gold count on the menu's Market item, nothing else (Gandalf, 8 Dec):
         Trade offers, and on Swap the offers and answers of other players. */
      const count = (n.newOffers || 0) + (n.newSwaps || 0), tab = !news && count && el.querySelector('.dash-top .dnav a[href="#market"]');
      if (tab && !tab.querySelector('.mk-dot')) { tab.insertAdjacentHTML('beforeend', ' <i class="mk-dot" data-market-news>' + count + '</i>'); tab.title = offers.join(' · '); }
      const top = el.querySelector('[data-market-banners]');
      if (!top) return;
      top.innerHTML = global.MosjesChallenge.bar(Save.me()) + traderBar() + hot +
        (n.trending ? U.bar('trend', 'a', 'href="#market"', '🔥 ' + esc(n.trending.friend) + ' is trending', 'Every ' + esc(n.trending.friend) + ' card ×1.5 for ' + left(n.trending.ends)) : '');
    });
  }

  function render(el) {
    const p = Save.current(), me = Save.me(), s = summary(me);
    el.innerHTML = '<div class="shell-page dash dash2">' + global.MosjesTopBar.html('dashboard') + '<div class="mk-banners" data-market-banners>' + global.MosjesChallenge.bar(me) + traderBar() + '</div>' +
      '<div class="dash-main"><div class="dash-left">' + hero(p, s) + (W().on() ? W().worth(me) : tiles(s)) + '</div>' +
      '<div class="dash-right">' + (W().on() ? W().glory(me) : (global.MarketService ? market() : '') + shop(s)) + '<div class="dgoals" data-wheel-box></div></div></div></div>';
    fillMarket(el);
    if (W().on()) W().follow(el);
    if (global.MosjesSupply && global.MosjesSupply.publish) global.MosjesSupply.publish();   // 7 Dec: how many of each card you hold, for market prices
    if (global.MosjesShare) global.MosjesShare.publish();   // 6 Dec: friends show up in each other's Profile as soon as they open the Lobby
    mountWheel(el, s);
    if (global.MosjesAutoPool) global.MosjesAutoPool.publish();   // your deck online for friends' Auto battles (cloud only)
    el.onclick = (ev) => {
      const peek = ev.target.closest('[data-peek]');
      if (peek) { global.MosjesSlabs.peek(peek.dataset.peek); return; }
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
      '<button class="btn" data-do="deck">Fix my deck</button><button class="btn" data-do="bot-random">Play with a random deck</button>';
  }

  Shell.route('dashboard', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
