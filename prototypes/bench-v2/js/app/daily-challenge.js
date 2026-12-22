/* Bench v2: the Daily challenge bar on Home (rules in game-rewards.js), built with the one alert bar
   (MosjesMarketUI.bar, css/alert-bar.css). Open: tap to play. Done with packs waiting: tap to open them. */
(function (global) {
  'use strict';
  global.MosjesChallenge = {
    bar(me) {
      const R = global.MosjesRewards, wins = R.wins(me.daily.challenge, R.day(new Date())), done = wins >= R.CHALLENGE_WINS;
      const steps = '<i class="mk-steps" aria-hidden="true">' +
        Array.from({ length: R.CHALLENGE_WINS }, (x, i) => '<i' + (i < wins ? ' class="on"' : '') + '></i>').join('') + '</i>';
      const waiting = done && (me.packs[R.PACK] || 0) > 0;
      const href = waiting ? '#packs' : done ? '' : '#game/bot';
      return global.MosjesMarketUI.bar('daily', href ? 'a' : 'section', 'data-challenge' + (href ? ' href="' + href + '"' : ''), 'Daily challenge',
        steps + (done ? 'Done · <em>' + R.CHALLENGE_PACKS + ' packs</em> won' : wins + ' of ' + R.CHALLENGE_WINS + ' wins · <em>' + R.CHALLENGE_PACKS + ' packs</em>'));
    },
    /* The same challenge as a small chip, for the Battle card on the wide Lobby (22 Dec). Same rules as bar(). */
    mini(me) {
      const R = global.MosjesRewards, wins = R.wins(me.daily.challenge, R.day(new Date())), done = wins >= R.CHALLENGE_WINS;
      const waiting = done && (me.packs[R.PACK] || 0) > 0;
      const href = waiting ? '#packs' : done ? '' : '#game/bot';
      const steps = '<i class="dchal-steps" aria-hidden="true">' +
        Array.from({ length: R.CHALLENGE_WINS }, (x, i) => '<i' + (i < wins ? ' class="on"' : '') + '></i>').join('') + '</i>';
      const text = done ? 'Done · <em>' + R.CHALLENGE_PACKS + ' packs</em> won' : wins + ' of ' + R.CHALLENGE_WINS + ' wins · <em>' + R.CHALLENGE_PACKS + ' packs</em>';
      const tag = href ? 'a' : 'span';
      return '<' + tag + ' class="dchal' + (done ? ' done' : '') + '" data-challenge' + (href ? ' href="' + href + '"' : '') + '>' +
        '<span class="dchal-t">Daily challenge</span>' + steps + '<span class="dchal-s">' + text + '</span></' + tag + '>';
    }
  };
})(window);
