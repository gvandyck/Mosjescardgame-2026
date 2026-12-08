/* Bench v2 weekly rent (docs/coin-sinks/PLAN.md "Buy or rent"), built once for the Vitrine, sleeves, playmats, pictures.
   Paid up front for 7 days; auto-renew is on. Settling pays every missed due day, oldest first (Gandalf, 8 Dec: "pay every
   missed week"); when the coins run out that item is gone. Nothing is refunded.
   Save: p.flex.rent { itemId: { due (ms), auto } }, p.flex.gone [{ id, at, why: 'coins' | 'off' | 'removed' }].
   Pure: the player copy and the time come in, coins move through MosjesLedger.change (inside a Save.changeMe). */
(function (g) {
  'use strict';
  const C = () => g.MosjesSinks.flex.rent;
  const DAY = 24 * 3600 * 1000;
  const week = () => C().days * DAY;
  const rents = (p) => (p && p.flex && p.flex.rent) || {};
  const pay = (p, price, id) => !!g.MosjesLedger && g.MosjesLedger.change(p, -price, 'sink:rent', { item: id });

  /* The first week of a new rental. */
  function start(p, id, price, now) {
    if (rents(p)[id]) return { error: 'You already rent this.' };
    if (!pay(p, price, id)) return { error: 'You need ' + price + ' coins.' };
    p.flex = p.flex || {};
    p.flex.rent = Object.assign({}, p.flex.rent, { [id]: { due: now + week(), auto: true } });
    return { ok: true, due: now + week() };
  }

  function setAuto(p, id, on) {
    const r = rents(p)[id];
    if (!r) return false;
    r.auto = !!on;
    return true;
  }

  const due = (p, now) => Object.values(rents(p)).some((r) => r.due <= now);

  function drop(p, id, at, why) {
    delete p.flex.rent[id];
    p.flex.gone = (p.flex.gone || []).concat({ id, at, why }).slice(-C().goneKept);
    const wear = p.flex.wear;
    if (wear) Object.keys(wear).forEach((k) => { if (wear[k] === id) delete wear[k]; });
  }

  /* Pay or drop everything that is due, in the order the due days came. priceOf(id) = this week's rent, or null when the
     item left the game (then it goes without a charge). Returns { paid: [{ id, price, at }], lost: [id] }. */
  function settle(p, now, priceOf) {
    const out = { paid: [], lost: [] };
    for (let guard = 0; guard < 10000; guard++) {
      const list = rents(p);
      const id = Object.keys(list).filter((k) => list[k].due <= now).sort((a, b) => list[a].due - list[b].due || (a < b ? -1 : 1))[0];
      if (!id) break;
      const r = list[id], price = priceOf(id);
      if (price && r.auto && pay(p, price, id)) {
        out.paid.push({ id, price, at: r.due });
        r.due += week();
      } else {
        out.lost.push(id);
        drop(p, id, r.due, !price ? 'removed' : r.auto ? 'coins' : 'off');
      }
    }
    return out;
  }

  /* For the screens: every rental, soonest first. days = whole days left ("Rent due in 3 days"); warn = a day or less to
     go and your coins won't cover what is due by then. */
  function status(p, now, priceOf) {
    const list = rents(p), soon = now + C().warnHours * 3600 * 1000;
    let owed = 0;
    return Object.keys(list).sort((a, b) => list[a].due - list[b].due || (a < b ? -1 : 1)).map((id) => {
      const r = list[id], price = priceOf(id) || 0;
      if (r.auto && r.due <= soon) owed += price;
      return { id, due: r.due, days: Math.max(0, Math.ceil((r.due - now) / DAY)), auto: r.auto, price,
        warn: r.auto && r.due <= soon && owed > p.coins };
    });
  }

  /* The "gone" messages have been seen. */
  function seen(p) { if (p.flex) delete p.flex.gone; }

  g.MosjesRent = { start, setAuto, due, settle, status, seen };
})(typeof window !== 'undefined' ? window : globalThis);
