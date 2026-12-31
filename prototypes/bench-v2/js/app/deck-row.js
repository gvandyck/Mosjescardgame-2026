/* Bench v2: what a row of the "Your deck" list says (Gandalf, 24 Dec 2026: "more informative, make it more clear what type a mosje is").
   MosjesDeckRow: pic(c) = the card's small picture; meta(c) = its facts (Mosje: type and HP; others: cost and which Mosje it is for);
   look(copies) = what your copies look like + their foils; sort(list, kind) = Mosjes by type; tally(kind, list, n) = the type counts in a heading. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const TYPES = ['Physical', 'Digital', 'Creative', 'Special'];
  const FOIL = { holo: 'Holo', woozy: 'Trippy', grinna: 'Grinna', coderegen: 'Elite', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const typeOf = (c) => c.type || 'Special';
  const pip = (t) => global.MosjesCards.pip(t[0]);   // P, D, C or S

  /* No picture yet: an empty tile of the same size, so the names stay in one line. */
  const pic = (c) => '<span class="dr-pic" aria-hidden="true">' + (c.art
    ? '<img src="' + esc(global.MosjesCardIndex.thumbUrl(c)) + '" alt="" loading="lazy" decoding="async" style="object-position:' + esc(c.artPos || '50% 30%') + '">' : '') + '</span>';

  function facts(c) {
    if (c.kind === 'mosje') return ['<span class="dr-type">' + pip(c.type) + esc(c.type) + '</span>', '<span>' + c.hp + ' HP</span>'];
    const out = c.cost ? ['<span>Cost ' + c.cost + '</span>'] : [], who = global.MosjesMarketKinds.friends(c);
    if (c.fans) out.push('<span>Favourite of ' + esc(/^Everyone/.test(c.fans) ? 'everyone' : c.fans) + '</span>');
    else if (c.onlyFriend) out.push('<span>Only for ' + esc(c.onlyId ? c.onlyId.map((id) => global.MosjesEngine.def(id).name).join(' and ') : c.onlyFriend.join(' and ')) + '</span>');
    else if (who.length && who.length <= 2) out.push('<span>For ' + esc(who.join(' and ')) + '</span>');
    return out;
  }
  const meta = (c) => { const f = facts(c); return f.length ? '<span class="dr-meta">' + f.join('') + '</span>' : ''; };

  /* One range, from the worst to the best copy, and the foils by name (two or more: how many). */
  function look(cps) {
    const S = global.MosjesSlabs, r = S ? cps.filter((x) => x.scores).map((x) => S.guessRange(x.scores)) : [];
    const foils = cps.filter((x) => FOIL[x.finish]);
    return '<span class="dr-cond">' + (r.length ? '<small>Looks like</small><b>' + Math.min(...r.map((x) => x[0])) + '–' + Math.max(...r.map((x) => x[1])) + '</b>' : '') +
      (foils.length ? '<small class="dr-foil">✦ ' + (foils.length === 1 ? FOIL[foils[0].finish] : foils.length + ' foils') + '</small>' : '') + '</span>';
  }

  const sort = (list, kind) => (kind === 'mosje' ? list.slice().sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type)) : list);

  function tally(kind, list, n) {
    if (kind !== 'mosje' && kind !== 'energy') return '';
    return '<span class="dr-tally">' + TYPES.map((t) => [t, list.filter((c) => typeOf(c) === t).reduce((a, c) => a + n[c.id], 0)]).filter((x) => x[1])
      .map(([t, k]) => '<span data-type="' + t + '" title="' + k + ' ' + t + '">' + pip(t) + k + '</span>').join('') + '</span>';
  }

  global.MosjesDeckRow = { pic, meta, look, sort, tally, typeOf };
})(window, window.Shell);
