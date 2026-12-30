/* Bench v2: the level-up screen (design-level.md), 22 Dec: the ring, "Level 20", the playmat of the level big (or "Coming soon"),
   the other rewards of the levels you went up, and two buttons: "Use <playmat>" and "Nice". Several levels = one screen.
   It shows on the next screen change after you levelled up, never over a battle or a pack opening (router.js).
   Rewards are already yours (js/app/level-reward.js); this only tells you. "Nice" remembers that you saw it.
   Pick any ready playmat tile: the big picture and "Use <playmat>" follow it. Unlock cards come from MosjesSinks.level.announce.
   Tests: navigator.webdriver hides it unless MosjesLevelUp.force (like Animations, js/ui/fx-settings.js). */
(function (G, Save) {
  'use strict';
  const QUIET = ['login', 'starter', 'closed', 'packs'];
  const RING = { bronze: 'bronze', silver: 'silver', gold: 'gold', colours: 'four colours', ice: 'ice' };
  const doc = G.document;
  const esc = (s) => G.Shell.esc(s);

  /* A reward tile. kind: 'mat' (featured, art as the picture), 'quiet' (coins, packs), '' (other). */
  /* Watermark glyphs for the plain tiles (a faint outline, behind the text; css/screens/level.css .lvl-wm). */
  const WM = {
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    pack: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4 10h16" stroke="currentColor" stroke-width="1.4"/></svg>'
  };
  const gift = (kind, title, sub, i, wm) => '<div class="lvl-gift lvl-gift-' + kind + '" style="--i:' + i + '">' + (wm ? '<i class="lvl-wm">' + WM[wm] + '</i>' : '') +
    '<b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div>';
  /* A ready playmat is a button you can pick; one with no art yet is a plain tile. */
  const matTile = (e, i) => {
    const ready = G.MosjesPics.matReady(e.mat);
    const inner = '<img src="' + esc(G.MosjesPics.art(e.mat)) + '" alt="" draggable="false"><i class="lvl-tag">Playmat</i><b>' + esc(e.name || e.mat) + '</b><span>Level ' + e.level + ' · your playmat</span>';
    if (!ready) return '<div class="lvl-gift lvl-gift-mat lvl-gift-soon" style="--i:' + i + '"><i class="lvl-tag">Playmat</i><b>' + esc(e.name || e.mat) + '</b><span>Level ' + e.level + ' · Coming soon</span></div>';
    return '<button type="button" class="lvl-gift lvl-gift-mat" data-mat="' + esc(e.mat) + '" aria-pressed="false" style="--i:' + i + '">' + inner + '</button>';
  };

  /* The playmat of the highest level you went up to that is ready: { mat, name, level } or null. */
  function bigMat(track) {
    const mats = track.filter((e) => e.mat && G.MosjesPics.matReady(e.mat));
    return mats.length ? mats[mats.length - 1] : null;
  }

  /* An Auto opener speed: a featured tile like a playmat, no picture. */
  const speedTile = (e, i) => '<div class="lvl-gift lvl-gift-mat lvl-gift-speed" style="--i:' + i + '"><i class="lvl-tag">Auto opener</i><b>Auto opener ' + esc(e.speed) + '</b><span>Level ' + e.level + ' · faster packs</span></div>';

  /* A look for the display case: its picture. You put it on in Looks. */
  const caseTile = (e, i) => '<div class="lvl-gift lvl-gift-mat lvl-gift-case" style="--i:' + i + '"><img src="img/case/' + esc(e.case) + '.webp" alt="" draggable="false"><i class="lvl-tag">Display case</i><b>' + esc(e.caseName) + '</b><span>Level ' + e.level + ' · put it on in Looks</span></div>';

  /* A frame around your picture: shown on the picture you wear. */
  const frameTile = (e, i) => '<div class="lvl-gift lvl-gift-mat lvl-gift-speed lvl-gift-frame" style="--i:' + i + '">' + G.MosjesPics.html({ pic: G.MosjesFlexShop.worn(Save.me()).pic, frame: e.frame }, (Save.current() || {}).name, 'av-ware') +
    '<i class="lvl-tag">Frame</i><b>' + esc(e.frameName) + '</b><span>Level ' + e.level + ' · put it on in Looks</span></div>';

  /* The reward grid: every line of the track (a level can have two things: level 50 is a playmat and 5 Duure packs). */
  function rewards(news, track, sel) {
    const C = G.MosjesSinks.level, out = [];
    let i = 0;
    if (news.title) out.push(gift('title', news.title, G.MosjesLevel.chosen(Save.me()) ? 'New title. Choose it in Looks.' : 'Your new title.', i++));
    if (news.packs > 0) out.push(gift('quiet', news.packs === 1 ? 'Free Eclipse Booster' : news.packs + ' free Eclipse Boosters', 'Waiting in your packs.', i++, 'pack'));
    track.forEach((e) => {
      /* The picked playmat is the big picture, so it is not repeated as a tile (it shows once). */
      if (e.mat && e.mat !== sel) out.push(matTile(e, i++));
      if (e.case) out.push(caseTile(e, i++));
      if (e.frame) out.push(frameTile(e, i++));
      if (e.coins) out.push(gift('quiet', G.MosjesLevelReward.label({ coins: e.coins }), 'Level ' + e.level + ' · in your coins', i++, 'coin'));
      if (e.packs) out.push(gift('quiet', G.MosjesLevelReward.label({ packs: e.packs }), 'Level ' + e.level + ' · waiting in your packs', i++, 'pack'));
      if (e.speed) out.push(speedTile(e, i++));
    });
    Object.keys(C.announce || {}).forEach((key) => {
      const at = C.unlocks[key];
      if (at > news.from && at <= news.to) out.push(gift('', C.announce[key], 'You can use it now.', i++));
    });
    /* data-n: a short list (1 to 3 rewards) fills the row instead of leaving its right side empty (css/screens/level.css). */
    return '<div class="lvl-grid" data-n="' + out.length + '">' + out.join('') + '</div>';
  }

  function ringText(level) {
    const U = G.MosjesLevelUI, b = U.band(level);
    return b ? 'Your ring: ' + b + ' of 5, in ' + RING[U.BANDS[b]] + '.' : 'Your ring starts filling at level ' + G.MosjesSinks.level.badgeEvery + '.';
  }

  const close = () => { const el = doc.getElementById('lvl-up'); if (el) el.remove(); };

  function show(news) {
    const track = G.MosjesLevelReward.between(news.from, news.to), first = bigMat(track);
    const el = doc.createElement('div');
    el.id = 'lvl-up';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Level up');
    /* The big picture is a button: tap it to take the playmat off (it then shows as a tile again). */
    const hero = first ? '<button type="button" class="lvl-up-mat" data-unpick aria-pressed="true" aria-label="Playmat ' + esc(first.name || first.mat) + ', tap to take it off"><img class="lvl-hero-img" src="' + esc(G.MosjesPics.art(first.mat)) + '" alt="" draggable="false">' +
      '<div class="lvl-cap"><i class="lvl-tag">Playmat</i><b class="lvl-hero-name">' + esc(first.name || first.mat) + '</b><span class="lvl-hero-sub">Level ' + first.level + ' · your playmat</span></div></button>' : '';
    el.innerHTML = '<div class="lvl-up-box"><span class="lvl-kicker">Level up</span><span class="lvl-up-ring">' + G.MosjesLevelUI.ring(news.to, 150) + '</span>' +
      '<b class="lvl-up-n">Level ' + news.to + '</b><p>' + ringText(news.to) + '</p>' + hero + rewards(news, track, first && first.mat) +
      '<div class="lvl-up-actions">' + (first ? '<button class="btn primary lvl-up-use" type="button"></button>' : '') +
      '<button class="btn quiet lvl-up-ok" type="button">Nice</button></div></div>';

    /* The picked playmat (or none: click the picked tile again). The big picture, the tiles' pressed state and the "Use"
       button follow it. "Use" equips only a pick; with none it is disabled. "Nice" never changes the worn mat. */
    let chosen = first && first.mat;
    const byId = (id) => track.find((e) => e.mat === id);
    const useBtn = el.querySelector('.lvl-up-use');
    const sync = (redraw) => {
      const e = chosen && byId(chosen);
      const hero = el.querySelector('.lvl-up-mat');
      if (hero) hero.hidden = !e;
      if (e) {
        el.querySelector('.lvl-hero-img').src = G.MosjesPics.art(chosen);
        el.querySelector('.lvl-hero-name').textContent = e.name || chosen;
        el.querySelector('.lvl-hero-sub').textContent = 'Level ' + e.level + ' · your playmat';
      }
      /* The grid lists every playmat except the one in the big picture, so each mat shows once. */
      const grid = el.querySelector('.lvl-grid');
      if (grid) { const tmp = doc.createElement('div'); tmp.innerHTML = rewards(news, track, chosen); const next = tmp.firstElementChild; if (redraw) next.classList.add('lvl-still'); grid.replaceWith(next); }
      if (useBtn) { useBtn.disabled = !e; useBtn.textContent = e ? 'Use ' + (e.name || chosen) : 'Use none'; }
    };
    const pick = (id) => {
      const e = byId(id);
      if (!e || !G.MosjesPics.matReady(id)) return;
      chosen = id;
      sync(true);
    };
    const unpick = () => { chosen = null; sync(true); };
    const ok = () => { Save.changeMe((p) => { G.MosjesLevel.markSeen(p); }); close(); };
    const use = () => { if (!chosen) return; Save.changeMe((p) => { G.MosjesLevel.markSeen(p); G.MosjesFlexShop.equip(p, 'mat', chosen); }); close(); };
    /* Select: a tile in the grid. Deselect: the big picture. */
    el.addEventListener('click', (ev) => {
      if (ev.target.closest && ev.target.closest('[data-unpick]')) { unpick(); return; }
      const tile = ev.target.closest ? ev.target.closest('[data-mat]') : null;
      if (tile) pick(tile.getAttribute('data-mat'));
    });
    el.querySelector('.lvl-up-ok').onclick = ok;
    if (useBtn) useBtn.onclick = use;
    sync(false);
    el.onkeydown = (ev) => { if (ev.key === 'Escape') ok(); };
    doc.body.appendChild(el);
    (useBtn || el.querySelector('.lvl-up-ok')).focus({ preventScroll: true });
  }

  const LevelUp = {
    force: false,
    check(route) {
      close();
      if (!Save.current() || QUIET.indexOf(route) >= 0 || String(route).indexOf('game') === 0) return;
      if (G.navigator.webdriver && !LevelUp.force) return;
      const news = G.MosjesLevel.news(Save.me());
      if (news) show(news);
    }
  };
  G.MosjesLevelUp = LevelUp;
})(window, window.MosjesSave);
