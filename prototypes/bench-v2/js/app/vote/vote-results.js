/* Bench v2 "Nice or Ice": last week's results in the same box (js/app/vote/vote-ui.js): the most beautiful card and the ugliest,
   big, with the next three under them. The chips narrow it to a kind: the most beautiful Mosje, the ugliest Place.
   MosjesVoteResults.html(tally, card ids). */
(function (global) {
  'use strict';
  const NEXT = 3;
  const name = (id) => global.Shell.esc(global.MosjesMarketUI.cardName(id));
  const face = (id, w) => global.MosjesVoteSwipe.face(id, w);
  function side(t, ids, key, title) {
    const rows = global.MosjesVoteRules.rank(t, ids, key), first = rows[0], ties = rows.filter((r) => r.place === 1).length;
    if (!first) return '<section class="vote-win" data-side="' + key + '"><h3>' + title + '</h3><p class="vote-none">No winner here this week.</p></section>';
    const said = first.votes + ' of ' + first.of + ' said ' + key + (ties > 1 ? ' · shared by ' + ties + ' cards' : '');
    return '<section class="vote-win" data-side="' + key + '"><h3>' + title + '</h3>' +
      '<div class="vote-first" data-place="1" data-id="' + first.id + '">' + global.MosjesHolo.card(face(first.id, 'var(--vote-r)'), first.id) + '</div>' +
      '<p class="vote-name"><b>' + name(first.id) + '</b><span>' + said + '</span></p>' +
      '<ol class="vote-next">' + rows.slice(1, 1 + NEXT).map((r) => '<li data-place="' + r.place + '" data-id="' + r.id + '">' + face(r.id, 'var(--vote-s)') + '<span><b>' + r.place + '</b> ' + name(r.id) + '</span></li>').join('') + '</ol></section>';
  }
  const html = (t, ids) => '<div class="vote-wins" tabindex="0" role="region" aria-label="Results">' + side(t, ids, 'nice', 'Most beautiful') + side(t, ids, 'ice', 'Ugliest') + '</div>';
  global.MosjesVoteResults = { html };
})(window);
