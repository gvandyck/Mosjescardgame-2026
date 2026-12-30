/* Bench v2: profile pictures wherever people meet (design-pictures.md): a rounded square, your first letter for free, a
   rented foil frame around it. And the playmat under a side of the board. Looks: css/pics.css, css/frames.css.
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
  /* Every playmat has its own picture, 2800 x 816 (30 mats, 23 Dec; docs/proto-bench-v2/mats-and-levels). A mat is only worn or sold
     once it is also in sinks-config.js. Write the full path here: tools/build-hosting.cjs copies only the files it finds by name. */
  const MAT_ART = {
    /* Every art file named here literally, so the hosting build copies it (level-track mats). ?v=2: a picture that was replaced under the
       same name (24 Dec), so a browser that kept the old one gets the new one. */
    'mat-burning-sky': 'assets/mat-art/mat-burning-sky.webp?v=2',
    'mat-dragon-waves': 'assets/mat-art/mat-dragon-waves.webp?v=2',
    'mat-fire-swirl': 'assets/mat-art/mat-fire-swirl.webp?v=2',
    'mat-glowing-sea': 'assets/mat-art/mat-glowing-sea.webp?v=2',
    'mat-leaf-dragon': 'assets/mat-art/mat-leaf-dragon.webp?v=2',
    'mat-lightning': 'assets/mat-art/mat-lightning.webp?v=2',
    'mat-red-skyline': 'assets/mat-art/mat-red-skyline.webp?v=2',
    'mat-red-tree': 'assets/mat-art/mat-red-tree.webp?v=2',
    'mat-roots': 'assets/mat-art/mat-roots.webp?v=2',
    'mat-snow-valley': 'assets/mat-art/mat-snow-valley.webp?v=2',
    'mat-star-valley': 'assets/mat-art/mat-star-valley.webp?v=2',
    'mat-arcade': 'assets/mat-art/mat-arcade.webp',
    'mat-bank': 'assets/mat-art/mat-bank.webp',
    'mat-box': 'assets/mat-art/mat-box.webp',
    'mat-cockpit': 'assets/mat-art/mat-cockpit.webp',
    'mat-crystals': 'assets/mat-art/mat-crystals.webp',
    'mat-daken': 'assets/mat-art/mat-daken.webp',
    'mat-dooie-boel': 'assets/mat-art/mat-dooie-boel.webp',
    'mat-eendjes': 'assets/mat-art/mat-eendjes.webp',
    'mat-gym': 'assets/mat-art/mat-gym.webp',
    'mat-homeschool': 'assets/mat-art/mat-homeschool.webp',
    'mat-keuken': 'assets/mat-art/mat-keuken.webp',
    'mat-lava': 'assets/mat-art/mat-lava.webp',
    'mat-manta-sea': 'assets/mat-art/mat-manta-sea.webp',
    'mat-natuur': 'assets/mat-art/mat-natuur.webp',
    'mat-night-wave': 'assets/mat-art/mat-night-wave.webp',
    'mat-obby-1': 'assets/mat-art/mat-obby-1.webp',
    'mat-obby-2': 'assets/mat-art/mat-obby-2.webp',
    'mat-obby-keuken': 'assets/mat-art/mat-obby-keuken.webp',
    'mat-ochtend-erna': 'assets/mat-art/mat-ochtend-erna.webp',
    'mat-overgrown-city': 'assets/mat-art/mat-overgrown-city.webp',
    'mat-perron': 'assets/mat-art/mat-perron.webp',
    'mat-preorder': 'assets/mat-art/mat-preorder.webp',
    'mat-punto-banco': 'assets/mat-art/mat-punto-banco.webp',
    'mat-rugby': 'assets/mat-art/mat-rugby.webp',
    'mat-silverstone': 'assets/mat-art/mat-silverstone.webp',
    'mat-terras-aad': 'assets/mat-art/mat-terras-aad.webp',
    'mat-woonkamer': 'assets/mat-art/mat-woonkamer.webp',
    'mat-youri': 'assets/mat-art/mat-youri.webp',
    'mat-zandvoort': 'assets/mat-art/mat-zandvoort.webp',
    'mat-nebula': 'assets/mat-art/mat-nebula.webp',
    'mat-milky-way': 'assets/mat-art/mat-milky-way.webp',
    'mat-galaxy': 'assets/mat-art/mat-galaxy.webp',
    'mat-water': 'assets/mat-art/mat-water.webp',
    'mat-fire': 'assets/mat-art/mat-fire.webp'
  };
  let friends = {}, loadedAt = 0, loading = false;

  const item = (id) => (id && Shop() ? Shop().item(String(id)) : null);

  /* The picture of a profile picture or playmat, or null. Sleeves have none yet. */
  function art(id) {
    const x = item(id);
    if (!x) return null;
    if (x.kind === 'pic') return x.drop ? null : 'img/pics/' + x.id.slice(4) + '.webp' + (x.mat ? '?v=2' : '');   // v=2: new squares under the same names (26 Dec)
    if (x.kind === 'banner') return art(x.mat);
    if (x.kind === 'case') return 'img/case/' + x.id + '.webp';   // tools/make-case-pictures.cjs
    if (x.kind !== 'mat') return null;
    return matReady(x.id) ? ((global.UI && global.UI.ART_BASE) || '../../') + (MAT_ART[x.id] || 'assets/mat-art/' + x.id + '.webp') : null;
  }
  /* Mats whose art file is in assets/mat-art/ (merged from feature/mats-and-levels; tools/make-mat-art.cjs). A mat is ready
     if it is in MAT_ART above or in this list. Level rewards wait for a ready mat (js/app/level-reward.js). */
  const MAT_READY = ['mat-daken', 'mat-zandvoort', 'mat-punto-banco', 'mat-natuur', 'mat-keuken', 'mat-youri', 'mat-gym', 'mat-cockpit', 'mat-silverstone', 'mat-arcade', 'mat-woonkamer', 'mat-bank', 'mat-roots', 'mat-glowing-sea', 'mat-burning-sky', 'mat-crystals', 'mat-snow-valley', 'mat-star-valley', 'mat-fire-swirl', 'mat-red-tree', 'mat-manta-sea', 'mat-lightning', 'mat-red-skyline', 'mat-night-wave', 'mat-dragon-waves', 'mat-leaf-dragon', 'mat-overgrown-city', 'mat-nebula', 'mat-milky-way', 'mat-galaxy', 'mat-water', 'mat-fire'];
  function matReady(id) { id = String(id); return !!MAT_ART[id] || MAT_READY.indexOf(id) >= 0; }
  const url = (path) => encodeURI(path);

  /* The Orbit frame's light: the half of its path behind the picture, and the half in front (css/frames.css). */
  const ORBIT = '<i class="bk"><b></b></i><i><b></b></i>';

  /* The Birds frame's two canvases, behind and in front (js/app/birds.js draws on them). */
  const BIRDS = '<canvas class="bk"></canvas><canvas></canvas>';

  function html(look, name, cls) {
    const src = look && art(look.pic), x = look && item(look.frame), frame = x && x.kind === 'frame' ? x.look : '';
    const letter = (String(name || '?').trim()[0] || '?').toUpperCase();
    return '<span class="av' + (cls ? ' ' + cls : '') + (frame ? ' fr fr-' + frame : '') + '" aria-hidden="true">' +
      (src ? '<img class="av-in" src="' + url(src) + '" alt="" draggable="false" data-letter="' + esc(letter) + '">' : '<span class="av-in av-plain">' + esc(letter) + '</span>') + (frame === 'orbit' ? ORBIT : frame === 'birds' ? BIRDS : frame === 'fire' ? global.MosjesEmbers.FRAME : '') + '</span>';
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

  /* The desktop mat is wider than the art (1560 x 408 against 2800 x 816, Gandalf 24 Dec), so about 5% is cut off at the top and
     at the bottom. These mats have something at the top that must stay whole (a moon, a head, horns, a neon sign): they keep the
     top of the picture and lose the bottom tenth instead. css/battle-desk.css reads --mat-y; the phone board does not. */
  const MAT_KEEP_TOP = ['mat-red-skyline', 'mat-red-tree', 'mat-eendjes', 'mat-leaf-dragon', 'mat-box', 'mat-dragon-waves', 'mat-preorder'];

  /* The picture behind a name on the Profile: css url(…) of this playmat, or '' (none, or not one of ours). */
  const banner = (id) => { const x = item(id), src = x && x.kind === 'mat' && art(id); return src ? 'url("' + new global.URL(url(src), global.document.baseURI).href + '")' : ''; };

  /* The attributes that put a seat's playmat under its side of the board, or ''. */
  function mat(i) {
    const id = lookOf(i).mat, src = art(id);
    return src ? ' data-mat style="--mat:url(\'' + new global.URL(url(src), global.document.baseURI).href + '\')' + (MAT_KEEP_TOP.indexOf(id) >= 0 ? ';--mat-y:0%' : '') + '"' : '';
  }

  /* Picture and name on the VS splash; side is 'you' or 'them'. */
  const who = (i, name, side) => '<span class="vs-who ' + side + '">' + seat(i, name, 'av-vs') + '<b>' + esc(name) + '</b></span>';

  global.MosjesPics = { art, html, mine, friend, seat, mat, banner, who, refresh, matReady };
})(window, window.MosjesSave);
