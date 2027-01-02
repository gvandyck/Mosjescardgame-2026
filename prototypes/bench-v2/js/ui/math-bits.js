/* Bench v2: the damage sum in colour, so you see what is being counted (Gandalf, 24 Dec: "color the + or - also").
   UI.mathBits(text, side, html): "Gekke highkick 90 + Boxing Gloves 60 − Iron Tuk 10 = 140 damage to Ronald."
   The signs + − = stand out most: bigger and heavier (24 Dec: "make the + - = icons a color so they stand out").
   side = 'you' | 'them', the attacker: a plus gets the attacker's colour, a minus the other side's, the damage is gold.
   html = how to make each piece safe (default UI.esc). A line that is not a sum comes back as it was. */
(function (UI) {
  'use strict';
  const SUM = /^(.*?(?:\d|×)) = (\d[\d\/–]*(?: damage)?)(.*)$/;

  UI.mathBits = function (text, side, html) {
    const safe = html || UI.esc, m = SUM.exec(text);
    if (!m) return safe(text);
    const other = side === 'you' ? 'them' : 'you';
    const part = (cls, sign, x) => ' <i class="mb ' + cls + '"><i class="mb-s">' + sign + '</i> ' + safe(x) + '</i>';
    const [first, ...rest] = m[1].split(/ (?=[+−] )/);
    return safe(first) + rest.map((x) => part(x[0] === '+' ? side : other, x[0], x.slice(2))).join('') + part('hit', '=', m[2]) + safe(m[3]);
  };
})(window.UI);
