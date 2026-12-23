/* Bench v2 Daily spin: the rules as pure functions (Gandalf, 4 Dec 2026; boosted 14 Dec 2026: "its rewards suck... boost it";
   double wheel 23 Dec 2026: a BONUS slice on the outer wheel opens an inner wheel with bigger prizes).
   One free spin a day; a new day starts at midnight on your own clock (like Auto battle's 10 paid fights).
   The wheels are honest: every slice is exactly as wide as its chance, and the roll IS the spot where the wheel stops.

   ONE PLACE FOR EVERY CHANCE: the two WHEEL lists below, clockwise from the top: [prize id, size in %]. A prize's chance is
   the sum of its slices, so change a chance by changing its slice (the slices of each wheel must add to 100).
   Prize details (what a prize gives) are in OUTER and INNER; `value` is the Market or shop value in coins, for the averages.

   Save: p.daily.wheel = { day, prize, streak, inner?: inner prize id, card?: card id, coins?: the pot, bonus?: true (7th day) }.
     prize 'bonus' means the inner wheel ran; `inner` then says what it gave.
   p.daily.extraSpins = spins from a present (gifts.js), used after the day's own spin; they leave the streak alone.
   Loaded in the browser and in the unit tests (vm), so: no DOM, no save, no clock of its own. */
(function (G) {
  'use strict';
  /* ---- The chances (the only numbers you need to change) ---- */
  const WHEEL = {
    outer: [['c250', 10], ['c150', 9.5], ['pack3', 6], ['c500', 8.5], ['duure2', 3], ['c250', 10], ['confetti', 4], ['bonus', 8],
      ['c150', 9.5], ['pack5', 6], ['c250', 10], ['pot', 1], ['c500', 8.5], ['pack3', 6]],
    inner: [['duure50', 11.5], ['k50', 9], ['fuzzy10', 9.5], ['k100', 6], ['duure50', 11.5], ['wavey10', 10], ['fuzzy10', 9.5],
      ['duure100', 14], ['pot', 10], ['k50', 9]]
  };

  /* ---- What each prize gives. value = coins it is worth (the averages on the Daily spin page; 0 = not counted). ---- */
  const OUTER = {
    c150: { kind: 'coins', coins: 150, label: '150', tier: 1, value: 150 },
    c250: { kind: 'coins', coins: 250, label: '250', tier: 1, value: 250 },
    c500: { kind: 'coins', coins: 500, label: '500', tier: 2, value: 500 },
    pack3: { kind: 'pack', pack: 'obby-crew', count: 3, label: '3 Packs', tier: 2, value: 900 },
    pack5: { kind: 'pack', pack: 'obby-crew', count: 5, label: '5 Packs', tier: 3, value: 1500 },
    duure2: { kind: 'pack', pack: 'duure', count: 2, label: '2 Duure', tier: 3, value: 1000 },
    confetti: { kind: 'card', finish: 'confetti', pool: 'any', label: 'Confetti', tier: 3, value: 0 },
    bonus: { kind: 'bonus', label: 'BONUS', tier: 3, value: 0 },
    pot: { kind: 'pot', label: 'POT', tier: 4, value: 0 }
  };
  const INNER = {
    duure50: { kind: 'pack', pack: 'duure', count: 50, label: '50 Duure', tier: 4, value: 25000 },
    k50: { kind: 'coins', coins: 50000, label: '50k', tier: 4, value: 50000 },
    fuzzy10: { kind: 'card', finish: 'dubbel', pool: 'dubbel', label: 'Fuzzy 10', tier: 4, value: 28500 },
    k100: { kind: 'coins', coins: 100000, label: '100k', tier: 4, value: 100000 },
    duure100: { kind: 'pack', pack: 'duure', count: 100, label: '100 Duure', tier: 4, value: 50000 },
    wavey10: { kind: 'card', finish: 'wavey', pool: 'mosje', label: 'Wavey 10', tier: 4, value: 60000 },
    pot: { kind: 'pot', label: 'POT', tier: 4, value: 0 }
  };

  const STREAK = 7;                                          // every 7th day in a row
  const BONUS = { pack: 'duure', count: 3 };                 // ... gives this on top
  const POT_START = 5000, POT_SHARE = 0.1;                   // the pot starts here; a bought pack adds this part of its price
  const WORTH = { 'obby-crew': 300, duure: 500 };            // a pack's shop price per pack, for the bought-pack value (tests, notes)
  const two = (n) => String(n).padStart(2, '0');

  /* The sum of the slices of one prize: its chance in %. */
  const chance = (wheel, id) => wheel.reduce((n, [x, size]) => (x === id ? n + size : n), 0);
  /* The prize list with its chance (weight) worked out from the slices. */
  const table = (wheel, prizes) => Object.keys(prizes).map((id) => Object.assign({ id, weight: chance(wheel, id) }, prizes[id]));
  const PRIZES = table(WHEEL.outer, OUTER);
  const INNER_PRIZES = table(WHEEL.inner, INNER);
  const byId = (list) => (id) => list.find((p) => p.id === id) || null;
  const outerPrize = byId(PRIZES), innerPrize = byId(INNER_PRIZES);

  /* The slices of a wheel with where they start and end, in % of the wheel. */
  const slices = (wheel = 'outer') => {
    let at = 0;
    return WHEEL[wheel].map(([id, size]) => { const s = { id, from: at, to: at + size, size }; at += size; return s; });
  };
  /* A roll on one wheel: rng() in [0,1) → where it stops (at, in %) and the prize of that slice. */
  const rollOn = (wheel, rng) => {
    const at = Math.min(99.999999, Math.max(0, rng() * 100));
    const all = slices(wheel), seg = all.find((s) => at < s.to) || all[all.length - 1];
    return { at, seg, prize: (wheel === 'inner' ? innerPrize : outerPrize)(seg.id) };
  };
  /* Average value in coins of one spin on a wheel, without the POT (the BONUS counts as the inner wheel's average). */
  const averageOf = (wheel) => WHEEL[wheel].reduce((n, [id, size]) => {
    if (id === 'pot') return n;
    const v = id === 'bonus' ? averageOf('inner') : (wheel === 'inner' ? INNER : OUTER)[id].value;
    return n + v * size / 100;
  }, 0);

  const W = {
    WHEEL, PRIZES, INNER_PRIZES, STREAK, BONUS, POT_START, POT_SHARE, WORTH,
    /* The wheels' slices, for drawing and for the odds on the page. */
    segments: slices,
    chance,
    prize: outerPrize,
    innerPrize,
    /* What a pack bought for cost coins adds to the pot. */
    potShare: (cost) => Math.floor(cost * POT_SHARE),
    /* The local calendar day ('2026-12-04'). */
    day(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); },
    /* The day before '2026-12-04'. */
    before(day) { const [y, m, d] = day.split('-').map(Number); return W.day(new Date(y, m - 1, d - 1, 12)); },
    /* Can you spin today? wheel = p.daily.wheel or undefined. */
    ready: (wheel, today) => !(wheel && wheel.day === today),
    /* The same, but a present of extra spins counts too. daily = p.daily or undefined. */
    canSpin: (daily, today) => W.ready(daily && daily.wheel, today) || ((daily && daily.extraSpins) || 0) > 0,
    /* Days in a row, counting today's spin. A save from before the streak counts as 1 day. */
    nextStreak: (wheel, today) => (wheel && wheel.day === W.before(today) ? (wheel.streak || 1) + 1 : 1),
    /* The streak that is still alive today (0: broken or never spun). */
    streak: (wheel, today) => (wheel && (wheel.day === today || wheel.day === W.before(today)) ? wheel.streak || 1 : 0),
    bonus: (streak) => streak > 0 && streak % STREAK === 0,
    /* How many of the 7 dots are lit. Before the 8th day's spin the row starts empty again. */
    lit(wheel, today) {
      const s = W.streak(wheel, today);
      if (!s) return 0;
      if (W.ready(wheel, today)) return s % STREAK;
      return ((s - 1) % STREAK) + 1;
    },
    /* One roll of the outer wheel (rng() in [0,1)) → { at, seg, prize }. */
    roll: (rng) => rollOn('outer', rng),
    /* One roll of the inner wheel → { at, seg, prize }. */
    rollInner: (rng) => rollOn('inner', rng),
    /* Both wheels, rolled together on the tap: the outer first, then the inner (so a seeded rng gives both at once).
       { at, prize, inner: { at, prize } }; the inner one counts only when the outer one is BONUS. */
    spin(rng) {
      const o = rollOn('outer', rng), i = rollOn('inner', rng);
      return { at: o.at, prize: o.prize, inner: { at: i.at, prize: i.prize } };
    },
    pick: (rng) => W.roll(rng).prize,
    /* The card you win: any card of the deck, drawn like a pack draws (Gandalf's rule of 7 Dec: stronger = rarer).
       weight(id) = the card's pull weight; without it every card is as likely. */
    holoCard(rng, cards, weight) {
      const w = (c) => (weight ? weight(c.id) : 1);
      let x = rng() * cards.reduce((s, c) => s + w(c), 0);
      for (const c of cards) { x -= w(c); if (x < 0) return c.id; }
      return cards[cards.length - 1].id;
    },
    /* A card picked at random (every card equally likely): the inner wheel's Fuzzy 10 and Wavey 10. */
    pickCard: (rng, cards) => (cards.length ? cards[Math.min(cards.length - 1, Math.floor(rng() * cards.length))] : null),
    /* Milliseconds until the next local midnight. */
    msToMidnight(now) { const m = new Date(now); m.setHours(24, 0, 0, 0); return m - now; },
    /* 5h 12m 03s → '5:12:03'. */
    clock(ms) {
      const s = Math.max(0, Math.ceil(ms / 1000));
      return Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
    },
    /* The wheel's end turn in degrees so the spot `at` stops under the pointer at the top (a few whole turns first).
       A spot right on a line is nudged a little into its own slice, so you can see where it landed. */
    angle(at, turns, wheel) {
      const all = slices(wheel || 'outer'), seg = all.find((s) => at < s.to) || all[0];
      const edge = Math.min(0.25, seg.size * 0.12);
      return turns * 360 - Math.min(seg.to - edge, Math.max(seg.from + edge, at)) * 3.6;
    },
    /* The middle of a prize's first slice on a wheel, for drawing the wheel after the spin. */
    middle(id, wheel) { const s = slices(wheel || 'outer').find((x) => x.id === id); return s ? (s.from + s.to) / 2 : 0; },
    /* Average value of one spin in coins, without the POT: outer (BONUS counts its inner average) or inner. */
    average: (wheel) => averageOf(wheel || 'outer'),
    /* Average value of the outer wheel with the POT at its start (the old meaning; kept for the notes). */
    meanValue: () => averageOf('outer') + (chance(WHEEL.outer, 'pot') * POT_START / 100)
  };
  G.MosjesWheelRules = W;
})(typeof window !== 'undefined' ? window : globalThis);
