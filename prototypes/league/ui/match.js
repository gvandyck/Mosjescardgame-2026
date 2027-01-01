/* League try-out: your match, live on the game's own battle board (board/board.html in a frame over the page).
   U.match(el, live, done): live = { seed, names, ids, boosts, faces }; done() at the end or on Skip. Gives back a stop function. */
(function (G) {
  'use strict';
  const U = G.League.ui;
  U.match = function (el, live, done) {
    el.innerHTML = '<section class="match"><p class="wait">The players come in…</p><button class="btn" data-do="skip">Skip to the result</button></section>';
    const frame = document.createElement('iframe');
    frame.className = 'live'; frame.title = `Live: ${live.names.join(' against ')}`;
    frame.src = 'board.html#' + encodeURIComponent(JSON.stringify(live));
    const hear = (ev) => {
      if (ev.source !== frame.contentWindow || !ev.data) return;
      if (ev.data.league === 'ready') { frame.classList.add('on'); frame.focus(); }
      if (ev.data.league === 'done') done();
    };
    G.addEventListener('message', hear);
    document.body.append(frame);
    return () => { G.removeEventListener('message', hear); frame.remove(); };
  };
})(window);
