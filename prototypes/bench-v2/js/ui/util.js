/* Bench v2 game screen: shared helpers. Classic script; everything hangs off window.UI. */
(function (UI, E, R) {
  'use strict';

  /* Where the card art lives, relative to this page (the repo's assets/). Change this one line for hosting. */
  UI.ART_BASE = '../../';

  UI.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  UI.art = (d) => (d.art ? UI.ART_BASE + d.art : null);

  /* A row of toggle buttons: options [[value, label], ...], the current value gets .on. */
  UI.seg = (name, options, current) => '<div class="seg" role="group">' + options.map(([val, label]) =>
    '<button data-do="' + name + '" data-v="' + val + '" class="' + (String(val) === String(current) ? 'on' : '') + '" aria-pressed="' + (String(val) === String(current)) + '">' + UI.esc(label) + '</button>').join('') + '</div>';

  UI.modeName = (mode) => (UI.st && UI.st.auto && mode === 'watch' ? 'Auto battle' : { bot: 'Player vs Bot', watch: 'Bot vs Bot', hot: 'Hot-seat', pvp: 'PVP' }[mode] || mode);   // Auto battle runs in 'watch' mode (3 Dec)
  UI.PVP_SOON = 'Coming soon: play a friend on their own phone.';

  /* A full card (renderCard) at a given width. */
  /* A card instance with a foil finish (your own Holo / Confetti copy) shows it; anim: the foil moves (the big pop-up). */
  UI.card = (instOrId, width, anim) => {
    const d = E.def(instOrId), finish = instOrId && typeof instOrId === 'object' ? instOrId.finish : null;
    return R.renderCard(d, { art: UI.art(d), width, finish: finish || undefined, anim: !!(finish && anim) });
  };

  /* Holo (js/holo.js): a card that tilts toward the pointer and catches the light (no pop-out in the game).
     holoCard = card + its own hover host (the sheets); holoFace = just the tilting card, for a button that is the host (the hand). */
  UI.holoCard = (instOrId, width) => {
    const d = E.def(instOrId), h = R.renderCard(d, { art: UI.art(d), width });
    return window.MosjesHolo ? window.MosjesHolo.card(h, d.id) : h;
  };
  UI.holoFace = (instOrId, width) => {
    const d = E.def(instOrId), h = R.renderCard(d, { art: UI.art(d), width });
    return window.MosjesHolo ? '<span class="holo-3d">' + window.MosjesHolo.layers(h, d.id) + '</span>' : h;
  };

  /* A Mosje in play as a board tile. extra: { width, active, them, target, dim } */
  UI.tile = (s, m, extra) => {
    const d = E.def(m);
    return R.renderTile(Object.assign({}, d, { hp: E.maxHp(m) }), Object.assign({
      uid: m.uid, art: UI.art(d), damage: m.damage, energy: m.energy.map(E.energySym),
      tools: m.tools.length, status: UI.status(s, m)
    }, extra));
  };

  /* The yellow status token on a tile. */
  UI.status = (s, m) => {
    const bits = [];
    const boost = (m.boosts || []).reduce((n, b) => n + b[1], 0);
    /* Sleutelpuntje: kept to two lines on a phone tile, so it doesn't cover the name. */
    if (boost) bits.push('+' + boost + (m.endDamage ? ', then ' + m.endDamage + ' dmg' : ' this turn'));
    if (m.cantRetreatOn >= s.turn) bits.push('Can’t retreat');
    const when = (t) => (t === s.turn ? ' this turn' : ' next turn');
    if (m.shieldOn >= s.turn) bits.push('No damage' + when(m.shieldOn));
    if (m.chillOn >= s.turn) bits.push('−20' + when(m.chillOn));
    if (m.hyperOn === s.turn && m.extraAttack) bits.push('Attacks twice');
    else if (m.crashOn >= s.turn || m.tiredOn >= s.turn) bits.push('Can’t attack' + when(m.crashOn >= s.turn ? m.crashOn : m.tiredOn));
    if (m.lock && m.lock.turn >= s.turn) bits.push('No ' + m.lock.name + when(m.lock.turn));
    if (m.nextBoost && m.nextBoost.turn >= s.turn) bits.push('+' + m.nextBoost.n + when(m.nextBoost.turn));
    if (m.movedUp && m.id === 'youri-speedrunner' && s.current === E.findMos(s, m.uid).p) bits.push('Moved up +30');
    return bits.join(' · ');
  };

  UI.pips = (cost) => cost.map(R.pip).join('');
  UI.hpLeft = (m) => E.hpLeft(m);

  let toastTimer = null;
  UI.toast = (msg) => {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  };

  /* Click delegation: data-do="name" calls handlers[name](el, event); a tile (data-mos) calls handlers.mos(uid, el). */
  UI.bind = (root, handlers) => {
    root.onclick = (ev) => {
      const el = ev.target.closest('[data-do], [data-mos]');
      if (!el || !root.contains(el) || el.disabled) return;
      const fn = el.dataset.do ? handlers[el.dataset.do] : handlers.mos;
      if (!fn) return;
      ev.preventDefault();
      if (el.dataset.do) fn(el, ev); else fn(el.dataset.mos, el);
    };
  };
})(window.UI = window.UI || {}, window.MosjesEngine, window.MosjesCards);
