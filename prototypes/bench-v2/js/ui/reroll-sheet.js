/* Bench v2: the "Roll again?" pop-up for DJ 80/20's ability, Draaitafels and Lucky Cóin (Gandalf, 19 Dec 2026:
   "where do i press? what do I do?"). Says what the dice are for, what you get now, and per die what a reroll could change
   (UI.diceHelp). Pick a die (the most useful miss is picked for you; one die is always picked), then "Roll the 2 again"
   or "Keep". The new result then shows in the reroll's event pop-up (popups.js). */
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
    const dice = f.dice.map((d, i) => '<div class="rr-die"><button class="die' + (E.isHit(f, d) ? ' hit' : ' miss') + '" data-do="die" data-i="' + i + '"' +
      (can(i) ? ' aria-pressed="' + (i === pick) + '"' : ' disabled') + ' aria-label="' + d + (E.isHit(f, d) ? ', a hit' : ', a miss') + '">' + d + '</button>' +
      '<span class="rr-tag">' + (E.isHit(f, d) ? 'hit' : 'miss') + '</span>' + (help.perDie[i] && can(i) ? '<small>' + esc(help.perDie[i]) + '</small>' : '') + '</div>').join('');
    const src = help.name ? '<p class="rr-src"><b>' + esc(help.name) + '</b> ' + esc(help.text) + '</p>' : '';
    const rows = help.rows ? '<ul class="rr-rows">' + help.rows.map((r) => '<li class="rr-row' + (r.now ? ' now' : '') + '"><b>' + r.from + (r.to !== r.from ? '–' + r.to : '') + '</b> ' + esc(r.what) + '</li>').join('') + '</ul>' : '';
    const hint = several ? 'Tap a die to pick it' + (f.plus ? ' · Dubbele Dosis: +' + f.plus + ' on every die' : '') : f.combo ? 'Only the last die: on a ' + E.needRaw(f) + '+ the combo goes on' : '';
    const h = '<h2>Roll again?</h2><p class="rr-by">' + esc(q.src ? BY[q.src] || E.rerollName(q) : 'DJ 80/20’s ability · once per turn') + '</p>' + src + rows +
      (help.now ? '<p class="rr-now">' + esc(help.now) + '</p>' : '') + '<div class="dice">' + dice + '</div>' + (hint ? '<p class="rr-how">' + esc(hint) + '</p>' : '') +
      '<div class="row rr-btns"><button class="btn ghost" data-do="keep">Keep</button>' +
      '<button class="btn primary" data-do="roll"></button></div>';
    let busy = false;
    const layer = document.getElementById('layer');
    const show = () => {
      const roll = layer.querySelector('[data-do=roll]');
      layer.querySelectorAll('.die[data-i]').forEach((b) => { if (!b.disabled) b.setAttribute('aria-pressed', String(+b.dataset.i === pick)); });
      roll.disabled = pick === null;
      roll.textContent = pick === null ? 'Pick a die' : 'Roll the ' + f.dice[pick] + ' again';
    };
    UI.openSheet(h, {
      die: (el) => { if (busy) return; pick = +el.dataset.i; show(); },
      keep: () => { if (busy) return; UI.closeSheet(); UI.dispatch({ type: 'reroll', die: null }); },
      /* The new result: the reroll's own event pop-up shows it ("DJ 80/20 rolls the 2 again: 5", with the damage). */
      roll: () => { if (busy || pick === null) return; busy = true; UI.closeSheet(); UI.dispatch({ type: 'reroll', die: pick }); }
    }, { dismiss: false, kind: 'queue' });
    show();
  };
})(window.UI, window.MosjesEngine);
