/* Bench v2: the double or nothing pop-up (Dubbel of Niks, Gandalf, 25 Dec 2026). The same simple shape as the reroll pop-up:
   the attack's name, the damage it does now, the card text, and Take it / Roll for the next one. A Knock Out is named on the button. */
(function (UI, E) {
  'use strict';

  UI.doubleSheet = function () {
    const s = UI.st.g, f = s.flow, v = s.current, att = s.players[v].active, def = s.players[E.other(v)].active;
    const atk = E.def(att).attacks[f.index];
    const at = (n) => E.calcAttack(s, att, def, f.index, { doubled: n, minus: f.minus, protector: f.protector });
    const now = at(f.doubled), next = at(f.doubled + 1);
    /* The Protector answered: the damage comes back at you, so that is the number to weigh. */
    const n = (c) => c.back || c.total, ko = (c) => (c.ko ? ' · KO' : '');
    const h = '<h2 class="rr-title">' + UI.esc(atk.name) + '</h2>' +
      '<p class="dn-now">' + n(now) + '<small>damage' + (now.back ? ' to you' : '') + '</small></p>' +
      '<p class="rr-src">' + UI.esc(atk.text) + '</p>' +
      '<div class="row rr-btns dn"><button class="btn" data-do="stop">Take ' + n(now) + ko(now) + '</button>' +
      '<button class="btn primary" data-do="roll">Roll for ' + n(next) + ko(next) + '</button></div>';
    let busy = false;
    const answer = (roll) => () => { if (busy) return; busy = true; UI.closeSheet(); UI.dispatch({ type: 'double', roll }); };
    UI.openSheet(h, { stop: answer(false), roll: answer(true) }, { dismiss: false, kind: 'queue', cls: 'rr-sheet' });
  };
})(window.UI, window.MosjesEngine);
