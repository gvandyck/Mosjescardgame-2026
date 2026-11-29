/* Bench v2 app shell: the game as a route, then start the router. Loaded last. */
(function (global, Shell, UI) {
  'use strict';
  /* #game shows the game's own #app. Entering opens the start screen unless a game is already running;
     leaving stops the game (bot, pop-ups, sheets). No player needed yet: screen 4 links the game to the profile. */
  Shell.route('game', {
    game: true,
    enter: () => { if (!UI.st.g && UI.st.sheetOpen !== 'start') UI.showStart(); },
    leave: () => UI.leaveGame()
  });
  Shell.boot();
})(window, window.Shell, window.UI);
