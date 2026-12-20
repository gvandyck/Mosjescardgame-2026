/* Bench v2 Market board, the Today card (Gandalf, 20 Dec 2026, direction B): the highlights of the day in one glass panel.
   Left the Prime slab (js/app/market-prime.js: the dearest slab for sale that is not yours; none for sale: no spot), right
   the three Daily Deals (hand-picked slabs at market price, first come, first served: js/market/offers.js). Under them two
   slim rows: the trending friend (Show = All cards filtered to that friend) and the riser of the day (Look = its page).
   No Buy buttons here: a tap opens the Look dialog (MosjesMarketLook) with Buy. Replaces the trend and hot banners.
   html(t) with t = { prime, deals, ends, now, cards, trending }; look(kind, t, buy). Styles: css/market-board.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const S = () => global.MosjesSlabs;
  const me = () => (global.MosjesSave.me() || {}).id;
  const changeOf = (t, id) => ((t.cards.find((c) => c.cardId === id) || {}).change || 0);
  const soldText = (d) => 'Sold to ' + (d.soldTo === me() ? 'you' : d.soldName || 'a player');

  function prime(pr, now) {
    if (!pr) return '';
    const s = pr.slab, name = U().cardName(s.cardId), eye = U().eye(s, now);
    return '<button class="mk-t-prime" data-today="prime" aria-label="' + esc('Prime slab: ' + name + ', grade ' + s.grade + ', ' + pr.price + ' coins') + '">' +
      '<span class="mk-t-slab">' + S().slab(U().asSlab(s, 'Prime slab'), { width: 'var(--prime-w)' }) + '</span>' +
      '<span class="mk-t-info"><i class="mk-kicker">PRIME SLAB</i>' + global.MosjesTopTier.tag(s.cardId) + '<b class="mk-t-name">' + esc(name) + '</b>' +
      '<small>The only one today · ' + esc(U().gradeText(s.grade, s.finish || 'normal')) + '</small>' + (eye ? '<i class="mk-pill">' + eye + '</i>' : '') +
      '<span class="mk-t-big">' + U().coins(pr.price) + '</span></span></button>';
  }
  function deal(d, t) {
    const name = U().cardName(d.cardId), out = d.soldTo ? soldText(d) : d.ends <= t.now ? 'Ended' : '';
    return '<button class="mk-t-deal' + (d.isNew && !d.soldTo ? ' is-new' : '') + '" data-today="deal:' + esc(d.id) + '" aria-label="' + esc('Daily Deal: ' + name + ', grade ' + d.grade + ', ' + (out || d.price + ' coins')) + '">' +
      '<span class="mk-t-slab">' + S().slab(U().asSlab(d, 'Daily Deal'), { width: 'var(--deal-w)' }) + '</span>' +
      '<b class="mk-t-dname">' + esc(name) + '</b>' + (out ? '<span class="mk-t-sold">' + esc(out) + '</span>' : '<span class="mk-t-dp">' + U().coins(d.price) + U().change(changeOf(t, d.cardId)) + '</span>') + '</button>';
  }
  function flags(t) {
    const tr = t.trending, on = tr && t.now >= tr.starts && t.now < tr.ends;
    const riser = t.cards.slice().sort((a, b) => b.change - a.change)[0];
    const row = (ic, cls, title, sub, btn) => '<div class="mk-flag"><i class="mk-flag-ic ' + cls + '" aria-hidden="true">' + ic + '</i><span><b>' + title + '</b><small>' + sub + '</small></span>' + btn + '</div>';
    return (on ? row('×1.5', 'hot', esc(tr.friend) + ' is trending', 'Every ' + esc(tr.friend) + ' card sells for ×1.5 · ' + U().left(tr.ends - t.now) + ' left',
      '<button class="btn small" data-trendshow="' + esc(tr.friend) + '">Show</button>') : '') +
      (riser && riser.change > 0.0005 ? row('▲', 'up', 'Riser of the day: ' + esc(U().cardName(riser.cardId)), U().change(riser.change) + ' today',
        '<button class="btn small" data-card="' + esc(riser.cardId) + '" aria-label="' + esc('Look at ' + U().cardName(riser.cardId)) + '">Look</button>') : '');
  }
  function html(t) {
    const f = flags(t);
    return '<section class="mk-today" aria-labelledby="mk-today-h"><div class="mk-today-hd"><h2 id="mk-today-h">Today</h2><small>the highlights of the day</small>' +
      '<i class="mk-pill mk-today-clock">New deals in ' + U().left(t.ends - t.now) + '</i></div>' +
      '<div class="mk-today-body' + (t.prime ? '' : ' no-prime') + '">' + prime(t.prime, t.now) +
      '<div class="mk-t-deals"><p class="mk-t-dhd"><i class="mk-kicker">DAILY DEALS</i><small>hand-picked slabs at market price · first come, first served</small></p>' +
      '<div class="mk-t-row" aria-label="Daily Deals">' + t.deals.map((d) => deal(d, t)).join('') + '</div></div></div>' +
      (f ? '<div class="mk-today-foot">' + f + '</div>' : '') + '</section>';
  }
  /* The Look dialog for a tap on the Today card. what = 'prime' | 'deal:<id>'. buy = { prime(pr), deal(d) }. */
  function look(what, t, buy) {
    if (what === 'prime') {
      const pr = t.prime;
      return pr && global.MosjesMarketLook.open(pr.slab, { title: 'Prime slab', who: pr.who, price: pr.price, note: 'The only one today.',
        action: { label: 'Buy for ' + U().num(pr.price), run: () => buy.prime(pr) } });
    }
    const d = t.deals.find((x) => 'deal:' + x.id === what);
    if (!d) return null;
    const open = !d.soldTo && d.ends > t.now;
    return global.MosjesMarketLook.open(d, { title: 'Daily Deal', price: d.price, note: d.soldTo ? soldText(d) + '.' : open ? 'Market price · first come, first served.' : 'Ended.',
      action: open ? { label: 'Buy for ' + U().num(d.price), run: () => buy.deal(d) } : null });
  }

  global.MosjesMarketToday = { html, look };
})(window, window.Shell);
