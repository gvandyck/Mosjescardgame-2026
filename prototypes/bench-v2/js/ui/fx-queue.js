/* Bench v2 (Phase 75, plan 75-02): the effects queue and runner (D-08).
   UI.dispatch calls UI.queueFx BEFORE the innerHTML render (detectors diff prev/next and see the old DOM via UI.fxCapture)
   and UI.playFx AFTER it (players build on the new DOM). The engine stays instant; only playback queues.
   The bot and UI.tick wait while UI.fxBusy(). Off / reduced motion queue nothing (D-11).
   Tests: UI.fxHold(true) freezes every moment (fx.after does nothing), UI.fxSkip() ends the current one. */
(function (UI) {
  'use strict';
  const detectors = [];
  const players = {};
  let cur = null; // ctx of the moment playing now

  UI.fxQueue = [];
  UI.fxLog = [];
  UI.fxLingers = [];
  UI.fxOn = false;
  UI.fxNow = null;
  UI.fxGen = 0;
  UI.fxHolding = false;

  const layer = () => document.getElementById('fx');
  const log = (kind) => { UI.fxLog.push(kind); if (UI.fxLog.length > 300) UI.fxLog.splice(0, UI.fxLog.length - 300); };

  UI.fxDetect = function (order, fn) { detectors.push({ order: +order || 0, fn }); detectors.sort((a, b) => a.order - b.order); };
  UI.fxPlayer = function (kind, fn) { players[kind] = fn; };
  UI.fxBusy = () => UI.fxOn || UI.fxQueue.length > 0;
  UI.fxHold = function (on) { UI.fxHolding = !!on; };

  function cleanup(ctx) {
    UI.fxGen++;
    ctx.timers.forEach(clearTimeout);
    ctx.els.forEach((el) => el.remove());
    ctx.cls.forEach((pair) => pair[0].classList.remove(pair[1]));
    ctx.els = []; ctx.cls = []; ctx.timers = [];
    if (ctx.end) ctx.end();
    const l = layer();
    if (l) { l.classList.remove('block'); delete l.dataset.fx; }
  }

  function next() {
    const m = UI.fxQueue.shift();
    const l = layer();
    if (!m) {
      cur = null; UI.fxOn = false; UI.fxNow = null;
      if (l) delete l.dataset.fx;
      UI.tick();
      return;
    }
    UI.fxOn = true; UI.fxNow = m;
    if (l) l.dataset.fx = m.kind;
    const player = players[m.kind];
    if (!player) { next(); return; }
    const ctx = { gen: ++UI.fxGen, els: [], cls: [], timers: [], ended: false };
    ctx.done = () => { if (ctx.ended) return; ctx.ended = true; cleanup(ctx); cur = null; next(); };
    cur = ctx;
    try { const fx = UI.fxApi(m, ctx); UI.fxStand(m, fx); UI.fxDiceWait(m, ctx); player(m, fx); } catch (e) {
      console.warn('fx: the ' + m.kind + ' moment failed: ' + (e && e.message));
      ctx.done();
    }
  }

  UI.clearFx = function () {
    if (UI.pileHoldClear) UI.pileHoldClear();   // cards still flying to a pile land at once (js/ui/pile-hold.js)
    if (cur) { cur.ended = true; cleanup(cur); cur = null; }
    UI.fxGen++;
    UI.fxQueue = [];
    UI.fxDiceShow();
    UI.fxLingers.forEach((el) => el.remove());
    UI.fxLingers = [];
    const l = layer();
    if (l) { l.innerHTML = ''; l.classList.remove('block'); delete l.dataset.fx; }
    UI.fxOn = false;
    UI.fxNow = null;
  };

  UI.queueFx = function (prev, nextState, action, actor) {
    if (UI.animMode() === 'off') { if (UI.fxBusy()) UI.clearFx(); return; }
    UI.clearFx(); // a new dispatch finishes the old moment at once
    document.documentElement.style.setProperty('--fx-k', String(UI.fxK()));
    const cap = UI.fxCapture();
    detectors.forEach((d) => {
      let out = [];
      try { out = d.fn(prev, nextState, action, actor, cap) || []; } catch (e) { console.warn('fx: a detector failed: ' + (e && e.message)); out = []; }
      out.forEach((m) => { if (m && m.kind) { UI.fxQueue.push(m); log(m.kind); } });
    });
  };

  UI.playFx = function () { if (!UI.fxOn && UI.fxQueue.length) next(); };

  UI.fxRun = function (moments) {
    (moments || []).forEach((m) => { if (m && m.kind) { UI.fxQueue.push(m); log(m.kind); } });
    UI.playFx();
  };

  UI.fxSkip = function () {
    if (cur) cur.done();
    else if (UI.fxQueue.length) next();
  };

  const l0 = layer();
  if (l0) l0.addEventListener('click', () => { if (l0.classList.contains('block')) UI.fxSkip(); });
})(window.UI);
