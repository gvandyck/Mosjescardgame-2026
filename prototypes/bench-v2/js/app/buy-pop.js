/* Bench v2: "how many packs?" after tapping a booster in the Shop (Gandalf, 14 Dec 2026: buy more than 5 at once).
   The game's own confirm popup (js/app/confirm.js) with − / number / + (js/app/qty-step.js), the 5-pack deal as one tap, and the total on the Buy button.
   "See the cards" swaps the popup to this pack's card list (js/app/pack-cards.js) and Back returns.
   Price and maximum come from MosjesStore (only exactly 5 gets the bundle price). MosjesBuyPop.open(pk) → Promise<n>, 0 = cancelled. */
(function (global, Shell, Save, Store) {
  'use strict';
  const VIEW = '<div class="pc-view" hidden><button type="button" class="btn big pc-back">Back</button></div>';
  /* The pack's deal (Duure has none): tap it and the number is set to it. */
  function dealHtml(pk) {
    const b = pk.bundle;
    if (!b) return '';
    const save = b.count * pk.price - b.price;
    return '<button type="button" class="qty-deal" aria-pressed="false" aria-label="' + b.count + ' packs for ' + b.price + ' coins, save ' + save + '">×' + b.count + ' · ' +
      global.MosjesCoin.icon('coin-s') + b.price + '<small>save ' + save + '</small></button>';
  }

  function open(pk) {
    let count = 1, shown = '';
    const more = '<button type="button" class="see-cards">See the cards</button>';
    const wire = (el) => {
      el.classList.add('buy-pop');
      const yes = el.querySelector('[data-c=yes]'), deal = el.querySelector('.qty-deal');
      const step = global.MosjesQty.wire(el, () => Store.maxBuy(pk, Save.me().coins), (n, max) => {
        count = n;
        yes.disabled = !max;
        const label = max ? 'Buy · ' + global.MosjesCoin.icon('coin-s') + ' ' + Store.price(pk, n) : 'Not enough coins';
        /* Only on a change: redrawing it as the field loses focus would swallow the tap on Buy. */
        if (label !== shown) yes.innerHTML = shown = label;
        if (deal) {
          deal.disabled = max < pk.bundle.count;
          deal.setAttribute('aria-pressed', String(n === pk.bundle.count && !deal.disabled));
        }
      });
      if (deal) deal.addEventListener('click', () => step.set(pk.bundle.count));
      const view = el.querySelector('.pc-view'), see = el.querySelector('.see-cards'), back = el.querySelector('.pc-back');
      const list = (on) => {
        if (on && !view.querySelector('.pc-list')) view.insertAdjacentHTML('afterbegin', global.MosjesPackCards.html(pk));
        view.hidden = !on;
        el.classList.toggle('show-list', on);
        (on ? back : see).focus({ preventScroll: true });
      };
      see.addEventListener('click', () => list(true));
      back.addEventListener('click', () => list(false));
    };
    return global.MosjesConfirm.open({ title: pk.name, html: global.MosjesQty.html('pack', 3) + dealHtml(pk) + more + VIEW, ok: 'Buy', onOpen: wire }).then((yes) => (yes ? count : 0));
  }

  global.MosjesBuyPop = { open };
})(window, window.Shell, window.MosjesSave, window.MosjesStore);
