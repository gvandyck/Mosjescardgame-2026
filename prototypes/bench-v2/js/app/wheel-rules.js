/* Bench v2 Daily spin: the rules as pure functions (Gandalf, 4 Dec 2026: "add a small daily spin the wheel fortune").
   One free spin a day; a new day starts at midnight on your own clock (like Auto battle's 10 paid fights).
   Prizes (his pick): mostly 10–50 coins, sometimes a booster pack, rarely 200 coins or a Holo card.
   Save: p.daily.wheel = { day: 'YYYY-MM-DD', prize: prize id, card?: cardId for a Holo }.
   Loaded in the browser and in the unit tests (vm), so: no DOM, no save, no clock of its own. */
(function (G) {
  'use strict';
  /* The slices in wheel order (clockwise from the top). weight = chance in % (they add up to 100). */
  const PRIZES = [
    { id: 'c10', kind: 'coins', coins: 10, label: '10', weight: 25 },
    { id: 'c50', kind: 'coins', coins: 50, label: '50', weight: 12 },
    { id: 'c20', kind: 'coins', coins: 20, label: '20', weight: 25 },
    { id: 'holo', kind: 'holo', label: 'Holo', weight: 4 },
    { id: 'c30', kind: 'coins', coins: 30, label: '30', weight: 20 },
    { id: 'pack', kind: 'pack', pack: 'obby-crew', label: 'Pack', weight: 10 },
    { id: 'c200', kind: 'coins', coins: 200, label: '200', weight: 4 }
  ];
  const W = {
    PRIZES,
    prize: (id) => PRIZES.find((p) => p.id === id) || null,
    /* The local calendar day ('2026-12-04'). */
    day(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    /* Can you spin today? wheel = p.daily.wheel or undefined. */
    ready: (wheel, today) => !(wheel && wheel.day === today),
    /* One roll (rng() in [0,1)) → a prize, by weight. */
    pick(rng) {
      let x = rng() * 100;
      for (const p of PRIZES) { x -= p.weight; if (x < 0) return p; }
      return PRIZES[PRIZES.length - 1];
    },
    /* The Holo card: any card of the deck, drawn like a pack draws (Gandalf's rule of 7 Dec: stronger = rarer).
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
      const s = Math.max(0, Math.ceil(ms / 1000)), two = (n) => String(n).padStart(2, '0');
      return Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
    },
    /* The wheel's end turn in degrees so slice i stops under the pointer at the top (a few whole turns first).
       wobble in [0,1) moves it a little inside the slice, so it doesn't always stop dead centre. */
    angle(i, turns, wobble) {
      const s = 360 / PRIZES.length;
      return turns * 360 - (i + 0.5) * s + (wobble - 0.5) * s * 0.6;
    },
    /* Average coins per spin from coin slices only (for the unit test and the balance notes). */
    meanCoins: () => PRIZES.reduce((a, p) => a + (p.coins || 0) * p.weight / 100, 0)
  };
  G.MosjesWheelRules = W;
})(typeof window !== 'undefined' ? window : globalThis);
