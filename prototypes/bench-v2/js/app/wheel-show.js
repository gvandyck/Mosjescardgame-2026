/* Bench v2 Daily spin: the full-screen show (Gandalf, 14 Dec 2026: "way more fun to spin"). A big wheel, a SPIN button,
   a little wind-up, ticks on every peg, a long slow finish, then the win with flash and confetti (wheel-party.js).
   Only transform and opacity move. Less motion asked: a short turn, no flash, no confetti.
   window.MosjesWheelShow: open({ onWon }), close(). */
(function (global, Shell, Save) {
  'use strict';
  const PEG = 12;                  // degrees between two ticks
  const TURNS = 6, WIND = -28;     // whole turns, and the pull back before the throw
  const SLOW = 0.62;               // from this part of the spin on: the room goes quiet
  const reduce = () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = () => global.MosjesWheelRules, Face = () => global.MosjesWheelFace, Snd = () => global.MosjesWheelSound;
  const doc = global.document;
  let cur = null;                  // { el, onWon, spinning, raf, timers }

  function close() {
    if (!cur) return;
    const c = cur; cur = null;
    global.cancelAnimationFrame(c.raf);
    c.timers.forEach(global.clearTimeout);
    global.removeEventListener('keydown', c.key, true);
    if (global.MosjesWheelParty) global.MosjesWheelParty.clear();
    doc.documentElement.classList.remove('wspin-open');
    c.el.remove();
  }

  function open(o) {
    close();
    const me = Save.me(), today = R().day(global.MosjesWheel.now());
    const el = doc.createElement('div');
    el.className = 'wspin';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Daily spin');
    el.dataset.state = 'ready';
    el.innerHTML = '<button type="button" class="wspin-x" data-wspin="close" aria-label="Close">×</button>' +
      '<div class="wspin-col"><h2>Daily spin</h2>' + Face().potLine('wspin-pot') + Face().dots(R().lit(me.daily.wheel, today)) +
      '<div class="wspin-stage"><span class="wspin-glow"></span>' + Face().wheel(0, true) + '</div>' +
      '<div class="wspin-foot"><button type="button" class="btn primary big wspin-go" data-wspin="spin">SPIN</button></div>' +
      '<p class="wspin-say" role="status" aria-live="polite"></p></div>';
    const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (cur && !cur.spinning) close(); } };
    cur = { el, onWon: (o && o.onWon) || null, spinning: false, raf: 0, timers: [], key };
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest('[data-wspin]'), what = b && b.dataset.wspin;
      if (what === 'spin') spin();
      if (what === 'close' && !cur.spinning) close();
      if (what === 'go') { const to = b.dataset.to, pack = b.dataset.pack; close(); if (pack && global.MosjesPacks) global.MosjesPacks.want(pack); Shell.go(to); }
    });
    global.addEventListener('keydown', key, true);
    doc.documentElement.classList.add('wspin-open');
    doc.body.appendChild(el);
    el.querySelector('.wspin-go').focus({ preventScroll: true });
  }

  async function spin() {
    const c = cur;
    if (!c || c.spinning || c.busy) return;
    c.busy = true;
    if (Snd()) Snd().unlock();   // still inside the tap
    const go = c.el.querySelector('.wspin-go'), pot = c.el.querySelector('.wspin-pot b');
    go.disabled = true;
    go.textContent = 'Spinning…';
    c.roll = c.roll || global.MosjesWheel.roll();
    if (c.roll.prize.kind === 'pot') pot.removeAttribute('data-pot');   // don't show it starting again before the wheel stops
    const got = await global.MosjesWheel.take(c.roll);   // saved now: a reload mid-spin keeps the prize
    if (cur !== c) return;
    c.busy = false;
    if (got && got.failed) { pot.setAttribute('data-pot', ''); go.disabled = false; go.textContent = 'Try again'; return; }
    if (!got) { close(); return; }
    c.spinning = true;
    c.el.dataset.state = 'spinning';
    const disc = c.el.querySelector('.wheel-disc'), pin = c.el.querySelector('.wheel-pin');
    const still = reduce(), total = still ? Math.min(global.MosjesWheel.SPIN_MS, 400) : global.MosjesWheel.SPIN_MS;
    const wind = still ? 0 : Math.min(450, total * 0.1), from = still ? 0 : WIND;
    const end = R().angle(got.at, still ? 1 : TURNS);
    if (Snd() && !still) Snd().whoosh();
    let done = false, t0 = null, peg = 0, lastTick = 0;
    const finish = () => {
      if (done || cur !== c) return;
      done = true;
      global.cancelAnimationFrame(c.raf);
      disc.style.transform = 'rotate(' + end + 'deg)';
      c.timers.push(global.setTimeout(() => win(c, got, still), still ? 0 : 350));   // a breath before the party
    };
    const frame = (now) => {
      if (done || cur !== c) return;
      if (t0 === null) t0 = now;
      const t = now - t0;
      let deg;
      if (t < wind) deg = from * (1 - Math.pow(1 - t / wind, 2));
      else {
        const k = Math.min(1, (t - wind) / Math.max(1, total - wind));
        deg = from + (end - from) * (1 - Math.pow(1 - k, 3.2));
        if (k > SLOW && !still) c.el.classList.add('slow');
        /* A tick for every peg that passes the pointer; fast ones are thinned out. */
        const at = Math.floor(deg / PEG);
        if (at !== peg && !still && now - lastTick > 45) {
          peg = at; lastTick = now;
          if (Snd()) Snd().tick(k);
          if (pin.animate) pin.animate([{ transform: 'translateX(-50%) rotate(-24deg)' }, { transform: 'translateX(-50%) rotate(0deg)' }], { duration: 120, easing: 'ease-out' });
        }
        if (k >= 1) { finish(); return; }
      }
      disc.style.transform = 'rotate(' + deg + 'deg)';
      c.raf = global.requestAnimationFrame(frame);
    };
    c.raf = global.requestAnimationFrame(frame);
    c.timers.push(global.setTimeout(finish, total + 600));   // a hidden tab gets no frames: it still ends
  }

  /* The win: light the slice, show the prize, party by its size. */
  function win(c, got, still) {
    if (cur !== c) return;
    const p = got.prize, w = got.wheel, tier = Math.max(p.tier, w.bonus ? 3 : 0);
    c.spinning = false;
    c.el.classList.remove('slow');
    c.el.dataset.state = 'won';
    c.el.dataset.tier = String(tier);
    const seg = R().segments().find((s) => got.at < s.to);
    c.el.querySelector('.wheel-disc').insertAdjacentHTML('beforeend', '<i class="wheel-hit" style="background:conic-gradient(transparent ' + seg.from + '%, #fff ' + seg.from + '% ' + seg.to + '%, transparent ' + seg.to + '%)"></i>');
    const dots = c.el.querySelector('.wheel-streak');
    dots.outerHTML = Face().dots(R().lit(w, w.day));
    const to = Face().goTo(w), coin = global.MosjesCoin ? global.MosjesCoin.icon('wspin-coin') : '';
    let big, sub = '';
    const coins = p.kind === 'pot' ? w.coins : p.coins;
    if (coins) big = coin + '<b data-count="' + coins + '">+' + coins + '</b>';
    else if (p.kind === 'card') {
      const k = Face().card(w.card);
      big = '<b>Confetti!</b><span class="wspin-mint">Mint 10</span>';
      sub = (k && global.MosjesCards ? '<span class="wspin-card">' + global.MosjesCards.renderCard(k, { art: global.MosjesStore.art(k.art), width: '150px', finish: p.finish, anim: true }) + '</span>' : '');
    } else big = '<b>' + p.count + (p.pack === 'duure' ? ' Duure packs!' : ' packs!') + '</b>';
    const link = to ? '<button type="button" class="btn big" data-wspin="go" data-to="' + to + '"' +
      (to === 'packs' ? ' data-pack="' + (p.kind === 'pack' ? p.pack : R().BONUS.pack) + '"' : '') + '>' + (to !== 'packs' ? 'See it' : p.kind === 'pack' ? 'Open them' : 'Open Duure packs') + '</button>' : '';
    c.el.querySelector('.wspin-stage').insertAdjacentHTML('beforeend', '<div class="wspin-prize" data-wheel-prize="' + p.id + '">' +
      (p.tier === 4 ? '<p class="wspin-jack">JACKPOT</p>' : '') + '<p class="wspin-big">' + big + '</p>' + sub +
      (w.bonus ? '<p class="wspin-bonus">7 days in a row<br>+ ' + Face().extra() + '!</p>' : '') + '</div>');
    c.el.querySelector('.wspin-foot').innerHTML = link + '<button type="button" class="btn primary big" data-wspin="close">Nice</button>';
    c.el.querySelector('.wspin-say').textContent = 'You won ' + plain(Face().won(w)) + (w.bonus ? ' and ' + Face().extra() : '') + '!';
    if (Snd()) Snd().win(tier);
    if (!still) {
      if (global.MosjesWheelParty) global.MosjesWheelParty.go(c.el, tier);
      if (coins) countUp(c, c.el.querySelector('[data-count]'), coins);
    }
    c.el.querySelector('.wspin-foot .primary').focus({ preventScroll: true });
    if (c.onWon) c.onWon();
  }
  /* The words without the escaping, for the screen-reader line (textContent). */
  const plain = (html) => { const d = doc.createElement('div'); d.innerHTML = html; return d.textContent; };

  function countUp(c, node, to) {
    let t0 = null;
    const ms = to >= 1000 ? 1400 : 700;
    const step = (now) => {
      if (cur !== c || !node.isConnected) return;
      if (t0 === null) t0 = now;
      const k = Math.min(1, (now - t0) / ms);
      node.textContent = '+' + Math.round(to * (1 - Math.pow(1 - k, 2)));
      if (k < 1) c.raf = global.requestAnimationFrame(step);
    };
    c.raf = global.requestAnimationFrame(step);
  }

  global.addEventListener('hashchange', close);
  global.MosjesWheelShow = { open, close };
})(window, window.Shell, window.MosjesSave);
