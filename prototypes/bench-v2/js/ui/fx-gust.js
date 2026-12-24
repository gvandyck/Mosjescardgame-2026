/* Bench v2: a slight gust of wind when a card is first placed (Gandalf, 24 Dec): a Mosje on de Bank or a Place.
   UI.fxGust(fx, rect) blows a few soft streaks out to both sides of the card that lands. It sits on that card's own
   rect, so it follows the card wherever the board puts it. Look and timing live in css/fx-gust.css; the gust outlives
   the card moment a little (fx.linger), so a placement never takes longer.
   Each streak: side, height on the card (%), length (% of the card's width), thickness (px), start (fraction of --dur-card), lift (deg). */
(function (UI) {
  'use strict';
  const WISPS = [
    ['l', 34, 62, 4, 0, 5], ['l', 58, 88, 6, .06, 1], ['l', 80, 54, 4, .12, -4],
    ['r', 30, 56, 4, .04, -5], ['r', 54, 92, 6, 0, -1], ['r', 78, 64, 4, .1, 4]
  ];
  const HTML = WISPS.map((w) => '<i class="' + w[0] + '" style="--y:' + w[1] + '%;--w:' + w[2] + '%;--h:' + w[3] + 'px;--at:' + w[4] + ';--lift:' + w[5] + 'deg"></i>').join('');

  UI.fxGust = function (fx, rect) {
    if (!rect) return null;
    return fx.linger(fx.add('fx-gust', HTML, rect), fx.ms('card') * 1.4);
  };
})(window.UI);
