/* Bench v2: what Home's Play button does. Play = another player, live (Gandalf, 14 Dec 2026). Not built yet, so it only
   says so. The live-play work replaces start(); #game/pvp calls it too. */
(function (global) {
  'use strict';
  global.MosjesPlayLive = { start() { global.UI.toast(global.UI.PVP_SOON); } };
})(window);
