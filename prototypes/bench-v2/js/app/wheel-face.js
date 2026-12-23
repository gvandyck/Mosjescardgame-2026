/* Bench v2 Daily spin: the markup (the wheel, the streak dots, the Home panel, what you won).
   Rules: wheel-rules.js; saving the prize: wheel.js; the drawing: wheel-draw.js; the full-screen show: wheel-show.js.
   Looks: css/screens/wheel.css. On Home the wheel shows only its outer ring and the closed shutter: the inner wheel is a surprise. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const R = () => global.MosjesWheelRules, D = () => global.MosjesWheelDraw;
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  /* The jackpot's amount, '…' until it is known. */
  const potText = () => { const n = global.MosjesPot.amount(); return n == null ? '…' : num(n); };
  const potLine = (cls) => '<p class="' + cls + '"><span class="pot-amt"><b data-pot>' + potText() + '</b></span><span class="pot-lbl">Jackpot</span></p>';
  /* The jackpot number follows the pot, except while a spin that may win it is on its way (the show holds it until it stops). */
  global.MosjesPot.follow(() => {
    const doc = global.document;
    if (!doc || doc.documentElement.dataset.potHold) return;
    doc.querySelectorAll('[data-pot]').forEach((n) => { n.textContent = potText(); });
  });
  const card = (id) => ((global.MOSJES_DECK || {}).cards || []).find((x) => x.id === id);
  const cardName = (id) => (card(id) ? card(id).name : id);
  /* The prize of a saved spin: the outer one, or on BONUS the inner one (wheel.inner). Old saves have no inner. */
  /* Prizes of the first big wheel (14 Dec, a few hours): a spin saved then still reads right that day. */
  const OLD = { pack: { kind: 'pack', pack: 'obby-crew', count: 1 }, duure: { kind: 'pack', pack: 'duure', count: 1 }, holo: { kind: 'card', finish: 'holo' } };
  const outerOf = (id) => {
    const c = /^c(\d+)$/.exec(id || '');
    return R().prize(id) || OLD[id] || (c ? { kind: 'coins', coins: +c[1] } : id === 'jackpot' ? { kind: 'coins', coins: 1000 } : null);
  };
  const prizeOf = (w) => (w.prize === 'bonus' ? R().innerPrize(w.inner) : outerOf(w.prize));
  const FINISH_NAME = { confetti: 'Confetti', dubbel: 'Fuzzy', wavey: 'Wavey' };

  /* The wheel's disc (the outer ring, turned to deg), the shutter over the middle, the hub and the pointer. */
  const wheel = (deg, labels, left) => '<div class="wheel" aria-hidden="true"><div class="wheel-disc" style="transform:rotate(' + deg + 'deg)">' +
    D().outer(labels, left) + '</div><div class="wheel-cover">' + D().shutter() + '</div><span class="wheel-hub"></span><span class="wheel-pin"></span></div>';

  /* The 7 dots of the streak; the last one is the Duure pack. lit = how many are filled. */
  function dots(lit) {
    let out = '';
    for (let i = 1; i <= R().STREAK; i++) out += '<i class="' + (i <= lit ? 'on' : '') + (i === R().STREAK ? ' gift' : '') + '"></i>';
    return '<div class="wheel-streak" data-wheel-streak="' + lit + '" role="img" aria-label="' + lit + ' of ' + R().STREAK + ' days in a row. Day ' + R().STREAK + ' gives ' + R().BONUS.count + ' free Duure packs.">' + out + '<span>' + R().BONUS.count + ' Duure packs</span></div>';
  }

  /* What you won, in words. w = p.daily.wheel */
  function won(w) {
    const p = prizeOf(w);
    if (!p) return '';
    if (p.kind === 'pot') return 'the jackpot: ' + num(w.coins) + ' coins';
    if (p.kind === 'coins') return num(p.coins) + ' coins';
    if (p.kind === 'card') return 'a Mint 10 ' + (FINISH_NAME[p.finish] || 'Confetti') + ' ' + esc(cardName(w.card));
    if (p.pack === 'duure') return p.count === 1 ? 'a Duure pack' : num(p.count) + ' Duure packs';
    return p.count === 1 ? 'a free Eclipse Booster' : p.count + ' free Eclipse Booster packs';
  }
  /* The 7th day's extra, in words. */
  const extra = () => R().BONUS.count + ' Duure packs';
  /* Where the prize went: a link there. */
  const goTo = (w) => {
    const p = prizeOf(w);
    return (p && p.kind === 'pack') || w.bonus ? 'packs' : p && p.kind === 'card' ? 'collection' : '';
  };

  /* The panel on Home. me = Save.me(); today = 'YYYY-MM-DD'; foot = html under it. */
  function panel(me, today, foot) {
    const w = me.daily && me.daily.wheel, own = R().ready(w, today), ready = R().canSpin(me.daily, today), to = ready ? '' : goTo(w);
    /* Desktop Home: the pointer is on the left, so the resting turn is 270° on (handoff 08). */
    const left = global.matchMedia && global.matchMedia('(min-width: 1100px)').matches;
    const at = ready ? (left ? 270 : 0) : R().angle(R().middle(w.prize), 0) + (left ? 270 : 0);
    const side = ready
      ? '<button class="btn big wheel-go" data-wheel-spin>' + (own ? 'Spin' : 'Extra spin') + '</button>'
      : '<p class="wheel-msg" data-wheel-won>Today you won <b>' + won(w) + '</b>' + (w.bonus ? ' and <b>' + extra() + '</b>' : '') + '.' +
          (to ? ' <a href="#' + to + '">' + (to === 'packs' ? 'Open it' : 'See it') + '</a>' : '') + '</p>';
    /* The timer line under the wheel (one for every width). On the wide Lobby the side text and the streak dots are hidden
       (css/screens/lobby-wide.css): the wheel itself is the button, and the details show in the spin pop-up. */
    const next = ready ? '<p class="wheel-next">Tap the wheel to spin</p>'
      : '<p class="wheel-next">New spin in <b data-wheel-clock>' + R().clock(R().msToMidnight(global.MosjesWheel.now())) + '</b></p>';
    return '<section class="glass dpanel dwheel" data-wheel="' + (ready ? 'ready' : 'done') + '">' +
      '<div class="dpanel-hd"><h3>Daily spin</h3>' + potLine('wheel-pot') + '</div>' +
      '<div class="wheel-row"' + (ready ? ' data-wheel-open' : '') + '>' + wheel(at, false, left) + '<div class="wheel-side">' + side + '</div></div>' + next +
      dots(R().lit(w, today)) + (foot || '') + '</section>';
  }

  global.MosjesWheelFace = { wheel, dots, panel, won, goTo, prizeOf, extra, num, potLine, cardName, FINISH_NAME };
})(window, window.Shell);
