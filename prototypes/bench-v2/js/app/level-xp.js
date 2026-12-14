/* Bench v2 player level: what each event of the ledger is worth (docs/coin-sinks/PLAN.md, phase 1).
   Each entry: (x = p.xp, ev) → [[road, XP, why], …] (why: games only, for the game-over screen); it may note things in x (daily caps, "once each").
   An event name is never also a coin reason, or one move would count twice.
   Not here on purpose: hot-seat and Bot vs Bot games (they send no event), friend-to-friend sales, loose cards sold,
   and plain buys. Coin sinks (reason 'sink:…') count for your level but for no road. */
(function (G) {
  'use strict';
  const X = () => G.MosjesSinks.level.xp;
  const day = (x, ev) => {
    const today = G.MosjesLedger.day(ev.at);
    if (!x.day || x.day.day !== today) x.day = { day: today, bot: 0 };
    return x.day;
  };
  /* Trading XP has one pot a day. Returns what still fits of n (whole: all of n or nothing). */
  const fromPot = (x, ev, n, whole) => {
    const d = day(x, ev), left = X().tradeDayMax - (d.trade || 0);
    const got = whole && n > left ? 0 : Math.max(0, Math.min(n, left));
    d.trade = (d.trade || 0) + got;
    return got;
  };
  const pick = (result, win, loss, draw) => (result === 'win' ? win : result === 'loss' ? loss : draw);

  const GAINS = {
    game(x, ev) {
      if (ev.mode === 'auto') return [['duelist', pick(ev.result, X().autoWin, X().autoLoss, X().autoDraw), 'auto battle']];
      if (ev.mode === 'live') return [['duelist', pick(ev.result, X().liveWin, X().liveLoss, X().liveDraw), 'friend match']];
      if (ev.mode !== 'bot') return [];
      const d = day(x, ev);
      x.streak = ev.result === 'win' ? (x.streak || 0) + 1 : 0;   // counted past the daily cap too
      if (d.bot >= X().botGamesPerDay) return [];
      d.bot += 1;
      const out = [['duelist', pick(ev.result, X().botWin, X().botLoss, X().botDraw), pick(ev.result, 'win', 'game played', 'draw')]];
      if (x.streak && x.streak % X().streakWins === 0) out.push(['duelist', X().streakBonus, x.streak + ' wins in a row']);
      return out;
    },
    'sell-slab'(x, ev) {
      if (!ev.own && !(ev.held >= X().sellHeldMs)) return [];   // bought and sold on: nothing
      return [['trader', fromPot(x, ev, Math.min(X().sellMax, Math.floor(ev.price / X().sellPer)))]];
    },
    'take-deal'(x, ev) {
      const n = fromPot(x, ev, X().deal, true);
      if (n) x.deals = (x.deals || []).concat(ev.ref).slice(-20);   // remembered, so an undo takes the XP back
      return [['trader', n]];
    },
    'undo-buy'(x, ev) {
      const i = ev.how === 'deal' ? (x.deals || []).lastIndexOf(ev.ref) : -1;
      if (i < 0) return [];
      x.deals = x.deals.filter((_, j) => j !== i);
      return [['trader', -X().deal]];
    },
    'take-trade': (x, ev) => [['trader', fromPot(x, ev, X().trade, true)]],
    /* Phase 4: MosjesLedger.event(p, 'ruil-trade', { request }) → once per request. */
    'ruil-trade'(x, ev) {
      if (!ev.request || (x.ruil || []).indexOf(ev.request) >= 0) return [];
      x.ruil = (x.ruil || []).concat(ev.request).slice(-60);
      return [['trader', X().ruil]];
    },
    /* Boosters stop giving XP after the day's limit; the free daily pack (one a day anyway) stays outside it. */
    'open-pack'(x, ev) {
      if (ev.free) return [['collector', X().freePack]];
      const d = day(x, ev), got = Math.max(0, Math.min(X().booster, X().boosterDayMax - (d.booster || 0)));
      d.booster = (d.booster || 0) + got;
      return [['collector', got]];
    },
    grade: (x, ev) => [['collector', X().grade + (ev.grade >= 10 ? X().gradeTen : 0)]],
    'daily-spin'(x, ev) {
      const d = day(x, ev);
      if (d.spin) return [];
      d.spin = true;
      return [['collector', X().spin]];
    },
    'got-cards': () => []   // nothing by itself: level.js looks for first copies after every event
  };

  const sink = (kind) => /^sink:/.test(kind);
  const handles = (kind) => sink(kind) || Object.prototype.hasOwnProperty.call(GAINS, kind);
  function of(x, ev) {
    if (sink(ev.kind)) return ev.coins < 0 ? [[null, Math.floor(-ev.coins / X().sinkPer)]] : [];
    return GAINS[ev.kind](x, ev);
  }

  G.MosjesLevelXp = { handles, of };
})(typeof window !== 'undefined' ? window : globalThis);
