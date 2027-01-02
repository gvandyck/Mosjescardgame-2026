/* League try-out: a season of one week (Gandalf, 2 Jan 2027: "lets make the season weekly"): 7 evenings, everybody meets once, for 8 clubs. Pure state (plain JSON), no DOM.
   start(seed, played) → state · pair(S) → tonight · playNight(S, deckId) → all four fights · table(S) · offers(S, fight) · take(S, offer) */
(function (G) {
  'use strict';
  const L = G.League, NIGHTS = 7;
  /* A small random number that is the same every time for the same words. */
  const roll = (words, n) => { let h = 2166136261; for (const c of String(words)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) % n; };
  const ROUNDS = (() => {
    const a = L.CLUBS.map((c, i) => i), out = [];
    for (let r = 0; r < 7; r++) { out.push([0, 1, 2, 3].map((i) => [a[i], a[7 - i]])); a.splice(1, 0, a.pop()); }
    return out;
  })();
  const empty = () => ({ w: 0, d: 0, l: 0, kf: 0, ka: 0, form: [], boost: { hp: {}, dmg: {}, draw: 0 }, career: {} });
  const points = (c) => c.w * 3 + c.d;
  const table = (S) => S.clubs.map((c, i) => Object.assign({ i, name: L.CLUBS[i].name, you: !!L.CLUBS[i].you, pts: points(c) }, c))
    .sort((a, b) => b.pts - a.pts || (b.kf - b.ka) - (a.kf - a.ka) || b.kf - a.kf || a.i - b.i);
  const place = (S, i) => table(S).findIndex((c) => c.i === i) + 1;
  const pair = (S) => { const p = ROUNDS[S.night].find((x) => x.includes(0)); return p[0] === 0 ? p[1] : p[0]; };

  function book(S, i, f, seat, id, vs) {
    const c = S.clubs[i], r = f.winner === null ? 'd' : f.winner === seat ? 'w' : 'l';
    c[r] += 1; c.form.push(r); c.kf += f.ko[seat]; c.ka += f.ko[1 - seat];
    Object.entries(f.stats[seat]).forEach(([m, x]) => {
      const k = c.career[m] || (c.career[m] = { m: 0, ko: 0, dmg: 0, hero: 0 });
      k.m += 1; k.ko += x.ko; k.dmg += x.dmg;
      if (x.ko && (!k.big || x.ko >= k.big.ko)) k.big = { night: S.night + 1, vs, ko: x.ko };
    });
    const h = hero(f, seat);
    if (h) c.career[h].hero += 1;
    c.boost.draw = 0;   // an extra card is for one evening
    return id;
  }
  /* The best Mosje of one side: most Knock Outs, then most damage. */
  const hero = (f, seat) => Object.entries(f.stats[seat]).sort((a, b) => b[1].ko - a[1].ko || b[1].dmg - a[1].dmg).map((x) => x[0])[0] || '';

  const MAX = { hp: 40, dmg: 20 };
  /* Three rewards after a match: one for the best Mosje, one for another one, one for the whole deck. Bigger after a win. */
  function offers(S, i, f, seat, deckId) {
    const won = f.winner === seat, b = S.clubs[i].boost, best = hero(f, seat), ms = L.mosjes(deckId).map((m) => m.id);
    const free = (kind, first) => [first].concat(ms.filter((m) => m !== first)).find((m) => m && (b[kind][m] || 0) < MAX[kind]);
    const other = ms.filter((m) => m !== best)[S.night % Math.max(1, ms.length - 1)] || best;
    const hp = free('hp', best), dmg = free('dmg', other), out = [];
    if (hp) out.push({ kind: 'hp', id: hp, n: won ? 20 : 10 });
    if (dmg) out.push({ kind: 'dmg', id: dmg, n: 10 });
    out.push({ kind: 'draw', n: won ? 2 : 1 });
    return out;
  }
  function take(S, i, o) {
    const b = S.clubs[i].boost;
    if (o.kind === 'draw') b.draw = o.n; else b[o.kind][o.id] = Math.min(MAX[o.kind], (b[o.kind][o.id] || 0) + o.n);
  }

  /* Everybody plays. style = how your deck plays, swaps = the cards you swapped. Your fight comes first, seen from your side (seat 0). The other clubs pick their own reward at once. */
  function playNight(S, mine, style, swaps) {
    const ids = (i) => (i === 0 ? mine : L.CLUBS[i].decks[0]);
    const before = table(S).map((c) => c.i);
    const games = ROUNDS[S.night].map(([a, b]) => (b === 0 ? [b, a] : [a, b])).sort((x, y) => (y[0] === 0) - (x[0] === 0)).map(([a, b]) => {
      const live = { seed: S.seed + ':' + S.night + ':' + a + ':' + ids(a), names: [L.CLUBS[a].name, L.CLUBS[b].name], ids: [ids(a), ids(b)], swaps: (!a && swaps) || [],
        styles: [a, b].map((i) => (!i && style) || L.PLAYS[ids(i)]), boosts: JSON.parse(JSON.stringify([S.clubs[a].boost, S.clubs[b].boost])), faces: [ids(a), ids(b)].map((d) => L.mosjes(d)[0].id) };   // all the live board needs
      return { a, b, da: ids(a), db: ids(b), live, f: L.fight(live.seed, live.names, [L.tuned(live.ids[0], live.swaps), L.deck(live.ids[1])], live.boosts, live.styles) };
    });
    games.forEach((g) => { book(S, g.a, g.f, 0, g.da, g.b); book(S, g.b, g.f, 1, g.db, g.a); });
    const mineGame = games.find((g) => g.a === 0);
    const gifts = offers(S, 0, mineGame.f, 0, mine);
    games.forEach((g) => [[g.a, 0, g.da], [g.b, 1, g.db]].forEach(([i, seat, id]) => {
      if (i) { const o = offers(S, i, g.f, seat, id); take(S, i, o[roll(S.seed + S.night + i, o.length)]); }
    }));
    S.night += 1;
    return { games, gifts, before };
  }
  /* A new season; `played` evenings are already behind you, so the table is alive when you come in. */
  function start(seed, played) {
    const S = { v: 2, seed, night: 0, clubs: L.CLUBS.map(empty) };
    for (let n = 0; n < (played || 0); n++) {
      const d = L.YOURS[roll(seed + 'deck' + n, 3)], r = playNight(S, d);
      take(S, 0, r.gifts[roll(seed + 'gift' + n, r.gifts.length)]);
    }
    return S;
  }
  Object.assign(L, { NIGHTS, DAYS: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], GOAL: 4, start, pair, playNight, table, place, offers, take, hero, roll, points });
})(typeof window !== 'undefined' ? window : globalThis);
