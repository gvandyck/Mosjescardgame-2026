/* Bench v2: the reroll pop-up for DJ 80/20's ability and Lucky Cóin. Gandalf, 19 Dec 2026, "keep it SIMPLE":
   only the effect's name, what you rolled, the card text (which roll does what) and Roll again / Cancel.
   Several dice: the most useful miss is picked (white fill), tap another to change. The new result shows in the reroll's event pop-up. */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  /* The die to suggest: one that turns the result, else any miss, else none (all hits: keeping is best). */
  function suggest(f, help, can) {
    const idx = f.dice.map((d, i) => i).filter(can);
    if (idx.length === 1) return idx[0];
    const miss = idx.filter((i) => !E.dieHits(f, i));
    return miss.find((i) => /^a hit makes it/.test(help.perDie[i] || '')) ?? miss[0] ?? null;
  }

  UI.rerollSheet = function () {
    const s = UI.st.g, f = s.flow, help = UI.diceHelp(s) || { perDie: [] };
    const last = f.dice.length - 1, can = (i) => !f.combo || i === last;
    const several = f.dice.filter((d, i) => can(i)).length > 1;   // one die: nothing to pick, Roll again rolls it
    let pick = suggest(f, help, can);
    const says = f.dice.length === 1 ? UI.diceSays(E.rollOf(f, 0), 0) : null;
    const dice = f.dice.map((d, i) => '<button class="die' + (E.dieHits(f, i) ? ' hit' : '') + '" data-do="die" data-i="' + i + '"' +
      (can(i) ? '' : ' disabled') + ' aria-label="' + d + (says ? ', ' + says.word : E.dieHits(f, i) ? ', a hit' : ', a miss') + '">' + d + '</button>').join('');
    const h = '<h2 class="rr-title">' + esc(help.name || 'Your roll') + '</h2>' + (several ? '<p class="rr-ask">Pick 1 die to roll again</p>' : '') + '<div class="dice rr-dice">' + dice + '</div>' +
      (help.text ? '<p class="rr-src">' + esc(help.text) + '</p>' : '') +
      '<div class="row rr-btns"><button class="btn" data-do="keep">Cancel</button><button class="btn primary" data-do="roll">Roll again</button></div>';
    let busy = false;
    const layer = document.getElementById('layer');
    const show = () => {
      layer.querySelectorAll('.die[data-i]').forEach((b) => { if (!b.disabled && several) b.setAttribute('aria-pressed', String(+b.dataset.i === pick)); });
      const roll = layer.querySelector('[data-do=roll]');   // 19 Dec: "make more obvious how many die you re-roll/which ones"
      roll.disabled = pick === null;
      roll.textContent = pick === null ? 'Pick a die' : 'Roll the ' + f.dice[pick] + ' again';
    };
    UI.openSheet(h, {
      die: (el) => { if (busy) return; pick = +el.dataset.i; show(); },
      keep: () => { if (busy) return; UI.closeSheet(); UI.dispatch({ type: 'reroll', die: null }); },
      roll: () => { if (busy || pick === null) return; busy = true; UI.closeSheet(); UI.dispatch({ type: 'reroll', die: pick }); }
    }, { dismiss: false, kind: 'queue', cls: 'rr-sheet' });
    show();
  };
})(window.UI, window.MosjesEngine);
