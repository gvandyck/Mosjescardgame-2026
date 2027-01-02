/* Bench v2 game screen: shared helpers. Classic script; everything hangs off window.UI. */
(function (UI, E, R) {
  'use strict';

  /* Where the card art lives, relative to this page (the repo's assets/). Change this one line for hosting. */
  UI.ART_BASE = '../../';

  UI.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  UI.art = (d) => (d.art ? UI.ART_BASE + d.art : null);

  UI.num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 41.500: a dot per thousand, like the rest of the game

  /* A row of toggle buttons: options [[value, label], ...], the current value gets .on. */
  UI.seg = (name, options, current) => '<div class="seg" role="group">' + options.map(([val, label]) =>
    '<button data-do="' + name + '" data-v="' + val + '" class="' + (String(val) === String(current) ? 'on' : '') + '" aria-pressed="' + (String(val) === String(current)) + '">' + UI.esc(label) + '</button>').join('') + '</div>';

  UI.modeName = (mode) => (UI.st && UI.st.auto && mode === 'watch' ? 'Auto battle' : { bot: 'Player vs Bot', watch: 'Bot vs Bot', hot: 'Hot-seat', pvp: 'PVP' }[mode] || mode);   // Auto battle runs in 'watch' mode (3 Dec)

  /* A full card (renderCard) at a given width. */
  /* A card instance with a foil finish (your own Holo / Confetti copy) shows it; anim: the foil moves (the big pop-up). */
  UI.card = (instOrId, width, anim) => {
    const d = E.def(instOrId), finish = instOrId && typeof instOrId === 'object' ? instOrId.finish : null;
    return UI.sleeve((w) => R.renderCard(d, { art: UI.art(d), width: w, finish: finish || undefined, anim: !!(finish && anim) }), instOrId, width);
  };

  /* Holo (js/holo.js): a card that tilts toward the pointer and catches the light (no pop-out in the game).
     holoCard = card + its own hover host (the sheets), with the ability on it: a card you open says everything (Gandalf, 24 Dec); holoFace = just the tilting card, for a button that is the host (the hand). */
  UI.holoCard = (instOrId, width) => {
    const d = E.def(instOrId), one = (w) => R.renderCard(d, { art: UI.art(d), width: w, ability: true });
    if (UI.sleeveOf(instOrId)) return window.MosjesHolo.wrap(UI.sleeve(one, instOrId, width));   // the light is on the plastic
    return window.MosjesHolo ? window.MosjesHolo.card(one(width), d.id) : one(width);
  };
  UI.holoFace = (instOrId, width) => {
    const d = E.def(instOrId), one = (w) => R.renderCard(d, { art: UI.art(d), width: w }), h = one(width);
    if (UI.sleeveOf(instOrId)) return '<span class="holo-3d">' + UI.sleeve(one, instOrId, width) + '</span>';
    return window.MosjesHolo ? '<span class="holo-3d">' + window.MosjesHolo.layers(h, d.id) + '</span>' : h;
  };

  /* HP left in percent: the width of the HP bar on a tile. */
  UI.hpPct = (m) => Math.max(0, E.hpLeft(m)) / E.maxHp(m) * 100;

  /* A Mosje in play as a board tile. extra: { width, active, them, target, dim } */
  UI.tile = (s, m, extra) => {
    const d = E.def(m);
    return R.renderTile(Object.assign({}, d, { hp: E.maxHp(m) }), Object.assign({
      uid: m.uid, art: UI.art(d), damage: m.damage, energy: E.energySyms(m.energy),
      tools: m.tools.length, subs: E.subsLeft ? E.subsLeft(m) : 0, status: UI.status(s, m), sleeve: UI.sleeveTile(m)
    }, extra));
  };

  /* The yellow status token on a tile. */
  /* The retreat button. Circuit Zandvoort: a switch with a West is free; next to a normal retreat it says so. */
  UI.retreatLabel = function (ri, m, unit) {
    const cost = (ri.ok ? ri.cost : E.retreatCost(m)) + (unit || '');
    if (!ri.circuit) return 'Retreat · ' + (ri.arcade ? 'free (Arcade)' : cost);
    return ri.free.length === ri.targets.length ? 'Switch · free (Circuit Zandvoort)' : 'Retreat · ' + cost + ', with a West free';
  };
  UI.status = (s, m) => {
    const bits = [];
    const boost = (m.boosts || []).reduce((n, b) => n + b[1], 0);
    const found = E.findMos(s, m.uid), pl = found && s.players[found.p];
    const off = !!pl && E.handsOff(s, pl);   /* Afblijven! */
    const later = m.endDamage && !off ? ', then ' + m.endDamage + ' dmg' : '';
    const hyper = m.hyperOn === s.turn && m.extraAttack;
    /* Sloepoe, Monsteros: kept to two lines on a phone tile, so it doesn't cover the name. */
    if (m.energy.some((e) => e.all)) bits.push('Any attack');
    if (boost) bits.push('+' + boost + (later || ' this turn'));
    if (m.cantRetreatOn >= s.turn) bits.push('Can’t retreat');
    const when = (t) => (t === s.turn ? ' this turn' : ' next turn');
    if (m.shieldOn >= s.turn) bits.push('No damage' + when(m.shieldOn));
    if (m.chillOn >= s.turn) bits.push('−' + E.chillCut(m) + when(m.chillOn));
    if (hyper) bits.push('Attacks ' + E.hyperN(m) + (boost ? '' : later));
    else if (m.pizzaOn === s.turn) bits.push('Can’t attack this turn');
    else if (m.crashOn >= s.turn || m.tiredOn >= s.turn) bits.push('Can’t attack' + when(m.crashOn >= s.turn ? m.crashOn : m.tiredOn));
    if (m.oleOn >= s.turn) bits.push('Can’t attack' + when(m.oleOn));
    if (m.lock && m.lock.turn >= s.turn) bits.push('No ' + m.lock.name + when(m.lock.turn));
    if (m.nextBoost && m.nextBoost.turn >= s.turn) bits.push('+' + m.nextBoost.n + when(m.nextBoost.turn));
    if (m.movedUp && m.id === 'youri-speedrunner' && s.current === E.findMos(s, m.uid).p) bits.push('Moved up +30');
    if (later && !boost && !hyper) bits.push(m.endDamage + ' dmg at turn end');
    if (pl && pl.dose && pl.active === m) bits.push('Next Substance ×2');   // Dubbele Dosis waits
    /* A full token covers the name: then Bank tiles and the tile's details still say it. */
    if (off && bits.length < 2) bits.push('Hands off');
    /* Several at once: the shorter wording keeps the name readable. */
    const text = bits.join(' · ');
    return bits.length > 1 ? text.replace('Attacks twice', '2× attack').replace('Attacks 3 times', '3× attack') : text;
  };

  UI.pips = (cost) => cost.map(R.pip).join('');
  UI.hpLeft = (m) => E.hpLeft(m);

  let toastTimer = null;
  UI.toast = (msg, ms) => {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms || 2600);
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
