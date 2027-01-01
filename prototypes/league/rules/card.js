/* League try-out: the season card, what you play for. Your best Mosje (most Knock Outs, then damage) with his season on it.
   L.card(S, season number) → { season, id, place, over, m, ko, dmg, hero, big, hp, plus } or null before the first match.
   big = his best evening { night, vs, ko }. place = yours in the table; the look follows it: 1 = champion, up to the goal = silver. */
(function (G) {
  'use strict';
  const L = G.League;
  L.card = (S, season) => {
    const c = S.clubs[0], best = Object.entries(c.career).sort((a, b) => b[1].ko - a[1].ko || b[1].dmg - a[1].dmg)[0];
    if (!best) return null;
    const [id, k] = best;
    return { season, id, place: L.place(S, 0), over: !!S.crowned || S.night >= L.NIGHTS, m: k.m, ko: k.ko, dmg: k.dmg, hero: k.hero, big: k.big || null, hp: c.boost.hp[id] || 0, plus: c.boost.dmg[id] || 0 };
  };
})(typeof window !== 'undefined' ? window : globalThis);
