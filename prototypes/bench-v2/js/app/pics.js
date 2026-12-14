/* Bench v2: profile pictures wherever people meet (design-pictures.md): a rounded square, your first letter for free, a
   rented foil frame around it. And the playmat under a side of the board. Looks: css/pics.css.
   A "look" is { pic, frame, mat } with item ids from js/app/sinks-config.js ('' = the free default). Friends' looks are
   outside data: an id only ever picks from our own lists.
   MosjesPics: art(id), html(look, name, cls), mine(name, cls), friend(key, name, cls), seat(i, name, cls), mat(i), who(i, name, side). */
(function (global, Save) {
  'use strict';
  const FRESH = 20000;
  const Shop = () => global.MosjesFlexShop;
  const esc = (s) => global.Shell.esc(s);
  /* A playmat is the art of a Place card; one without art is not sold until the art is there. */
  const PLACES = { 'mat-gym': 'gym', 'mat-arcade': 'arcade', 'mat-bank': 'bank-chilling', 'mat-woonkamer': 'woonkamer',
    'mat-podium': 'het-podium', 'mat-keuken': 'ronnies-kitchen' };
  let friends = {}, loadedAt = 0, loading = false;

  const item = (id) => (id && Shop() ? Shop().item(String(id)) : null);

  /* The picture of a profile picture or playmat, or null. Sleeves have none yet. */
  function art(id) {
    const x = item(id);
    if (!x) return null;
    if (x.kind === 'pic') return x.drop ? null : 'img/pics/' + x.id.slice(4) + '.webp';
    if (x.kind !== 'mat') return null;
    const card = ((global.MOSJES_DECK || {}).cards || []).find((c) => c.id === PLACES[x.id]);
    return card && card.art ? ((global.UI && global.UI.ART_BASE) || '../../') + card.art : null;
  }
  const url = (path) => encodeURI(path);

  function html(look, name, cls) {
    const src = look && art(look.pic), x = look && item(look.frame), frame = x && x.kind === 'frame' ? x.look : '';
    const letter = (String(name || '?').trim()[0] || '?').toUpperCase();
    return '<span class="av' + (cls ? ' ' + cls : '') + (frame ? ' fr fr-' + frame : '') + '" aria-hidden="true">' +
      (src ? '<img class="av-in" src="' + url(src) + '" alt="" draggable="false">' : '<span class="av-in av-plain">' + esc(letter) + '</span>') + '</span>';
  }

  const myLook = () => (Shop() && Save.current() && Save.me() ? Shop().worn(Save.me()) : {});
  const mine = (name, cls) => html(myLook(), name, cls);

  /* A friend's picture. Drawn with what we know, and drawn again when their look has been fetched. */
  function friendTag(key, name, cls) {
    return html(friends[key], name, cls).replace('<span ', '<span data-pic-of="' + esc(key) + '" data-pic-name="' + esc(name) +
      '" data-pic-cls="' + esc(cls || '') + '" ');
  }
  function friend(key, name, cls) { load(); return friendTag(key, name, cls); }
  function load() {
    const share = global.MosjesFlexShare;
    if (!share || loading || Date.now() - loadedAt < FRESH) return;
    loading = true;
    share.all().then((all) => {
      loading = false; loadedAt = Date.now(); friends = all || {};
      global.document.querySelectorAll('[data-pic-of]').forEach((el) => {
        el.outerHTML = friendTag(el.dataset.picOf, el.dataset.picName, el.dataset.picCls);
      });
    });
  }

  /* ----- in a battle ----- */
  /* Seat 0 is you (Vs bot, hot-seat, Auto battle). In Auto battle seat 1 carries the friend's look from their deck. */
  function lookOf(i) {
    const st = (global.UI && global.UI.st) || {};
    if (st.mode === 'live' && st.live) return i === st.viewer ? myLook() : st.live.look || {};   // a friend match
    if (st.auto && i === 1) return st.auto.opp || {};
    if (i === 0 && (st.auto || st.mode === 'bot' || st.mode === 'hot')) return myLook();
    return {};
  }
  const seat = (i, name, cls) => html(lookOf(i), name, cls);

  /* The attributes that put a seat's playmat under its side of the board, or ''. */
  function mat(i) {
    const src = art(lookOf(i).mat);
    return src ? ' data-mat style="--mat:url(\'' + new global.URL(url(src), global.document.baseURI).href + '\')"' : '';
  }

  /* Picture and name on the VS splash; side is 'you' or 'them'. */
  const who = (i, name, side) => '<span class="vs-who ' + side + '">' + seat(i, name, 'av-vs') + '<b>' + esc(name) + '</b></span>';

  global.MosjesPics = { art, html, mine, friend, seat, mat, who };
})(window, window.MosjesSave);
