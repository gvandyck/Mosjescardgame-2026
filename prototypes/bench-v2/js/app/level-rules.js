/* Bench v2 player level (coin sinks phase 1): the curve and what follows from your XP. Pure; numbers in sinks-config.js. */
(function (G) {
  'use strict';
  const C = () => G.MosjesSinks.level;
  const ROADS = ['duelist', 'trader', 'collector'];   // what a save keeps XP for (road.trader stays, so this can be undone)
  /* Gandalf, 18 Dec: nobody trades, so Trader no longer counts toward a play style. Add 'trader' back here to undo. */
  const STYLE = ['duelist', 'collector'];
  /* XP from this level to the next, to the nearest 10 (22 Dec: was 100, which is too coarse for the new curve). */
  const need = (level) => Math.round(C().curve.base * Math.pow(level, C().curve.power) / 10) * 10;
  /* The total XP you need to stand at this level (level 1 = 0). */
  const toReach = (level) => { let s = 0; for (let l = 1; l < level; l++) s += need(l); return s; };
  /* Total XP → { level, into, need }: into = XP already in this level. */
  function progress(total) {
    let level = 1, into = total || 0;
    while (into >= need(level)) { into -= need(level); level += 1; }
    return { level, into, need: need(level) };
  }
  /* The XP per play-style road → whole percentages that add up to 100 (all 0 with no road XP yet).
     trader is always 0: the shared profile keeps its { duelist, trader, collector } shape for the Firestore rule. */
  function split(road) {
    const sum = STYLE.reduce((a, r) => a + ((road || {})[r] || 0), 0), out = { duelist: 0, trader: 0, collector: 0 };
    if (!sum) return out;
    const exact = STYLE.map((r) => ({ r, v: ((road[r] || 0) * 100) / sum }));
    exact.forEach((x) => { out[x.r] = Math.floor(x.v); });
    let left = 100 - STYLE.reduce((a, r) => a + out[r], 0);
    exact.sort((a, b) => (b.v % 1) - (a.v % 1)).forEach((x) => { if (left > 0) { out[x.r] += 1; left -= 1; } });
    return out;
  }
  /* Your title: the set of your play style, the highest step at or below your level; null with no road XP yet.
     It uses the whole percentages of split(), the only numbers friends share, so they see the same title as you. */
  function title(road, level) {
    const s = split(road), best = STYLE.slice().sort((a, b) => s[b] - s[a])[0];
    if (!s[best]) return null;
    const steps = C().titles[s[best] > C().bothMax ? best : 'both'].filter(([from]) => from <= level);
    return steps.length ? steps[steps.length - 1][1] : null;
  }
  /* Every title: [{ no, set, level, name }]. no (1, 2, …) is how a chosen title travels to friends. */
  const titleList = () => Object.keys(C().titles).flatMap((set) => C().titles[set].map(([level, name]) => ({ set, level, name }))).map((t, i) => Object.assign({ no: i + 1 }, t));
  /* The title with this name or number, when this level has reached it; else null. */
  const reached = (key, level) => titleList().find((t) => (t.name === key || t.no === key) && t.level <= level) || null;
  const badge = (level) => Math.floor(level / C().badgeEvery);   // 0 = the first look, 1 from level 10, …

  G.MosjesLevelRules = { ROADS, STYLE, need, toReach, progress, split, title, titleList, reached, badge };
})(typeof window !== 'undefined' ? window : globalThis);
