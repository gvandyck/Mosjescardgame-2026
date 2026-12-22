/* For js/mosjes-cards.js, right after FINISH.dubbel (and after FINISH.frosty / FINISH.bolle if those are in).
   Golfje (22 Dec): one copy of the art that css/finish-golfje.css bends with the #golfje-still / #golfje-live filter. */
  FINISH.golfje = function (card, artUrl) {
    if (!artUrl) return '';   // no art yet: nothing to bend
    /* A " in the path would end the url: write it as %22 (same as FINISH.dubbel). */
    var pic = esc('background-image:url("' + String(artUrl).replace(/"/g, '%22') + '");background-position:' + (card.artPos || '50% 30%'));
    return '<i class="gf" aria-hidden="true"><b style="' + pic + '"></b></i>';
  };
