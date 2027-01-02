/* Bench v2 (Phase 75, plan 75-02): the effects API.
   UI.fxCapture measures the OLD board (before the innerHTML render) so moments can fly from where things were.
   UI.fxApi(moment, ctx) is the helper object every moment player gets (fx.add / fx.after / fx.done ...).
   ctx is owned by the runner (fx-queue.js): { gen, els: [], cls: [], timers: [], lingers: [], done() }.
   T-75-03: fx.add only takes markup built by UI.tile / UI.card / UI.esc; plain words and numbers go through fx.text. */
(function (UI) {
  'use strict';
  const rectOf = (el) => (el ? el.getBoundingClientRect() : null);

  UI.fxCapture = function () {
    const app = document.getElementById('app');
    const cap = { tiles: {}, hand: {}, avatarThem: null, place: null, places: {}, piles: { deck: {}, wel: {} }, viewer: UI.st ? UI.st.viewer : 0 };
    if (!app) return cap;
    app.querySelectorAll('[data-mos]').forEach((el) => { cap.tiles[el.dataset.mos] = UI.flatRect(el); });   // without the card's tilt (js/ui/tilt.js)
    app.querySelectorAll('.hand [data-uid], .ddrag[data-uid]').forEach((el) => { cap.hand[el.dataset.uid] = el.getBoundingClientRect(); });
    cap.avatarThem = rectOf(app.querySelector('.bar.top .foefan i:last-child') || app.querySelector('.bar.top .av'));   // their cards come out of their small hand
    /* Each player has a Place slot, a deck and a Welloe pile (by player number). cap.place: the slot with the Place on it. */
    app.querySelectorAll('[data-place]').forEach((el) => { cap.places[el.dataset.place] = UI.flatRect(el.querySelector('.dplacecard')) || el.getBoundingClientRect(); });
    app.querySelectorAll('[data-pile]').forEach((el) => { cap.piles[el.dataset.pile][el.dataset.p] = el.getBoundingClientRect(); });
    cap.place = UI.flatRect(app.querySelector('.dplacecard')) || cap.places[cap.viewer] || null;
    return cap;
  };

  function place(el, rect) {
    if (!rect) return;
    el.style.position = 'fixed';
    el.style.left = rect.left + 'px';
    el.style.top = rect.top + 'px';
    el.style.width = rect.width + 'px';
    el.style.height = rect.height + 'px';
  }

  UI.fxApi = function (moment, ctx) {
    const app = document.getElementById('app');
    const layer = document.getElementById('fx');
    const live = () => ctx.gen === UI.fxGen;
    const make = (cls, rect) => {
      const el = document.createElement('div');
      el.className = cls || '';
      place(el, rect);
      if (layer) layer.appendChild(el);
      ctx.els.push(el);
      return el;
    };
    const fx = {
      app, layer, moment, k: UI.fxK(),
      ms: (name) => UI.fxMs(name),
      tile: (uid) => (app ? app.querySelector('[data-mos="' + uid + '"]') : null),
      slot: (p, where) => {
        const side = p === UI.st.viewer ? 'you' : 'them';
        return rectOf(app && app.querySelector(where === 'bench' ? '.zone.' + side + ' .bench, .dbench.' + side : '.zone.' + side + ' .activeRow, .dact.' + side));   // phone / desktop board
      },
      rect: rectOf,
      add: (cls, html, rect) => { const el = make(cls, rect); el.innerHTML = html || ''; return el; },
      text: (cls, text, rect) => { const el = make(cls, rect); el.textContent = text == null ? '' : String(text); return el; },
      cls: (el, name) => { if (el) { el.classList.add(name); ctx.cls.push([el, name]); } return el; },
      vars: (el, obj) => { if (el) Object.keys(obj || {}).forEach((key) => el.style.setProperty(key, String(obj[key]))); return el; },
      after: (ms, fn) => {
        if (UI.fxHolding) return null;
        const t = setTimeout(() => { if (live() && !UI.fxHolding) fn(); }, Math.max(0, ms || 0));
        ctx.timers.push(t);
        return t;
      },
      linger: (el, ms) => {
        const i = ctx.els.indexOf(el);
        if (i >= 0) ctx.els.splice(i, 1);
        UI.fxLingers.push(el);
        setTimeout(() => { el.remove(); const j = UI.fxLingers.indexOf(el); if (j >= 0) UI.fxLingers.splice(j, 1); }, Math.max(0, ms || 0));
        return el;
      },
      block: (on) => { if (layer) layer.classList.toggle('block', !!on); },
      buzz: (pattern) => UI.buzz(pattern),
      done: () => { if (live()) ctx.done(); }
    };
    return fx;
  };
})(window.UI);
