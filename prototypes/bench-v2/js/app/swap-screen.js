/* Bench v2: Swap, the Market tab where players trade slabs for slabs (Gandalf, 8 Dec 2026). #market-swap, from the top:
   offers on your slabs (Swap / No thanks), what happened while you were away, what others put up (Offer slabs), and
   what you have up or offered (Take back). Also the "For trade" tiles in the Slab Vault and "Put up for trade".
   Picking slabs: js/app/swap-pick.js. The moves: MarketService.swap*() (js/market/swap-local.js / swap-fire.js). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const M = () => global.MarketService;
  const X = () => global.MosjesMarketScreens;
  const S = () => global.MosjesSlabs;
  const NEWS = 5;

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
  const look = (s, where, label, w) => (raw(s) ? slab(s, w) : '<button class="mk-look-btn" data-look="' + esc(where) + '" aria-label="' + esc('Look closer: ' + (label || U().cardName(s.cardId))) + '">' + slab(s, w) + '</button>');
  /* The name and grade under a slab. Their own classes: a slab's label has its own <b>, <span> and <small>. */
  const words = (s) => '<b class="sw-n">' + esc(U().cardName(s.cardId)) + '</b><small class="sw-g">' + esc(grade(s) + no(s)) + '</small>';
  const V = () => global.MosjesSwapWorth;
  /* The worth meter (js/app/swap-worth.js): give and get are [things, coins]. */
  const worth = (give, get) => V().line(V().sum(give[0], give[1]), V().sum(get[0], get[1]));
  const head = (title, small) => '<div class="mk-hd"><h2>' + title + '</h2>' + (small ? '<small>' + small + '</small>' : '') + '</div>';

  /* ---------- offers on your slabs ---------- */
  /* A counter (21 Dec): what is asked, as tiles, and the coins both ways. who: 'owner' (you asked) or 'from' (you are asked). */
  function askBox(o, slabs, who) {
    const a = K().askOf(o), them = who === 'owner' ? o.fromName : o.ownerName;
    const all = slabs.concat(a.cards ? (o.cards || []) : []);
    const coin = (n, by) => (n ? '<p class="sw-want">' + esc(by) + ' ' + U().num(n) + ' coins</p>' : '');
    return '<div class="sw-row">' + all.map((s) => '<figure>' + slab(s, 'var(--sw-thumb)') + '<figcaption>' + words(s) + '</figcaption></figure>').join('') + '</div>' +
      coin(a.coins, who === 'owner' ? them + ' adds' : 'You add') + coin(a.topUp, who === 'owner' ? 'You add' : them + ' adds');
  }
  /* Both sides (21 Dec): the owner's extra slabs on top of the post, as the owner (own save) or the offerer (the vault shown) sees them. */
  const yourMore = (ids) => ids.map((id) => ((Save.me() && Save.me().slabs) || []).find((s) => s.id === id)).filter(Boolean);
  const theirMore = (o, ids) => ids.map((id) => K().ownerVault(o, o.target).find((s) => s.id === id)).filter(Boolean);
  /* One side of a swap as full cards (Gandalf, 21 Dec: "I want to see ALL cards offered"); where: look-closer key per card. */
  const side = (label, list, coins, where) => '<p class="sw-want">' + esc(label) + '</p><div class="sw-row">' +
    list.map((s, i) => '<figure>' + (where && i === 0 ? look(s, where, null, 'var(--sw-thumb)') : slab(s, 'var(--sw-thumb)')) + '<figcaption>' + words(s) + '</figcaption></figure>').join('') + '</div>' + tag(coins);
  function offerCard(post, o) {
    const a = K().askOf(o), top = K().topUpOf(o), more = yourMore(a ? a.more : K().moreOf(o));
    const theirs = '<div class="sw-row">' + W().things(o).map((s, i) => '<figure>' + look(s, 'in:' + o.id + ':' + i) + '<figcaption>' + words(s) + '</figcaption></figure>').join('') + '</div>' + tag(coinsOf(o)) +
      (top ? '<p class="sw-want">and you add ' + esc(U().num(top)) + ' coins</p>' : '');
    const forYours = side('You give', [W().thing(post)].concat(more), coinsOf(post), 'mine:' + post.id);
    if (a) {
      return '<article class="glass sw-offer"><h3>Your counter to ' + esc(o.fromName) + '</h3>' + askBox(o, K().askSlabs(o, a), 'owner') + forYours +
        worth([[W().thing(post)].concat(more), coinsOf(post) + a.topUp], [K().askSlabs(o, a).concat(a.cards ? (o.cards || []) : []), a.coins]) +
        '<p class="sw-want">Waiting for ' + esc(o.fromName) + '.</p><div class="sw-btns sw-one"><button class="btn big" data-no="' + esc(o.id) + '">No thanks</button></div></article>';
    }
    return '<article class="glass sw-offer' + (o.isNew ? ' is-new' : '') + '"><h3>' + esc(o.fromName) + ' offers</h3>' + theirs + forYours +
      worth([[W().thing(post)].concat(more), coinsOf(post) + top], [W().things(o), coinsOf(o)]) +
      '<div class="sw-btns sw-three"><button class="btn big" data-no="' + esc(o.id) + '">No thanks</button><button class="btn big" data-counter="' + esc(o.id) + '">Counter</button>' +
      '<button class="btn primary big" data-yes="' + esc(o.id) + '">Swap</button></div></article>';
  }
  function offersBlock(mine) {
    const all = [].concat(...mine.map((p) => p.offers.map((o) => offerCard(p, o))));
    return all.length ? '<section aria-label="Offers for you">' + head('Offers for you', String(all.length)) + '<div class="sw-offers">' + all.join('') + '</div></section>' : '';
  }

  /* ---------- what happened ---------- */
  function line(n) {
    if (n.kind === 'swapped') return '<b>Swapped with ' + esc(n.who) + '</b><span>You got ' + esc(list(n.got) + plus(n.gotCoins)) + '. You gave ' + esc(list(n.gave || []) + plus(n.gaveCoins)) + '.</span>';
    const want = n.want ? U().cardName(n.want.cardId) : 'that one';
    return '<b>' + (n.kind === 'declined' ? esc(n.who) + ' said no' : esc(want) + ' is not up any more') + '</b><span>' +
      (n.kind === 'declined' ? 'Your offer for ' + esc(want) + '. ' : '') + 'Back in your vault: ' + esc(list(n.got) + plus(n.gotCoins)) + '.</span>';
  }
  function newsBlock(news) {
    if (!news.length) return '';
    return '<section aria-label="What happened">' + head('What happened') + '<ul class="sw-news">' +
      news.slice(0, NEWS).map((n) => '<li class="glass' + (n.isNew ? ' is-new' : '') + '">' + line(n) + '</li>').join('') + '</ul></section>';
  }

  /* ---------- what others put up ---------- */
  const upTiles = (posts) => '<div class="sw-grid">' + posts.map((p) => '<article class="glass sw-tile' + (p.isNew ? ' is-new' : '') + '">' + look(W().thing(p), 'up:' + p.id) + words(W().thing(p)) + tag(coinsOf(p)) + '<i>from ' + esc(p.ownerName) + '</i>' +
        (p.offered ? '<button class="btn small" disabled>You made an offer</button>' : '<button class="btn small primary" data-offer="' + esc(p.id) + '">Make an offer</button>') + '</article>').join('') + '</div>';
  /* Up for trade and what you asked for (26 Dec, js/market/asks.js): on top, not again in the list below. */
  const foundBlock = (found) => (found.length ? '<section aria-label="Found for you">' + head('Found for you', String(found.length)) + upTiles(found) + '</section>' : '');
  function upBlock(posts, some) {
    return '<section aria-label="Up for trade">' + head('Up for trade', posts.length ? String(posts.length) : '') +
      (posts.length ? upTiles(posts) : some ? '' : '<p class="glass sw-none">Nothing from others yet.</p>') + '</section>';
  }

  /* ---------- yours ---------- */
  function yoursBlock(mine, offers) {
    if (!mine.length && !offers.length) return '';
    const up = mine.map((p) => '<article class="glass sw-tile">' + look(W().thing(p), 'mine:' + p.id) + words(W().thing(p)) + tag(coinsOf(p)) +
      '<i>' + (p.offers.length ? p.offers.length + (p.offers.length === 1 ? ' offer' : ' offers') : 'No offers yet') + '</i>' +
      '<button class="btn small" data-unpost="' + esc(p.id) + '">Take back</button></article>').join('');
    const out = offers.map((o) => {
      const a = K().askOf(o), wanted = a && !o.agreed ? a.more : K().moreOf(o), more = theirMore(o, wanted), get = [W().thing(o.target) || o.want].concat(more);
      /* A counter sent before 21 Dec's fix may name an old slab of theirs that was not sent along: say so, never drop it. */
      const unseen = wanted.length - more.length;
      const forWhat = side('You get', get, coinsOf(o.target), o.target ? 'up:' + o.target.id : null) +
        (unseen > 0 ? '<p class="sw-want">' + esc('+ ' + unseen + ' more of ' + o.ownerName + '’s slabs, not shown yet. They show up as soon as ' + o.ownerName + ' opens the game; Yes waits until then.') + '</p>' : '');
      if (a && !o.agreed) {
        return '<article class="glass sw-mine' + (o.askNew ? ' is-new' : '') + '"><h3>' + esc(o.ownerName) + ' counters</h3><p class="sw-want">' + esc(o.ownerName) + ' asks for</p>' +
          askBox(o, askMine(o, a), 'from') + forWhat +
          worth([askMine(o, a).concat(a.cards ? (o.cards || []) : []), a.coins], [get, coinsOf(o.target) + a.topUp]) + '<div class="sw-btns sw-three"><button class="btn big" data-ask-no="' + esc(o.id) + '">No</button>' +
          '<button class="btn big" data-recounter="' + esc(o.id) + '">Counter</button><button class="btn primary big" data-ask-yes="' + esc(o.id) + '"' + (unseen > 0 ? ' disabled' : '') + '>Yes</button></div></article>';
      }
      const top = K().topUpOf(o);
      return '<article class="glass sw-mine"><h3>Your offer to ' + esc(o.ownerName) + '</h3>' +
        '<div class="sw-row">' + W().things(o).map((s, i) => '<figure>' + look(s, 'out:' + o.id + ':' + i, null, 'var(--sw-thumb)') + '<figcaption>' + words(s) + '</figcaption></figure>').join('') + '</div>' + tag(coinsOf(o)) +
        (top ? '<p class="sw-want">and ' + esc(o.ownerName) + ' adds ' + esc(U().num(top)) + ' coins</p>' : '') + forWhat +
        worth([W().things(o), coinsOf(o)], [get, coinsOf(o.target) + top]) +
        (o.agreed ? '<p class="sw-want">You said yes. It is done as soon as ' + esc(o.ownerName) + ' opens the game.</p>' : '') +
        '<div class="sw-btns">' + (o.agreed || !o.target ? '' : '<button class="btn small" data-recounter="' + esc(o.id) + '">Change</button>') +
        '<button class="btn small" data-withdraw="' + esc(o.id) + '">Take back</button></div></article>';
    }).join('');
    return '<section aria-label="Yours">' + head('Yours') + (up ? '<div class="sw-grid">' + up + '</div>' : '') + (out ? '<div class="sw-outs">' + out + '</div>' : '') + '</section>';
  }

  /* The slabs asked of you: in your offer or in your vault. */
  const askMine = (o, a) => a.slabs.map((id) => (o.slabs || []).concat(W().postSlabs(o), Save.me().slabs || [], o.vault || []).find((s) => s && s.id === id)).filter(Boolean);

  function slabAt(d, where) {
    const [kind, id, i] = where.split(':');
    if (kind === 'up') return { s: W().thing(d.posts.find((p) => p.id === id)), who: 'up for trade' };
    if (kind === 'mine') return { s: W().thing(d.mine.find((p) => p.id === id)), who: 'your slab' };
    if (kind === 'out') return { s: W().things(d.offers.find((o) => o.id === id))[+i], who: 'your offer' };
    const o = [].concat(...d.mine.map((p) => p.offers)).find((x) => x.id === id);
    return { s: o && W().things(o)[+i], who: o && 'offered by ' + o.fromName };
  }

  /* "Trades" (Gandalf, 22 Dec): Swap and Trade offers on one page. Offers you received come first (Swap offers on your slabs,
     then the Trade offers from the Market), then what others put up and what you have up. */
  async function render(el, quiet) {
    const T = () => global.MosjesTradeOffers;
    const page = (inner, dot) => '<div class="shell-page market-page swap-page">' + X().bar('Trades', 'home') + X().tabs('market-swap', 0, dot) + inner + '</div>';
    if (!quiet) el.innerHTML = page('<p class="mk-loading">Loading…</p>', 0);
    const [d, tr] = await Promise.all([M().getSwaps(), M().getTradeOffers()]);
    if (Shell.current() !== 'market-swap') return;
    X().live('market-swap', () => render(el, true));
    const p = Save.me(), now = M().now(), tradeNew = tr.offers.filter((o) => o.isNew).length;
    el.innerHTML = page(X().msg() + (d.error ? '<p class="mk-msg">' + esc(d.error) + '</p>' : '') +
      '<div class="ask-list">' + global.MosjesAskUI.bars() + global.MosjesAskUI.own(d.myAsks) + '</div>' +
      '<div class="sw-top"><button class="btn big' + (d.mine.length || d.fresh ? '' : ' primary') + '" data-up>Put up for trade</button>' +
      global.MosjesAskUI.button(d.myAsks) + '</div>' + foundBlock(d.found) +
      offersBlock(d.mine) + T().block(tr, p, now) + newsBlock(d.news) + upBlock(d.posts.filter((x) => d.found.indexOf(x) < 0), d.found.length) + yoursBlock(d.mine, d.offers), d.fresh + tradeNew);
    const fresh = d.news.filter((n) => n.isNew).map((n) => n.id)
      .concat(...d.mine.map((p) => p.offers.filter((o) => o.isNew).map((o) => global.MosjesSwap.seenKey(o))))
      .concat(d.offers.filter((o) => o.askNew).map((o) => K().askKey(o)), d.found.filter((x) => x.isNew).map((x) => global.MosjesAsks.seenKey(x)));
    if (fresh.length) M().markSeen(fresh);
    T().seen(tr);
    /* Seen here, so the menu drops them too: nothing new is left to count on this page. */
    d.news.concat(d.found).forEach((n) => { n.isNew = false; });
    d.mine.forEach((p) => p.offers.forEach((o) => { o.isNew = false; }));
    d.offers.forEach((o) => { o.askNew = false; });
    tr.offers.forEach((o) => { o.isNew = false; });
    T().badge(d, tr, null);
    el.onclick = async (ev) => {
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
      X().say(r.error || done);
    } finally { busy = false; }
    if (Shell.current() === 'market-swap') render(el, true);
  }
  async function click(el, d, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || busy) return;
    const x = b.dataset;
    if (global.MosjesAskUI.click(ev)) return;
    if (b.hasAttribute('data-ask-new')) { if (await global.MosjesAskUI.open()) render(el, true); return; }
    if (b.hasAttribute('data-ask-drop')) return run(el, () => global.MosjesAsks.drop(x.askDrop), 'Your ask is down.');
    if (b.hasAttribute('data-up')) return global.MosjesSwapPick.up();
    if (x.offer) return global.MosjesSwapPick.offer(d.posts.find((p) => p.id === x.offer));
    if (x.look) {
      const at = slabAt(d, x.look);
      return at.s && global.MosjesMarketLook.open(at.s, { title: 'Swap', who: at.who });
    }
    if (x.unpost) {
      const p = d.mine.find((y) => y.id === x.unpost), inMine = d.offers.filter((o) => W().postIds(o).indexOf(p.id) >= 0);
      if ((p.offers.length || inMine.length) && !(await global.MosjesConfirm.open({ title: 'Take it back?', ok: 'Take back', cancel: 'Leave it up',
        html: (p.offers.length ? '<p>The ' + (p.offers.length === 1 ? 'offer' : 'offers') + ' on it will be sent back.</p>' : '') +
          (inMine.length ? '<p>It is in your offer to ' + esc(inMine.map((o) => o.ownerName).join(', ')) + ': that offer comes back too.</p>' : '') }))) return;
      return run(el, () => M().swapUnpost(p.id), 'It is back in your vault.');
    }
    if (x.withdraw) {
      const o = d.offers.find((y) => y.id === x.withdraw), raws = !!(o && o.cards && o.cards.length);
      return run(el, () => M().swapWithdraw(x.withdraw), raws ? 'Your offer is back with you.' : 'Your offer is back in your vault.');
    }
    if (x.counter) {
      const post = d.mine.find((p) => p.offers.some((o) => o.id === x.counter));
      return global.MosjesSwapCounterUI.owner(post, post.offers.find((o) => o.id === x.counter));
    }
    if (x.recounter) return global.MosjesSwapCounterUI.from(d.offers.find((o) => o.id === x.recounter), d.mine);
    if (x.askNo || x.askYes) return answer(el, d.offers.find((o) => o.id === (x.askNo || x.askYes)), !!x.askYes);
    const id = x.yes || x.no;
    if (!id) return;
    const post = d.mine.find((p) => p.offers.some((o) => o.id === id)), o = post.offers.find((y) => y.id === id);
    if (x.no) {
      const sure = await global.MosjesConfirm.open({ title: 'Say no to ' + o.fromName + '?', ok: 'Say no', cancel: 'Not yet', html: '<p>The offer goes back.</p>' });
      return sure && run(el, () => M().swapDecline(id), 'You said no.');
    }
    const others = post.offers.length - 1;
    const yes = await global.MosjesConfirm.open({ title: 'Swap with ' + o.fromName + '?', ok: 'Swap', cancel: 'Not yet',
      html: '<p>You give ' + esc(list([W().thing(post)].concat(yourMore(K().moreOf(o)))) + plus(coinsOf(post) + K().topUpOf(o))) + '.</p><p>You get ' + esc(list(W().things(o)) + plus(coinsOf(o))) + '.</p>' + (others ? '<p>The other ' + (others === 1 ? 'offer goes' : 'offers go') + ' back.</p>' : '') });
    if (yes) run(el, () => M().swapAccept(id, o.at), 'Swapped! ' + (o.cards && o.cards.length ? 'It is all in your collection and vault.' : o.slabs.length === 1 ? 'The slab is in your vault.' : 'The slabs are in your vault.'));
  }

  /* Your answer to a counter: Yes (the offer becomes what was asked) or No (it stays as it was, for them to decide). */
  async function answer(el, o, yes) {
    if (!o || !o.target) return;
    const a = K().askOf(o);
    if (!yes) {
      const sure = await global.MosjesConfirm.open({ title: 'Say no to the counter?', ok: 'Say no', cancel: 'Not yet', html: '<p>Your offer stays as it was.</p>' });
      return sure && run(el, () => M().swapReoffer(o.id, (o.slabs || []).concat(W().postSlabs(o)).map((s) => s.id), coinsOf(o), K().topUpOf(o), true, false), 'You said no. Your offer stays.');
    }
    const give = askMine(o, a).concat(a.cards ? (o.cards || []) : []);
    const sure = await global.MosjesConfirm.open({ title: 'Swap with ' + o.ownerName + '?', ok: 'Swap', cancel: 'Not yet',
      html: '<p>You give ' + esc(list(give) + plus(a.coins)) + '.</p><p>You get ' + esc(list([W().thing(o.target)].concat(theirMore(o, a.more))) + plus(coinsOf(o.target) + a.topUp)) + '.</p>' });
    if (!sure) return;
    if (busy) return;
    busy = true;
    let r;
    try { r = await M().swapReoffer(o.id, a.slabs, a.coins, a.topUp, a.cards, true); } finally { busy = false; }
    X().say(r.error || (r.swapped ? 'Swapped! It is in your vault.' : 'You said yes. It is done as soon as ' + o.ownerName + ' opens the game.'));
    if (Shell.current() === 'market-swap') render(el, true);
  }

  /* A raw card pick ('raw|<cardId>|<uid>') as the thing it is, while it is still in your collection. */
  function rawFor(id) {
    const [, cardId, uid] = id.split('|'), copy = global.MosjesCopies.list(Save.me(), cardId).find((c) => c.uid === uid);
    return copy ? { cardId, copy, pick: id } : null;
  }
  /* "Put up for trade" (the slab page and the picker). Resolves true when it is up. */
  /* One slab (an id) or several (a list of ids). Each slab is its own post, put up in its own safe move, one after the other:
     if one is refused the ones before it stay up and the rest stay in your vault. */
  async function putUp(slabIds) {
    const all = [].concat(slabIds), mine = Save.me().slabs || [];
    const list = all.map((id) => (String(id).indexOf(W().RAW) === 0 ? rawFor(id) : mine.find((y) => y.id === id))).filter(Boolean);
    if (!list.length) return false;
    const one = list.length === 1;
    const have = Save.me().coins || 0;
    const add = await global.MosjesSwapCoins.ask({ title: one ? 'Put it up for trade?' : 'Put ' + list.length + ' up for trade?', ok: 'Put ' + (one ? 'it' : 'them') + ' up',
      label: one ? 'Add coins' : 'Add coins to each', have,
      html: '<p>' + esc(list.map(named).join(', ')) + '. Others can offer slabs or raw cards for ' + (one ? 'it' : 'each one') + '. You can take ' + (one ? 'it' : 'them') + ' back any time.</p>' });
    if (add === null) return false;
    let up = 0, error = add * list.length > have ? 'You do not have that many coins.' : '';
    for (const s of error ? [] : list) {
      const r = await M().swapPost(s.pick || s.id, add);
      if (r.error) { error = r.error; break; }
      up++;
    }
    X().say(!error ? (one ? 'It is up for trade.' : list.length + (list.some((s) => s.pick) ? '' : ' slabs') + ' are up for trade.')
      : (up ? up + ' of ' + list.length + ' are up. ' : '') + error);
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
  global.MosjesSwapUI = { putUp, fillVault, slab, words, grade, no, named, rawFor };
})(window, window.Shell, window.MosjesSave);
