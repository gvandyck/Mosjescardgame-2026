/* Bench v2: the Shop's shelf with booster boxes, under the loose packs (Gandalf, 15 Dec 2026). Tap a box → one clear question
   (what is in it, the price) → it is bought (js/app/box.js) → it opens (js/app/box-moment.js). Looks: css/box.css.
   MosjesBoxShop: html(me), tap(packId, after). after('bought') right after paying, after('error', text) when that failed,
   after('open' | 'done') when the box screen closes. */
(function (global, Shell, Box) {
  'use strict';
  const esc = Shell.esc, coin = () => global.MosjesCoin.icon('coin-s');
  const title = (pk) => pk.name.replace('Booster', 'Booster Box');
  const gift = (pk) => '1 free ' + global.MosjesCopies.NAMES[pk.box.gift] + ' card';

  function tile(pk, me) {
    return '<button type="button" class="bx-buy' + (me.coins < pk.box.price ? ' poor' : '') + '" data-buybox="' + esc(pk.id) + '" aria-label="Buy ' +
      esc(title(pk)) + ', ' + pk.box.count + ' packs and ' + gift(pk) + ', ' + pk.box.price + ' coins">' +
      global.MosjesBoxArt.html(pk, { topper: true }) + '<span class="tag">' + coin() + pk.box.price + '</span></button>';
  }
  function html(me) {
    const all = Box.list();
    if (!all.length) return '';
    return '<section class="shop-boxes"><h2>Booster boxes</h2><p class="bx-free">' + all[0].box.count + ' packs + ' + gift(all[0]) + '</p>' +
      '<div class="bx-row">' + all.map((pk) => tile(pk, me)).join('') + '</div><p class="err" role="alert" hidden></p></section>';
  }

  async function tap(packId, after) {
    const pk = global.MosjesStore.pack(packId), why = Box.stop(pk);
    const yes = await global.MosjesConfirm.open({
      title: title(pk),
      ok: 'Buy',
      html: global.MosjesBoxArt.html(pk, { topper: true }) + '<p class="bx-what">' + pk.box.count + ' packs<br>+ ' + gift(pk) + '</p>' +
        (why ? '<p class="bx-why" role="alert">' + esc(why) + '</p>' : ''),
      onOpen(el) {
        el.classList.add('box-pop');
        const b = el.querySelector('[data-c=yes]');
        b.innerHTML = 'Buy · ' + coin() + ' ' + pk.box.price;
        b.disabled = !!why;
      }
    });
    if (!yes) return;
    const r = Box.buy(packId);
    if (r.error) { after('error', r.error); return; }
    after('bought');
    after(await global.MosjesBoxMoment.open(r));
  }

  global.MosjesBoxShop = { html, tap };
})(window, window.Shell, window.MosjesBox);
