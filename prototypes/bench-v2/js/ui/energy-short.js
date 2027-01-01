/* Bench v2: what an attack still needs, in a few words for inside its button (Gandalf, 24 Dec: "requires 1 more energy").
   UI.energyShort(energy, cost)  "Needs 1 more Energy" / "Needs 1 Physical Energy" (enough cards, wrong type) / '' = it can pay
   UI.whyOff(reason, energy, cost)  the <small> for a button that is off; '' = the button works */
(function (UI, E) {
  'use strict';
  const TYPE = { P: 'Physical', D: 'Digital', C: 'Creative' };

  UI.energyShort = function (energy, cost) {
    cost = E.attackCost(energy, cost);
    const have = E.energySyms(energy), count = (list, sym) => list.filter((x) => x === sym).length;
    const missing = Object.keys(TYPE).map((sym) => [TYPE[sym], Math.max(0, count(cost, sym) - count(have, sym))]).filter(([, n]) => n);
    const typed = missing.reduce((n, [, k]) => n + k, 0), paid = cost.length - count(cost, '*') - typed;
    const total = typed + Math.max(0, count(cost, '*') - (have.length - paid));
    if (!total) return '';
    if (have.length >= cost.length && missing.length === 1) return 'Needs ' + typed + ' ' + missing[0][0] + ' Energy';
    return 'Needs ' + total + ' more Energy';
  };

  UI.whyOff = function (reason, energy, cost) {
    const text = reason === 'Not enough Energy attached' ? UI.energyShort(energy, cost) : reason;
    return text ? '<small>' + UI.esc(text) + '</small>' : '';
  };
})(window.UI, window.MosjesEngine);
