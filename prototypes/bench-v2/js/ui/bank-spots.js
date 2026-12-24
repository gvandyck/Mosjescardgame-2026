/* Bench v2 battle: which of the three spots on de Bank each Mosje lies on (Gandalf, 24 Dec 2026: a Mosje dragged to de Bank
   lands on the spot you drop it on, left, middle or right, not always the left one).
   The rules know de Bank only as a list, so this is the table's own memory and changes nothing in the game:
   - a Mosje keeps its spot for as long as it lies on de Bank; nothing slides over when a neighbour leaves;
   - a new one takes the spot it was dropped on (the `spot` of its 'bench' action, which the rules ignore), else the spot of
     the Mosje it changed places with (a retreat, a switch), else the first free spot from the left (taps, the bot);
   - the action carries the spot, so a friend match and a game rebuilt from its moves show the same table.
   Kept per game in UI.st.spots = { uid: { p, i } }; UI.startGame and UI.bankRebuild start a new one. */
(function (UI) {
  'use strict';

  /* Bring the memory up to date with board s. `last` is the action that led to s, if any. */
  function step(map, s, last) {
    s.players.forEach((pl, p) => {
      const row = [null, null, null], fresh = [];
      let swap = -1;
      Object.keys(map).forEach((uid) => {
        if (map[uid].p !== p || pl.bench.some((m) => m.uid === uid)) return;
        if (pl.active && pl.active.uid === uid) swap = map[uid].i;   // it moved up: whoever comes back takes its spot
        delete map[uid];
      });
      pl.bench.forEach((m) => { const e = map[m.uid]; if (e && e.p === p && !row[e.i]) row[e.i] = m; else fresh.push(m); });
      fresh.forEach((m) => {
        const asked = last && last.type === 'bench' && last.uid === m.uid && [0, 1, 2].indexOf(last.spot) >= 0 ? last.spot : -1;
        const i = asked >= 0 && !row[asked] ? asked : swap >= 0 && !row[swap] ? swap : row.indexOf(null);
        if (i < 0) return;
        if (i === swap) swap = -1;
        row[i] = m; map[m.uid] = { p, i };
      });
    });
    return map;
  }

  /* De Bank of player p as it lies on the table: three spots, each a Mosje or null. */
  UI.bankSpots = function (s, p) {
    const st = UI.st, acts = st.actions || [], map = step(st.spots || (st.spots = {}), s, acts[acts.length - 1]);
    const row = [null, null, null];
    s.players[p].bench.forEach((m) => { const e = map[m.uid]; if (e) row[e.i] = m; });
    return row;
  };

  /* A game put back from its moves (the Replay line of a debug report, a friend match opened again): walk the moves
     once more so every Mosje is back on its spot. E: the engine, start: the board before the first move. Never throws. */
  UI.bankRebuild = function (E, start, actions) {
    const map = {};
    try {
      let g = start;
      step(map, g, null);
      (actions || []).forEach((a) => { g = E.apply(g, a); step(map, g, a); });
    } catch (e) { /* a move that can't be played again: the Mosjes after it take the first free spot */ }
    UI.st.spots = map;
  };
})(window.UI = window.UI || {});
