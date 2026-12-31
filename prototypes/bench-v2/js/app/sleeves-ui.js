/* Bench v2: the Sleeve Studio, #sleeves (Gandalf, 31 Dec 2026: "good UX for this like Slab Studio, but for sleeves").
   Your best deck card in its sleeve, turn it over for the back you design; beside it how many you have, the back's print and two colours, the
   film on the front (free, saved as you tap) and which cards
   wear one. The rules are js/app/sleeves.js, the drawing js/app/sleeve-look.js, looks css/sleeves.css.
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
  let turned = false, slip = false;

  const deck = (p) => S().best(p).filter((x) => def(x.id));

  function stage(p, look) {
    const top = deck(p)[0] || { id: 'protector', copy: null };
    const card = L().html(face(top.id, top.copy, L().inner('var(--slv-w)')), look, { width: 'var(--slv-w)', turn: true, cls: (turned ? 'turned' : '') + (slip ? ' slip' : '') });
    return '<div class="slv-stage"><button type="button" class="slv-turn" data-sl="turn" aria-label="Turn the card over">' + global.MosjesHolo.wrap(card) + '</button>' +
      '<button type="button" class="btn small" data-sl="turn">' + (turned ? 'Show the front' : 'Show the back') + '</button></div>';
  }

  function stock(s) {
    const none = !s.left && !s.sleeved;
    const line = none ? 'A card in a sleeve takes no damage in battle.' : s.bare ? '<span class="slv-warn">' + s.bare + (s.bare === 1 ? ' card has' : ' cards have') + ' no sleeve</span>'
      : s.sleeved + (s.sleeved === 1 ? ' card is' : ' cards are') + ' in a sleeve';
    return '<section class="glass slv-panel"><div class="slv-stock"><p><b>' + (none ? 'No sleeves yet' : num(s.left) + ' spare') + '</b>' + line + '</p>' +
      '<button type="button" class="btn primary" data-sl="buy">Buy ' + C().count + ' · ' + coin() + ' ' + num(C().price) + '</button></div></section>';
  }

  function looks(p, look) {
    const pic = esc(global.MosjesCardIndex.thumbUrl(def('protector')));
    const fronts = L().FRONTS.map(([k, n]) => '<button type="button" class="slv-opt" data-front="' + k + '" aria-pressed="' + (k === look.front) + '">' +
      L().html('<img class="slv-art" src="' + pic + '" alt="">', Object.assign({}, look, { front: k }), { width: '52px' }) + n + '</button>').join('');
    const backs = L().BACKS.map(([k, n]) => {
      const b = L().back(Object.assign({}, look, { back: k }));
      return '<button type="button" class="slv-opt" data-back="' + k + '" aria-pressed="' + (k === look.back) + '"><i class="' + b.cls + '" style="' + b.style + '"></i>' + n + '</button>';
    }).join('');
    const dots = (part, label) => '<div class="slv-cols-row">' + L().COLOURS.map(([n, c]) => '<button type="button" class="slv-dot" data-' + part + '="' + c + '" style="--slc:' + c + '" title="' + n + '" aria-label="' + label + ': ' + n + '" aria-pressed="' + (c === look[part]) + '"><i></i></button>').join('') +
      '<label class="slv-dot own" title="Your own colour" aria-pressed="' + !L().COLOURS.some((c) => c[1] === look[part]) + '" style="--slc:' + look[part] + '"><i></i><input type="color" data-own="' + part + '" aria-label="' + label + ': your own colour" value="' + look[part] + '"></label></div>';
    return '<section class="glass slv-panel"><div><h2>Colour</h2>' + dots('colour', 'Colour') + '</div>' +
      '<div><h2>Front</h2><div class="slv-row" style="--n:3">' + fronts + '</div></div><div><h2>Back</h2><div class="slv-row" style="--n:4">' + backs + '</div></div>' +
      (look.back === 'plain' ? '' : '<div><h2>Print colour</h2>' + dots('ink', 'Print colour') + '</div>') + '</section>';
  }

  const set = (key, on, label, sub) => '<button type="button" class="slv-set" role="switch" aria-checked="' + on + '" data-sl="' + key + '"><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><i></i></button>';
  function who(p, s) {
    const picks = s.all ? '' : '<div class="slv-picks" role="group" aria-label="Cards that get a sleeve">' + deck(p).map((x) => '<button type="button" class="slv-pick" data-pick="' + esc(x.copy.uid) + '" aria-pressed="' + !!s.pick[x.copy.uid] +
      '" aria-label="' + esc(global.MosjesMarketUI ? global.MosjesMarketUI.cardName(x.id) : def(x.id).name) + '">' + face(x.id, { finish: x.copy.finish }, '76px') + '</button>').join('') + '</div>';
    return '<section class="glass slv-panel">' + set('all', s.all, 'Sleeve my whole deck', s.all ? '' : 'Tap the cards that get one') + picks +
      set('auto', s.auto, 'Buy more when I run out', num(C().price) + ' coins for ' + C().count) + '</section>';
  }

  function draw(el, focus) {
    const p = Save.me(), s = S().state(p), look = L().read(s.look);
    el.innerHTML = '<div class="shell-page sleeves-page">' + global.MosjesHead.bar({ title: 'Sleeve Studio', back: 'store', cls: 'slab-bar', coins: p.coins }) +
      '<div class="slv-cols">' + stage(p, look) + '<div class="slv-side">' + stock(s) + looks(p, look) + who(p, s) + '</div></div></div>';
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
      const t = ev.target.closest('[data-front],[data-back],[data-colour],[data-ink],[data-pick],[data-sl]');
      if (!t || !el.contains(t)) return;
      const d = t.dataset;
      if (d.front) { turned = false; return paint('front', d.front); }
      if (d.back) { turned = true; return paint('back', d.back); }
      if (d.colour) { turned = true; return paint('colour', d.colour); }   // the colour is on the back
      if (d.ink) { turned = true; return paint('ink', d.ink); }
      if (d.pick) return change((s) => { if (s.pick[d.pick]) delete s.pick[d.pick]; else s.pick[d.pick] = 1; }, '[data-pick="' + d.pick + '"]');
      if (d.sl === 'turn') {   // no redraw, so it turns smoothly
        turned = !turned;
        el.querySelector('.slv-stage .slv').classList.toggle('turned', turned);
        el.querySelector('.slv-stage .btn').textContent = turned ? 'Show the front' : 'Show the back';
      } else if (d.sl === 'buy') { const first = !S().has(Save.me()) || !S().state(Save.me()).sleeved; if (await buy() && el.querySelector('.sleeves-page')) { slip = first; turned = turned && !first; draw(el, '[data-sl=buy]'); } }
      else change((s) => {
        s[d.sl] = !s[d.sl];
        if (d.sl === 'all' && !s.all && !Object.keys(s.pick).length) deck(Save.me()).slice(0, 1).forEach((x) => { s.pick[x.copy.uid] = 1; });   // start with your best card
      }, '[data-sl=' + d.sl + ']');
    };
    /* Your own colour: only the sleeves on screen while you drag, saved when you let go. */
    el.oninput = (ev) => {
      const part = ev.target.dataset.own;
      if (!part) return;
      el.querySelectorAll('.slv, .slv-opt > i').forEach((x) => x.style.setProperty(part === 'ink' ? '--sli' : '--slc', ev.target.value));
      ev.target.parentNode.style.setProperty('--slc', ev.target.value);
    };
    el.onchange = (ev) => { const part = ev.target.dataset.own; if (part) turned = true; if (part) change((s) => { s.look = Object.assign(L().read(s.look), { [part]: ev.target.value }); }, '[data-own=' + part + ']'); };
  }

  function door(me) {
    const s = S().state(me), sub = !S().has(me) || (!s.left && !s.sleeved) ? 'Keep your cards from wearing' : s.bare ? s.bare + (s.bare === 1 ? ' card' : ' cards') + ' without a sleeve' : num(s.left) + ' spare';
    return '<a class="glass lk-door slv-door' + (S().has(me) && s.bare ? ' warn' : '') + '" href="#sleeves"><div><b>Sleeves</b><small>' + sub + '</small></div><span class="btn">Open</span></a>';
  }

  /* Game over: only what you need to know. sum = MosjesSleeves.battle().sum(). */
  function end(sum) {
    if (!sum || !(sum.held || sum.bare || sum.bought)) return '';
    const bits = [];
    if (sum.held) bits.push(sum.held + (sum.held === 1 ? ' card was' : ' cards were') + ' safe in a sleeve');
    if (sum.replaced) bits.push(sum.replaced + ' worn out, already replaced');
    if (sum.bought) bits.push(num(sum.bought) + ' new sleeves bought');
    if (!sum.short) return '<p class="wear-note slv-end">' + bits.join(' · ') + '</p>';
    return '<p class="wear-note slv-end"><span>' + bits.join(' · ') + '<b data-slv-short>' + (bits.length ? ' · ' : '') + sum.short + (sum.short === 1 ? ' card has' : ' cards have') + ' no sleeve</b></span>' +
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
    b.textContent = r && r.ok ? 'Sleeves are on' : (r && r.error) || 'Not bought';
    if (!r || !r.ok) return;
    const line = b.closest('.slv-end'), miss = line && line.querySelector('[data-slv-short]'), left = S().state(Save.me()).bare;
    if (miss && !left) miss.remove();
    const now = Array.from(global.document.querySelectorAll('.end-tile > *')).find((x) => / now$/.test(x.textContent));
    if (now) now.textContent = num(Save.me().coins) + ' now';
    if (global.MosjesSfx) global.MosjesSfx.cash();
  }, true);

  Shell.route('sleeves', { render, needsPlayer: true, leave() { turned = false; slip = false; } });
  const shop = global.MosjesNav && global.MosjesNav.NAV.find((n) => n.label === 'Shop');
  if (shop) shop.routes.push('sleeves');
  global.MosjesSleevesUI = { door, end, buy };
})(window, window.Shell, window.MosjesSave);
