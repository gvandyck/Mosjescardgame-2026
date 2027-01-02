/* Bench v2: a dice throw you can follow (Gandalf, 26 Dec 2026: "animation/effect for dice throws, easy to follow").
   Every roll in the log carries what lies on the table (E.rollOf, react.js). Big white dice
   in view; the words are the colour of who throws: "4+ hits" first, then one by one each die drops, a hit lights up or a miss goes dark, and the words count along.
   He picked this ("2. One by one") from three moving versions; the others threw all dice at once and spun them like a slot machine.
   Rolling 1 die again (DJ 80/20, Lucky Cóin): the other dice lie still. A tap skips.
   The board keeps its old tiles until the dice lie still (UI.fxDiceWait), so the HP never tells the result early.
   Look and motion: css/fx-dice.css. UI.diceLine: the same dice, small, in the pop-up's line. */
(function (UI) {
  'use strict';
  /* Which cells of a 3 × 3 grid have a pip. */
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const pips = (v) => PIPS[v].map((c) => '<i style="grid-area:' + Math.ceil(c / 3) + '/' + ((c - 1) % 3 + 1) + '"></i>').join('');
  /* A real die: white, black pips, round corners (Gandalf, 26 Dec). Each number is one picture of the whole tumble,
     5 × 4 frames that end on that number (tools/make-dice.cjs). They load at the first move of a game. */
  const src = (v) => 'img/dice/die-' + v + '.webp';
  let loaded = null;
  const load = () => { if (!loaded) loaded = [1, 2, 3, 4, 5, 6].map((v) => { const i = new Image(); i.src = src(v); return i; }); };

  /* Dice speed: Settings, Battle (Gandalf, 26 Dec). Saved on this device, on top of Animations Normal / Fast / Off. With a speed: saves it. */
  const KEY = 'mosjes.bench.diceSpeed', K = { slow: 1.5, normal: 1, fast: .6 };
  UI.DICE_SPEEDS = [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']];
  let speed = 'normal';
  try { const v = localStorage.getItem(KEY); if (K[v]) speed = v; } catch (e) { /* private mode */ }
  UI.diceSpeed = function (v) {
    if (K[v]) { speed = v; try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }
    return speed;
  };

  /* Take these moments out of the queue, to play them after the dice. */
  function later(kinds) {
    const out = UI.fxQueue.filter((m) => kinds.indexOf(m.kind) >= 0);
    UI.fxQueue = UI.fxQueue.filter((m) => out.indexOf(m) < 0);
    return out;
  }
  const throws = (after) => (prev, next) => {
    load();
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

  UI.fxPlayer('dice', (m, fx) => {
    const r = m.roll, T = fx.ms('dice') * K[speed], n = r.dice.length;
    const roll = n > 3 ? .5 : .62, step = roll + .08;   // one falls, shows hit or miss, then the next; five dice go a little faster
    const mine = r.p === UI.st.viewer;
    const thrown = (i) => i >= r.from && i < r.to;
    let k = -1;
    const show = [];
    const says = n === 1 ? UI.diceSays(r, 0) : null, lit = (i) => (says ? !says.bad : r.hits[i]);   // a low roll of Tuk still heals: no "Miss"
    const html = r.dice.map((v, i) => {
      if (thrown(i)) k++;
      const at = k * step, still = at + roll;
      if (thrown(i)) show.push(still);
      return '<div class="die3 ' + (thrown(i) ? 'go ' : '') + (lit(i) ? 'hit' : 'miss') + '" style="--at:' + at.toFixed(2) + ';--roll:' + roll.toFixed(2) + ';--lit:' + (thrown(i) ? still.toFixed(2) : 0) +
        '" data-n="' + v + '">' +
        '<b class="shade"></b><div class="fly"><b class="pic"><img class="under" src="' + src(v) + '" alt=""><img src="' + src(v) + '" alt=""></b></div></div>';
    }).join('');
    const end = Math.max.apply(null, show);
    /* The words: the rule while they roll, then the hits so far. */
    let hits = r.hits.filter((h, i) => h && !thrown(i)).length;
    const word = (c) => (says ? says.word : n === 1 ? (c ? 'Hit' : 'Miss') : c + (c === 1 ? ' hit' : ' hits'));
    const steps = [{ at: 0, t: says ? says.rule : r.need + '+ hits' }];
    show.forEach((at, j) => { if (r.hits[r.from + j]) hits++; steps.push({ at, t: word(hits) }); });
    const words = steps.map((s, i) => '<span class="' + (i === 0 ? 'rule' : 'n') + '" style="--in:' + s.at.toFixed(2) + ';--out:' + (steps[i + 1] ? steps[i + 1].at.toFixed(2) : 99) + '">' + s.t + '</span>').join('');
    const el = fx.add('fx-dice ' + (mine ? 'you' : 'them') + (n > 3 ? ' many' : '') + (UI.isDesk && UI.isDesk() ? ' side' : ''), '<div class="dtable">' + html + '</div><div class="dwords">' + words + '</div>');
    fx.vars(el, { '--speed': K[speed], '--end': (end + .85).toFixed(2) });
    fx.block(true);
    show.forEach((at, j) => { if (lit(r.from + j)) fx.after(at * T, () => fx.buzz([20])); });
    fx.after((end + .95) * T, fx.done);
  });

  /* "Drop de Beat dice: 5 · 2 · 3." with small dice for the numbers; the words stay for a screen reader. */
  UI.diceLine = function (text, roll, words) {
    const m = /^(.*: )(\d(?: · \d)*)(\..*)$/.exec(text);
    if (!m) return words(text);
    const says = roll.dice.length === 1 ? UI.diceSays(roll, 0) : null;
    const dice = roll.dice.map((v, i) => (i >= roll.from && i < roll.to ? '<i class="die2 ' + ((says ? !says.bad : roll.hits[i]) ? 'hit' : '') + '">' + pips(v) + '</i>' : '')).join('');
    return words(m[1]) + '<i class="die2s" aria-hidden="true">' + dice + '</i><i class="sr">' + m[2] + m[3].slice(0, 1) + '</i>' + words(m[3].slice(1));
  };
})(window.UI);
