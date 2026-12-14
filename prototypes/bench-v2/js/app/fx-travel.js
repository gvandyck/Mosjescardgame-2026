/* Bench v2 (Phase 76, D-11 / D-12 / D-13): the two "travel" moments that cross a screen change, on MomentFx.
   buy(rootEl, go, plainGo): Store.buy has already saved coins and packs. Coins fly off the shop's coin counter
     ('coins'), then the Packs screen appears at once (ShellFx.once('none'), no depth slide) and its pack drops in
     with a squash ('drop'; packs.js adds .tfx-drop to .rip-area while MosjesPacks.dropIn is set). About --dur-buy.
   vault(slabEl, slabId, go, plainGo): a copy of the graded slab flies from the result screen to its tile in the
     Slab Vault grid ('fly'), then the tile pops in ('pop'). About --dur-vault. The slabs-grade leave() only cancels
     kind 'grade', so this 'vault' moment survives the route change it starts.
   go() changes the route synchronously (history.pushState + Shell.showNow) and runs exactly once, also on a skip.
   plainGo() is today's Shell.go: used when Animations are Off or reduced motion is on (D-13), no moment at all.
   Styles: css/fx-travel.css. Both moments are tap-to-skip; taps on the Packs page's own pack and buttons pass through. */
(function (global) {
  'use strict';
  const COINS = 5;

  function moments() { return global.MomentFx && global.MomentFx.on() ? global.MomentFx : null; }

  /* Five coins fanning up and out of the counter's centre. */
  function coinBurst(counter) {
    const M = global.MomentFx, layer = M.layer(), r = counter.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (let i = 0; i < COINS; i++) {
      const a = (-150 + i * 30) * Math.PI / 180, d = 70 + (i % 2) * 24;   // -150° .. -30°: up and out
      const c = document.createElement('i');
      c.className = 'tfx-coin';
      c.innerHTML = global.MosjesCoin.icon();
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.setProperty('--tx', Math.round(Math.cos(a) * d) + 'px');
      c.style.setProperty('--ty', Math.round(Math.sin(a) * d) + 'px');
      layer.appendChild(c);
    }
  }

  function buy(rootEl, go, plainGo) {
    const M = moments();
    if (!M) { (plainGo || go)(); return; }
    let went = false;
    const goOnce = () => {
      if (went) return;
      went = true;
      if (global.ShellFx) global.ShellFx.once('none');
      go();
    };
    const steps = [
      { stage: 'coins', ms: M.ms('buy', .45), go() {
        const counter = global.MosjesTopBar ? global.MosjesTopBar.counter(rootEl) : rootEl && rootEl.querySelector('.coins');
        if (!counter) return;
        const n = global.MosjesSave.me().coins, b = counter.querySelector('b');
        if (b) b.textContent = n;
        counter.setAttribute('aria-label', n + ' coins');
        coinBurst(counter);
      } },
      { stage: 'drop', ms: M.ms('buy', .55), go() {
        if (global.MosjesPacks) global.MosjesPacks.dropIn = true;
        goOnce();
        if (global.MosjesPacks) global.MosjesPacks.dropIn = false;   // no .rip-area (nothing to drop): never leak the flag
      } }
    ];
    const cleanup = () => {
      goOnce();   // a skip before 'drop' still lands on Packs, exactly once
      const area = document.querySelector('#screen .rip-area.tfx-drop');
      if (area) area.classList.remove('tfx-drop');
    };
    M.run('buy', steps, null, {
      tapSkip: true, cleanup,
      passThrough: '#screen .rip-stage [data-do], #screen .rip-stage .rip-area, #screen .rip-stage [data-pick]'
    });
  }

  function vault(slabEl, slabId, go, plainGo) {
    const M = moments();
    if (!M || !slabEl) { (plainGo || go)(); return; }
    const r = slabEl.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'tfx-ghost';
    ghost.style.left = r.left + 'px'; ghost.style.top = r.top + 'px';
    ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
    ghost.style.setProperty('--reveal-w', r.width + 'px');   // the slab's own width token lives on the result page
    ghost.appendChild(slabEl.cloneNode(true));
    let went = false, tile = null;
    const goOnce = () => {
      if (went) return;
      went = true;
      if (global.ShellFx) global.ShellFx.once('none');
      go();
    };
    const steps = [
      { stage: 'fly', ms: M.ms('vault', .8), go() {
        M.layer().appendChild(ghost);
        goOnce();
        if (global.Shell.current() !== 'slabs') { M.skip(); return; }
        const sel = '#screen .slab-tile[data-open="' + (global.CSS && CSS.escape ? CSS.escape(slabId) : slabId) + '"]';
        tile = document.querySelector(sel);
        if (!tile) { M.skip(); return; }
        tile.scrollIntoView({ block: 'center', behavior: 'instant' });
        tile.classList.add('tfx-await');
        const t = tile.getBoundingClientRect();
        ghost.style.setProperty('--fx', Math.round((t.left + t.width / 2) - (r.left + r.width / 2)) + 'px');
        ghost.style.setProperty('--fy', Math.round((t.top + t.height / 2) - (r.top + r.height / 2)) + 'px');
        ghost.style.setProperty('--fs', String(r.width ? t.width / r.width : 1));
        ghost.classList.add('fly');
      } },
      { stage: 'pop', ms: M.ms('vault', .2), go() {
        ghost.remove();
        if (tile) { tile.classList.remove('tfx-await'); tile.classList.add('tfx-pop'); }
      } }
    ];
    const cleanup = () => {
      ghost.remove();
      goOnce();
      if (tile) tile.classList.remove('tfx-await');   // a skip never leaves the tile hidden
    };
    M.run('vault', steps, null, { tapSkip: true, cleanup });
  }

  global.MosjesTravelFx = { buy, vault };
})(window);
