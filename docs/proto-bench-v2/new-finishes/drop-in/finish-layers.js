/* For js/mosjes-cards.js, right after FINISH.dubbel. */
  /* Frosty (21 Dec): window frost over the art, css/finish-frosty.css. */
  FINISH.frosty = '<div class="fz fz-cold"></div><div class="fz fz-ice"><i class="fz-rime"></i><i class="fz-shade"></i><i class="fz-fern"></i>' +
    '<i class="fz-pl fz-p0"></i><i class="fz-pl fz-p1"></i><i class="fz-pl fz-p2"></i><i class="fz-pl fz-p3"></i></div><div class="fz fz-rim"></div>';
  /* Bolle Kijk (21 Dec): three rings of the same art, each a bit more zoomed, css/finish-bolle.css. */
  FINISH.bolle = function (card, artUrl) {
    if (!artUrl) return '';   // no art yet: nothing to bend
    var pic = esc('background-image:url("' + String(artUrl).replace(/"/g, '%22') + '");background-position:' + (card.artPos || '50% 30%'));
    return [1, 2, 3].map(function (n) { return '<i class="bk bk-' + n + '" aria-hidden="true"><b style="' + pic + '"></b></i>'; }).join('');
  };
