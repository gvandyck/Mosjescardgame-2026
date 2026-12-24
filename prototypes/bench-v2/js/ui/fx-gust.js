/* Bench v2: dust when a card is first placed (Gandalf, 24 Dec): a Mosje on de Bank or a Place.
   He saw four versions move side by side and picked "3": a low haze that spreads under the card, with a few specks
   drifting off. Before that: sharp wind streaks ("I don't like this sharp point") and round dust clouds.
   UI.fxGust(fx, rect) sits on the landing card's own rect, so it follows the card wherever the board puts it. Look and
   timing live in css/fx-gust.css; the dust outlives the card moment (fx.linger), so a placement never takes longer.
   Each speck: side (l / m / r), where it starts on the card (x %, y %), how far it drifts (x px, y px), its size (px),
   its start (fraction of --dur-card). */
(function (UI) {
  'use strict';
  const SPECKS = [
    ['l', -2, 35, -43, -9, 4, .12], ['r', 102, 96.3, 27, -5, 4, .18], ['m', 45.8, 100, -8, 12, 2, .03],
    ['l', -2, 38.2, -41, -1, 3, .11], ['r', 102, 82.7, 42, -19, 4, .14], ['r', 17.8, 100, 24, 10, 5, .18],
    ['l', -2, 52.7, -40, -11, 4, .13]
  ];
  const HTML = '<b class="haze"></b>' + SPECKS.map((p) => '<i class="' + p[0] + '" style="left:' + p[1] + '%;top:' + p[2] + '%;--dx:' + p[3] + 'px;--dy:' + p[4] + 'px;--sz:' + p[5] + 'px;--at:' + p[6] + '"></i>').join('');

  UI.fxGust = function (fx, rect) {
    if (!rect) return null;
    return fx.linger(fx.add('fx-gust', HTML, rect), fx.ms('card') * 1.85);
  };
})(window.UI);
