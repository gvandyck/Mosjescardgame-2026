/* Bench v2: the coin ledger and event log (coin sinks phase 0, 8 Dec 2026).
   EVERY coin change goes through MosjesLedger.change, with a reason (tests/proto-bench-v2/ledger.test.ts guards it).
   What happens without coins (a pack opened, a game played) is told with MosjesLedger.event, so the player level can
   listen to one stream. Saved: p.ledger = { days: { 'YYYY-MM-DD': { in, out, by: { reason: coins +/- } } } }.
   p is any player object: a Save.changeMe copy or the one inside a market transaction. No DOM, no save of its own. */
(function (G) {
  'use strict';
  const C = () => G.MosjesSinks.ledger;
  const listeners = [];
  /* The local calendar day ('2026-12-08'), like the other daily things. */
  const day = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const known = (r) => typeof r === 'string' && (C().reasons.indexOf(r) >= 0 || /^sink:[a-z0-9-]+$/.test(r));

  /* Something happened to p. kind: what; extra: its details. Returns the event the listeners saw. */
  function event(p, kind, extra) {
    const ev = Object.assign({ coins: 0, at: L.now() }, extra, { kind });
    /* A listener that breaks must never undo the coins or stop a Market move. */
    listeners.forEach((fn) => { try { fn(p, ev); } catch (e) { if (G.console) G.console.error('[ledger]', kind, e); } });
    return ev;
  }

  function record(p, delta, reason) {
    const days = Object.assign({}, p.ledger && p.ledger.days), d = day(L.now());
    const t = Object.assign({ in: 0, out: 0 }, days[d]);
    t.by = Object.assign({}, t.by);
    if (delta > 0) t.in += delta; else t.out -= delta;
    t.by[reason] = (t.by[reason] || 0) + delta;
    days[d] = t;
    Object.keys(days).sort().slice(0, -C().days).forEach((k) => { delete days[k]; });
    p.ledger = { days };
  }

  /* Add (delta > 0) or take (delta < 0) coins. false and nothing changes when there are not enough. */
  function change(p, delta, reason, extra) {
    if (!known(reason)) throw new Error('Coin change without a known reason: ' + reason);
    if (!Number.isFinite(delta)) throw new Error('Coin change without an amount: ' + reason);
    const have = p.coins || 0;
    if (delta < 0 && have + delta < 0) return false;
    if (!delta) return true;
    p.coins = have + delta;
    if (C().uncounted.indexOf(reason) < 0) record(p, delta, reason);
    event(p, reason, Object.assign({}, extra, { coins: delta }));
    return true;
  }

  /* Totals can be another player's own writing (the Coins dev panel reads everyone's): only real numbers count. */
  const num = (x) => (Number.isFinite(x) ? x : 0);

  /* The last n days up to today: { in, out, by, days: [{ day, in, out, by }] }, newest day first. */
  function sum(ledger, n) {
    const out = { in: 0, out: 0, by: {}, days: [] }, from = day(L.now() - (n - 1) * 864e5), all = (ledger && ledger.days) || {};
    Object.keys(all).sort().reverse().filter((k) => k >= from && /^\d{4}-\d\d-\d\d$/.test(k)).forEach((k) => {
      const t = all[k] || {}, by = {};
      Object.keys(t.by || {}).forEach((r) => { by[r] = num(t.by[r]); out.by[r] = (out.by[r] || 0) + by[r]; });
      out.in += num(t.in); out.out += num(t.out);
      out.days.push({ day: k, in: num(t.in), out: num(t.out), by });
    });
    return out;
  }

  const L = G.MosjesLedger = { change, event, sum, day, on: (fn) => { listeners.push(fn); }, now: () => Date.now() };
})(typeof window !== 'undefined' ? window : globalThis);
