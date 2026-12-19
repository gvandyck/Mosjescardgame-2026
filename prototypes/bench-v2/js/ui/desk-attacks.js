/* Bench v2 desktop battle: the Attacks panel next to your Active, for the selected Mosje (BATTLE-FACE-OFF.md).
   Only legal actions can be clicked; a greyed one says why in its second line. */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  /* The selected Mosje: the one you clicked (still yours), else your Active. */
  UI.deskSel = function (s) {
    const pl = s.players[UI.st.viewer], uid = UI.st.sel;
    return (uid && E.mosjesOf(pl).find((m) => m.uid === uid)) || pl.active;
  };

  const dmgOf = (c) => (c ? (c.total === null ? c.range[0] + (c.either ? '/' : '–') + c.range[1] : c.total) : '');
  function why(x, m) {
    if (x.reason !== 'Not enough Energy attached') return x.reason;
    const short = x.atk.cost.length - m.energy.length;
    return short > 0 ? short + ' Energy short' : 'Wrong Energy attached';
  }
  /* Bench Mosjes can't attack: their attacks are shown greyed, with the damage they would do. */
  function benchInfo(s, m, foe) {
    return E.def(m).attacks.map((atk, index) => {
      let calc = null;
      try { calc = foe ? E.calcAttack(s, m, foe, index) : null; } catch (e) { calc = null; }
      return { index, atk, ok: false, reason: 'On de Bank', calc };
    });
  }

  /* "50 + Gandoe 20": the damage maths without the attack's own name and the total. */
  const maths = (c) => (c ? c.parts.map(([l, n], i) => (i === 0 ? (n === null ? '20×' : c.either ? n + '/' + (n + c.range[1] - c.range[0]) : String(n)) : (n < 0 ? '− ' + l + ' ' + (-n) : '+ ' + l + ' ' + n))).join(' ') : '');
  /* Button hierarchy (Gandalf, 19 Dec): only the strongest attack you can use is the main (white) button. */
  const score = (x) => (x.calc ? (x.calc.total === null ? x.calc.range[1] / 2 : x.calc.total) : 0);
  UI.bestAttack = (list) => list.filter((x) => x.ok).sort((a, b) => score(b) - score(a))[0] || null;
  function attackBtn(x, m, best) {
    const c = x.calc, math = c && c.parts.length > 1 ? maths(c) : '';
    const line = [math, x.ok ? '' : why(x, m)].filter(Boolean).join(' · ');
    const ko = c && (c.ko ? '<em>KO</em>' : c.canKo ? '<em>KO?</em>' : '');
    return '<button class="btn dat' + (x === best ? ' primary' : '') + '" data-do="attack" data-i="' + x.index + '"' + (x.ok ? '' : ' disabled') + '>' +
      '<span class="pips">' + UI.pips(x.atk.cost) + '</span><span class="dat-t"><b>' + esc(x.atk.name) + '</b>' + (line ? '<small>' + esc(line) + '</small>' : '') + '</span>' +
      '<span class="dat-d">' + dmgOf(c) + (ko || '') + '</span></button>';
  }

  UI.deskAttacks = function (s) {
    const v = UI.st.viewer, pl = s.players[v], foe = s.players[E.other(v)].active;
    if (UI.watching() || s.phase === 'setup') return '';
    const m = UI.deskSel(s);
    if (!m) return '';
    const isActive = m === pl.active;
    const list = isActive ? E.attackInfo(s, v) : benchInfo(s, m, foe);
    let h = '<header><b>' + esc(E.nm(m)) + ' attacks</b>' + (foe ? '<small>vs ' + esc(E.nm(foe)) + ' · ' + E.hpLeft(foe) + ' HP left</small>' : '') + '</header>';
    const best = UI.bestAttack(list);
    h += list.map((x) => attackBtn(x, m, best)).join('');
    if (isActive) {
      const ri = E.retreatInfo(s, v), rc = ri.ok ? ri.cost : E.retreatCost(m);
      const cost = ri.arcade ? 'free (Arcade)' : ri.circuit ? 'free (Circuit Zandvoort)' : rc + ' Energy';
      h += '<button class="btn ghost dact2" data-do="retreat"' + (ri.ok ? '' : ' disabled') + '><span class="dat-t"><b>Retreat · ' + esc(cost) + '</b>' +
        (ri.ok ? '' : '<small>' + esc(ri.reason) + '</small>') + '</span></button>';
    }
    E.abilities(s, v).forEach((ab) => {
      const label = ab.short || (ab.id === 'youri-speedrunner' ? 'draw 1' : 'heal 10');
      h += '<button class="btn ghost dact2" data-do="ability" data-uid="' + ab.uid + '"' + (ab.key ? ' data-key="' + ab.key + '"' : '') + (ab.ok ? '' : ' disabled') + '>' +
        '<span class="dat-t"><b>' + esc(E.nm(ab)) + ': ' + esc(label) + '</b>' + (ab.ok ? '' : '<small>' + esc(ab.reason) + '</small>') + '</span></button>';
    });
    return '<section class="dattacks glass" aria-label="Attacks">' + h + '</section>';
  };
})(window.UI, window.MosjesEngine);
