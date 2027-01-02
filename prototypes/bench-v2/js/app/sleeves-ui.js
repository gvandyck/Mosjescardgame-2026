/* Bench v2: the Sleeve Studio, #sleeves (Gandalf, 31 Dec 2026: "good UX for this like Slab Studio, but for sleeves").
   Your best deck card in its sleeve, turn it over for the back you design; beside it how many you have, the back's print and two colours, the
   film on the front (free, saved as you tap) and the switch that puts your whole deck in them (never a part of it). The rules are js/app/sleeves.js, the drawing js/app/sleeve-look.js, looks css/sleeves.css.
   MosjesSleevesUI: door(me) = the way in (Shop, Edit deck); end(sum) = the line on the Game over screen; buy() = the pop-up. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const S = () => global.MosjesSleeves, L = () => global.MosjesSleeveLook, C = () => global.MosjesSinks.playSleeves;
  const num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const coin = () => global.MosjesCoin.icon('coin-s');
  const def = (id) => global.MOSJES_DECK.cards.find((c) => c.id === id);
  const face = (id, copy, width) => global.MosjesCards.renderCard(def(id), { art: def(id).art ? global.MosjesStore.art(def(id).art) : null, width,
    finish: copy && copy.finish !== 'normal' ? copy.finish : undefined, condition: copy ? copy.scores : undefined, anim: false });
  const LOW = 10;   // Game over says so when this few spare ones are left
  let tab = null;   // which set of backs is open; null = the one your back is in
  let turned = false, slip = false;

  const need = (n) => 'Your deck needs ' + n + ' more sleeve' + (n === 1 ? '' : 's');

  function stage(p, look) {
    const top = S().top(p) || { id: 'protector', copy: null };
    const card = L().html(face(top.id, top.copy, L().inner('var(--slv-w)')), look, { width: 'var(--slv-w)', turn: true, cls: (turned ? 'turned' : '') + (slip ? ' slip' : '') });
    return '<div class="slv-stage">' + global.MosjesHolo.wrap(card) +
      '<button type="button" class="btn small" data-sl="turn">Rotate</button></div>';   // only this button turns the card (Gandalf, 31 Dec 2026)
  }

  function stock(s) {
    const none = !s.left && !s.sleeved;
    const line = none ? 'A deck in sleeves takes no damage in battle.' : s.short ? '<span class="slv-warn">' + need(s.short) + '</span>'
      : s.sleeved ? 'Your whole deck is in sleeves' : 'Your deck is not in sleeves';
    return '<section class="glass slv-panel"><div class="slv-stock"><p><b>' + (none ? 'No sleeves yet' : num(s.left) + ' spare') + '</b>' + line + '</p>' +
      '<button type="button" class="btn primary" data-sl="buy">Buy ' + C().count + ' · ' + coin() + ' ' + num(C().price) + '</button></div></section>';
  }

  function looks(p, look) {
    const pic = esc(global.MosjesCardIndex.thumbUrl(def('protector')));
    const fronts = L().FRONTS.map(([k, n]) => '<button type="button" class="slv-opt" data-front="' + k + '" aria-pressed="' + (k === look.front) + '">' +
      L().html('<img class="slv-art" src="' + pic + '" alt="">', Object.assign({}, look, { front: k }), { width: '52px' }) + n + '</button>').join('');
    const level = global.MosjesLevel.of(p), sets = L().SETS, open = sets.find((x) => x[0] === tab) || sets.find((x) => x[2].some((b) => b[0] === look.back));
    const tabs = '<div class="seg slv-tabs" role="group" aria-label="Backs">' + sets.map(([k, n]) => '<button type="button" data-set="' + k + '" aria-pressed="' + (k === open[0]) + '" class="' + (k === open[0] ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
    const backs = open[2].map(([k, n, at]) => {
      const b = L().back(Object.assign({}, look, { back: k, level })), locked = at > level;
      return '<button type="button" class="slv-opt" data-back="' + k + '" aria-pressed="' + (k === look.back) + '"' + (locked ? ' disabled' : '') + '><i class="' + b.cls + '" style="' + b.style + '"></i><span>' + n + (locked ? '<small>Level ' + at + '</small>' : '') + '</span></button>';
    }).join('');
    const named = (v) => (L().COLOURS.find((x) => x[1] === v) || ['Your own'])[0];
    const dots = (part, label) => '<div class="slv-cols-row">' + L().COLOURS.map(([n, c]) => '<button type="button" class="slv-dot" data-' + part + '="' + c + '" style="--slc:' + c + '" title="' + n + '" aria-label="' + label + ': ' + n + '" aria-pressed="' + (c === look[part]) + '"><i></i></button>').join('') +
      (C().ownColour ? '<label class="slv-dot own" title="Your own colour" aria-pressed="' + !L().COLOURS.some((c) => c[1] === look[part]) + '" style="--slc:' + look[part] + '"><i></i><input type="color" data-own="' + part + '" aria-label="' + label + ': your own colour" value="' + look[part] + '"></label>' : '') + '</div>';
    return '<section class="glass slv-panel"><div><h2>Colour <small>' + named(look.colour) + '</small></h2>' + dots('colour', 'Colour') + '</div>' +
      '<div><h2>Front</h2><div class="slv-row" style="--n:3">' + fronts + '</div></div><div><h2>Back</h2>' + tabs + '<div class="slv-row' + (open[0] === 'ranks' ? ' wide' : '') + '" style="--n:4">' + backs + '</div></div>' +
      (look.back === 'plain' ? '' : '<div><h2>Print colour <small>' + named(look.ink) + '</small></h2>' + dots('ink', 'Print colour') + '</div>') + '</section>';
  }

  const set = (key, on, label, sub) => '<button type="button" class="slv-set" role="switch" aria-checked="' + on + '" data-sl="' + key + '"><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><i></i></button>';
  function who(s) {
    return '<section class="glass slv-panel">' + set('all', s.all, 'Sleeve my deck', 'All cards or none, so nobody can tell which card is next') +
      set('auto', s.auto, 'Buy more when I run out', num(C().price) + ' coins for ' + C().count) + '</section>';
  }

  function draw(el, focus) {
    const p = Save.me(), s = S().state(p), look = L().mine(p);
    el.innerHTML = '<div class="shell-page sleeves-page">' + global.MosjesHead.bar({ title: 'Sleeve Studio', back: 'store', cls: 'slab-bar', coins: p.coins }) +
      '<div class="slv-cols">' + stage(p, look) + '<div class="slv-side">' + stock(s) + looks(p, look) + who(s) + '</div></div></div>';
    slip = false;
    const f = focus && el.querySelector(focus);
    if (f) f.focus({ preventScroll: true });
  }

  /* How many packs? → paid. Resolves to true when something was bought. */
  async function buy() {
    const me = Save.me(), can = Math.min(C().maxPacks, Math.floor(me.coins / C().price));
    let n = 1;
    const yes = await global.MosjesConfirm.open({ title: 'Buy sleeves', ok: 'Buy',
      html: '<p class="slv-many">' + C().count + ' sleeves</p>' + (can ? global.MosjesQty.html('pack', 1) : '<p class="slv-warn" role="alert">You need ' + num(C().price - me.coins) + ' more coins.</p>'),
      onOpen(pop) {
        const b = pop.querySelector('[data-c=yes]');
        b.disabled = !can;
        const paint = (k) => { n = k; const t = 'Buy · ' + coin() + ' ' + num(k * C().price); if (b.innerHTML !== t) b.innerHTML = t; pop.querySelector('.slv-many').textContent = num(k * C().count) + ' sleeves'; };
        if (can) global.MosjesQty.wire(pop, () => can, paint); else paint(1);
      } });
    if (!yes) return false;
    let r = null;
    Save.changeMe((p) => { r = S().buy(p, n); });
    if (r && r.ok && global.MosjesSfx) global.MosjesSfx.cash();
    return !!(r && r.ok);
  }

  function render(el) {
    const change = (fn, focus) => { Save.changeMe((p) => { S().change(p, fn); }); draw(el, focus); };
    const paint = (part, v) => change((s) => { s.look = Object.assign(L().read(s.look), { [part]: v }); }, '[data-' + part + '="' + v + '"]');
    draw(el);
    el.onclick = async (ev) => {
      const t = ev.target.closest('[data-front],[data-back],[data-set],[data-colour],[data-ink],[data-sl]');
      if (!t || !el.contains(t)) return;
      const d = t.dataset;
      if (d.set) { tab = d.set; return draw(el, '[data-set=' + tab + ']'); }
      if (d.front) return paint('front', d.front);
      if (d.back) return paint('back', d.back);
      if (d.colour) return paint('colour', d.colour);
      if (d.ink) return paint('ink', d.ink);
      if (d.sl === 'turn') {   // no redraw, so it turns smoothly
        turned = !turned;
        el.querySelector('.slv-stage .slv').classList.toggle('turned', turned);
      } else if (d.sl === 'buy') { const first = !S().has(Save.me()) || !S().state(Save.me()).sleeved; if (await buy() && el.querySelector('.sleeves-page')) { slip = first; turned = turned && !first; draw(el, '[data-sl=buy]'); } }
      else change((s) => { s[d.sl] = !s[d.sl]; }, '[data-sl=' + d.sl + ']');
    };
    /* Your own colour: only the sleeves on screen while you drag, saved when you let go. */
    el.oninput = (ev) => {
      const part = ev.target.dataset.own;
      if (!part) return;
      el.querySelectorAll('.slv, .slv-opt > i').forEach((x) => x.style.setProperty(part === 'ink' ? '--sli' : '--slc', ev.target.value));
      ev.target.parentNode.style.setProperty('--slc', ev.target.value);
    };
    el.onchange = (ev) => { const part = ev.target.dataset.own; if (part) change((s) => { s.look = Object.assign(L().read(s.look), { [part]: ev.target.value }); }, '[data-own=' + part + ']'); };
  }

  function door(me) {
    const s = S().state(me), sub = !S().has(me) || (!s.left && !s.sleeved) ? 'Keep your cards from wearing' : s.short ? need(s.short) : s.sleeved ? 'Your deck is in sleeves · ' + num(s.left) + ' spare' : 'Your deck is not in sleeves';
    return '<a class="glass lk-door slv-door' + (S().has(me) && s.short ? ' warn' : '') + '" href="#sleeves"><div><b>Sleeves</b><small>' + sub + '</small></div><span class="btn">Open</span></a>';
  }

  /* Game over: only what you need to know. sum = MosjesSleeves.battle().sum(). */
  function end(sum) {
    if (!sum || !(sum.held || sum.short || sum.bought)) return '';
    const bits = [];
    if (sum.held) bits.push(sum.held + (sum.held === 1 ? ' card was' : ' cards were') + ' safe in sleeves');
    if (sum.replaced) bits.push(sum.replaced + ' worn out, already replaced');
    if (sum.bought) bits.push(num(sum.bought) + ' new sleeves bought');
    if (!sum.short && sum.left <= LOW) bits.push('only ' + sum.left + ' spare left');
    if (!sum.short) return '<p class="wear-note slv-end">' + bits.join(' · ') + '</p>';
    return '<p class="wear-note slv-end"><span>' + bits.join(' · ') + '<b data-slv-short>' + (bits.length ? ' · ' : '') + need(sum.short) + '</b></span>' +
      '<button type="button" class="btn small" data-sleeve-refill>Buy ' + C().count + ' · ' + coin() + ' ' + num(C().price) + '</button></p>';
  }
  /* The refill button works inside any pop-up, whoever drew it: one tap, and you can play on. */
  global.document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-sleeve-refill]');
    if (!b || b.disabled) return;
    ev.preventDefault(); ev.stopPropagation();
    let r = null;
    Save.changeMe((p) => { r = S().buy(p, 1); });
    b.disabled = true;
    b.textContent = r && r.ok ? 'Your deck is in sleeves' : (r && r.error) || 'Not bought';
    if (!r || !r.ok) return;
    const line = b.closest('.slv-end'), miss = line && line.querySelector('[data-slv-short]'), left = S().state(Save.me()).short;
    if (miss && !left) miss.remove();
    const now = Array.from(global.document.querySelectorAll('.end-tile > *')).find((x) => / now$/.test(x.textContent));
    if (now) now.textContent = num(Save.me().coins) + ' now';
    if (global.MosjesSfx) global.MosjesSfx.cash();
  }, true);

  Shell.route('sleeves', { render, needsPlayer: true, leave() { tab = null; turned = false; slip = false; } });
  const shop = global.MosjesNav && global.MosjesNav.NAV.find((n) => n.label === 'Shop');
  if (shop) shop.routes.push('sleeves');
  global.MosjesSleevesUI = { door, end, buy };
})(window, window.Shell, window.MosjesSave);
