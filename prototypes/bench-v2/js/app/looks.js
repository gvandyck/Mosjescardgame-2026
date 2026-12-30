/* Bench v2: #looks, the shop for profile pictures, foil frames and playmats (design-pictures.md; playmats: coin sinks
   PLAN.md phase 6). Opened from the Shop. A tap on a thing opens its own page: buy or rent there, wear it, see the rent.
   Only things that have art are sold (sleeves have none yet). The rent card is js/app/rent-card.js (shared with the display case).
   Looks: css/screens/looks.css, css/pics.css. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const Shop = () => global.MosjesFlexShop;
  const Pics = () => global.MosjesPics;
  const Rent = () => global.MosjesRentCard;
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const coin = () => global.MosjesHead.coinIcon;
  const price = (x) => '<span class="lk-price">' + coin() + num(x.rent || x.price) + (x.rent ? '<i>/ week</i>' : '') + '</span>';
  let open = null, error = '', named = false;   // named: you changed your title, friends get it when you leave

  const ctx = (me) => ({ level: global.MosjesLevel.of(me), now: Date.now() });
  /* What the page lists: frames, the playmats you get with your level (shown as "Level N" until you have them), and the rest once they have art. */
  const forSale = (me, kind) => byLevel(Shop().items(kind).filter((x) => x.kind === 'frame' || x.reward || Pics().art(x.id))).map((x) => Shop().state(me, x.id, ctx(me)));
  /* Things from the reward track stand in the order you get them (Gandalf, 26 Dec), a playmat's picture and banner like the playmat itself.
     Anything not on the track keeps its place in front of them. */
  function byLevel(list) {
    const at = {};
    (global.MosjesSinks.levelTrack || []).forEach((e) => { if (e.mat) at[e.mat] = e.level; if (e.case) at[e.case] = e.level; if (e.frame) at[e.frame] = e.level; });
    const level = (x) => at[x.mat || x.id] || 0;
    return list.slice().sort((a, b) => level(a) - level(b));
  }
  const name = () => (Save.current() || {}).name || '';
  const myPic = (me) => Shop().worn(me).pic;

  const wide = (x) => x.kind === 'mat' || x.kind === 'banner' || x.kind === 'case';   // shown as a wide picture, not as a face

  /* The small preview of a thing: a frame is shown around the picture you wear. */
  function preview(me, x, size) {
    if (wide(x)) {
      const src = Pics().art(x.id);   // a playmat with no art yet: an empty square
      return '<span class="lk-mat ' + size + (x.kind === 'case' ? ' lk-case' : '') + '">' + (src ? '<img src="' + encodeURI(src) + '" alt="" draggable="false">' : '') + '</span>';
    }
    return Pics().html(x.kind === 'frame' ? { pic: myPic(me), frame: x.id } : { pic: x.id }, name(), size);
  }

  /* The line under a thing: wearing, yours, days left, or what stands between you and it. */
  function line(me, x) {
    if (x.worn) return '<small class="on">' + (wide(x) ? 'In use' : 'Wearing') + '</small>';
    if (x.rented) {
      const r = global.MosjesRent.status(me, Date.now(), Shop().rentPrice).find((y) => y.id === x.id);
      return '<small>' + r.days + (r.days === 1 ? ' day left' : ' days left') + '</small>';
    }
    if (x.owned) return '<small>' + (x.kind === 'mat' && !x.ready ? 'Coming soon' : 'Yours') + '</small>';
    if (x.blocked === 'mat') return line(me, Shop().state(me, x.mat, ctx(me)));   // a banner says what its playmat says
    if (x.blocked === 'reward') return '<small>Level ' + x.minLevel + '</small>';
    if (x.blocked === 'level') return '<small>Level ' + x.minLevel + '</small>';
    if (x.blocked === 'week') return '<small>Not this week</small>';
    return '<small class="cost">' + price(x) + '</small>';
  }

  const ware = (me, x, size) => '<button type="button" class="lk-ware' + (x.worn ? ' on' : '') + '" data-lk="' + esc(x.id) + '">' +
    preview(me, x, size) + '<span>' + esc(x.kind === 'frame' ? x.name.replace(' frame', '') : x.name) + '</span>' +
    (x.featured && !x.owned ? '<em>This week only</em>' : '') + line(me, x) + '</button>';

  const letterWare = (me) => '<button type="button" class="lk-ware' + (myPic(me) ? '' : ' on') + '" data-lk-off="pic">' +
    Pics().html({}, name(), 'av-ware') + '<span>Your letter</span><small' + (myPic(me) ? '>Free' : ' class="on">Wearing') + '</small></button>';

  /* The banner on your Profile (Gandalf, 24 Dec): every playmat, the ones you don't have yet with their level
     (26 Dec); the first one follows the playmat you use. */
  function bannerWares(me) {
    const list = byLevel(Shop().banners()), on = !Shop().banner(me);
    return '<button type="button" class="lk-ware' + (on ? ' on' : '') + '" data-lk-off="banner">' + preview(me, { kind: 'banner', id: Shop().worn(me).mat }, 'tile') +
      '<span>Same as your playmat</span><small' + (on ? ' class="on">In use' : '>Free') + '</small></button>' +
      list.map((x) => ware(me, Shop().state(me, x.id, ctx(me)), 'tile')).join('');
  }

  /* The looks of your display case (Gandalf, 26 Dec): the black one, and the ones you get with your level. */
  function caseWares(me) {
    const on = !Shop().caseLook(me);
    return '<button type="button" class="lk-ware' + (on ? ' on' : '') + '" data-lk-off="case"><span class="lk-mat tile lk-case lk-black"></span><span>Black</span><small' +
      (on ? ' class="on">In use' : '>Free') + '</small></button>' + forSale(me, 'case').map((x) => ware(me, x, 'tile')).join('');
  }

  /* The title under your name (Gandalf, 26 Dec): any one whose level you reached. The first follows your level and play style.
     A row on top of Looks opens their own page. */
  const titleRow = (me) => '<button type="button" class="glass lk-door lk-title-row" data-lk="titles"><div><small>Your title</small><b>' + esc(global.MosjesLevel.info(me).title || 'None yet') + '</b></div><span class="btn">Change</span></button>';
  const SETS = [['collector', 'Collector'], ['duelist', 'Fighter'], ['both', 'Both']];
  function titles(me) {
    const R = global.MosjesLevelRules, level = global.MosjesLevel.of(me), mine = global.MosjesLevel.chosen(me);
    const one = (name, label, sub, on, off) => '<button type="button" class="lk-title" data-lk-title="' + esc(name) + '" aria-pressed="' + on + '"' + (off ? ' disabled' : '') + '><b>' + esc(label) + '</b>' +
      (sub ? '<small>' + sub + '</small>' : '') + '</button>';
    return global.MosjesHead.bar({ title: 'Titles', back: 'looks', cls: 'lk-hd', coins: me.coins }) + '<section class="lk-sec lk-titles"><div class="lk-names">' + one('', 'Follows your level', '', !mine) + '</div><div class="lk-sets">' +
      SETS.map(([set, label]) => '<div><h3>' + label + '</h3><div class="lk-names">' + R.titleList().filter((t) => t.set === set)
        .map((t) => one(t.name, t.name, t.level > level ? 'Level ' + t.level : '', !!mine && mine.no === t.no, t.level > level)).join('') + '</div></div>').join('') + '</div></section>';
  }

  const section = (title, cls, inner) => (inner ? '<section class="lk-sec"><h2>' + title + '</h2><div class="lk-grid ' + cls + '">' + inner + '</div></section>' : '');

  function rentOpts(me, x) {
    return { name: x.name, thumb: preview(me, x, x.kind === 'mat' ? 'thumb' : 'av-rent'), after: x.kind === 'frame' ? 'Your picture stays.' : '' };
  }

  const soon = (me) => global.MosjesRent.status(me, Date.now(), Shop().rentPrice).filter((r) => r.warn).map((r) => r.id);
  /* The rented frames and mats that need your eye: due soon without the coins, or gone. */
  function alerts(me) {
    const gone = ((me.flex && me.flex.gone) || []).map((g) => g.id).filter((id) => !Shop().has(me, id));
    return [...new Set(soon(me).concat(gone))].filter((id) => /^(frame|mat)-/.test(id));
  }

  function listPage(me) {
    const due = alerts(me).map((id) => Shop().item(id)).filter(Boolean);
    return global.MosjesHead.bar({ title: 'Looks', back: 'store', cls: 'lk-hd', coins: me.coins }) +
      (due.length ? '<div class="lk-alerts">' + due.map((x) => Rent().html(me, x.id, rentOpts(me, x))).join('') + '</div>' : '') +
      titleRow(me) +
      section('Profile pictures', 'pics', letterWare(me) + forSale(me, 'pic').concat(byLevel(Shop().matPics(me)).map((x) => Shop().state(me, x.id, ctx(me)))).map((x) => ware(me, x, 'av-ware')).join('')) +
      section('Banners', 'banners', bannerWares(me)) +
      section('Display cases', 'cases', caseWares(me)) +
      section('Frames', 'frames', forSale(me, 'frame').map((x) => ware(me, x, 'av-ware')).join('')) +
      section('Playmats', 'playmats',forSale(me, 'mat').map((x) => ware(me, x, 'tile')).join(''));
  }

  const ABOUT = { pic: 'Your friends see it in battle and on your profile.', frame: 'A moving frame around your picture.',
    mat: 'The board under your side in battle.', banner: 'Behind your name on your profile.', case: 'The case around the slabs on your profile. Your friends see it too.' };

  /* The one button (or two) of a thing's own page. */
  function actions(me, x) {
    if (x.blocked === 'mat') {
      const m = Shop().state(me, x.mat, ctx(me));
      return m.blocked ? actions(me, m) : '<button type="button" class="btn primary big" data-lk="' + esc(m.id) + '">See the playmat</button>';
    }
    if (x.blocked === 'reward') return '<button type="button" class="btn big" disabled>Comes at level ' + x.minLevel + '</button>';
    if ((x.owned || x.rented) && x.kind === 'mat' && !x.ready) return '<button type="button" class="btn big" disabled>Coming soon</button>';
    if (x.owned || x.rented) {
      return '<button type="button" class="btn big' + (x.worn ? '' : ' primary') + '" data-lk-' + (x.worn ? 'off="' + x.kind : 'wear="' + esc(x.id)) + '">' +
        (x.worn ? (x.kind === 'pic' ? 'Back to your letter' : x.kind === 'banner' ? 'Same as your playmat' : x.kind === 'case' ? 'Back to black' : 'Take off') : x.kind === 'mat' ? 'Use this playmat' : x.kind === 'banner' ? 'Use this banner' : x.kind === 'case' ? 'Use this case' : 'Wear') + '</button>';
    }
    if (x.blocked === 'level') return '<button type="button" class="btn big" disabled>Reach level ' + x.minLevel + ' first</button>';
    if (x.blocked === 'week') return '<button type="button" class="btn big" disabled>Not for sale this week</button>';
    return '<button type="button" class="btn primary big" data-lk-buy="' + esc(x.id) + '"' + (x.afford ? '' : ' disabled') + '>' +
      (x.rent ? 'Rent for ' + num(x.rent) + ' a week' : 'Buy for ' + num(x.price)) + '</button>' +
      (x.afford ? '' : '<p class="lk-note">You need ' + num((x.rent || x.price) - me.coins) + ' more coins.</p>');
  }

  function itemPage(me, x) {
    const note = Rent().html(me, x.id, rentOpts(me, x)), gone = note && !x.rented;
    const about = x.rented ? '' : '<p class="lk-note">' + ABOUT[x.kind] + ' ' +
      (x.rent ? 'Rent renews by itself; you can switch that off.' : x.mat ? 'It comes with your playmat.' : x.owned ? 'Yours forever.' : x.reward ? 'You get it when you reach level ' + x.minLevel + '.' : 'Yours forever once you buy it.') + '</p>';
    return global.MosjesHead.bar({ title: x.name, back: 'looks', cls: 'lk-hd', coins: me.coins }) +
      '<div class="lk-one"><div class="lk-stage">' + preview(me, x, wide(x) ? 'big' : 'av-big') + '</div>' + note + about +
      (gone ? '' : actions(me, x)) + '<p class="lk-err" role="alert"' + (error ? '' : ' hidden') + '>' + esc(error) + '</p></div>';
  }

  /* Your friends see the change: their copy of your look is written again. */
  function share() {
    Pics().refresh();   // the top bar, at once
    if (global.MosjesFlexShare) global.MosjesFlexShare.soon();
    if (global.MosjesAutoPool) global.MosjesAutoPool.publish();
  }

  /* After "Rent again" you wear it again. */
  function wearAgain(id) {
    Save.changeMe((p) => { if (Shop().has(p, id)) Shop().equip(p, Shop().item(id).kind, id); });
  }

  function render(el) {
    if (global.MosjesFlexRun) global.MosjesFlexRun.tick();
    const me = Save.me(), x = open && open !== 'titles' && Shop().state(me, open, ctx(me));
    el.innerHTML = '<div class="shell-page looks' + (x ? ' one' : '') + '">' + (open === 'titles' ? titles(me) : x ? itemPage(me, x) : listPage(me)) + '</div>';
    el.onclick = (ev) => {
      const redraw = () => { render(el); };
      if (open && ev.target.closest('.app-back')) { ev.preventDefault(); open = null; error = ''; redraw(); global.scrollTo(0, 0); return; }
      const again = ev.target.closest('[data-rent=again]');
      if (Rent().click(ev, () => { if (again) wearAgain(again.dataset.id); error = ''; share(); redraw(); })) return;
      const b = ev.target.closest('[data-lk-title], [data-lk], [data-lk-buy], [data-lk-wear], [data-lk-off]');
      if (!b || b.disabled) return;
      error = '';
      if (b.dataset.lkTitle !== undefined) {
        Save.changeMe((p) => { global.MosjesLevel.chooseTitle(p, b.dataset.lkTitle); });
        named = true;
        el.querySelectorAll('.lk-title').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        return;
      }
      if (b.dataset.lk) { open = b.dataset.lk; redraw(); global.scrollTo(0, 0); return; }
      Save.changeMe((p) => {
        if (b.dataset.lkOff) Shop().equip(p, b.dataset.lkOff, '');
        const id = b.dataset.lkWear || b.dataset.lkBuy;
        if (!id) return;
        if (b.dataset.lkBuy) {
          const r = Shop().get(p, id, ctx(p));
          if (!r.ok) { error = r.error; return; }
        }
        Shop().equip(p, Shop().item(id).kind, id);   // what you just got, you wear
      });
      share();
      redraw();
    };
  }

  /* The way in, on the Shop page (js/app/store.js). */
  function door(me) {
    const due = alerts(me);
    const sub = soon(me).some((id) => due.includes(id)) ? 'Rent due soon: not enough coins'
      : due.length ? 'A rented thing is gone' : '';
    return '<a class="glass lk-door' + (due.length ? ' warn' : '') + '" href="#looks"><div><b>Looks</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' +
      '<span class="btn">Open</span></a>';
  }

  global.MosjesLooks = { door };
  Shell.route('looks', { render, needsPlayer: true, leave: () => { open = null; error = ''; if (named && global.MosjesShare) global.MosjesShare.publish(); named = false; } });
})(window, window.Shell, window.MosjesSave);
