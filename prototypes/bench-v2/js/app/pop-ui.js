/* Bench v2: the population report on screen (Gandalf, 20 Dec 2026, like PSA's Population tab; numbers: js/market/pop.js).
   - box(slab): the full block for one slab (the Slab Vault page, the Market's "Look closer"): this version's Slabbed, Grade 10s,
     how many are graded higher, all versions together, and the count per grade with this slab's grade marked.
   - line(cardId, version): one short line for the Collection's card pop-up.
   Both render a placeholder first; fill(root) asks the Market once (MarketService.pop(): 1 read, kept 5 minutes) and puts the
   numbers in. Looks: css/screens/pop.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const Pop = () => global.MosjesPop;
  const FIN = { normal: 'Normal', holo: 'Holo', wavey: 'Wavey', confetti: 'Confetti', dubbel: 'Fuzzy' };
  const verName = (v) => { const [f, r] = String(v).split('_'); return (FIN[f] || f) + (r ? ' Traded Slab' : ''); };
  const num = (n) => Number(n || 0).toLocaleString('nl-NL');
  const tens = (n) => num(n) + (n === 1 ? ' ten' : ' tens');

  const box = (s) => '<section class="glass report pop-box" data-pop-card="' + esc(s.cardId) + '" data-pop-ver="' + esc(Pop().version(s)) +
    '" data-pop-grade="' + esc(s.grade) + '"><div class="rp-head"><h3>Population</h3><small>every player’s slabs</small></div>' +
    '<p class="pop-wait">Counting…</p></section>';
  const line = (cardId, version) => '<p class="pop-line" data-pop-line="' + esc(cardId) + '" data-pop-ver="' + esc(version || 'normal') + '"></p>';

  function tile(n, label, cls) { return '<div class="pop-tile' + (cls ? ' ' + cls : '') + '"><b>' + num(n) + '</b><span>' + label + '</span></div>'; }
  function boxHtml(cards, el) {
    const id = el.dataset.popCard, v = el.dataset.popVer, g = +el.dataset.popGrade;
    const mine = Pop().of(cards, id, v), all = Pop().of(cards, id);
    const head = '<div class="rp-head"><h3>Population</h3><small>' + esc(verName(v)) + ' · every player’s slabs</small></div>';
    if (!mine.total) return head + '<p class="pop-wait">No ' + esc(verName(v)) + ' slabs of this card counted yet.</p>';
    const most = Math.max.apply(null, mine.rows.map((r) => r.n));
    const rows = mine.rows.map((r) => '<div class="pop-row' + (r.grade === g ? ' here' : '') + '"><span class="pop-g">' + esc(r.grade) + '</span>' +
      '<span class="pop-bar"><i style="--w:' + Math.max(4, Math.round(r.n / most * 100)) + '%"></i></span><b>' + num(r.n) + '</b></div>').join('');
    return head + '<div class="pop-tiles">' + tile(mine.total, 'Slabbed') + tile(mine.tens, 'Grade 10', mine.tens ? 'gem' : '') +
      tile(mine.higher(g), 'Graded higher') + tile(all.total, 'All versions') + '</div>' +
      '<div class="pop-rows" role="table" aria-label="Slabs per grade">' + rows + '</div>' +
      (all.total > mine.total ? '<p class="rp-note">All versions together: ' + num(all.total) + ' slabbed, ' + tens(all.tens) + '.</p>' : '');
  }
  function lineText(cards, el) {
    const id = el.dataset.popLine, v = el.dataset.popVer, all = Pop().of(cards, id), mine = Pop().of(cards, id, v);
    if (!all.total) return 'Nobody has slabbed this card yet.';
    return 'Slabbed by all players: <b>' + num(all.total) + '</b> · <b>' + tens(all.tens) + '</b>' +
      (v !== 'normal' || mine.total !== all.total ? '<br>' + esc(verName(v)) + ': <b>' + num(mine.total) + '</b> · <b>' + tens(mine.tens) + '</b>' : '');
  }
  /* Put the numbers into every placeholder under root. No answer: the block goes away quietly. */
  async function fill(root) {
    const boxes = root.querySelectorAll('[data-pop-card]'), lines = root.querySelectorAll('[data-pop-line]');
    if (!(boxes.length + lines.length) || !global.MarketService || !global.MarketService.pop) return;
    const r = await global.MarketService.pop();
    boxes.forEach((el) => { if (!r.cards) el.remove(); else el.innerHTML = boxHtml(r.cards, el); });
    lines.forEach((el) => { if (!r.cards) el.remove(); else el.innerHTML = lineText(r.cards, el); });
  }
  global.MosjesPopUI = { box, line, fill };
})(window, window.Shell);
