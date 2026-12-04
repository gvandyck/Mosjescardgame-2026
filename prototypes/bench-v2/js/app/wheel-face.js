/* Bench v2 Daily spin: the markup (the wheel, the panel). Rules: wheel-rules.js; spinning and prizes: wheel.js. Looks: css/screens/wheel.css. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const R = () => global.MosjesWheelRules;
  const COLORS = ['#2a2440', '#3a2f5c'];   // two glass purples, turn about
  const BIG = { holo: 'var(--ui-coin)', pack: 'var(--brand-red)', c200: 'var(--ui-coin)' };
  const cardName = (id) => { const c = ((global.MOSJES_DECK || {}).cards || []).find((x) => x.id === id); return c ? c.name : id; };

  /* The disc: equal slices (the odds are in the rules, not in the slice sizes), the label in each slice. deg = its turn. */
  function disc(deg) {
    const P = R().PRIZES, s = 360 / P.length;
    const stops = P.map((p, i) => (BIG[p.id] ? 'color-mix(in srgb, ' + BIG[p.id] + ' 55%, #2a2440)' : COLORS[i % 2]) + ' ' + (i * s) + 'deg ' + ((i + 1) * s) + 'deg').join(',');
    const labels = P.map((p, i) => '<span class="wheel-l' + (BIG[p.id] ? ' big' : '') + '" style="--a:' + ((i + 0.5) * s) + 'deg">' + esc(p.label) + '</span>').join('');
    return '<div class="wheel" aria-hidden="true"><span class="wheel-pin"></span>' +
      '<div class="wheel-disc" style="background:conic-gradient(' + stops + ');transform:rotate(' + deg + 'deg)">' + labels +
      '<span class="wheel-hub"></span></div></div>';
  }

  /* What you won, in words. w = p.daily.wheel */
  function won(w) {
    const p = R().prize(w.prize);
    if (!p) return '';
    if (p.kind === 'coins') return p.coins + ' coins';
    if (p.kind === 'pack') return 'a free Obby Crew Booster pack';
    return 'a Holo ' + esc(cardName(w.card));
  }
  const more = (w) => {
    const p = R().prize(w.prize);
    return p && p.kind === 'pack' ? ' <a href="#packs">Open it</a>' : p && p.kind === 'holo' ? ' <a href="#collection">See it</a>' : '';
  };

  /* The whole panel. me = Save.me(); today = 'YYYY-MM-DD'; fresh = you just spun (says "You won"); foot = html under it. */
  function panel(me, today, fresh, foot) {
    const w = me.daily && me.daily.wheel, ready = R().ready(w, today);
    const at = ready ? 0 : R().angle(Math.max(0, R().PRIZES.findIndex((p) => p.id === w.prize)), 0, 0.5);
    const side = ready
      ? '<p class="wheel-msg">One free spin every day.</p><button class="btn primary big wheel-go" data-wheel-spin>Spin</button>'
      : '<p class="wheel-msg" data-wheel-won>' + (fresh ? '<b>You won ' + won(w) + '!</b>' : 'Today you won <b>' + won(w) + '</b>.') + more(w) + '</p>' +
        '<p class="wheel-next">Come back tomorrow<br><span>New spin in <b data-wheel-clock>' + R().clock(R().msToMidnight(global.MosjesWheel.now())) + '</b></span></p>';
    return '<section class="glass dpanel dwheel" data-wheel="' + (ready ? 'ready' : 'done') + '">' +
      '<div class="dpanel-hd"><h3>Daily spin</h3><span class="chip soon-chip">1 free spin a day</span></div>' +
      '<div class="wheel-row">' + disc(at) + '<div class="wheel-side">' + side + '</div></div>' +
      '<p class="dmuted wheel-odds">Mostly 10 to 50 coins. Sometimes a booster pack. Rarely 200 coins or a Holo card.</p>' +
      (foot || '') + '</section>';
  }

  global.MosjesWheelFace = { disc, panel, won };
})(window, window.Shell);
