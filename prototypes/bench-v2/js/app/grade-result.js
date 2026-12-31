/* Bench v2: the grade of a card that is back from the grader, as a pop-up over the Slab Vault (Gandalf, 26 Dec 2026: "make
   this a pop-up instead of a new page, so people can easily get back to their Vault"). Glossy glass like the battle pop-ups.
     MosjesGradeResult.open(made)  the slab just collected (js/app/slabs.js show): sealing + grade moment → the result
     MosjesGradeResult.close()     take it away without a moment (another screen opens)
     MosjesGradeResult.hides(id)   true while the grade is still a secret: the Vault behind leaves that slab out
   Steps: sealing → result → sell (the question, same pop-up) or pick (js/app/grade-next.js). ×, Esc, Back and a click outside
   all put the slab in the vault. The slab is saved before any of this plays. Looks: css/grade-result.css. */
(function (global, Shell, Save) {
  'use strict';
  const doc = global.document, esc = Shell.esc;
  const S = () => global.MosjesSlabs;
  const num = (n) => (global.MosjesMarketUI ? global.MosjesMarketUI.num(n) : String(n));
  const btn = (go, text, cls) => '<button type="button" class="btn big' + (cls || '') + '" data-do="' + go + '">' + text + '</button>';
  const X = '<button type="button" class="x-close gr-x" data-do="close" aria-label="Close, back to the Vault"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  let cur = null;   // { el, made, step, price }

  function words(s) {
    const g = s.grade, p = Save.me(), left = p.collection[s.cardId] | 0, name = global.MosjesEngine.def(s.cardId).name;
    const no = global.MosjesToppers ? global.MosjesToppers.text(s) : '';
    return {
      head: g === 10 ? 'GEM MINT 10!' : g === 9.5 ? '9.5! One flaw from perfect.' : g >= 9 ? 'Mint ' + g + '. So close.' : g >= 7 ? 'Solid ' + g + '.' : 'Rough one: ' + g + '.',
      sub: g === 10 ? (no ? 'No. ' + no + '. ' : '') + 'A perfect copy.'
        : S().flawText(s.scores) + ' ' + (left > 0 ? 'You have ' + left + ' more loose cop' + (left === 1 ? 'y' : 'ies') + ' of ' + name + ' to try.' : 'Pull another ' + name + ' to chase a 10.')
    };
  }
  const text = (h, p) => '<div class="reveal-text" role="status"><h2>' + esc(h) + '</h2><p>' + esc(p) + '</p></div>';
  function side(c) {
    const s = c.made, w = words(s), price = c.price && c.price.sell;
    if (c.step === 'sell') return text('Sell for ' + num(price) + '?', 'You get the coins right away. The slab does not go to your vault.') +
      '<div class="reveal-actions two">' + btn('back', 'Cancel') + btn('yes', 'Sell', ' primary') + '</div>';
    const done = c.step === 'result';
    return text(done ? w.head : 'Grading…', done ? w.sub : 'Checking centering, corners, surface and print.') +
      global.MosjesGradeFx.barsHtml(s, { final: done }) +
      (done ? '<div class="reveal-actions">' + btn('view', 'Put in vault', ' primary') +
        (global.MarketService ? '<button type="button" class="btn big" data-do="sell"' + (price && c.price.quickLeft !== 0 ? '' : ' disabled') + '>' + (price ? 'Sell for ' + num(price) : 'Sell') + '</button>' : '') +
        btn('again', 'Slab another') + '</div>' : '<div class="reveal-actions wait" aria-hidden="true"></div>');
  }
  function draw(c) {
    const done = c.step !== 'sealing';
    c.el.innerHTML = '<section class="gr-panel gr-result" role="dialog" aria-modal="true" aria-label="Your grade" tabindex="-1">' + X +
      '<div class="reveal-stage' + (done && c.made.grade === 10 ? ' ten' : '') + '">' +
      S().slab(done ? c.made : Object.assign({}, c.made, { grade: null }), { width: 'var(--reveal-w)', cls: done ? '' : 'sfx-open', holo: true }) + '</div>' +
      '<div class="gr-side">' + side(c) + '</div></section>';
    c.el.firstChild.focus({ preventScroll: true });
  }
  /* Only the words and buttons: the slab stays put (its tilt and foil go on). */
  function redraw(c, focus) {
    c.el.querySelector('.gr-side').innerHTML = side(c);
    const f = focus && c.el.querySelector('[data-do=' + focus + ']');
    if (f) f.focus({ preventScroll: true });
  }
  async function askPrice(c) {
    if (!global.MarketService) return;
    const q = await global.MarketService.quote(c.made.id);
    if (cur !== c || q.error) return;
    c.price = q;
    const b = c.el.querySelector('[data-do=sell]');
    if (!b) return;
    b.textContent = 'Sell for ' + num(q.sell);
    b.disabled = q.quickLeft === 0;   // the daily limit (config.dailySellLimit, off by default)
  }
  function result(c) {
    if (cur !== c) return;
    c.step = 'result';
    draw(c); askPrice(c);
  }
  /* Phase 76 (D-09 / D-10): the grade was fixed when the card was sent; the moment only plays it back. Tap to skip. */
  function play(c) {
    const M = global.MomentFx, s = c.made;
    if (!M || !M.on()) return result(c);
    draw(c);
    const stage = c.el.querySelector('.reveal-stage');
    M.run('grade', global.MosjesSealFx.steps(stage).concat(global.MosjesGradeFx.steps(stage, s, {
      tier: S().tier(s.grade), label: S().labelOf(s.grade), bars: c.el,
      finalSlabHtml: S().slab(s, { width: 'var(--reveal-w)', holo: true }) })), () => result(c), { tapSkip: true, passThrough: '.gr-x' });
  }

  function close() {
    if (!cur) return;
    const c = cur; cur = null;
    if (global.MomentFx && global.MomentFx.kind === 'grade') global.MomentFx.cancel();
    global.removeEventListener('keydown', c.key, true);
    c.el.remove();
    global.MosjesBack.drop();
  }
  /* Away, and the Vault as it is now. */
  function toVault(note) { close(); S().refresh(); if (note) S().toast(note); }
  /* D-11: the slab flies to its place in the vault (js/app/fx-travel.js). Mid-sealing or Animations Off: at once. */
  function putAway(c) {
    if (c.step !== 'result' && c.step !== 'sell') return toVault();
    global.MosjesTravelFx.vault(c.el.querySelector('.reveal-stage .holo-host') || c.el.querySelector('.reveal-stage .mslab'), c.made.id, () => toVault(), () => toVault());
  }
  async function sell(c, b) {
    b.disabled = true;
    const r = await global.MarketService.quickSell(c.made.id, c.price && c.price.sell);
    if (r.error) { S().toast(r.error); if (cur === c) { c.step = 'result'; redraw(c, 'sell'); } return; }
    if (global.MosjesSfx) global.MosjesSfx.cash();
    const note = 'Sold for ' + num(r.coins != null ? r.coins : c.price.sell) + ' coins.';
    if (cur === c) toVault(note); else S().toast(note);
  }
  function act(c, b) {
    const go = b.dataset.do;
    if (go === 'close' || go === 'view') return putAway(c);
    if (go === 'sell') { c.step = 'sell'; return redraw(c, 'yes'); }
    if (go === 'back') { c.step = 'result'; return redraw(c, 'sell'); }
    if (go === 'yes') return sell(c, b);
    if (go === 'again') { c.step = 'pick'; S().refresh(); global.MosjesGradeNext.mount(c.el, { x: X, live: () => cur === c, done: toVault }); }
  }
  function open(made) {
    close();
    const el = doc.createElement('div'), c = cur = { el, made, step: 'sealing', price: null };
    el.className = 'gr-pop'; el.id = 'gr-pop';
    el.addEventListener('click', (ev) => {
      if (ev.target === el) return putAway(c);
      const b = ev.target.closest('[data-do]');
      if (b && !b.disabled) act(c, b);
    });
    c.key = (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return putAway(c); }
      if (ev.key !== 'Tab') return;   // the keyboard stays in the pop-up
      const all = [...el.querySelectorAll('button:not(:disabled)')], i = all.indexOf(doc.activeElement);
      if (all.length && (ev.shiftKey ? i <= 0 : i === all.length - 1)) { ev.preventDefault(); all[ev.shiftKey ? all.length - 1 : 0].focus(); }
    };
    global.addEventListener('keydown', c.key, true);
    doc.body.appendChild(el);
    global.MosjesBack.arm(() => { if (cur === c) putAway(c); });
    play(c);
  }
  global.addEventListener('hashchange', () => { if (cur && Shell.current() !== 'slabs') close(); });
  global.MosjesGradeResult = { open, close, hides: (id) => !!cur && cur.step === 'sealing' && cur.made.id === id };
})(window, window.Shell, window.MosjesSave);
