/* Bench v2: a dice throw you can follow (Gandalf, 26 Dec 2026: "animation/effect for dice throws, easy to follow").
   Every roll in the log carries what lies on the table (E.rollOf, react.js). The dice are the colour of who throws them, big and
   in the middle: "4+ hits" while they roll, then one by one a hit lights up and a miss goes dark, and the words count along.
   Rolling 1 die again (DJ 80/20, Lucky Cóin): the other dice lie still. A tap skips.
   The board keeps its old tiles until the dice lie still (UI.fxDiceWait), so the HP never tells the result early.
   Look and motion: css/fx-dice.css. UI.diceLine: the same dice, small, in the pop-up's line. */
(function (UI) {
  'use strict';
  /* Which cells of a 3 × 3 grid have a pip. */
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  /* How the cube turns to show a number: rotateX, rotateY (css/fx-dice.css places the faces). */
  const TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  const pips = (v) => PIPS[v].map((c) => '<i style="grid-area:' + Math.ceil(c / 3) + '/' + ((c - 1) % 3 + 1) + '"></i>').join('');
  /* The core sits just inside the faces, so their round corners never show a gap. */
  const CUBE = [1, 2, 3, 4, 5, 6].map((v) => '<span class="face core f' + v + '"></span><span class="face f' + v + '">' + pips(v) + '</span>').join('');

  /* Take these moments out of the queue, to play them after the dice. */
  function later(kinds) {
    const out = UI.fxQueue.filter((m) => kinds.indexOf(m.kind) >= 0);
    UI.fxQueue = UI.fxQueue.filter((m) => out.indexOf(m) < 0);
    return out;
  }
  const throws = (after) => (prev, next) => {
    const start = next.turn !== prev.turn;   // Larry and Grammetje Pieter roll at the start of a turn: after YOUR TURN and the draw
    const rolls = next.log.slice(prev.log.length).filter((l) => l.roll);
    if (start !== after || !rolls.length) return [];
    /* A bar grows or drops after the roll that did it, not before. (A Knock Out keeps its own order.) */
    const rest = later(start && !UI.fxQueue.some((m) => m.kind === 'ko') ? ['heal', 'hit'] : ['heal']);
    keepTiles();
    return rolls.map((l) => ({ kind: 'dice', roll: l.roll })).concat(rest);
  };
  UI.fxDetect(22, throws(false));
  UI.fxDetect(60, throws(true));

  /* The board as it was: measured before the render, put back on the new tiles until the last throw is done. */
  let old = null, held = [];
  function keepTiles() {
    old = {};
    document.querySelectorAll('#app [data-mos]').forEach((el) => { old[el.dataset.mos] = el.innerHTML; });
  }
  UI.fxDiceShow = function () {
    held.forEach((h) => { h.el.innerHTML = h.now; });
    held = []; old = null;
  };
  /* Called by the runner before each moment plays (js/ui/fx-queue.js). */
  UI.fxDiceWait = function (m, ctx) {
    const more = UI.fxQueue.some((x) => x.kind === 'dice');
    if (old && (more || m.kind === 'dice')) {
      document.querySelectorAll('#app [data-mos]').forEach((el) => {
        const was = old[el.dataset.mos];
        if (was !== undefined && was !== el.innerHTML) { held.push({ el, now: el.innerHTML }); el.innerHTML = was; }
      });
      old = null;
    }
    if (m.kind === 'dice' && !more) ctx.end = UI.fxDiceShow;
  };

  UI.diceStyle = 1;
  UI.fxPlayer('dice', (m, fx) => {
    const r = m.roll, T = fx.ms('dice'), n = r.dice.length, S = UI.diceStyle;
    const mine = r.p === UI.st.viewer;
    const thrown = (i) => i >= r.from && i < r.to;
    const turns = r.to - r.from;
    let k = -1;
    const show = [];
    const html = r.dice.map((v, i) => {
      const t = TURN[v];
      if (thrown(i)) k++;
      const at = S === 1 ? k * .08 : S === 2 ? k * .7 : 0, roll = S === 1 ? 1 : S === 2 ? .62 : .75 + k * .4;
      const lit = S === 1 ? 1.15 + k * .3 : at + roll;
      if (thrown(i)) show.push(lit);
      const side = (i - (n - 1) / 2);
      return '<div class="die3 ' + (thrown(i) ? 'go ' : '') + (r.hits[i] ? 'hit' : 'miss') + '" style="--at:' + at.toFixed(2) + ';--roll:' + roll.toFixed(2) + ';--lit:' + (thrown(i) ? lit.toFixed(2) : 0) +
        ';--rx:' + t[0] + 'deg;--ry:' + t[1] + 'deg;--side:' + side + ';--rz:' + [(-5), 4, -3, 6, -4][i % 5] + 'deg">' +
        '<b class="shade"></b><div class="fly"><div class="rest"><div class="cube">' + CUBE + '</div></div></div></div>';
    }).join('');
    const end = Math.max.apply(null, show);
    /* The words: the rule while they roll, then the hits so far. */
    let hits = r.hits.filter((h, i) => h && !thrown(i)).length;
    const word = (c) => (n === 1 ? (c ? 'Hit' : 'Miss') : c + (c === 1 ? ' hit' : ' hits'));
    const steps = [{ at: 0, t: r.need + '+ hits' }];
    show.forEach((at, j) => { if (r.hits[r.from + j]) hits++; steps.push({ at, t: word(hits), on: hits > 0 }); });
    const words = steps.map((s, i) => '<span class="' + (i === 0 ? 'rule' : s.on ? 'on' : '') + '" style="--in:' + s.at.toFixed(2) + ';--out:' + (steps[i + 1] ? steps[i + 1].at.toFixed(2) : 99) + '">' + s.t + '</span>').join('');
    const el = fx.add('fx-dice s' + S + ' ' + (mine ? 'you' : 'them') + (n > 3 ? ' many' : '') + (UI.isDesk && UI.isDesk() ? ' side' : ''), '<div class="dtable">' + html + '</div><div class="dwords">' + words + '</div>');
    const from = fx.rect(fx.app && fx.app.querySelector(mine ? '.dact.you, .zone.you .activeRow' : '.dact.them, .zone.them .activeRow'));
    const to = fx.rect(el.querySelector('.dtable'));
    if (from && from.width) fx.vars(el, { '--fx': Math.round(from.left + from.width / 2 - to.left - to.width / 2) + 'px', '--fy': Math.round(from.top + from.height / 2 - to.top - to.height / 2) + 'px' });
    fx.vars(el, { '--end': (end + .85).toFixed(2) });
    fx.block(true);
    show.forEach((at, j) => { if (r.hits[r.from + j]) fx.after(at * T, () => fx.buzz([20])); });
    fx.after((end + .95) * T, fx.done);
  });

  /* "Drop de Beat dice: 5 · 2 · 3." with small dice for the numbers; the words stay for a screen reader. */
  UI.diceLine = function (text, roll, words) {
    const m = /^(.*: )(\d(?: · \d)*)(\..*)$/.exec(text);
    if (!m) return words(text);
    const dice = roll.dice.map((v, i) => (i >= roll.from && i < roll.to ? '<i class="die2 ' + (roll.hits[i] ? 'hit' : '') + '">' + pips(v) + '</i>' : '')).join('');
    return words(m[1]) + '<i class="die2s" aria-hidden="true">' + dice + '</i><i class="sr">' + m[2] + m[3].slice(0, 1) + '</i>' + words(m[3].slice(1));
  };
})(window.UI);
