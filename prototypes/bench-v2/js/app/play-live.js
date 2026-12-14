/* Bench v2: what Home's Play button does. Play = another player, live (Gandalf, 14 Dec 2026): the "Play a friend" screen
   (js/app/live/live-screen.js). #game/pvp calls it too. */
(function (global) {
  'use strict';
  global.MosjesPlayLive = { start() { global.Shell.go('play'); } };
})(window);
