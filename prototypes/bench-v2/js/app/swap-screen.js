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

  const slab = (s, w) => S().slab(U().asSlab(s), { width: w || 'var(--sw-tile)' });
  const grade = (s) => U().gradeText(s.grade, s.finish || 'normal') + (s.ruil ? ' · Traded Slab' : '');
  const named = (s) => U().cardName(s.cardId) + ' ' + s.grade;
  const list = (slabs) => slabs.map(named).join(', ');
  const coinsOf = (x) => global.MosjesSwap.coinsOf(x);
  const tag = (n) => global.MosjesSwapCoins.tag(n);
  const plus = (n) => (n > 0 ? ' + ' + U().num(n) + ' coins' : '');
  const look = (s, where, label, w) => '<button class="mk-look-btn" data-look="' + esc(where) + '" aria-label="' + esc('Look closer: ' + (label || U().cardName(s.cardId))) + '">' + slab(s, w) + '</button>';
  /* The name and grade under a slab. Their own classes: a slab's label has its own <b>, <span> and <small>. */
  const words = (s) => '<b class="sw-n">' + esc(U().cardName(s.cardId)) + '</b><small class="sw-g">' + esc(grade(s)) + '</small>';
  const head = (title, small) => '<div class="mk-hd"><h2>' + title + '</h2>' + (small ? '<small>' + small + '</small>' : '') + '</div>';

  /* ---------- offers on your slabs ---------- */
  function offerCard(post, o) {
    return '<article class="glass sw-offer' + (o.isNew ? ' is-new' : '') + '"><h3>' + esc(o.fromName) + ' offers</h3>' +
      '<div class="sw-row">' + o.slabs.map((s, i) => '<figure>' + look(s, 'in:' + o.id + ':' + i) + '<figcaption>' + words(s) + '</figcaption></figure>').join('') + '</div>' + tag(coinsOf(o)) +
      '<div class="sw-for">' + look(post.slab, 'mine:' + post.id, null, 'var(--sw-thumb)') + '<p><span class="sw-k">for your</span>' + words(post.slab) + tag(coinsOf(post)) + '</p></div>' +
      '<div class="sw-btns"><button class="btn big" data-no="' + esc(o.id) + '">No thanks</button><button class="btn primary big" data-yes="' + esc(o.id) + '">Swap</button></div></article>';
  }
  function offersBlock(mine) {
    const all = [].concat(...mine.map((p) => p.offers.map((o) => offerCard(p, o))));
    return all.length ? '<section aria-label="Offers for you">' + head('Offers for you', String(all.length)) + '<div class="sw-offers">' + all.join('') + '</div></section>' : '';
  }

  /* ---------- what happened ---------- */
  function line(n) {
    if (n.kind === 'swapped') return '<b>Swapped with ' + esc(n.who) + '</b><span>You got ' + esc(list(n.got) + plus(n.gotCoins)) + '. You gave ' + esc(list(n.gave || []) + plus(n.gaveCoins)) + '.</span>';
    const want = n.want ? U().cardName(n.want.cardId) : 'that slab';
    return '<b>' + (n.kind === 'declined' ? esc(n.who) + ' said no' : esc(want) + ' is not up any more') + '</b><span>' +
      (n.kind === 'declined' ? 'Your offer for ' + esc(want) + '. ' : '') + 'Back in your vault: ' + esc(list(n.got) + plus(n.gotCoins)) + '.</span>';
  }
  function newsBlock(news) {
    if (!news.length) return '';
    return '<section aria-label="What happened">' + head('What happened') + '<ul class="sw-news">' +
      news.slice(0, NEWS).map((n) => '<li class="glass' + (n.isNew ? ' is-new' : '') + '">' + line(n) + '</li>').join('') + '</ul></section>';
  }

  /* ---------- what others put up ---------- */
  function upBlock(posts) {
    return '<section aria-label="Up for trade">' + head('Up for trade', posts.length ? String(posts.length) : '') +
      (posts.length ? '<div class="sw-grid">' + posts.map((p) => '<article class="glass sw-tile">' + look(p.slab, 'up:' + p.id) + words(p.slab) + tag(coinsOf(p)) + '<i>from ' + esc(p.ownerName) + '</i>' +
        (p.offered ? '<button class="btn small" disabled>You made an offer</button>' : '<button class="btn small primary" data-offer="' + esc(p.id) + '">Offer slabs</button>') + '</article>').join('') + '</div>'
        : '<p class="glass sw-none">No slabs from others yet.</p>') + '</section>';
  }

  /* ---------- yours ---------- */
  function yoursBlock(mine, offers) {
    if (!mine.length && !offers.length) return '';
    const up = mine.map((p) => '<article class="glass sw-tile">' + look(p.slab, 'mine:' + p.id) + words(p.slab) + tag(coinsOf(p)) +
      '<i>' + (p.offers.length ? p.offers.length + (p.offers.length === 1 ? ' offer' : ' offers') : 'No offers yet') + '</i>' +
      '<button class="btn small" data-unpost="' + esc(p.id) + '">Take back</button></article>').join('');
    const out = offers.map((o) => '<article class="glass sw-mine"><h3>Your offer to ' + esc(o.ownerName) + '</h3>' +
      '<div class="sw-row">' + o.slabs.map((s, i) => '<figure>' + look(s, 'out:' + o.id + ':' + i, null, 'var(--sw-thumb)') + '<figcaption>' + words(s) + '</figcaption></figure>').join('') + '</div>' + tag(coinsOf(o)) +
      '<p class="sw-want">for ' + esc(U().cardName(o.want.cardId) + ' · ' + grade(o.want) + plus(coinsOf(o.target))) + '</p>' +
      '<button class="btn small" data-withdraw="' + esc(o.id) + '">Take back</button></article>').join('');
    return '<section aria-label="Yours">' + head('Yours') + (up ? '<div class="sw-grid">' + up + '</div>' : '') + (out ? '<div class="sw-outs">' + out + '</div>' : '') + '</section>';
  }

  function slabAt(d, where) {
    const [kind, id, i] = where.split(':');
    if (kind === 'up') return { s: (d.posts.find((p) => p.id === id) || {}).slab, who: 'up for trade' };
    if (kind === 'mine') return { s: (d.mine.find((p) => p.id === id) || {}).slab, who: 'your slab' };
    if (kind === 'out') return { s: ((d.offers.find((o) => o.id === id) || {}).slabs || [])[+i], who: 'your offer' };
    const o = [].concat(...d.mine.map((p) => p.offers)).find((x) => x.id === id);
    return { s: o && o.slabs[+i], who: o && 'offered by ' + o.fromName };
  }

  async function render(el, quiet) {
    const page = (inner, dot) => '<div class="shell-page market-page swap-page">' + X().bar('Market', 'home') + X().tabs('market-swap', 0, dot) + inner + '</div>';
    if (!quiet) el.innerHTML = page('<p class="mk-loading">Loading…</p>', 0);
    const d = await M().getSwaps();
    if (Shell.current() !== 'market-swap') return;
    X().live('market-swap', () => render(el, true));
    el.innerHTML = page(X().msg() + (d.error ? '<p class="mk-msg">' + esc(d.error) + '</p>' : '') +
      '<button class="btn big' + (d.mine.length || d.fresh ? '' : ' primary') + '" data-up>Put slabs up</button>' +
      offersBlock(d.mine) + newsBlock(d.news) + upBlock(d.posts) + yoursBlock(d.mine, d.offers), 0);
    const fresh = d.news.filter((n) => n.isNew).map((n) => n.id)
      .concat(...d.mine.map((p) => p.offers.filter((o) => o.isNew).map((o) => global.MosjesSwap.seenKey(o))));
    if (fresh.length) M().markSeen(fresh);
    el.onclick = (ev) => click(el, d, ev);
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
    if (b.hasAttribute('data-up')) return global.MosjesSwapPick.up();
    if (x.offer) return global.MosjesSwapPick.offer(d.posts.find((p) => p.id === x.offer));
    if (x.look) {
      const at = slabAt(d, x.look);
      return at.s && global.MosjesMarketLook.open(at.s, { title: 'Swap', who: at.who });
    }
    if (x.unpost) {
      const p = d.mine.find((y) => y.id === x.unpost);
      if (p.offers.length && !(await global.MosjesConfirm.open({ title: 'Take it back?', ok: 'Take back', cancel: 'Leave it up',
        html: '<p>The ' + (p.offers.length === 1 ? 'offer' : 'offers') + ' on it will be sent back.</p>' }))) return;
      return run(el, () => M().swapUnpost(p.id), 'It is back in your vault.');
    }
    if (x.withdraw) return run(el, () => M().swapWithdraw(x.withdraw), 'Your offer is back in your vault.');
    const id = x.yes || x.no;
    if (!id) return;
    const post = d.mine.find((p) => p.offers.some((o) => o.id === id)), o = post.offers.find((y) => y.id === id);
    if (x.no) {
      const sure = await global.MosjesConfirm.open({ title: 'Say no to ' + o.fromName + '?', ok: 'Say no', cancel: 'Not yet', html: '<p>The offer goes back.</p>' });
      return sure && run(el, () => M().swapDecline(id), 'You said no.');
    }
    const others = post.offers.length - 1;
    const yes = await global.MosjesConfirm.open({ title: 'Swap with ' + o.fromName + '?', ok: 'Swap', cancel: 'Not yet',
      html: '<p>You give ' + esc(named(post.slab) + plus(coinsOf(post))) + '.</p><p>You get ' + esc(list(o.slabs) + plus(coinsOf(o))) + '.</p>' + (others ? '<p>The other ' + (others === 1 ? 'offer goes' : 'offers go') + ' back.</p>' : '') });
    if (yes) run(el, () => M().swapAccept(id), 'Swapped! ' + (o.slabs.length === 1 ? 'The slab is' : 'The slabs are') + ' in your vault.');
  }

  /* "Put up for trade" (the slab page and the picker). Resolves true when it is up. */
  /* One slab (an id) or several (a list of ids). Each slab is its own post, put up in its own safe move, one after the other:
     if one is refused the ones before it stay up and the rest stay in your vault. */
  async function putUp(slabIds) {
    const all = [].concat(slabIds), mine = Save.me().slabs || [];
    const list = all.map((id) => mine.find((y) => y.id === id)).filter(Boolean);
    if (!list.length) return false;
    const one = list.length === 1;
    const have = Save.me().coins || 0;
    const add = await global.MosjesSwapCoins.ask({ title: one ? 'Put it up for trade?' : 'Put ' + list.length + ' slabs up for trade?', ok: 'Put ' + (one ? 'it' : 'them') + ' up',
      label: one ? 'Add coins' : 'Add coins to each', have,
      html: '<p>' + esc(list.map(named).join(', ')) + '. Others can offer slabs for ' + (one ? 'it' : 'each one') + '. You can take ' + (one ? 'it' : 'them') + ' back any time.</p>' });
    if (add === null) return false;
    let up = 0, error = add * list.length > have ? 'You do not have that many coins.' : '';
    for (const s of error ? [] : list) {
      const r = await M().swapPost(s.id, add);
      if (r.error) { error = r.error; break; }
      up++;
    }
    X().say(!error ? (one ? 'It is up for trade.' : list.length + ' slabs are up for trade.')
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
    const held = d.mine.map((p) => p.slab).concat(...d.offers.map((o) => o.slabs));
    if (!held.length) return;
    box.innerHTML = '<h2>For trade <small>' + held.length + '</small></h2><div class="slab-grid">' + held.map((s) =>
      '<button class="slab-tile" data-held aria-label="' + esc(U().cardName(s.cardId) + ', grade ' + s.grade + ', for trade') + '">' +
      S().slab(U().asSlab(s), { width: 'var(--tile-w)' }) + '<span class="pin sale">For trade</span></button>').join('') + '</div>';
    box.hidden = false;
    const empty = el.querySelector('.slab-hero.empty h2');
    if (empty) empty.textContent = 'All your slabs are for trade';
  }

  Shell.route('market-swap', { render, needsPlayer: true });
  global.MosjesSwapUI = { putUp, fillVault, slab, words, grade, named };
})(window, window.Shell, window.MosjesSave);
