/* Bench v2: Trades, a tab of the Market's hero (Gandalf, 8, 22 and 30 Dec 2026). #market-swap.
   One trade at a time, big: what you give and what you get, with Accept, Counter and Decline; "Next" when more wait. In this
   order: offers on your slabs, counters, what a friend asks for a card you want (post.wish), today's Trade offers from the
   Market (js/app/market-trades.js), then your own offers that wait for an answer.
   Beside it: who looks for a card, what is up for trade, and what happened. The pop-up for a trade: js/app/trade-pop.js.
   Also the "For trade" tiles in the Slab Vault and "Put up for trade".
   The moves: MarketService.swap*() (js/market/swap-local.js / swap-fire.js). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const S = () => global.MosjesSlabs;
  const H = () => global.MosjesMarketHero;
  const A = () => global.MosjesAsks;
  const NEWS = 3;

  const W = () => global.MosjesSwap;
  const K = () => global.MosjesSwapCounter;
  /* A raw card (20 Dec) is drawn as the card itself in its finish; a slab as its slab. Raw cards show no condition. */
  const raw = (s) => W().isCard(s) || !!(s && s.raw);
  function face(s, w) {
    const d = global.MosjesEngine.def(s.cardId);
    return '<span class="sw-raw">' + (d ? global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: w || 'var(--sw-tile)', finish: W().finishOf(s) }) : '') + '</span>';
  }
  const slab = (s, w) => (raw(s) ? face(s, w) : S().slab(U().asSlab(s), { width: w || 'var(--sw-tile)' }));
  const rawText = (s) => { const f = U().FIN[raw(s) && !W().isCard(s) ? s.finish : W().finishOf(s)]; return 'Raw card' + (f ? ' · ' + f : ''); };
  const grade = (s) => (raw(s) ? rawText(s) : U().gradeText(s.grade, s.finish || 'normal') + (s.ruil ? ' · Traded Slab' : ''));
  const no = (s) => (s.topper && s.topper.no > 0 ? ' · No. ' + s.topper.no : '');   // which 10 it is
  const named = (s) => U().cardName(s.cardId) + (raw(s) ? ' (' + rawText(s).toLowerCase() + ')' : ' ' + s.grade);
  const list = (slabs) => slabs.map(named).join(', ');
  const coinsOf = (x) => global.MosjesSwap.coinsOf(x);
  const tag = (n) => global.MosjesSwapCoins.tag(n);
  const plus = (n) => (n > 0 ? ' + ' + U().num(n) + ' coins' : '');
  const V = () => global.MosjesSwapWorth;

  /* ---------- the trades that wait, one shape for all of them ----------
     { id, cls, title, giveL, getL, give: [things], giveC, get: [things], getC, note, btns, isNew, mine: waits for the other }
     From a player and for you to answer also { key: its seen-mark, who, about: the thing it is about, say: a few words } (js/app/offer-alert.js). */
  const btn = (attr, label, cls, off) => '<button class="btn' + (cls ? ' ' + cls : '') + '" ' + attr + (off ? ' disabled' : '') + '>' + label + '</button>';
  const pick = (ids, from) => ids.map((id) => from.find((s) => s && s.id === id)).filter(Boolean);
  const vault = () => (Save.me() && Save.me().slabs) || [];
  /* The offerer's slabs asked for in a counter: in the offer, or in their vault. */
  const askMine = (o, a) => pick(a.slabs, (o.slabs || []).concat(W().postSlabs(o), vault(), o.vault || []));
  const kept = (o, a) => (a.cards ? o.cards || [] : []);
  function forYou(post, o) {
    const id = esc(o.id), who = esc(o.fromName), a = K().askOf(o);
    if (a) return { id, cls: 'waits', mine: true, when: a.at || o.at || 0, title: 'Your counter is with ' + who, giveL: 'You give', getL: 'You get', give: [W().thing(post)].concat(pick(a.more, vault())), giveC: coinsOf(post) + a.topUp,
      get: K().askSlabs(o, a).concat(kept(o, a)), getC: a.coins, btns: btn('data-no="' + id + '"', 'Say no') };
    return { id, key: W().seenKey(o), who: o.fromName, about: W().thing(post), say: 'For your ' + named(W().thing(post)), isNew: o.isNew, title: who + ' makes you an offer', giveL: who + ' wants your', getL: 'You get', give: [W().thing(post)].concat(pick(K().moreOf(o), vault())), giveC: coinsOf(post) + K().topUpOf(o), get: W().things(o), getC: coinsOf(o),
      btns: btn('data-yes="' + id + '"', 'Accept', 'primary') + btn('data-counter="' + id + '"', 'Counter') + btn('data-no="' + id + '"', 'Decline') };
  }
  function yours(o) {
    const id = esc(o.id), who = esc(o.ownerName), a = K().askOf(o), top = o.target ? W().thing(o.target) : o.want;
    const more = (ids) => pick(ids, K().ownerVault(o, o.target));
    if (a && !o.agreed) {
      const extra = more(a.more), unseen = a.more.length - extra.length;   // an old slab of theirs that was not sent along: say so, never drop it
      return { id, key: K().askKey(o), who: o.ownerName, about: top, say: 'For ' + named(top), isNew: o.askNew, title: who + ' sends a counter offer', giveL: 'You give', getL: 'You get', give: askMine(o, a).concat(kept(o, a)), giveC: a.coins, get: [top].concat(extra), getC: coinsOf(o.target) + a.topUp,
        note: unseen > 0 ? '+ ' + unseen + ' more of ' + who + '’s slabs, not shown yet. They show up as soon as ' + who + ' opens the game.' : '',
        btns: btn('data-ask-yes="' + id + '"', 'Accept', 'primary', unseen > 0) + btn('data-recounter="' + id + '"', 'Counter') + btn('data-ask-no="' + id + '"', 'Decline') };
    }
    return { id, cls: 'waits', mine: true, when: o.at || 0, title: 'Your offer is with ' + who, giveL: 'You give', getL: 'You get', give: W().things(o), giveC: coinsOf(o), get: [top].concat(more(K().moreOf(o))), getC: coinsOf(o.target) + K().topUpOf(o),
      note: o.agreed ? 'You said yes. It is done as soon as ' + who + ' opens the game.' : '',
      btns: (o.agreed || !o.target ? '' : btn('data-recounter="' + id + '"', 'Change')) + btn('data-withdraw="' + id + '"', 'Take back') };
  }
  const myAsk = (d, p) => { const t = W().thing(p); return t && (d.myAsks || []).find((a) => a.cardId === t.cardId); };
  const upsAnd = (d) => vault().concat(d.mine.map((p) => p.slab).filter(Boolean));
  /* A friend has a card you asked for and says what they want for it. */
  function wished(d, p) {
    const w = K().wishOf(p, (Save.me() || {}).id), a = w && myAsk(d, p);
    if (!a || p.offered || A().saidNo(a, p.id)) return null;
    const id = esc(p.id), who = esc(p.ownerName), give = pick(w.want, upsAnd(d)), gone = w.want.length - give.length;
    return { id, key: A().seenKey(p), who: p.ownerName, about: W().thing(p), say: 'You asked for it', isNew: p.isNew, title: who + ' has ' + esc(U().cardName(a.cardId)) + ' for you', giveL: who + ' wants your', getL: 'You get', give, giveC: w.coins, get: [W().thing(p)].concat(pick(w.give, p.vault || [])), getC: coinsOf(p) + w.topUp,
      note: gone ? 'You no longer have ' + (gone === 1 ? 'one of the slabs' : gone + ' of the slabs') + ' they ask for.' : '',
      btns: btn('data-wish-yes="' + id + '"', 'Accept', 'primary', gone > 0) + btn('data-wish-counter="' + id + '"', 'Counter') + btn('data-wish-no="' + id + '"', 'Decline') };
  }
  /* Your card for a friend's ask, with what you want for it, until they answer. */
  function wishing(p) {
    const w = K().wishOf(p), to = w && A().waitsFor(p);
    if (!to || to.no || p.offers.length) return null;
    return { id: esc(p.id), cls: 'waits', mine: true, when: p.at || 0, title: 'Your offer is with ' + esc(to.name), giveL: 'You give', getL: 'You get', give: [W().thing(p)].concat(pick(w.give, vault())), giveC: coinsOf(p) + w.topUp,
      get: pick(w.want, p.theirs || []), getC: w.coins, note: p.theirs ? '' : 'Loading…', btns: btn('data-unpost="' + esc(p.id) + '"', 'Take down') };
  }
  function market(o) {
    const give = vault().find((s) => s.id === o.ask) || { cardId: o.askCard, grade: o.askGrade, finish: o.askFinish }, id = esc(o.id);
    const why = o.gone ? 'That slab is no longer in your vault.' : o.locked ? 'That slab is listed for players: cancel the listing to trade it.' : '';
    return { id, isNew: o.isNew, title: 'The Market makes you an offer', giveL: 'You give', getL: 'You get', give: [give], giveC: 0, get: [o.get], getC: o.coins || 0, note: why || U().left(o.ends - M().now()) + ' left',
      btns: btn('data-accept="' + id + '"', 'Accept', 'primary', !!why) + btn('data-decline="' + id + '"', 'Decline') };
  }
  function queue(d, tr) {
    const mine = [].concat(...d.mine.map((p) => p.offers.map((o) => forYou(p, o)))), out = d.offers.filter((o) => o.target || o.want).map(yours);
    const all = mine.concat(out, (d.posts || []).map((p) => wished(d, p)), ((tr && tr.offers) || []).map(market), d.mine.map(wishing)).filter(Boolean);
    return all.filter((q) => !q.mine).concat(all.filter((q) => q.mine));
  }
  /* What waits for you, for the hero's tab. */
  const waiting = (d, tr) => { const list = d.error ? [] : queue(d, tr).filter((q) => !q.mine); return { list, fresh: list.filter((q) => q.isNew).length }; };

  /* ---------- drawing ---------- */
  let asked = null;   // the trade to open on (js/app/offer-alert.js)
  let at = null, seenNow = null, last = false, shown = [];   // at: the trade you went to with Next (else the first one); seenNow: the one in view; last: you just sent one, show it; shown: its things, for Look closer
  function side(label, list, coins, k) {
    const w = list.length === 1 ? 'one' : list.length === 2 ? 'two' : 'more';
    return '<div class="mh-side" data-side-of="' + k + '"><small>' + label + '</small><div class="mh-things ' + w + '">' + list.map((s, i) => {
      shown.push(s);
      return (raw(s) ? '<span class="mh-thing">' : '<button class="mh-thing" data-look="' + (shown.length - 1) + '" aria-label="' + esc('Look closer: ' + U().cardName(s.cardId)) + '">') + slab(s, 'var(--th-w)') +
        '<b class="sw-n">' + esc(U().cardName(s.cardId)) + '</b><small class="sw-g">' + esc(grade(s) + no(s)) + '</small>' + (raw(s) ? '</span>' : '</button>');
    }).join('') + '</div>' + (coins ? '<span class="mh-and"><small>' + (list.length ? 'and' : '') + '</small>' + U().coins(coins) + '</span>' : '') + '</div>';
  }
  function big(list) {
    shown = [];
    if (!list.length) return '<div class="mh-cap"><b class="mh-name">No offers right now</b><small>Put a slab up for trade and friends can offer</small></div>';
    if (last) { const own = list.filter((q) => q.mine).sort((a, b) => b.when - a.when)[0]; at = own ? own.id : null; last = false; }
    const i = Math.max(0, list.findIndex((q) => q.id === at)), q = list[i];
    seenNow = q.id;
    return '<article class="mh-offer sw-offer' + (q.isNew ? ' is-new' : '') + (q.cls ? ' ' + q.cls : '') + '" data-trade="' + q.id + '"><h2>' + q.title + '</h2><div class="mh-two">' + side(q.giveL, q.give, q.giveC, 'give') +
      '<b class="mh-swap" aria-hidden="true">⇄</b>' + side(q.getL, q.get, q.getC, 'get') + '</div>' + V().line(V().sum(q.give, q.giveC), V().sum(q.get, q.getC)) +
      (q.note ? '<p class="sw-want">' + q.note + '</p>' : '') + '<div class="mh-btns">' + q.btns + '</div>' +
      (list.length > 1 ? '<button class="mh-next" data-next-trade>' + (i + 1) + ' of ' + list.length + ' · Next ›</button>' : '') + '</article>';
  }
  /* One line of the lists beside it: the picture (Look closer), the words, one thing to do. */
  function line(o) {
    let pic = o.pic;
    if (o.thing) { shown.push(o.thing); pic = raw(o.thing) ? slab(o.thing, '44px') : '<button class="mk-look-btn" data-look="' + (shown.length - 1) + '" aria-label="' + esc('Look closer: ' + U().cardName(o.thing.cardId)) + '">' + slab(o.thing, '44px') + '</button>'; }
    return '<li class="mh-ln' + (o.isNew ? ' is-new' : '') + '"' + (o.key ? ' data-line="' + esc(o.key) + '"' : '') + '><span class="mh-pic">' + pic + '</span><span class="mh-lt"><b>' + o.name + '</b><small>' + o.sub + '</small></span>' + (o.act || '') + '</li>';
  }
  const small = (attr, label, off) => '<button class="btn small" ' + attr + (off ? ' disabled' : '') + '>' + label + '</button>';
  const tile = (title, rows, none, right) => (rows.length || none ? '<section class="mh-tile" aria-label="' + title + '"><h3>' + title + (right || '') + '</h3>' + (rows.length ? '<ul>' + rows.join('') + '</ul>' : '<p>' + none + '</p>') + '</section>' : '');
  const cardPic = (a) => { const d = global.MosjesEngine.def(a.cardId); return '<span class="sw-raw">' + global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: '44px', finish: a.finish[0] || 'normal' }) + '</span>'; };
  function asking(d) {
    const row = (a, mine) => {
      const t = A().text(a), have = !mine && global.MosjesAskUI.have(a);
      return line({ key: a.id, pic: cardPic(a), name: esc(U().cardName(a.cardId)), sub: (mine ? 'You want this' : esc(a.name) + ' wants this') + (t ? ', ' + esc(t) : ''),
        act: mine ? small('data-ask-drop="' + esc(a.id) + '"', 'Take down') : d.mine.some((p) => { const w = K().wishOf(p, a.owner), c = W().thing(p); return w && c.cardId === a.cardId && !A().saidNo(a, p.id); }) ? '' : have ? small('data-ask="' + esc(a.id) + '"', 'You have it') : '' });
    };
    return (d.asks || []).map((a) => row(a, false)).concat((d.myAsks || []).map((a) => row(a, true)));
  }
  function posted(d) {
    const found = (p) => d.found.indexOf(p) >= 0;
    const theirs = d.posts.slice().sort((a, b) => found(b) - found(a)).map((p) => line({ key: p.id, thing: W().thing(p), isNew: p.isNew, name: esc(U().cardName(W().thing(p).cardId)),
      sub: esc(p.ownerName) + ' trades this, ' + (raw(W().thing(p)) ? 'raw card' : 'grade ' + W().thing(p).grade + esc(no(W().thing(p)))) + (coinsOf(p) ? ' + ' + U().num(coinsOf(p)) + ' coins' : '') + (found(p) ? ', you asked for it' : ''), act: p.offered ? '' : small('data-offer="' + esc(p.id) + '"', 'Offer') }));
    const mine = d.mine.map((p) => {
      const to = A().waitsFor(p);
      return line({ key: p.id, thing: W().thing(p), name: esc(U().cardName(W().thing(p).cardId)), sub: (to && to.no ? esc(to.name) + ' said no, still up' : p.offers.length ? p.offers.length + (p.offers.length === 1 ? ' offer' : ' offers') : 'Yours, no offers yet') + (coinsOf(p) ? ' + ' + U().num(coinsOf(p)) + ' coins' : ''),
        act: small('data-unpost="' + esc(p.id) + '"', 'Take down') });
    });
    return theirs.concat(mine);
  }
  function happened(n) {
    const want = n.want ? esc(U().cardName(n.want.cardId)) : 'that one', got = n.got || [], thing = got[0] || n.want;
    const text = n.kind === 'swapped' ? ['Traded with ' + esc(n.who), 'You got ' + esc(list(got) + plus(n.gotCoins)) + '. You gave ' + esc(list(n.gave || []) + plus(n.gaveCoins)) + '.']
      : [n.kind === 'declined' ? esc(n.who) + ' said no' : want + ' is not up any more', (n.kind === 'declined' ? 'Your offer for ' + want + '. ' : '') + 'Back with you: ' + esc(list(got) + plus(n.gotCoins)) + '.'];
    return line({ pic: thing ? slab(thing, '44px') : '', name: text[0], sub: text[1], isNew: n.isNew });
  }

  async function render(el, quiet) {
    const T = () => global.MosjesTradeOffers;
    if (!quiet) { at = asked; asked = null; H().loading(el, 'market-swap'); }
    const [d, tr] = await Promise.all([M().getSwaps(), M().getTradeOffers()]);
    const waits = d.mine.map((p) => [p, K().wishOf(p)]).filter((x) => x[1]);   // what you asked for, as slabs
    await Promise.all(waits.map(async ([p, w]) => { p.theirs = await M().swapVault(w.to); }));
    if (Shell.current() !== 'market-swap') return;
    X().live('market-swap', () => render(el, true));
    const all = d.error ? [] : queue(d, tr), y = global.scrollY;
    const scene = '<div class="mh-trades">' + '<div class="mh-main">' + (d.error ? '<p class="mk-msg">' + esc(d.error) + '</p>' : big(all)) + '</div>' +
      '<div class="mh-lists">' + tile('Friends are looking for', asking(d), 'Nobody is looking for a card') + tile('Up for trade', posted(d), 'Nothing up for trade') + tile('What happened', d.news.slice(0, NEWS).map(happened)) + '</div></div>';
    el.innerHTML = H().page('market-swap', scene, { primary: !all.length || !!all.find((q) => q.id === seenNow && q.mine) });
    if (quiet) global.scrollTo(0, y);
    H().wire(el, 'market-swap');
    const fresh = d.news.filter((n) => n.isNew).map((n) => n.id)
      .concat(...d.mine.map((p) => p.offers.filter((o) => o.isNew).map((o) => W().seenKey(o))))
      .concat(d.offers.filter((o) => o.askNew).map((o) => K().askKey(o)), d.found.filter((x) => x.isNew).map((x) => A().seenKey(x)));
    if (fresh.length) M().markSeen(fresh);
    T().seen(tr);
    /* Seen here, so the menu drops them too: nothing new is left to count on this page. */
    d.news.concat(d.found).forEach((n) => { n.isNew = false; });
    d.mine.forEach((p) => p.offers.forEach((o) => { o.isNew = false; }));
    d.offers.forEach((o) => { o.askNew = false; });
    tr.offers.forEach((o) => { o.isNew = false; });
    T().badge(d, tr, null);
    el.onclick = async (ev) => {
      if (ev.target.closest('[data-next-trade]')) { at = all[(all.findIndex((q) => q.id === seenNow) + 1) % all.length].id; return render(el, true); }
      const l = ev.target.closest('[data-look]');
      if (l) return global.MosjesMarketLook.open(shown[+l.dataset.look], { title: 'Trades', worth: V().of(shown[+l.dataset.look]) });
      if (await T().act(ev, tr, () => render(el, true))) return;
      click(el, d, ev);
    };
  }

  let busy = false;
  async function run(el, move, done) {
    if (busy) return;
    busy = true;
    try {
      const r = await move();
      X().say(r.error || (typeof done === 'function' ? done(r) : done));
    } finally { busy = false; }
    if (Shell.current() === 'market-swap') render(el, true);
  }
  const sum = (things, coins) => esc(things.length ? list(things) + plus(coins) : U().num(coins) + ' coins');
  const sure = (o) => global.MosjesConfirm.open(Object.assign({ cancel: 'Not yet' }, o));
  async function click(el, d, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || busy) return;
    const x = b.dataset;
    if (global.MosjesAskUI.click(ev)) return;
    if (b.hasAttribute('data-ask-drop')) return run(el, () => A().drop(x.askDrop), 'Your ask is down.');
    if (x.offer) return global.MosjesSwapPick.offer(d.posts.find((p) => p.id === x.offer));
    if (x.unpost) {
      const p = d.mine.find((y) => y.id === x.unpost), inMine = d.offers.filter((o) => W().postIds(o).indexOf(p.id) >= 0);
      if ((p.offers.length || inMine.length) && !(await sure({ title: 'Take it down?', ok: 'Take down', cancel: 'Leave it up',
        html: (p.offers.length ? '<p>The ' + (p.offers.length === 1 ? 'offer' : 'offers') + ' on it will be sent back.</p>' : '') +
          (inMine.length ? '<p>It is in your offer to ' + esc(inMine.map((o) => o.ownerName).join(', ')) + ': that offer comes back too.</p>' : '') }))) return;
      return run(el, () => M().swapUnpost(p.id), W().isCard(W().thing(p)) ? 'Taken down. The card is back in your collection.' : 'Taken down. It is back in your vault.');
    }
    if (x.withdraw) return run(el, () => M().swapWithdraw(x.withdraw), 'Your offer is back with you.');
    const post = (id) => d.mine.find((p) => p.offers.some((o) => o.id === id));
    if (x.counter) return global.MosjesSwapCounterUI.owner(post(x.counter), post(x.counter).offers.find((o) => o.id === x.counter));
    if (x.recounter) return global.MosjesSwapCounterUI.from(d.offers.find((o) => o.id === x.recounter), d.mine);
    if (x.askNo || x.askYes) return answer(el, d.offers.find((o) => o.id === (x.askNo || x.askYes)), !!x.askYes);
    const wish = d.posts.find((p) => p.id === (x.wishYes || x.wishNo || x.wishCounter));
    if (wish) return x.wishCounter ? global.MosjesSwapPick.answer(wish) : wishAnswer(el, d, wish, !!x.wishYes);
    const id = x.yes || x.no;
    if (!id) return;
    const p = post(id), o = p.offers.find((y) => y.id === id);
    if (x.no) return (await sure({ title: 'Say no to ' + o.fromName + '?', ok: 'Say no', html: '<p>The offer goes back.</p>' })) && run(el, () => M().swapDecline(id), 'You said no.');
    const others = p.offers.length - 1;
    const yes = await sure({ title: 'Trade with ' + o.fromName + '?', ok: 'Trade',
      html: '<p>You give ' + sum([W().thing(p)].concat(pick(K().moreOf(o), vault())), coinsOf(p) + K().topUpOf(o)) + '.</p><p>You get ' + sum(W().things(o), coinsOf(o)) + '.</p>' + (others ? '<p>The other ' + (others === 1 ? 'offer goes' : 'offers go') + ' back.</p>' : '') });
    if (yes) run(el, () => M().swapAccept(id, o.at), 'Traded! It is all with you.');
  }

  /* Your answer to a counter: Yes (the offer becomes what was asked) or No (it stays as it was, for them to decide). */
  async function answer(el, o, yes) {
    if (!o || !o.target) return;
    const a = K().askOf(o);
    if (!yes) return (await sure({ title: 'Say no to the counter?', ok: 'Say no', html: '<p>Your offer stays as it was.</p>' })) &&
      run(el, () => M().swapReoffer(o.id, (o.slabs || []).concat(W().postSlabs(o)).map((s) => s.id), coinsOf(o), K().topUpOf(o), true, false), 'You said no. Your offer stays.');
    const ok = await sure({ title: 'Trade with ' + o.ownerName + '?', ok: 'Trade',
      html: '<p>You give ' + sum(askMine(o, a).concat(kept(o, a)), a.coins) + '.</p><p>You get ' + sum([W().thing(o.target)].concat(pick(a.more, K().ownerVault(o, o.target))), coinsOf(o.target) + a.topUp) + '.</p>' });
    if (ok) run(el, () => M().swapReoffer(o.id, a.slabs, a.coins, a.topUp, a.cards, true), (r) => (r.swapped ? 'Traded! It is in your vault.' : 'You said yes. It is done as soon as ' + o.ownerName + ' opens the game.'));
  }
  /* Your answer to what a friend asks for the card you want. */
  async function wishAnswer(el, d, p, yes) {
    const w = K().wishOf(p, Save.me().id), give = pick(w.want, upsAnd(d));
    if (!yes) return (await sure({ title: 'Say no to ' + p.ownerName + '?', ok: 'Say no', html: '<p>The card stays up for trade.</p>' })) && run(el, () => A().sayNo(p), 'You said no.');
    if (w.coins > (Save.me().coins || 0)) { X().say('You do not have that many coins.'); return render(el, true); }
    const ok = await sure({ title: 'Trade with ' + p.ownerName + '?', ok: 'Trade', html: '<p>You give ' + sum(give, w.coins) + '.</p><p>You get ' + sum([W().thing(p)].concat(pick(w.give, p.vault || [])), coinsOf(p) + w.topUp) + '.</p>' });
    const ids = w.want.map((id) => { const up = d.mine.find((y) => y.slab && y.slab.id === id); return up ? W().postPick(up.id) : id; });
    if (ok) run(el, () => M().swapOffer(p.id, ids, w.coins, w.give, w.topUp), (r) => (r.swapped ? 'Traded! It is in your vault.' : 'You said yes. It is done as soon as ' + p.ownerName + ' opens the game.'));
  }

  /* A raw card pick ('raw|<cardId>|<uid>') as the thing it is, while it is still in your collection. */
  function rawFor(id) {
    const [, cardId, uid] = id.split('|'), copy = global.MosjesCopies.list(Save.me(), cardId).find((c) => c.uid === uid);
    return copy ? { cardId, copy, pick: id } : null;
  }
  /* "Put up for trade" (the slab page and the picker). Resolves true when it is up. */
  /* One slab (an id) or several (a list of ids). Each slab is its own post, put up in its own safe move, one after the other:
     if one is refused the ones before it stay up and the rest stay in your vault. */
  /* pop: asked from the trade pop-up, which moves on by itself: → undefined when all are up, '' when cancelled, or what went wrong. */
  async function putUp(slabIds, pop) {
    const all = [].concat(slabIds), mine = Save.me().slabs || [];
    const list = all.map((id) => (String(id).indexOf(W().RAW) === 0 ? rawFor(id) : mine.find((y) => y.id === id))).filter(Boolean);
    if (!list.length) return pop ? 'That slab is not in your vault.' : false;
    const one = list.length === 1;
    const have = Save.me().coins || 0;
    const add = await global.MosjesSwapCoins.ask({ title: one ? 'Put it up for trade?' : 'Put ' + list.length + ' up for trade?', ok: 'Put ' + (one ? 'it' : 'them') + ' up',
      label: one ? 'Add coins' : 'Add coins to each', have,
      html: '<p>' + esc(list.map(named).join(', ')) + '. Others can offer slabs or raw cards for ' + (one ? 'it' : 'each one') + '. You can take ' + (one ? 'it' : 'them') + ' back any time.</p>' });
    if (add === null) return pop ? '' : false;
    let up = 0, error = add * list.length > have ? 'You do not have that many coins.' : '';
    for (const s of error ? [] : list) {
      const r = await M().swapPost(s.pick || s.id, add);
      if (r.error) { error = r.error; break; }
      up++;
    }
    if (pop && error && !up) return error;
    X().say(!error ? (one ? 'It is up for trade.' : list.length + (list.some((s) => s.pick) ? '' : ' slabs') + ' are up for trade.')
      : (up ? up + ' of ' + list.length + ' are up. ' : '') + error);
    if (pop) return undefined;
    Shell.go('market-swap');
    return !error;
  }

  /* The Slab Vault still shows what the board holds for you, tagged "For trade" (Gandalf, 8 Dec). */
  async function fillVault(el) {
    const box = el.querySelector('[data-swap-held]');
    if (!box || !M() || !M().getSwaps) return;
    const d = await M().getSwaps();
    if (!box.isConnected || d.error) return;
    const held = d.mine.map((p) => p.slab).filter(Boolean).concat(...d.offers.map((o) => o.slabs));   // slabs only: raw cards are not in the vault
    if (!held.length) return;
    box.innerHTML = '<h2>For trade <small>' + held.length + '</small></h2><div class="slab-grid">' + held.map((s) =>
      '<button class="slab-tile" data-held aria-label="' + esc(U().cardName(s.cardId) + ', grade ' + s.grade + ', for trade') + '">' +
      S().slab(U().asSlab(s), { width: 'var(--tile-w)' }) + '<span class="pin sale">For trade</span></button>').join('') + '</div>';
    box.hidden = false;
    const empty = el.querySelector('.slab-hero.empty h2');
    if (empty) empty.textContent = 'All your slabs are for trade';
  }

  Shell.route('market-swap', { render, needsPlayer: true });
  global.MosjesSwapUI = { sent: () => { last = true; }, show: (id) => { asked = id; Shell.go('market-swap'); }, waiting, putUp, fillVault, slab, grade, no, named, rawFor };
})(window, window.Shell, window.MosjesSave);
