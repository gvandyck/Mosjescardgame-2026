/* Bench v2: the damage sum in colour, so you see what is being counted (Gandalf, 24 Dec: "color the + or - also").
   UI.mathBits(text, side, html): "Lichten Uit 90 + Boxing Gloves 60 − Iron Tuk 10 = 140 damage to Ronald."
   side = 'you' | 'them', the attacker: a plus gets the attacker's colour, a minus the other side's, the damage is red.
   html = how to make each piece safe (default UI.esc). A line that is not a sum comes back as it was. */
(function (UI) {
  'use strict';
  const SUM = /^(.*?(?:\d|×)) = (\d[\d\/–]*(?: damage)?)(.*)$/;

  UI.mathBits = function (text, side, html) {
    const safe = html || UI.esc, m = SUM.exec(text);
    if (!m) return safe(text);
    const other = side === 'you' ? 'them' : 'you';
    const [first, ...rest] = m[1].split(/ (?=[+−] )/);
    return safe(first) + rest.map((x) => ' <i class="mb ' + (x[0] === '+' ? side : other) + '">' + safe(x) + '</i>').join('') +
      ' = <i class="mb hit">' + safe(m[2]) + '</i>' + safe(m[3]);
  };
})(window.UI);
