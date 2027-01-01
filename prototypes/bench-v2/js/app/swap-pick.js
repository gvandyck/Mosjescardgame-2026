/* Bench v2: what goes into the trade pop-up (js/app/trade-pop.js) when a trade starts (Gandalf, 8, 20, 21, 26 and 30 Dec 2026).
   MosjesSwapPick.up()          Sell or trade: your slabs (or raw cards); put them up for trade, or sell slabs to the Market
   MosjesSwapPick.offer(post)   for something that is up: your slabs, raw cards and coins; more of their slabs, or coins back
   MosjesSwapPick.give(ask)     "You have it": your copy of the card a friend asks for goes up for trade. Pick nothing from them
                                = they make you an offer; pick slabs or coins of theirs = they see exactly that (post.wish)
   MosjesSwapPick.answer(post)  a counter on what a friend asks for their card (their post.wish): an offer of yours, filled in
   Slabs you can't trade now are dimmed with why. The moves: MarketService.swap*(), quickSell(). */
(function (global, Shell, Save) {
  'use strict';
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const UI = () => global.MosjesSwapUI;
  const U = () => global.MosjesMarketUI;
  const W = () => global.MosjesSwap;
  const K = () => global.MosjesSwapCounter;
  const P = () => global.MosjesTradePop;
  const R = () => global.MosjesTradeRaw;
  const drawn = (l) => (l || []).filter((s) => global.MosjesClean.slab(s));
  const isRaw = (id) => String(id).indexOf(W().RAW) === 0;
  const trades = () => Shell.go('market-swap');

  /* Your slabs, the ones that can go now first; ups: your slabs that are up can go into an offer too (21 Dec). */
  function mine(ups) {
    const now = M().now();
    return (ups || []).filter((x) => x.slab).map((x) => ({ id: W().postPick(x.id), s: x.slab, no: null, tag: 'Up for trade' }))
      .concat((Save.me().slabs || []).map((s) => ({ id: s.id, s, no: W().why(s, now) })));
  }
  const vault = (list) => drawn(list).map((s) => ({ id: s.id, s, no: null, tag: s.up ? 'Up for trade' : '' }));
  const once = (fn) => { let v = null; return () => v || (v = fn()); };   // the list stays the same objects while the pop-up is open

  /* ---------- an offer on something that is up ---------- */
  function offer(post, wish) {
    if (!post) return;
    let ups = [], mineNow = once(() => mine(ups));
    const theirs = once(() => vault((post.vault || []).filter((s) => !(W().thing(post).id && s.id === W().thing(post).id))));
    const give = { picks: [], coins: wish ? wish.coins : 0, list: () => mineNow(), none: 'You have no slabs.', raw: () => R().groups(Save.me()) };
    const get = { lock: [W().thing(post)], lockCoins: W().coinsOf(post), picks: wish ? wish.give.slice() : [], coins: wish ? wish.topUp : 0, list: () => theirs(), none: post.ownerName + ' has no other slabs to trade.' };
    const picksOf = (ids) => ids.map((id) => { const x = mineNow().find((y) => y.s.id === id && !y.no); return x && x.id; }).filter(Boolean);
    if (wish) give.picks = picksOf(wish.want);
    P().open({ title: wish ? 'Counter ' + post.ownerName + '’s offer' : 'Trade with ' + post.ownerName, sub: UI().named(W().thing(post)) + ' is always in', sides: { give, get }, side: 'give', then: trades,
      acts() {
        const n = P().count('give'), add = P().coins('give'), short = add > (Save.me().coins || 0);
        return [{ label: short ? 'Not enough coins' : n || add ? (wish ? 'Send counter: ' : 'Send: ') + n + ' for ' + P().count('get') : 'Pick what you give', off: short || !(n || add), async run() {
          const r = await M().swapOffer(post.id, give.picks.slice(), give.coins, get.picks.slice(), get.coins);
          if (r.error) return r.error;
          UI().sent();
          X().say((wish ? 'Counter' : 'Offer') + ' sent to ' + post.ownerName + '.');
        } }];
      } });
    M().getSwaps().then((d) => {
      if (d.error || !(d.mine || []).length || !P().isOpen()) return;
      ups = d.mine; const wanted = wish && !give.picks.length;
      mineNow = once(() => mine(ups));
      if (wanted || (wish && give.picks.length < wish.want.length)) give.picks = picksOf(wish.want);
      P().redraw();
    });
  }

  /* ---------- "You have it" ---------- */
  function give(ask) {
    if (!ask) return;
    const fits = (x) => global.MosjesAsks.fits(ask, x), card = U().cardName(ask.cardId);
    const all = once(() => mine()), own = all().filter((x) => x.s.cardId === ask.cardId && !x.no), first = own.find((x) => fits(x.s)) || own[0];
    const raws = () => R().groups(Save.me(), ask.cardId, fits);
    let theirs = [];
    const A = { picks: first && ask.grade !== 'raw' ? [first.id] : [], list: () => all(), none: 'You have no slabs.', raw: raws().length ? raws : null };
    const B = { picks: [], list: () => theirs, wait: 'Looking in ' + ask.name + '’s vault…', none: ask.name + '’s slabs show up here once they open the game.' };
    const thing = (id) => (isRaw(id) ? UI().rawFor(id) : (all().find((x) => x.id === id) || {}).s);
    const isIt = (id) => { const t = thing(id); return !!t && t.cardId === ask.cardId; };
    const text = global.MosjesAsks.text(ask);
    P().open({ title: 'Trade with ' + ask.name, sub: ask.name + ' wants ' + card + (text ? ' (' + text + ')' : ''), sides: { give: A, get: B }, side: 'give', raw: !A.picks.length && !!A.raw, then: trades,
      acts() {
        const has = A.picks.filter(isIt), add = P().coins('give'), want = P().count('get') || P().coins('get');
        if (!has.length) return [{ label: 'Add ' + global.MosjesEngine.def(ask.cardId).name, off: true }];
        if (!want && !add) return [{ label: 'Let ' + ask.name + ' make an offer', run: () => putAll(A.picks.slice(), ask) }];
        const main = has[0], rest = A.picks.filter((id) => id !== main);
        const why = !want ? 'Pick what you want' : add > (Save.me().coins || 0) ? 'Not enough coins' : rest.some(isRaw) ? 'One raw card at a time' : '';
        return [{ label: why || 'Send: ' + A.picks.length + ' for ' + P().count('get'), off: !!why, async run() {
          const r = await M().swapPost(main, 0, { to: ask.owner, want: B.picks.slice(), give: rest, coins: B.coins, topUp: A.coins });
          if (r.error) return r.error;
          UI().sent();
          X().say('Offer sent to ' + ask.name + '.');
        } }];
      } });
    M().swapVault(ask.owner).then((l) => { theirs = vault(l); B.wait = ''; if (P().isOpen()) P().redraw(); });
  }
  /* Each its own post, one after the other: one that is refused stops the rest. */
  async function putAll(ids, ask) {
    let up = 0;
    for (const id of ids) {
      const r = await M().swapPost(id, 0);
      if (r.error) { if (!up) return r.error; X().say(up + ' of ' + ids.length + ' are up. ' + r.error); return undefined; }
      up++;
    }
    X().say(up === 1 ? 'It is up for trade. ' + ask.name + ' sees it on Trades.' : 'They are up for trade. ' + ask.name + ' sees them on Trades.');
    return undefined;
  }

  /* ---------- Sell or trade ---------- */
  function up() {
    const list = once(() => mine()), S = { picks: [], list: () => list(), none: 'You have no slabs yet. Grade a card in the Slab Vault.', raw: () => R().groups(Save.me()) };
    let next = trades;
    const slabs = () => S.picks.filter((id) => !isRaw(id)).map((id) => (list().find((x) => x.id === id) || {}).s).filter(Boolean);
    const pay = () => slabs().reduce((t, s) => t + global.MosjesWorth.slabNow(s), 0);
    P().open({ title: 'Sell or trade', sub: 'The Market pays at once and puts it on New.', sides: { give: S }, then: () => next(),
      acts() {
        const n = S.picks.length, raws = S.picks.some(isRaw), kept = slabs().some((s) => s.ruil);   // from Daggoe: the Market doesn't buy it, players do
        if (kept && n === 1) return [{ label: 'Put up for trade', main: false, run: () => UI().putUp(S.picks.slice(), true) },
          { label: 'Sell to players', run() { const id = S.picks[0]; next = () => global.MosjesMarketSell.open(id, true); } }];
        return [{ label: 'Put up for trade', off: !n, main: false, run: () => UI().putUp(S.picks.slice(), true) },
          { label: raws ? 'Raw cards: trade only' : kept ? 'Sell Daggoe’s slabs one by one' : n ? 'Sell for ' + U().num(pay()) : 'Sell', off: !n || raws || kept, run: () => sell(slabs(), () => { next = () => { global.MosjesMarketNew.first(); Shell.go('market'); }; }) }];
      } });
  }
  async function sell(list, went) {
    const quotes = await Promise.all(list.map((s) => M().quote(s.id))), bad = quotes.find((q) => q.error);
    if (bad) return bad.error;
    const sum = quotes.reduce((t, q) => t + q.sell, 0), one = list.length === 1;
    const yes = await global.MosjesConfirm.open({ title: one ? 'Sell this slab?' : 'Sell these ' + list.length + ' slabs?', html: '<p>You get ' + U().coins(sum) + ' right away. ' + (one ? 'The slab is' : 'The slabs are') + ' gone from your vault.</p>', ok: 'Sell for ' + U().num(sum) + ' coins' });
    if (!yes) return '';
    let got = 0, n = 0, error = '';
    for (const s of list) {
      const r = await M().quickSell(s.id);
      if (r.error) { error = r.error; break; }
      got += r.coins; n++;
    }
    if (!n) return error;
    X().say('Sold for ' + U().num(got) + '. ' + (n === 1 ? 'It is' : 'They are') + ' now new on the market.' + (error ? ' ' + n + ' of ' + list.length + ' went: ' + error : ''));
    went();
    return undefined;
  }

  /* The old page's address lands on Trades. */
  Shell.route('swap-pick', { render: () => Shell.showNow('market-swap'), needsPlayer: true });
  global.MosjesSwapPick = { up, offer: (post) => offer(post), give, answer: (post) => offer(post, K().wishOf(post)) };
})(window, window.Shell, window.MosjesSave);
