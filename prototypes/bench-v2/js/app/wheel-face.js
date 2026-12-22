/* Bench v2 Daily spin: the markup (the wheel, the streak dots, the Home panel, what you won).
   Rules: wheel-rules.js; saving the prize: wheel.js; the full-screen show: wheel-show.js. Looks: css/screens/wheel.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const R = () => global.MosjesWheelRules;
  /* A colour per prize, so the slices you want stand out. */
  const FILL = { c150: '#2f2852', c250: '#4a3b85', c500: '#156a86', pack3: '#c02f45', pack5: '#a3247c', duure2: '#96700f', confetti: '#178a68', pot: '#ffd36e' };
  /* Prizes of the first big wheel (14 Dec, a few hours): a spin saved then still reads right that day. */
  const OLD = { pack: { kind: 'pack', pack: 'obby-crew', count: 1 }, duure: { kind: 'pack', pack: 'duure', count: 1 }, holo: { kind: 'card', finish: 'holo' } };
  const prizeOf = (id) => {
    const p = R().prize(id) || OLD[id], c = /^c(\d+)$/.exec(id || '');
    return p || (c ? { kind: 'coins', coins: +c[1] } : id === 'jackpot' ? { kind: 'coins', coins: 1000 } : null);
  };
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  /* The jackpot's amount, '…' until it is known. */
  const potText = () => { const n = global.MosjesPot.amount(); return n == null ? '…' : num(n); };
  const potLine = (cls) => '<p class="' + cls + '"><span class="pot-lbl">Jackpot</span><span class="pot-amt">' + (global.MosjesCoin ? global.MosjesCoin.icon('coin-s') : '') + '<b data-pot>' + potText() + '</b></span></p>';
  global.MosjesPot.follow(() => global.document.querySelectorAll('[data-pot]').forEach((n) => { n.textContent = potText(); }));
  const card = (id) => ((global.MOSJES_DECK || {}).cards || []).find((x) => x.id === id);
  const cardName = (id) => (card(id) ? card(id).name : id);

  /* The disc: each slice as wide as its chance. deg = its turn; labels only on the big wheel. */
  function disc(deg, labels) {
    const segs = R().segments();
    const stops = segs.map((s) => FILL[s.id] + ' ' + s.from + '% ' + s.to + '%').join(',');
    const lines = segs.map((s) => '<i class="wheel-cut" style="--a:' + (s.from * 3.6) + 'deg"></i>').join('');
    const names = labels ? segs.map((s) => '<span class="wheel-l l-' + s.id + (s.size < 5 ? ' thin' : '') + '" style="--a:' + ((s.from + s.to) * 1.8) + 'deg">' + esc(R().prize(s.id).label) + '</span>').join('') : '';
    return '<div class="wheel-disc" style="background:conic-gradient(' + stops + ');transform:rotate(' + deg + 'deg)">' + lines + names + '</div>';
  }
  const wheel = (deg, labels) => '<div class="wheel" aria-hidden="true">' + disc(deg, labels) + '<span class="wheel-hub"></span><span class="wheel-pin"></span></div>';

  /* The 7 dots of the streak; the last one is the Duure pack. lit = how many are filled. */
  function dots(lit) {
    let out = '';
    for (let i = 1; i <= R().STREAK; i++) out += '<i class="' + (i <= lit ? 'on' : '') + (i === R().STREAK ? ' gift' : '') + '"></i>';
    return '<div class="wheel-streak" data-wheel-streak="' + lit + '" role="img" aria-label="' + lit + ' of ' + R().STREAK + ' days in a row. Day ' + R().STREAK + ' gives ' + R().BONUS.count + ' free Duure packs.">' + out + '<span>' + R().BONUS.count + ' Duure packs</span></div>';
  }

  /* What you won, in words. w = p.daily.wheel */
  function won(w) {
    const p = prizeOf(w.prize);
    if (!p) return '';
    if (p.kind === 'pot') return 'the jackpot: ' + num(w.coins) + ' coins';
    if (p.kind === 'coins') return p.coins + ' coins';
    if (p.kind === 'card') return 'a Mint 10 ' + (p.finish === 'holo' ? 'Holo' : 'Confetti') + ' ' + esc(cardName(w.card));
    const name = p.pack === 'duure' ? 'Duure pack' : 'Eclipse Booster';
    return p.count === 1 ? 'a free ' + name : p.count + ' free ' + name + 's';
  }
  /* The 7th day's extra, in words. */
  const extra = () => R().BONUS.count + ' Duure packs';
  /* Where the prize went: a link there. */
  const goTo = (w) => {
    const p = prizeOf(w.prize);
    return (p && p.kind === 'pack') || w.bonus ? 'packs' : p && p.kind === 'card' ? 'collection' : '';
  };

  /* The panel on Home. me = Save.me(); today = 'YYYY-MM-DD'; foot = html under it. */
  function panel(me, today, foot) {
    const w = me.daily && me.daily.wheel, own = R().ready(w, today), ready = R().canSpin(me.daily, today), to = ready ? '' : goTo(w);
    /* Desktop Home: the pointer is on the left, so the resting turn is 270° on (handoff 08). */
    const left = global.matchMedia && global.matchMedia('(min-width: 1100px)').matches ? 270 : 0;
    const at = ready ? left : R().angle(R().middle(w.prize), 0) + left;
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
      '<div class="wheel-row"' + (ready ? ' data-wheel-open' : '') + '>' + wheel(at, false) + '<div class="wheel-side">' + side + '</div></div>' + next +
      dots(R().lit(w, today)) + (foot || '') + '</section>';
  }

  global.MosjesWheelFace = { wheel, dots, panel, won, goTo, card, extra, num, potLine, FILL };
})(window, window.Shell);
