/* Bench v2: − / number / +, the "how many?" of a shop popup (packs since 14 Dec 2026, booster boxes since 26 Dec 2026).
   MosjesQty.html(what, digits) → the markup; what: 'pack' | 'box'.
   MosjesQty.wire(el, max, paint) → { set(n) }: el holds the markup, max() = the most you can buy now (0 = none, the number
   stays 1), paint(n, max) runs after every change. Looks: .qty in css/screens/store.css. */
(function (global) {
  'use strict';
  const MANY = { pack: 'packs', box: 'boxes' };
  const html = (what, digits) => '<div class="qty">' +
    '<button type="button" class="qty-b" data-q="-1" aria-label="One ' + what + ' less">−</button>' +
    '<input class="qty-n" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="' + digits + '" autocomplete="off" enterkeyhint="done" aria-label="Number of ' + MANY[what] + '" value="1">' +
    '<button type="button" class="qty-b" data-q="1" aria-label="One ' + what + ' more">+</button></div>';

  function wire(el, max, paint) {
    let n = 1;
    const input = el.querySelector('.qty-n'), [minus, plus] = el.querySelectorAll('.qty-b');
    /* typing: leave the field alone unless it has to be capped. */
    const set = (to, typing) => {
      const m = max(), top = Math.max(1, m), over = to > top;
      n = Math.min(Math.max(1, to), top);
      if (!typing || over) input.value = n;
      minus.disabled = n <= 1;
      plus.disabled = n >= top;
      paint(n, m);
    };
    [minus, plus].forEach((b) => b.addEventListener('click', () => set(n + +b.dataset.q)));
    input.addEventListener('input', () => {
      const digits = input.value.replace(/\D/g, '');
      if (digits !== input.value) input.value = digits;
      set(+digits || 1, true);
    });
    input.addEventListener('blur', () => set(n));                  // empty or 0 becomes 1
    /* Typing replaces the number. On click too: the tap's release would drop a selection made on focus. */
    ['focus', 'click'].forEach((type) => input.addEventListener(type, () => input.select()));
    input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); } });   // closes the keyboard, never buys
    set(1);
    return { set };
  }

  global.MosjesQty = { html, wire };
})(window);
