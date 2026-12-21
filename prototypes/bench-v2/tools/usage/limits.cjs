// Our own Firebase usage check (Gandalf, 21 Dec 2026: "checked each 12 hours ... i dont trust firebases alerts, i want our OWN").
// What counts as wrong: getting near the FREE amounts (his pick: "only near the free limit"). Pure: numbers in, verdict out.
'use strict';
/* Firestore's free amounts per day (Standard edition). The day starts at midnight Pacific time. */
const FREE = { reads: 50000, writes: 20000, deletes: 20000 };
/* Warn when the last 12 hours used this share of a free DAY, or today so far used this share. */
const WINDOW_SHARE = 0.6, DAY_SHARE = 0.8;
const NAMES = { reads: 'Reads', writes: 'Writes', deletes: 'Deletes' };
const num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pct = (n, of) => Math.round((100 * (+n || 0)) / of) + '%';

/* last12, today: { reads, writes, deletes }. → { alert, lines: [text], worst: 'reads' | ... | '' } */
function verdict(last12, today) {
  const lines = [], bad = [];
  for (const k of Object.keys(FREE)) {
    const a = +(last12 && last12[k]) || 0, t = +(today && today[k]) || 0;
    const hot = a >= WINDOW_SHARE * FREE[k] || t >= DAY_SHARE * FREE[k];
    if (hot) bad.push(k);
    lines.push((hot ? '⚠ ' : '') + NAMES[k] + ': ' + num(a) + ' in 12 h (' + pct(a, FREE[k]) + ' of a free day), ' +
      num(t) + ' today (' + pct(t, FREE[k]) + ')');
  }
  return { alert: bad.length > 0, lines, worst: bad[0] || '' };
}

/* The short line for a push message or the banner. */
function headline(v) {
  return v.alert ? NAMES[v.worst] + ' are near the free Firebase limit' : 'Firebase use is normal';
}

module.exports = { FREE, WINDOW_SHARE, DAY_SHARE, verdict, headline };
