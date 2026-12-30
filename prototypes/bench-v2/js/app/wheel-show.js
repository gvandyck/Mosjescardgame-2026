/* Bench v2 Daily spin: the full-screen show (Gandalf, 14 Dec 2026: "way more fun to spin"; double wheel 23 Dec 2026).
   The outer wheel spins as before. On BONUS the slice slides to its middle, flash and confetti, the word BONUS over the wheel;
   the title turns to BONUS WHEEL, the pointer slides through the slice to the inner wheel, the camera zooms in, the outer wheel
   goes dark and eight shutter blades turn open. The inner wheel spins by itself the other way (about 7 s). The inner wheel is a
   surprise: it is not drawn (no text in the page) until BONUS.
   Only transform and opacity move. Less motion asked: short turns, no flash, no confetti, no blades moving.
   window.MosjesWheelShow: open({ onWon }), close(). The rules: wheel-rules.js; the saving: wheel.js; the drawing: wheel-draw.js. */
(function (global, Shell, Save) {
  'use strict';
  const PEG = 12;                  // degrees between two ticks
  const TURNS = 6, INNER_TURNS = 6, WIND = 28; // whole turns, and how far the wheel is pulled back before the throw
  const SLOW = 0.62;               // from this part of the spin on: the room goes quiet
  /* The Animations setting (Gandalf, 30 Dec): Off = short turns like reduced motion, Fast = half the time. */
  const picked = () => (global.UI && global.UI.animPicked ? global.UI.animPicked() : null);
  const pace = () => (picked() === 'fast' ? 0.5 : 1);
  const reduce = () => picked() === 'off' || !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const R = () => global.MosjesWheelRules, Face = () => global.MosjesWheelFace, Draw = () => global.MosjesWheelDraw, Snd = () => global.MosjesWheelSound;
  const doc = global.document;
  const POINTER_LEFT = 270;        // the desktop pointer is on the left (9 o'clock): the end turn is 270° more than the top pointer's
  const mod = (x) => ((x % 360) + 360) % 360;
  let cur = null;                  // { el, onWon, spinning, busy, raf, timers, roll }

  /* The jackpot number holds still while a spin that may win it is on its way (see wheel-face.js). */
  const hold = (on) => {
    if (on) doc.documentElement.dataset.potHold = '1'; else delete doc.documentElement.dataset.potHold;
    if (!on && global.MosjesPot) global.MosjesPot.tell();
  };
  function close() {
    if (!cur) return;
    const c = cur; cur = null;
    global.cancelAnimationFrame(c.raf);
    c.timers.forEach(global.clearTimeout);
    global.removeEventListener('keydown', c.key, true);
    if (global.MosjesWheelParty) global.MosjesWheelParty.clear();
    doc.documentElement.classList.remove('wspin-open');
    hold(false);
    c.el.remove();
  }
  const wideNow = () => !!(global.matchMedia && global.matchMedia('(min-width: 1100px)').matches);

  function open(o) {
    close();
    const me = Save.me(), today = R().day(global.MosjesWheel.now());
    const el = doc.createElement('div');
    el.className = 'wspin';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Daily spin');
    el.dataset.state = 'ready';
    if (reduce()) el.classList.add('wspin-still');
    el.style.setProperty('--wk', pace());
    if (wideNow()) el.classList.add('wspin-wide');   // desktop: the pointer on the left, the wheel on the right
    el.innerHTML = '<button type="button" class="wspin-x" data-wspin="close" aria-label="Close">×</button>' +
      '<div class="wspin-col"><h2 class="wspin-title">Daily spin</h2>' +
      '<div class="wspin-tiles">' + Face().potLine('wspin-pot') +
        '<p class="wspin-chance"><b>' + Math.round(R().chance(R().WHEEL.outer, 'bonus')) + '%</b><span>BONUS chance</span></p></div>' +
      Face().dots(R().lit(me.daily.wheel, today)) +
      '<div class="wspin-stage"><div class="wspin-cam">' +
        '<span class="wspin-glow"></span>' +
        '<div class="wspin-outer wheel-disc-wrap">' + '<div class="wheel-disc" style="transform:rotate(0deg)">' + Draw().outer(true, wideNow()) + '</div></div>' +
        '<div class="wspin-dim"></div>' +
        '<div class="wspin-inner" aria-hidden="true"></div>' +
        '<div class="wspin-shutter">' + Draw().shutter() + '</div>' +
        '<div class="wspin-pinway"><span class="wspin-pin"></span></div>' +
      '</div><p class="wspin-word" aria-hidden="true">BONUS</p><div class="wspin-prize"></div></div>' +
      '<div class="wspin-foot"><button type="button" class="btn primary big wspin-go" data-wspin="spin">SPIN</button>' +
        (wideNow() ? '<button type="button" class="btn quiet wspin-home" data-wspin="close">Home</button>' : '') + '</div>' +
      '<p class="wspin-say" role="status" aria-live="polite"></p></div>';
    const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (cur && !cur.spinning && !cur.busy) close(); } };
    cur = { el, onWon: (o && o.onWon) || null, spinning: false, busy: false, raf: 0, timers: [], key, roll: null };
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest('[data-wspin]'), what = b && b.dataset.wspin;
      if (what === 'spin') spin();
      if (what === 'close' && !(cur && (cur.spinning || cur.busy))) close();
      if (what === 'go') { const to = b.dataset.to, pack = b.dataset.pack; close(); if (pack && global.MosjesPacks) global.MosjesPacks.want(pack); Shell.go(to); }
    });
    global.addEventListener('keydown', key, true);
    doc.documentElement.classList.add('wspin-open');
    doc.body.appendChild(el);
    place();
    el.querySelector('.wspin-go').focus({ preventScroll: true });
  }

  /* The camera: the outer wheel, or flown in on the inner wheel (the zoom is a transform; the same numbers as the prototype). */
  function place() {
    if (!cur) return;
    const stage = cur.el.querySelector('.wspin-stage'), cam = cur.el.querySelector('.wspin-cam');
    const W = stage.clientWidth, H = stage.clientHeight, left = cur.el.classList.contains('wspin-wide');
    const wd = left ? Math.max(H * 1.12, Math.min(1240, W * .82)) : Math.min(W * .9, H * .6);
    const bonus = cur.el.dataset.state.indexOf('bonus') === 0;
    let cx = left ? W * .4 + wd / 2 : W / 2, cy = H * (left ? .5 : .52), k = 1;
    if (bonus) { k = Math.min(left ? H * .84 : H * .6, left ? W * .54 : W * .9) / (wd * .54); if (left) cx = W * .705; }
    cam.style.setProperty('--wd', wd + 'px');
    cam.style.transform = 'translate(' + (cx - wd * k / 2) + 'px,' + (cy - wd * k / 2) + 'px) scale(' + k + ')';
    cam.style.width = wd + 'px'; cam.style.height = wd + 'px';
    cur.el.style.setProperty('--in', wd * .235 + 'px');
    /* The pointer sits on the rim: at the top (phone) or on the left (desktop, a quarter turn). */
    cur.el.querySelector('.wspin-pinway').style.transform = 'rotate(' + (left ? -90 : 0) + 'deg)';
  }

  /* One turn of a wheel element from `from` to `end` (degrees). dir +1 clockwise, -1 the other way; a little pull back first. */
  function turnTo(el, from, end, ms, dir, c, sound) {
    return new Promise((done) => {
      const still = reduce(), wind = still ? 0 : 420, d0 = still ? 0 : -WIND * dir;
      let t0 = null, peg = 0, last = 0, over = false;
      const set = (d) => { el.style.transform = 'rotate(' + d + 'deg)'; };
      const stop = () => { if (over) return; over = true; set(end); done(); };
      const frame = (now) => {
        if (over || cur !== c) return;
        if (t0 === null) t0 = now;
        const t = now - t0;
        let d;
        if (t < wind) d = from + d0 * (1 - Math.pow(1 - t / wind, 2));
        else {
          const k = Math.min(1, (t - wind) / Math.max(1, ms));
          d = from + d0 + (end - from - d0) * (1 - Math.pow(1 - k, 3.2));
          if (k > SLOW && !still) c.el.classList.add('slow');
          /* A tick for every peg that passes the pointer; fast ones are thinned out. */
          const p = Math.floor(d / PEG);
          if (p !== peg && !still && now - last > 45) {
            peg = p; last = now;
            if (sound && Snd()) Snd().tick(k);
            /* The pointer flicks on every tick (the "tik tik" of the old wheel): it swings back 24 deg and settles. */
            const pin = c.el.querySelector('.wspin-pin');
            if (pin && pin.animate) pin.animate([{ rotate: '-24deg' }, { rotate: '0deg' }], { duration: 120, easing: 'ease-out' });
          }
          if (k >= 1) { stop(); return; }
        }
        set(d);
        c.raf = global.requestAnimationFrame(frame);
      };
      c.raf = global.requestAnimationFrame(frame);
      c.timers.push(global.setTimeout(stop, ms + wind + 700));   // a hidden tab gets no frames: it still ends
    });
  }
  /* The end turn that puts spot `at` of a wheel under the pointer, after `turns` whole turns in direction dir. */
  function endFor(from, at, wheel, turns, dir) {
    const goal = R().angle(at, 0, wheel) + (wideNow() ? POINTER_LEFT : 0);
    return from + dir * (turns * 360 + mod(dir * (goal - from)));
  }
  const wait = (ms) => new Promise((r) => global.setTimeout(r, reduce() ? Math.min(ms, 60) : ms * pace()));

  async function spin() {
    const c = cur;
    if (!c || c.spinning || c.busy) return;
    c.busy = true;
    if (Snd()) Snd().unlock();   // still inside the tap
    const go = c.el.querySelector('.wspin-go'), pot = c.el.querySelector('.wspin-pot b');
    go.disabled = true; go.textContent = 'Spinning…';
    c.roll = c.roll || global.MosjesWheel.roll();
    /* Both wheels are rolled on the tap and saved now: a reload mid-spin keeps the prize. The jackpot holds still until it stops. */
    const mayPot = c.roll.prize.kind === 'pot' || (c.roll.prize.kind === 'bonus' && c.roll.inner.prize.kind === 'pot');
    if (mayPot) hold(true);
    const got = await global.MosjesWheel.take(c.roll);
    if (cur !== c) return;
    c.busy = false;
    if (got && got.failed) { hold(false); go.disabled = false; go.textContent = 'Try again'; return; }
    if (!got) { hold(false); close(); return; }
    c.spinning = true;
    c.el.dataset.state = 'spinning';
    const outer = c.el.querySelector('.wspin-outer .wheel-disc');
    const still = reduce(), total = still ? Math.min(global.MosjesWheel.SPIN_MS, 400) : global.MosjesWheel.SPIN_MS * pace();
    if (Snd() && !still) Snd().whoosh();
    await turnTo(outer, 0, endFor(0, got.at, 'outer', still ? 1 : TURNS, 1), total, 1, c, true);
    if (cur !== c) return;
    if (got.prize.kind !== 'bonus') return win(c, got.prize, got.wheel, 'outer', still, outerSeg(got.at));
    await bonus(c, got, still, outer);
  }
  const outerSeg = (at) => R().segments('outer').find((s) => at < s.to);

  /* BONUS: the slice slides to its middle, the flash, the word, then the inner wheel opens and spins the other way. */
  async function bonus(c, got, still, outer) {
    /* The slice slides so its middle is under the pointer (350 ms). */
    const seg = outerSeg(got.at), endNow = parseRot(outer);
    const to = endNow + (got.at - (seg.from + seg.size / 2)) * 3.6;
    if (outer.animate) { const an = outer.animate([{ transform: 'rotate(' + endNow + 'deg)' }, { transform: 'rotate(' + to + 'deg)' }], { duration: still ? 1 : 350, easing: 'ease-in-out' }); outer.style.transform = 'rotate(' + to + 'deg)'; await an.finished.catch(() => {}); }
    else outer.style.transform = 'rotate(' + to + 'deg)';
    if (cur !== c) return;
    if (!still) { Snd() && Snd().win(3); if (global.MosjesWheelParty) global.MosjesWheelParty.go(c.el, 3); }
    c.el.querySelector('.wspin-word').classList.add('on');
    c.el.querySelector('.wspin-say').textContent = 'Bonus! The inner wheel starts.';
    await wait(1200);
    if (cur !== c) return;
    c.el.querySelector('.wspin-title').textContent = 'BONUS WHEEL';
    c.el.querySelector('.wspin-go').textContent = 'Bonus spin…';
    c.el.dataset.state = 'bonus'; c.el.dataset.tier = '3';
    place();
    if (Snd() && !still) Snd().whoosh();
    /* The inner wheel is drawn now (not before): the shutter opens over it. */
    c.el.querySelector('.wspin-inner').innerHTML = '<div class="wheel-disc" style="transform:rotate(0deg)">' + Draw().inner(wideNow()) + '</div>';
    await wait(1500);
    if (cur !== c) return;
    c.el.querySelector('.wspin-word').classList.remove('on');
    c.el.dataset.state = 'bonus-spin';
    const innerEl = c.el.querySelector('.wspin-inner .wheel-disc');
    await turnTo(innerEl, 0, endFor(0, got.inner.at, 'inner', still ? 1 : INNER_TURNS, -1), still ? 300 : global.MosjesWheel.INNER_MS * pace(), -1, c, true);
    if (cur !== c) return;
    c.el.dataset.state = 'bonus';
    await wait(450);
    if (cur !== c) return;
    win(c, got.inner.prize, got.wheel, 'inner', still, R().segments('inner').find((s) => got.inner.at < s.to));
  }
  const parseRot = (el) => +(/rotate\((-?[\d.]+)deg\)/.exec(el.style.transform || '') || [0, 0])[1];

  /* The win: the slice stays lit, the others go dark, the prize, the party by its size. */
  function win(c, prize, w, which, still, seg) {
    if (cur !== c) return;
    const tier = which === 'inner' ? 4 : Math.max(prize.tier, 0);
    c.spinning = false;
    c.el.classList.remove('slow');
    c.el.dataset.state = 'won';
    c.el.dataset.tier = String(tier);
    const disc = c.el.querySelector(which === 'inner' ? '.wspin-inner .wheel-disc' : '.wspin-outer .wheel-disc');
    disc.querySelector('svg').insertAdjacentHTML('beforeend', Draw().light(seg, which === 'inner' ? 250 : 490));
    if (which === 'inner') c.el.querySelector('.wspin-dim').style.opacity = '1';
    const left = c.el.classList.contains('wspin-wide');
    const coin = global.MosjesCoin ? global.MosjesCoin.icon('wspin-coin') : '';
    const coins = prize.kind === 'pot' ? w.coins : prize.coins;
    const link = goLink(w, prize);
    let big, sub = '';
    if (coins) big = coin + '<b data-count="' + coins + '">+' + coins + '</b>';
    else if (prize.kind === 'card') {
      const card = ((global.MOSJES_DECK || {}).cards || []).find((x) => x.id === w.card);
      big = '<b>' + (Face().FINISH_NAME[prize.finish] || 'Confetti') + '!</b><span class="wspin-mint">Mint 10</span>';
      sub = card && global.MosjesCards ? '<span class="wspin-card">' + global.MosjesCards.renderCard(card, { art: global.MosjesStore.art(card.art), width: '150px', finish: prize.finish, anim: true }) + '</span>' : '';
      /* The card's real Market price at Mint 10 (the Market's own live price, the same as its listing). */
      const mp = card && global.MosjesMarketPrices ? global.MosjesMarketPrices.live(card.id, 10, prize.finish) : null;
      if (mp) sub += '<span class="wspin-worth">Market price ' + Face().num(mp) + ' coins</span>';
    } else big = '<b>' + Face().num(prize.count) + (prize.pack === 'duure' ? ' Duure packs!' : ' packs!') + '</b>';
    const pot = prize.kind === 'pot' ? '<p class="wspin-jack">JACKPOT</p>' : '';
    const prizeHtml = '<div class="wspin-prize-in" data-wheel-prize="' + prize.id + '">' + pot + (left ? '<p class="wspin-said">You won</p>' : '') +
      '<p class="wspin-big">' + big + '</p>' + sub + (w.bonus ? '<p class="wspin-bonus">7 days in a row<br>+ ' + Face().extra() + '!</p>' : '') + '</div>';
    /* The streak dots show the new day (the 7th lights up on a 7th day). */
    const dots = c.el.querySelector('.wheel-streak');
    if (dots) dots.outerHTML = Face().dots(R().lit(w, w.day));
    const pz = c.el.querySelector('.wspin-prize');
    pz.innerHTML = prizeHtml;
    pz.classList.add('on');
    if (left) c.el.querySelector('.wspin-foot').before(pz);   // desktop: the prize sits on the left, above the buttons
    const foot = c.el.querySelector('.wspin-foot');
    const nice = '<button type="button" class="btn primary big" data-wspin="close">Nice</button>';
    /* Phone: the link (if any) and Nice. Desktop: the primary button, then the grey Home. */
    const home = '<button type="button" class="btn quiet wspin-home" data-wspin="close">Home</button>';
    foot.innerHTML = left ? (link ? link.replace('class="btn big"', 'class="btn primary big"') : nice) + home : (link || '') + nice;
    c.el.querySelector('.wspin-say').textContent = 'You won ' + plain(Face().won(w)) + (w.bonus ? ' and ' + Face().extra() : '') + '!';
    if (Snd()) Snd().win(tier);
    if (!still) {
      if (global.MosjesWheelParty) global.MosjesWheelParty.go(c.el, tier);
      if (coins) countUp(c, c.el.querySelector('[data-count]'), coins);
    }
    hold(false);
    foot.querySelector('.primary').focus({ preventScroll: true });
    if (c.onWon) c.onWon();
  }
  /* The link to where the prize went (packs or the collection). */
  function goLink(w, prize) {
    const to = Face().goTo(w);
    if (!to) return '';
    return '<button type="button" class="btn big" data-wspin="go" data-to="' + to + '"' +
      (to === 'packs' ? ' data-pack="' + (prize.kind === 'pack' ? prize.pack : R().BONUS.pack) + '"' : '') + '>' +
      (to !== 'packs' ? 'See it' : prize.kind === 'pack' ? 'Open them' : 'Open Duure packs') + '</button>';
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
  global.addEventListener('resize', () => { if (cur) place(); });
  global.MosjesWheelShow = { open, close };
})(window, window.Shell, window.MosjesSave);
