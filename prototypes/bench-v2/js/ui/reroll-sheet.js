/* Bench v2: the "Roll again?" pop-up for DJ 80/20's ability, Draaitafels and Lucky Cóin.
   Gandalf, 19 Dec 2026: "where do i press?" then "whats selected, what to pick... too much": one clear order, top to bottom:
   who lets you (small label) · "Roll again?" · what the roll is for (one quiet line, or the rows of a table card) ·
   what you have now (big) · the dice (hits mint, the die you'll roll in the white "chosen" fill with ↻) · one line about that die ·
   Keep / Roll the 2 again. The new result then shows in the reroll's event pop-up (popups.js). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;
  const BY = { draaitafels: 'Draaitafels · once per turn', 'lucky-coin': 'Lucky Cóin' };

  /* The die to suggest: one that turns the result, else any miss, else none (all hits: keeping is best). */
  function suggest(f, help, can) {
    const idx = f.dice.map((d, i) => i).filter(can);
    if (idx.length === 1) return idx[0];
    const miss = idx.filter((i) => !E.isHit(f, f.dice[i]));
    return miss.find((i) => /^a hit makes it/.test(help.perDie[i] || '')) ?? miss[0] ?? null;
  }

  UI.rerollSheet = function () {
    const s = UI.st.g, f = s.flow, q = s.queue[0], help = UI.diceHelp(s) || { perDie: [] };
    const last = f.dice.length - 1, can = (i) => !f.combo || i === last;
    const several = f.dice.filter((d, i) => can(i)).length > 1;
    let pick = suggest(f, help, can);
    const dice = f.dice.map((d, i) => '<button class="die' + (E.isHit(f, d) ? ' hit' : '') + '" data-do="die" data-i="' + i + '"' +
      (can(i) ? '' : ' disabled') + ' aria-label="' + d + (E.isHit(f, d) ? ', a hit' : ', a miss') + '">' + d + '</button>').join('');
    const rules = help.rows
      ? '<p class="rr-src"><b>' + esc(help.name) + '</b></p><ul class="rr-rows">' + help.rows.map((r) => '<li class="rr-row' + (r.now ? ' now' : '') + '"><b>' + r.from + (r.to !== r.from ? '–' + r.to : '') + '</b> ' + esc(r.what) + '</li>').join('') + '</ul>'
      : help.name ? '<p class="rr-src"><b>' + esc(help.name) + '</b> ' + esc(help.text) + '</p>' : '';
    const result = help.what ? '<div class="rr-result"><span class="rr-result-why">Now' + (help.why ? ' · ' + esc(help.why) : '') + '</span>' +
      '<b class="rr-result-what' + (/^\d+ damage$/.test(help.what) ? ' num' : '') + '">' + esc(help.what) + '</b></div>' : '';
    const h = '<p class="rr-by">' + esc(q.src ? BY[q.src] || E.rerollName(q) : 'DJ 80/20’s ability · once per turn') + '</p><h2 class="rr-title">Roll again?</h2>' +
      rules + result + '<div class="dice rr-dice">' + dice + '</div><p class="rr-pick"></p>' +
      '<div class="row rr-btns"><button class="btn" data-do="keep">Keep</button><button class="btn primary" data-do="roll"></button></div>';
    let busy = false;
    const layer = document.getElementById('layer');
    const show = () => {
      layer.querySelectorAll('.die[data-i]').forEach((b) => { if (!b.disabled) b.setAttribute('aria-pressed', String(+b.dataset.i === pick)); });
      const roll = layer.querySelector('[data-do=roll]'), line = layer.querySelector('.rr-pick');
      roll.disabled = pick === null;
      roll.textContent = pick === null ? 'Pick a die' : 'Roll the ' + f.dice[pick] + ' again';
      const what = pick === null ? 'All hits: keeping them is safest.' : 'Rolling the ' + f.dice[pick] + (help.perDie[pick] ? ': ' + help.perDie[pick] : '') + '.';
      line.textContent = what + (several ? (pick === null ? ' Tap a die to roll it anyway.' : ' Tap another die to change.') : '');
    };
    UI.openSheet(h, {
      die: (el) => { if (busy) return; pick = +el.dataset.i; show(); },
      keep: () => { if (busy) return; UI.closeSheet(); UI.dispatch({ type: 'reroll', die: null }); },
      roll: () => { if (busy || pick === null) return; busy = true; UI.closeSheet(); UI.dispatch({ type: 'reroll', die: pick }); }
    }, { dismiss: false, kind: 'queue', cls: 'rr-sheet' });
    show();
  };
})(window.UI, window.MosjesEngine);
