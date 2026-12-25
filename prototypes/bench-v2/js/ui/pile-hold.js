/* Bench v2 battle: cards that are still flying (js/ui/fx-pile.js). The engine already moved them, but the board waits:
   a Welloe pile shows a card, and counts it, only when it lands; a drawn card shows in the hand when it arrives.
   Nothing is held with Animations off or reduced motion: then the numbers just change. */
(function (UI) {
  'use strict';
  let held = {}, timers = [];

  UI.pileHeld = (uid) => !!held[uid];
  UI.pileHold = function (uid) { held[uid] = true; };
  /* A player's Welloe pile as the board shows it now: without the cards still in the air. */
  UI.pileShown = (s, p) => s.players[p].discard.filter((c) => !held[c.uid]);

  /* Draw one Welloe pile again, in place (the number changes when a card lands). */
  UI.pileRefresh = function (p) {
    const s = UI.st && (UI.st.held || UI.st.g), app = document.getElementById('app');
    if (!s || !app) return;
    app.querySelectorAll('[data-pile="wel"][data-p="' + p + '"]').forEach((el) => { el.outerHTML = UI.welloePile(s, p); });
  };

  /* A card landed. */
  UI.pileLand = function (uid, p) {
    if (!held[uid]) return;
    delete held[uid];
    if (p !== null && p !== undefined) UI.pileRefresh(p);
    const app = document.getElementById('app');
    if (app) app.querySelectorAll('.handbtn.coming').forEach((el) => { if (el.dataset.uid === uid) el.classList.remove('coming'); });
  };
  UI.pileLater = function (ms, fn) { timers.push(setTimeout(fn, Math.max(0, ms))); };

  /* Everything lands at once: a new action, a new game, leaving the game (called from UI.clearFx). */
  UI.pileHoldClear = function () {
    timers.forEach(clearTimeout); timers = [];
    if (!Object.keys(held).length) return;
    held = {};
    const s = UI.st && (UI.st.held || UI.st.g), app = document.getElementById('app');
    if (!s || !app) return;
    s.players.forEach((pl, p) => UI.pileRefresh(p));
    app.querySelectorAll('.handbtn.coming').forEach((el) => el.classList.remove('coming'));
  };
})(window.UI);
