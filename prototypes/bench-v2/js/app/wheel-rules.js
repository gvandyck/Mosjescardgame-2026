/* Bench v2 Daily spin: the rules as pure functions (Gandalf, 4 Dec 2026; boosted 14 Dec 2026: "its rewards suck... boost it").
   One free spin a day; a new day starts at midnight on your own clock (like Auto battle's 10 paid fights).
   Prizes (14 Dec, "increase money rewards and pack rewards"): about 530 coins of value a spin or more, and a 2% jackpot:
   one shared pot that grows with every pack anyone buys (js/app/pot.js). 7 days in a row: 3 free Duure packs on top.
   The wheel is honest: every slice is exactly as wide as its chance, and the roll IS the spot where the wheel stops.
   Save: p.daily.wheel = { day: 'YYYY-MM-DD', prize: prize id, streak: days in a row, card?: cardId, coins?: the pot },
   p.daily.extraSpins = spins from a present (gifts.js), used after the day's own spin; they leave the streak alone.
   Loaded in the browser and in the unit tests (vm), so: no DOM, no save, no clock of its own. */
(function (G) {
  'use strict';
  /* weight = chance in % (they add up to 100). tier 1-4 = how big the party is. */
  const PRIZES = [
    { id: 'c150', kind: 'coins', coins: 150, label: '150', weight: 26, tier: 1 },
    { id: 'c250', kind: 'coins', coins: 250, label: '250', weight: 30, tier: 1 },
    { id: 'c500', kind: 'coins', coins: 500, label: '500', weight: 17, tier: 2 },
    { id: 'pack3', kind: 'pack', pack: 'obby-crew', count: 3, label: '3 Packs', weight: 12, tier: 2 },
    { id: 'pack5', kind: 'pack', pack: 'obby-crew', count: 5, label: '5 Packs', weight: 6, tier: 3 },
    { id: 'duure2', kind: 'pack', pack: 'duure', count: 2, label: '2 Duure', weight: 3, tier: 3 },
    { id: 'confetti', kind: 'card', finish: 'confetti', label: 'Confetti', weight: 4, tier: 3 },
    { id: 'pot', kind: 'pot', label: 'POT', weight: 2, tier: 4 }
  ];
  /* The wheel, clockwise from the top: [prize id, size in %]. A common prize has more than one slice. */
  const SEGMENTS = [['c250', 10], ['c150', 13], ['pack3', 6], ['c500', 8.5], ['duure2', 3], ['c250', 10], ['confetti', 4],
    ['c150', 13], ['pack5', 6], ['c250', 10], ['pot', 2], ['c500', 8.5], ['pack3', 6]];
  const STREAK = 7;                                          // every 7th day in a row
  const BONUS = { pack: 'duure', count: 3 };                 // ... gives this on top
  const POT_START = 5000, POT_SHARE = 0.1;                   // the pot starts here; a bought pack adds this part of its price
  const WORTH = { 'obby-crew': 300, duure: 500 };            // what a pack counts as in the average
  const two = (n) => String(n).padStart(2, '0');

  const W = {
    PRIZES, SEGMENTS, STREAK, BONUS, POT_START, POT_SHARE,
    /* What a pack bought for cost coins adds to the pot. */
    potShare: (cost) => Math.floor(cost * POT_SHARE),
    prize: (id) => PRIZES.find((p) => p.id === id) || null,
    /* The slices with where they start and end, in % of the wheel. */
    segments() {
      let at = 0;
      return SEGMENTS.map(([id, size]) => { const s = { id, from: at, to: at + size, size }; at += size; return s; });
    },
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
    /* One roll (rng() in [0,1)) → where the wheel stops (at, in %) and the prize of that slice. */
    roll(rng) {
      const at = Math.min(99.999999, Math.max(0, rng() * 100));
      const all = W.segments(), seg = all.find((s) => at < s.to) || all[all.length - 1];
      return { at, seg, prize: W.prize(seg.id) };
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
    /* Milliseconds until the next local midnight. */
    msToMidnight(now) { const m = new Date(now); m.setHours(24, 0, 0, 0); return m - now; },
    /* 5h 12m 03s → '5:12:03'. */
    clock(ms) {
      const s = Math.max(0, Math.ceil(ms / 1000));
      return Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
    },
    /* The wheel's end turn in degrees so the spot `at` stops under the pointer at the top (a few whole turns first).
       A spot right on a line is nudged a little into its own slice, so you can see where it landed. */
    angle(at, turns) {
      const seg = W.segments().find((s) => at < s.to) || W.segments()[0];
      const edge = Math.min(0.25, seg.size * 0.12);
      return turns * 360 - Math.min(seg.to - edge, Math.max(seg.from + edge, at)) * 3.6;
    },
    /* The middle of a prize's first slice, for drawing the wheel after the spin. */
    middle(id) { const s = W.segments().find((x) => x.id === id); return s ? (s.from + s.to) / 2 : 0; },
    /* Average value of a spin in coins: packs at shop price, the pot at its start, the card not counted (test and notes). */
    meanValue: () => PRIZES.reduce((a, p) => a + (p.coins || (p.kind === 'pot' ? POT_START : p.pack ? p.count * WORTH[p.pack] : 0)) * p.weight / 100, 0)
  };
  G.MosjesWheelRules = W;
})(typeof window !== 'undefined' ? window : globalThis);
