/* Bench v2: a soft puff of dust when a card is first placed (Gandalf, 24 Dec): a Mosje on de Bank or a Place.
   First this was sharp streaks of wind; Gandalf picked round dust clouds instead ("I don't like this sharp point").
   UI.fxGust(fx, rect) rolls a few clouds out from under the card that lands. It sits on that card's own rect, so it
   follows the card wherever the board puts it. Look and timing live in css/fx-gust.css; the puff outlives the card
   moment a little (fx.linger), so a placement never takes longer.
   Each cloud: side (l / m / r), where it starts on the card (x %, y %), how far it rolls (x %, y % of its own size),
   its size (% of the card's width), its start (fraction of --dur-card). */
(function (UI) {
  'use strict';
  const PUFFS = [
    ['l', -8, 78, -70, 10, 46, 0], ['l', 18, 96, -34, 26, 52, .07], ['l', -4, 46, -60, -8, 36, .12],
    ['m', 50, 100, 0, 34, 58, .03],
    ['r', 108, 78, 70, 10, 46, 0], ['r', 82, 96, 34, 26, 52, .1], ['r', 104, 46, 60, -8, 36, .12]
  ];
  const HTML = PUFFS.map((p) => '<i class="' + p[0] + '" style="left:' + p[1] + '%;top:' + p[2] + '%;--dx:' + p[3] + '%;--dy:' + p[4] + '%;--sz:' + p[5] + '%;--at:' + p[6] + '"></i>').join('');

  UI.fxGust = function (fx, rect) {
    if (!rect) return null;
    return fx.linger(fx.add('fx-gust', HTML, rect), fx.ms('card') * 1.6);
  };
})(window.UI);
