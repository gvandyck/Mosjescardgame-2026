/* Bench v2: profile pictures wherever people meet (design-pictures.md): a rounded square, your first letter for free, a
   rented foil frame around it. And the playmat under a side of the board. Looks: css/pics.css.
   A "look" is { pic, frame, mat } with item ids from js/app/sinks-config.js ('' = the free default). Friends' looks are
   outside data: an id only ever picks from our own lists.
   The one way to draw a player, everywhere (Gandalf, 15 Dec 2026: "use the same exact profile icon stuff"): only the size
   class (cls, css/pics.css) differs. No picture, or one that does not load = your first letter in the same square.
   MosjesPics: art(id), html(look, name, cls), mine(name, cls), friend(key, name, cls, known, age), seat(i, name, cls), mat(i),
   who(i, name, side), refresh() (draws again what changed on the page: your look, a frame whose rent ended). */
(function (global, Save) {
  'use strict';
  const FRESH = 20000, IN_GAME = 10 * 60000;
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
      (src ? '<img class="av-in" src="' + url(src) + '" alt="" draggable="false" data-letter="' + esc(letter) + '">' : '<span class="av-in av-plain">' + esc(letter) + '</span>') + '</span>';
  }

  const myLook = () => (Shop() && Save.current() && Save.me() ? Shop().worn(Save.me()) : {});
  const sig = (look) => ((look && look.pic) || '') + '|' + ((look && look.frame) || '');
  /* A picture that can be drawn again later (refresh): whose it is ('' = yours), and what it shows now. */
  const tag = (key, look, name, cls) => html(look, name, cls).replace('<span ', '<span data-pic-of="' + esc(key) + '" data-pic-name="' + esc(name) +
    '" data-pic-cls="' + esc(cls || '') + '" data-pic-look="' + esc(sig(look)) + '" ');
  const mine = (name, cls) => tag('', myLook(), name, cls);

  /* A friend's picture. Drawn with what we know (known = their look from the match or deck, until theirs is here), and
     drawn again when their look has been fetched. age = how old their look may be, in ms. */
  const lookNow = (key) => global.MosjesFlexShare.look(friends[key]);
  function friend(key, name, cls, known, age) {
    load(age || FRESH);
    return tag(key, friends[key] ? lookNow(key) : known || {}, name, cls);
  }
  function refresh() {
    global.document.querySelectorAll('[data-pic-of]').forEach((el) => {
      const key = el.dataset.picOf;
      if (key ? !friends[key] : !Save.me()) return;
      const look = key ? lookNow(key) : myLook();
      if (sig(look) !== el.dataset.picLook) el.outerHTML = tag(key, look, el.dataset.picName, el.dataset.picCls);
    });
  }
  global.document.addEventListener('error', (ev) => {
    const img = ev.target;
    if (img.matches && img.matches('img.av-in')) img.outerHTML = '<span class="av-in av-plain">' + esc(img.dataset.letter) + '</span>';
  }, true);
  function load(age) {
    const share = global.MosjesFlexShare;
    if (!share || loading || Date.now() - loadedAt < age) return;
    loading = true;
    share.all().then((all) => {
      loading = false; loadedAt = Date.now(); friends = all || {};
      refresh();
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
  /* The friend in this seat (their player id), or ''. */
  function friendAt(i) {
    const st = (global.UI && global.UI.st) || {};
    if (st.mode === 'live' && st.live) return i === st.viewer ? '' : st.live.uid || '';
    return st.auto && i === 1 && st.auto.opp && st.auto.opp.kind === 'friend' ? st.auto.opp.key : '';
  }
  function seat(i, name, cls) {
    const key = friendAt(i), look = lookOf(i);
    return key ? friend(key, name, cls, look, IN_GAME) : html(look, name, cls);
  }

  /* The attributes that put a seat's playmat under its side of the board, or ''. */
  function mat(i) {
    const src = art(lookOf(i).mat);
    return src ? ' data-mat style="--mat:url(\'' + new global.URL(url(src), global.document.baseURI).href + '\')"' : '';
  }

  /* Picture and name on the VS splash; side is 'you' or 'them'. */
  const who = (i, name, side) => '<span class="vs-who ' + side + '">' + seat(i, name, 'av-vs') + '<b>' + esc(name) + '</b></span>';

  /* STUB (lead, step 0): chat B fills this in. True when the mat has its art file in assets/mat-art/. */
  function matReady() { return false; }

  global.MosjesPics = { art, html, mine, friend, seat, mat, who, refresh, matReady };
})(window, window.MosjesSave);
