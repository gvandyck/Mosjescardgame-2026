/* Bench v2: what you write on a slab at the Weekend Trader (Gandalf, 26 Dec 2026): the text field, the hands to choose from,
   and dragging the autograph over the slab. The page itself is js/app/trader-sign.js.
   MosjesSignForm: fresh(name) → look { text, font, size, x, y }, field(look), size(look), hands(look), ready(look) → '' | why not,
   grab(el, look, moved) = put the drag handle on the slab in el; moved() after every step. */
(function (global) {
  'use strict';
  const esc = (t) => global.Shell.esc(t);
  const L = () => global.MosjesSignLayout;
  const FONTS = () => global.MosjesSinks.sign.fonts;
  const NAMES = { pen: 'Pen', brush: 'Brush', quill: 'Quill', marker: 'Marker' };
  const isObby = (t) => global.MosjesObbyName.is(t);

  const fresh = (name) => ({ text: String(name || ''), font: FONTS()[0], size: 100, x: .495, y: .3125 });
  const field = (look) => '<input class="tr-text" type="text" maxlength="20" value="' + esc(look.text) + '" placeholder="Your text" aria-label="Your text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-text>';
  /* Percent; it goes up to what fits on the slab with this text. */
  const size = (look) => {
    const lo = global.MosjesSinks.sign.sizes[0], hi = L().most(look.text, look.font), at = Math.min(look.size, hi);
    return '<label class="tr-size"><span aria-hidden="true">A</span><input type="range" min="' + lo + '" max="' + hi + '" step="1" value="' + at + '" style="--at:' + (at - lo) / (hi - lo) + '" aria-label="Size" data-size><span aria-hidden="true">A</span></label>';
  };
  /* Every hand shows your own text; the reserved name is never written, not even here. */
  const hands = (look) => FONTS().map((f) => {
    const text = look.text.trim();
    return '<button class="tr-font' + (look.font === f ? ' on' : '') + '" data-font="' + f + '" aria-label="' + NAMES[f] + '" aria-pressed="' + (look.font === f) + '">' +
      L().sample(!isObby(text) && L().draws(text, f) ? text : 'Mosje', f) + '</button>';
  }).join('');
  const ready = (look) => (isObby(look.text) ? 'That name can not be signed' : L().draws(look.text, look.font) ? '' : 'Type your text first');

  function grab(el, look, moved) {
    const slab = el.querySelector('.mslab'), at = () => L().place({ name: look.text, font: global.MosjesSlabExtras.packHand(look.font, look.size), x: look.x, y: look.y });
    if (!slab || ready(look)) return;
    const box = document.createElement('span'), b = document.createElement('button');
    box.className = 'mk-box tr-grab-box';
    b.className = 'tr-grab';
    b.type = 'button';
    b.setAttribute('aria-label', 'Move your autograph: drag it, or use the arrow keys');
    const lay = () => {
      const p = at();
      b.style.cssText = 'left:' + p.left + 'cqw;top:' + p.top + 'cqw;width:' + p.width + 'cqw;height:' + p.height + 'cqw;transform:rotate(' + p.rotate + 'deg)';
    };
    const to = (x, y) => { look.x = x; look.y = y; const p = at(); look.x = p.x; look.y = p.y; lay(); moved(); };   // back inside the slab, so dragging back answers at once
    let from = null;
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const p = at();
      from = { px: e.clientX, py: e.clientY, x: p.x, y: p.y, w: slab.offsetWidth };
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', (e) => { if (from) to(from.x + (e.clientX - from.px) / from.w, from.y + (e.clientY - from.py) / from.w / L().TALL); });
    ['pointerup', 'pointercancel'].forEach((k) => b.addEventListener(k, () => { from = null; }));
    b.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const p = at();
      to(p.x + d[0] * .02, p.y + d[1] * .0125);
    });
    lay();
    box.appendChild(b);
    slab.appendChild(box);
  }

  global.MosjesSignForm = { fresh, field, size, hands, ready, grab };
})(window);
