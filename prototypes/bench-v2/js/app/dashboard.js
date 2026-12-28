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

  /* Your deck's name: the one you gave it (Rename on Home, 22 Dec), else the starter deck it began as. No "(edited)" any more. */
  function deckName(me) {
    const st = me.starterDeck && me.starterDeck.id && me.starterDeck.name;
    return st || 'No deck yet';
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
      record: global.MosjesWinRecord.of(me) };
  }

  const W = () => global.MosjesLobbyWide;
  function hero(p, s) {
    const st = global.MosjesWinRecord.text(s.record);
    return '<section class="dash-hero hero-battle">' +
      '<img class="hero-art" src="' + ART(HERO_ART) + '" alt="Gandoe, The Destroyer">' +
      '<div class="hero-copy">' + (W().on() ? global.MosjesChallenge.mini(Save.me()) : '') + '<p class="eyebrow">Battle</p><h2>Hi, ' + esc(p.name) + '</h2>' + xpLine() +
      '<p class="hero-big">Klaar voor de strijd?</p>' +
      '<p class="hero-sub">Your deck: <b>' + esc(s.deckName) + '</b> · ' + s.deckSize + ' cards' + (s.deckCheck.ok ? '' : ' · <span class="deck-bad">can’t play yet</span>') + '<br><span data-k="record">' + st + '</span></p>' +
      '<div class="hero-btns"><button class="btn primary big" data-do="play">Play</button>' +
      '<button class="btn hero-ghost" data-do="bot">Vs bot</button>' +
      '<button class="btn hero-ghost" data-do="auto">Auto battle</button>' +
      '</div>' +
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
        '<span>Latest slab: <b data-k="latest">' + esc(global.MosjesMarketUI.cardName(s.latest.cardId)) + ' · ' + esc(typeof s.latest.grade === 'number' ? 'Grade ' + s.latest.grade : s.latest.grade) + '</b></span>'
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
      if (W().on()) {   // the wide Lobby: the worth line follows the win; the wheel keeps its "You won" message
        const w = el.querySelector('.dworth');
        if (w) w.outerHTML = W().worth(Save.me());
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
  /* "Nice or Ice?" (28 Dec) and "Gandoe is looking for …" (26 Dec; all of them on Trades): two at most together, or Home gets too high. */
  const askBars = () => { const vote = global.MosjesVoteUI ? global.MosjesVoteUI.bar() : ''; return vote + (global.MosjesAskUI ? global.MosjesAskUI.bars(vote ? 1 : 2) : ''); };
  function fillMarket(el) {
    if (!global.MarketService) return;
    const U = global.MosjesMarketUI;
    global.MarketService.getNews(U.lastVisit(Save.me().id)).then((n) => {
      if (Shell.current() !== 'dashboard' || n.error) return;
      const left = (t) => U.left(t - n.now), bits = [];
      if (global.MosjesTradeOffers) global.MosjesTradeOffers.lobby(n);   // the menu's count (22 Dec)
      /* The big slabs for sale now, with the rival's clock (Gandalf, 7 Dec: "someone just put a 10/10 Coert for sale"). */
      const hot = (n.hot || []).slice(0, 1).map((o) => U.hotBar(o, n.now, 'a', 'href="#market"')).join('');
      if (n.fresh) bits.push(n.fresh + ' new on the shelf');
      if (n.sold) bits.push(n.sold + ' sold while you were away');
      if (n.newDeals) bits.push(plural(n.newDeals, 'new Daily Deal', 'new Daily Deals'));
      const offers = [];   // what is from a person or for you: also what the menu's gold count says
      if (n.newOffers) offers.push(plural(n.newOffers, 'new Trade offer', 'new Trade offers'));
      if (n.newSwaps) offers.push(n.newSwaps + ' new on Swap');
      bits.push(...offers);
      const news = el.querySelector('.dmarket [data-market-news]');   // not the menu's count (app-nav.js)
      if (news && bits.length) { news.innerHTML = '<b>' + bits.join(' · ') + '</b>'; news.hidden = false; news.closest('.dmarket').classList.add('is-new'); }
      /* The wide Lobby has no Market panel: new offers are a gold count on the menu's Market item, nothing else (Gandalf, 8 Dec):
         Trade offers, and on Swap the offers and answers of other players. */
      const count = (n.newOffers || 0) + (n.newSwaps || 0), tab = !news && count && el.querySelector('.dash-top .dnav a[href="#market"]');
      if (tab) tab.title = offers.join(' · ');   // the count itself is the menu badge (js/app/app-nav.js, 22 Dec)
      const top = el.querySelector('[data-market-banners]');
      if (!top) return;
      /* The wide Lobby (Gandalf, 22 Dec): no deal bars up top; the Daily challenge sits in the Battle card. */
      top.innerHTML = (W().on() ? '' : global.MosjesChallenge.bar(Save.me()) + hot) + traderBar() + askBars() +
        (!W().on() && n.trending ? U.bar('trend', 'a', 'href="#market"', '🔥 ' + esc(n.trending.friend) + ' is trending', 'Every ' + esc(n.trending.friend) + ' card ×1.5 for ' + left(n.trending.ends)) : '');
    });
  }

  /* Desktop Home (handoff 08): the hero, the showcase, and three cards under them. */
  function renderWide(el, p, me, s) {
    const hero = global.MosjesHomeHero.html({ art: 'img/lobby/lobby-hero-destroyer.jpg', name: p.name, xp: xpLine(), record: global.MosjesWinRecord.text(s.record),
      deckName: s.deckName, deckSize: s.deckSize, deckOk: s.deckCheck.ok, cards: s.deckSize });
    el.innerHTML = '<div class="shell-page dash dash2 home2">' + global.MosjesTopBar.html('dashboard') + '<div class="mk-banners" data-market-banners>' + traderBar() + askBars() + '</div>' +
      '<div class="dash-main home-main">' + W().page(hero, me) + '</div></div>';
    global.MosjesHomeHero.bindRename(el, () => Shell.showNow('dashboard'));
  }

  function render(el) {
    global.MosjesHeld.load();
    if (global.MosjesVoteUI) global.MosjesVoteUI.prime(el);
    const p = Save.current(), me = Save.me(), s = summary(me);
    if (W().on()) {
      renderWide(el, p, me, s);
      fillMarket(el);
      W().follow(el);
      if (global.MosjesSupply && global.MosjesSupply.publish) global.MosjesSupply.publish();
      if (global.MosjesShare) global.MosjesShare.publish();
      mountWheel(el, s);
      if (global.MosjesAutoPool) global.MosjesAutoPool.publish();
      el.onclick = clickHandler(el);
      return;
    }
    el.innerHTML = '<div class="shell-page dash dash2">' + global.MosjesTopBar.html('dashboard') + '<div class="mk-banners" data-market-banners>' + (W().on() ? '' : global.MosjesChallenge.bar(me)) + traderBar() + askBars() + '</div>' +
      '<div class="dash-main' + (W().on() ? ' lobby-wide' : '') + '"><div class="dash-left">' + hero(p, s) + (W().on() ? W().worth(me) : tiles(s)) + '</div>' +
      '<div class="dash-right">' + (W().on() ? W().glory(me) : (global.MarketService ? market() : '') + shop(s)) + '<div class="dgoals" data-wheel-box></div></div></div></div>';   // Buy me a coffee: only in the top bar (Gandalf, 21 Dec)
    fillMarket(el);
    if (W().on()) W().follow(el);
    if (global.MosjesSupply && global.MosjesSupply.publish) global.MosjesSupply.publish();   // 7 Dec: how many of each card you hold, for market prices
    if (global.MosjesShare) global.MosjesShare.publish();   // 6 Dec: friends show up in each other's Profile as soon as they open the Lobby
    mountWheel(el, s);
    if (global.MosjesAutoPool) global.MosjesAutoPool.publish();   // your deck online for friends' Auto battles (cloud only)
    el.onclick = clickHandler(el);
  }

  function clickHandler(el) {
    return (ev) => {
      if (global.MosjesVoteUI && global.MosjesVoteUI.click(ev)) return;
      if (global.MosjesAskUI && global.MosjesAskUI.click(ev)) return;
      const peek = ev.target.closest('[data-peek]');
      if (peek) { global.MosjesSlabs.peek(peek.dataset.peek); return; }
      // The Daily challenge bar is a Vs bot link: same deck warning as the button.
      if (ev.target.closest('[data-challenge][href="#game/bot"]')) { ev.preventDefault(); vsBot(el); return; }
      const b = ev.target.closest('[data-do]');
      if (!b || b.disabled) return;
      // Play = another player, live (js/app/play-live.js). Edit deck and the packs are in the main menu (Decks, Shop).
      // Vs bot = #game/bot, which starts Player vs Bot straight away (screen 4's link).
      if (b.dataset.do === 'play') global.MosjesPlayLive.start();
      if (b.dataset.do === 'bot') vsBot(el);
      if (b.dataset.do === 'auto') Shell.go('autobattle');
      if (b.dataset.do === 'deck') global.MosjesCollection.editDeck();
      if (b.dataset.do === 'bot-random') { if (global.UI) global.UI.st.deckMode = 'random'; Shell.go('game/bot'); }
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

  /* What is up for trade came in after Home was drawn: only the Collection tile's number changes. */
  global.MosjesHeld.follow(() => {
    const k = Shell.current() === 'dashboard' && document.querySelector('#screen [data-k=collection]');
    if (k) { const x = summary(Save.me()); k.textContent = x.owned + ' / ' + x.total + ' cards'; }
  });
  Shell.route('dashboard', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
