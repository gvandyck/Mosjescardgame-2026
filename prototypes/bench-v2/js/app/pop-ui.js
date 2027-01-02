/* Bench v2: the population report on screen (Gandalf, 20 Dec 2026, like PSA's Population tab; numbers: js/market/pop.js).
   - box(slab): the Slab Vault page and the Market's "Look closer": how many 10s of this card exist per finish, this slab's marked.
   - line(cardId): one line for the Collection's card pop-up, finishes with none left out.
   Both render a placeholder first; fill(root) asks the Market once (MarketService.pop(): 1 read, kept 5 minutes) and puts the
   numbers in. Looks: css/screens/pop.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const Pop = () => global.MosjesPop;
  // Gandalf, 20 Dec (later): "too confusing, let's just keep amount of 10's per foil". Only the 10s, per finish.
  const FIN = [['normal', 'Common'], ['holo', 'Holo'], ['woozy', 'Trippy'], ['grinna', 'Grinna'], ['confetti', 'Confetti'], ['wavey', 'Wavey'], ['dubbel', 'Fuzzy'], ['coderegen', 'Elite'], ['wavey_ruil', 'Traded Slab']];
  const num = (n) => Number(n || 0).toLocaleString('nl-NL');
  /* [{ v, name, n }] the 10s of this card per finish; a Traded Slab only when there is one. It is a
     Wavey too, so it also counts there (Gandalf, 2 Jan 2027); the tally itself keeps them apart. */
  const tens = (cards, id, v) => Pop().of(cards, id, v).tens;
  const tensOf = (cards, id) => FIN.map(([v, name]) => ({ v, name, n: tens(cards, id, v) + (v === 'wavey' ? tens(cards, id, 'wavey_ruil') : 0) })).filter((x) => ['wavey_ruil', 'woozy', 'grinna', 'coderegen'].indexOf(x.v) < 0 || x.n);

  const box = (s) => '<section class="glass report pop-box" data-pop-card="' + esc(s.cardId) + '" data-pop-ver="' + esc(Pop().version(s)) +
    '"><div class="rp-head"><h3>Grade 10s</h3><small>every player’s slabs</small></div><p class="pop-wait">Counting…</p></section>';
  const line = (cardId) => '<p class="pop-line" data-pop-line="' + esc(cardId) + '"></p>';

  function boxHtml(cards, el) {
    const v = el.dataset.popVer;
    return '<div class="rp-head"><h3>Grade 10s</h3><small>every player’s slabs</small></div><ul class="pop-tens">' +
      tensOf(cards, el.dataset.popCard).map((x) => '<li' + (x.v === v ? ' class="here"' : '') + '><span>' + esc(x.name) + '</span><b>' + num(x.n) + '</b></li>').join('') + '</ul>';
  }
  function lineText(cards, el) {
    const got = tensOf(cards, el.dataset.popLine).filter((x) => x.n);
    return got.length ? 'Grade 10s: ' + got.map((x) => esc(x.name) + ' <b>' + num(x.n) + '</b>').join(' · ') : 'Grade 10s: none yet';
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
