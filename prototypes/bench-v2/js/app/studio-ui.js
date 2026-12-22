/* Bench v2: the Slab Studio screen, #slab-studio (docs/coin-sinks, design-slab-studio.md, 8 Dec 2026). For the slab you
   have open (slabVault.open): pick a case colour and see it on your slab → Pay → "Swap the case?" with the damage risk
   → "Clean swap" or the damaged slab. The rules, the price and the dice are js/app/studio.js; looks: css/screens/studio.css.
   MosjesStudioUI.button(slab) → the way in, on the slab page. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const C = () => global.MosjesSinks.studio.case;
  const num = (n) => global.MosjesMarketUI.num(n);
  const cost = (c) => global.MosjesStudio.price(c);   // Spiegelgoud has its own price (20 Dec)
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  const Cm = () => global.MosjesCometsUI;   // the Comets boost: put it on this slab, or take it off (js/app/comets-ui.js)
  let view = null;   // { id, pick, step: 'pick' | 'sure' | 'done', damaged, error }

  const slabOf = (p) => (p ? p.slabs.find((x) => x.id === (p.slabVault || {}).open) : null);
  const caseOf = (s) => global.MosjesSlabExtras.read(s).case;
  const locked = (p) => !!(C().level && global.MosjesLevel && global.MosjesLevel.of(p) < C().level);
  /* The first choice is the case the slab came in: clear plastic, but black glass for a Wavey 10. */
  const blackGlass = (s) => s.finish === 'wavey' && +s.grade === 10;
  const nameOf = (s, c) => (c === C().options[0] && blackGlass(s) ? 'Original' : C().names[c]);
  const aGrade = (g) => (String(g).charAt(0) === '8' ? 'an ' : 'a ') + g;

  const stage = (s, c) => '<div class="detail-stage studio-stage ' + global.MosjesSlabs.tier(s.grade) + '">' +
    global.MosjesSlabs.slab(Object.assign({}, s, { studio: { case: c } }, Cm() ? { comets: Cm().shown(s) ? 1 : 0 } : null), { width: 'var(--studio-w)', holo: true }) + '</div>';

  function swatches(p, s) {
    return '<div class="glass studio-swatches" role="group" aria-label="Case colour">' + C().options.map((c) => {
      const mine = c === caseOf(s), on = c === view.pick;
      const sub = mine ? 'Now' : locked(p) ? LOCK + '<span class="studio-sr">Locked</span>' : num(cost(c));
      return '<button class="studio-swatch' + (on ? ' on' : '') + '" data-case="' + c + '" aria-pressed="' + on + '">' +
        '<i class="k-' + c + (c === C().options[0] && blackGlass(s) ? ' black' : '') + '" aria-hidden="true"></i>' +
        '<span>' + esc(nameOf(s, c)) + '</span><small>' + sub + '</small></button>';
    }).join('') + '</div>';
  }
  function payButton(p, s) {
    const price = cost(view.pick);
    const off = locked(p) ? 'Opens at level ' + C().level : view.pick === caseOf(s) ? 'Nothing picked' : p.coins < price ? 'You need ' + num(price - p.coins) + ' more' : '';
    return '<button class="btn primary big" data-do="pay"' + (off ? ' disabled' : '') + '>' + (off || 'Pay ' + num(price)) + '</button>';
  }
  function riskText(r) {
    return Math.round(r.chance * 100) + '% chance the card gets damaged: ' + r.from + ' becomes ' + r.to + (r.no ? ' and No. ' + r.no + ' is gone' : '') + '.';
  }
  function sure(s) {
    const r = global.MosjesStudio.risk(s), undo = s.undo && s.undo.until > global.MarketService.now();
    return '<section class="glass studio-panel" aria-labelledby="studio-ask"><h2 id="studio-ask">Swap the case?</h2>' +
      (r ? '<p class="studio-warn">' + esc(riskText(r)) + '</p>' : '') +
      (undo ? '<p class="studio-note">This also ends the Undo of your buy.</p>' : '') +
      '<button class="btn primary big" data-do="swap">Swap it · ' + num(cost(view.pick)) + '</button>' +
      '<button class="btn big" data-do="back">Not now</button></section>';
  }
  function done(s) {
    const d = view.damaged;
    return '<div role="status">' + (d
      ? '<p class="studio-warn">' + esc('Damaged while swapping: ' + d.from + ' is now ' + d.to + '.' + (d.no ? ' No. ' + d.no + ' is gone.' : '')) + '</p>'
      : '<p class="studio-clean"><b>Clean swap.</b> Still ' + esc(aGrade(s.grade)) + '.</p>') + '</div>' +
      '<button class="btn big" data-do="done">Done</button>';
  }

  function draw(el, focus) {
    const p = Save.me(), s = slabOf(p);
    const side = view.step === 'sure' ? sure(s) : view.step === 'done' ? done(s)
      : swatches(p, s) + (view.error ? '<p class="studio-warn" role="alert">' + esc(view.error) + '</p>' : '') + payButton(p, s) + (Cm() ? Cm().studio(s) : '');
    el.innerHTML = '<div class="shell-page slabs-page studio-page" data-step="' + view.step + '">' +
      global.MosjesHead.bar({ title: 'Slab Studio', back: 'slab', cls: 'slab-bar', coins: p.coins }) +
      '<div class="studio-cols">' + stage(s, view.step === 'done' ? caseOf(s) : view.pick) + '<div class="studio-side">' + side + '</div></div></div>';
    const f = focus && el.querySelector(focus);
    if (f) f.focus({ preventScroll: true });
  }

  function swap() {
    const r = global.MosjesStudio.buy(view.id, { case: view.pick });
    if (r.error) { view.step = 'pick'; view.error = r.error; return; }
    view.step = 'done';
    view.damaged = r.damaged;
    if (global.MosjesSfx) global.MosjesSfx.cash();
  }

  function render(el) {
    const p = Save.me(), s = slabOf(p);
    if (!s || s.listing) { Shell.showNow(s ? 'slab' : 'slabs'); return; }
    if (!view || view.id !== s.id) view = { id: s.id, pick: caseOf(s), step: 'pick' };
    draw(el);
    /* A boost that waits is read once; the Comets panel then appears by itself. */
    if (Cm() && global.MosjesComets.left() == null) global.MosjesComets.load().then((n) => { if (n && view && view.step === 'pick' && el.querySelector('.studio-page')) draw(el); });
    el.onclick = (ev) => {
      if (Cm() && view.step === 'pick' && Cm().click(ev, slabOf(Save.me()), (focus) => { if (view) draw(el, focus); })) return;
      const c = ev.target.closest('[data-case]');
      if (c) { view.pick = c.dataset.case; view.error = ''; return draw(el, '[data-case="' + view.pick + '"]'); }
      const b = ev.target.closest('[data-do]');
      if (!b || b.disabled) return;
      if (b.dataset.do === 'pay') { view.step = 'sure'; view.error = ''; draw(el, '[data-do=back]'); }
      else if (b.dataset.do === 'back') { view.step = 'pick'; draw(el, '[data-do=pay]'); }
      else if (b.dataset.do === 'swap' && view.step === 'sure') { swap(); draw(el, '[data-do=done], [data-case].on'); }
      else if (b.dataset.do === 'done') Shell.go('slab');
    };
  }

  const button = (s) => (s.listing ? '<button class="btn big" disabled>Slab Studio</button>' : '<a class="btn big studio-open" href="#slab-studio">Slab Studio</a>');

  Shell.route('slab-studio', { render, needsPlayer: true, leave() { view = null; if (Cm()) Cm().forget(); } });
  /* Added from here, so the shared files stay as they are: the Vault tab stays lit, and the level-up screen announces it. */
  const vault = global.MosjesNav && global.MosjesNav.NAV.find((n) => n.label === 'Vault');
  if (vault) vault.routes.push('slab-studio');
  global.MosjesSinks.level.announce.studioCase = 'Unlocked: Slab Studio cases';

  global.MosjesStudioUI = { button };
})(window, window.Shell, window.MosjesSave);
