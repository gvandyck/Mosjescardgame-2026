/* Bench v2: the design's rent look (board 11, and under the display case on board 4), one card for any rented thing:
   running, due tomorrow with too few coins, renew off, and gone ("Rent again"). The rules are js/app/rent.js and
   flex-shop.js; styles css/rent-card.css. Used by the display case; fits the sleeve, playmats and foil frames too.
   MosjesRentCard.html(me, itemId, { name, thumb (html), after (extra "gone" text) }) → '' when there is nothing to say.
   MosjesRentCard.click(ev, redraw) → true when the tap was this card's. */
(function (g, Shell, Save) {
  'use strict';
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dayText = (ms) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const plural = (n) => n + (n === 1 ? ' day' : ' days');
  const goneOf = (p, id) => ((p && p.flex && p.flex.gone) || []).filter((x) => x.id === id).pop() || null;
  const ctx = (p) => ({ level: g.MosjesLevel ? g.MosjesLevel.of(p) : 0, now: Date.now() });

  function card(id, tag, warn, o, small, body) {
    return '<section class="glass rentcard" data-rent-card="' + Shell.esc(id) + '"><span class="rc-tag' + (warn ? ' warn' : '') + '">' + tag + '</span>' +
      '<div class="rc-top">' + (o.thumb || '') + '<div><b>' + Shell.esc(o.name) + '</b><small>' + small + '</small></div></div>' + body + '</section>';
  }

  function running(me, id, st, o, now) {
    const tomorrow = new Date(st.due).toDateString() === new Date(now).toDateString() ? 'today' : 'tomorrow';
    const toggle = '<button class="rc-toggle" role="switch" aria-checked="' + st.auto + '" data-rent="auto" data-id="' + Shell.esc(id) + '">' +
      'Renew by itself every week<span class="rc-knob" aria-hidden="true"></span></button>';
    const left = st.auto ? plural(st.days) + ' left' : 'Ends in ' + plural(st.days);
    const line = st.warn ? '<p class="rc-warn">You have ' + num(me.coins) + '. The next week costs ' + num(st.price) + '.</p>'
      : '<p>' + (st.auto ? 'Next payment: ' + num(st.price) + ' on ' + dayText(st.due) + '.' : 'Ends on ' + dayText(st.due) + '.') + '</p>';
    return card(id, st.warn ? 'Rent due ' + tomorrow : 'Rented', st.warn, o, left, toggle + line);
  }

  function gone(me, id, x, o, now) {
    const ago = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(x.at).setHours(0, 0, 0, 0)) / 864e5);
    const price = g.MosjesFlexShop.rentPrice(id);
    const why = x.why === 'coins' ? 'You did not have enough coins on the due day, so it is gone.'
      : x.why === 'off' ? 'Renew was off, so it ended.' : 'It left the shop.';
    const short = price && me.coins < price ? price - me.coins : 0;
    const again = price && x.why !== 'removed'
      ? '<button class="btn primary big" data-rent="again" data-id="' + Shell.esc(id) + '"' + (short ? ' disabled' : '') + '>Rent again · ' + num(price) + '</button>' +
        (short ? '<p>You need ' + num(short) + ' more coins.</p>' : '') : '';
    return card(id, 'Gone', true, o, ago <= 0 ? 'Ended today' : ago === 1 ? 'Ended yesterday' : 'Ended ' + ago + ' days ago',
      '<button class="rc-x" data-rent="ok" data-id="' + Shell.esc(id) + '" aria-label="Close this message">×</button>' +
      '<p>' + why + (o.after ? ' ' + Shell.esc(o.after) : '') + '</p>' + again);
  }

  function html(me, id, o) {
    const now = Date.now();
    const st = g.MosjesRent.status(me, now, g.MosjesFlexShop.rentPrice).find((x) => x.id === id);
    if (st) return running(me, id, st, o, now);
    const x = goneOf(me, id);
    return x ? gone(me, id, x, o, now) : '';
  }

  /* Only this item's messages: the others belong to their own screens. */
  function forget(p, id) {
    if (!p.flex || !p.flex.gone) return;
    p.flex.gone = p.flex.gone.filter((x) => x.id !== id);
    if (!p.flex.gone.length) delete p.flex.gone;
  }

  async function again(id, redraw) {
    const price = g.MosjesFlexShop.rentPrice(id);
    const yes = await g.MosjesConfirm.open({ title: 'Rent again?', html: '<p>' + num(price) + ' coins for 7 days.</p>', ok: 'Pay ' + num(price) });
    if (!yes) return;
    let out = null;
    Save.changeMe((p) => { out = g.MosjesFlexShop.get(p, id, ctx(p)); if (out.ok) forget(p, id); });
    if (out && out.error && g.UI) g.UI.toast(out.error);
    redraw();
  }

  function click(ev, redraw) {
    const b = ev.target.closest('[data-rent]');
    if (!b) return false;
    const id = b.dataset.id, what = b.dataset.rent;
    if (what === 'again') { again(id, redraw); return true; }
    Save.changeMe((p) => {
      if (what === 'auto') g.MosjesRent.setAuto(p, id, b.getAttribute('aria-checked') !== 'true');
      else forget(p, id);
    });
    redraw();
    return true;
  }

  g.MosjesRentCard = { html, click, forget };
})(window, window.Shell, window.MosjesSave);
