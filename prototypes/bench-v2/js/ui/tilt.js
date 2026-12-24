/* Bench v2 battle: cards on the field lie a tiny bit crooked, as if a person put them down on the mat (Gandalf, 24 Dec).
   You should feel it more than see it. The side and the amount look random but are fixed per card and spot: they come
   from the card's uid plus its spot, never from Math.random (the board is drawn again after every action).
   A card keeps its tilt while it stays in its spot; a new spot (de Bank to Active) gives a new one.
   Set with the CSS property `rotate`, so effects and hover that use `transform` keep working. */
(function (UI) {
  'use strict';
  /* Degrees, [least, most], to the left or the right. Change the tilt here, in this one line per spot. */
  UI.TILT = { bench: [0.3, 0.6], place: [0.3, 0.6], active: [0.2, 0.4], deck: [0.2, 0.3] };

  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }

  /* The tilt of one card in one spot ('bench' | 'active' | 'place' | 'deck'), in degrees. The deck's key is its player. */
  UI.tilt = function (key, spot) {
    const range = UI.TILT[spot];
    if (!range) return 0;
    const h = hash(spot + '|' + key);
    const deg = range[0] + (range[1] - range[0]) * ((h >>> 1) % 1000) / 999;
    return (h & 1 ? -1 : 1) * Math.round(deg * 100) / 100;
  };
  UI.tiltStyle = (key, spot) => 'rotate:' + UI.tilt(key, spot) + 'deg';

  /* Where a tilted element lies without its tilt, on screen (effects fly to and from this box). */
  UI.flatRect = function (el) {
    if (!el) return null;
    const r = el.getBoundingClientRect(), a = Math.abs(parseFloat(el.style.rotate) || 0) * Math.PI / 180;
    const ow = el.offsetWidth, oh = el.offsetHeight;
    if (!a || !ow || !oh) return r;
    const k = r.width / (ow * Math.cos(a) + oh * Math.sin(a)), w = ow * k, h = oh * k;
    const left = r.left + (r.width - w) / 2, top = r.top + (r.height - h) / 2;
    return { left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top };
  };
})(window.UI = window.UI || {});
