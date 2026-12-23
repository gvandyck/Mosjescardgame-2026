/* Bench v2: the level-up screen (design-level.md), 22 Dec: the ring, "Level 20", the playmat of the level big (or "Coming soon"),
   the other rewards of the levels you went up, and two buttons: "Use this playmat" and "Nice". Several levels = one screen.
   It shows on the next screen change after you levelled up, never over a battle or a pack opening (router.js).
   Rewards are already yours (js/app/level-reward.js); this only tells you. "Nice" remembers that you saw it.
   Unlock cards come from MosjesSinks.level.announce: a line there once that screen exists.
   Tests: navigator.webdriver hides it unless MosjesLevelUp.force (like Animations, js/ui/fx-settings.js). */
(function (G, Save) {
  'use strict';
  const QUIET = ['login', 'starter', 'closed', 'packs'];
  const RING = { bronze: 'bronze', silver: 'silver', gold: 'gold', colours: 'four colours', ice: 'ice' };
  const doc = G.document;
  const esc = (s) => G.Shell.esc(s);
  /* A reward tile. kind: 'mat' (featured, art as the picture), 'quiet' (coins, packs), '' (other). */
  const gift = (kind, title, sub, i) => '<div class="lvl-gift lvl-gift-' + kind + '" style="--i:' + i + '"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div>';
  const matTile = (e, ready, i) => '<div class="lvl-gift lvl-gift-mat' + (ready ? '' : ' lvl-gift-soon') + '" style="--i:' + i + '">' +
    (ready ? '<img src="' + esc(G.MosjesPics.art(e.mat)) + '" alt="" draggable="false">' : '') +
    '<i class="lvl-tag">Playmat</i><b>' + esc(e.name || e.mat) + '</b><span>Level ' + e.level + (ready ? ' · your playmat' : ' · Coming soon') + '</span></div>';

  /* The playmat of the highest level you went up to that is ready: { mat, name, level } or null. */
  function bigMat(track) {
    const mats = track.filter((e) => e.mat && G.MosjesPics.matReady(e.mat));
    return mats.length ? mats[mats.length - 1] : null;
  }

  /* The reward grid. The big playmat (hero) is not repeated here. Every line of the track is shown, even when a level has
     two things (level 50: a playmat and 5 Duure packs). */
  function rewards(news, track, hero) {
    const C = G.MosjesSinks.level, out = [];
    let i = 0;
    if (news.packs > 0) out.push(gift('quiet', news.packs === 1 ? 'Free Eclipse Booster' : news.packs + ' free Eclipse Boosters', 'Waiting in your packs.', i++));
    track.forEach((e) => {
      if (e.mat && (!hero || e.mat !== hero.mat)) out.push(matTile(e, G.MosjesPics.matReady(e.mat), i++));
      if (e.coins) out.push(gift('quiet', G.MosjesLevelReward.label(e), 'Level ' + e.level + ' · in your coins', i++));
      if (e.packs) out.push(gift('quiet', G.MosjesLevelReward.label(e), 'Level ' + e.level + ' · waiting in your packs', i++));
    });
    Object.keys(C.announce || {}).forEach((key) => {
      const at = C.unlocks[key];
      if (at > news.from && at <= news.to) out.push(gift('', C.announce[key], 'You can use it now.', i++));
    });
    return '<div class="lvl-grid">' + out.join('') + '</div>';
  }

  function ringText(level) {
    const U = G.MosjesLevelUI, b = U.band(level);
    return b ? 'Your ring: ' + b + ' of 5, in ' + RING[U.BANDS[b]] + '.' : 'Your ring starts filling at level ' + G.MosjesSinks.level.badgeEvery + '.';
  }

  const close = () => { const el = doc.getElementById('lvl-up'); if (el) el.remove(); };

  function show(news) {
    const track = G.MosjesLevelReward.between(news.from, news.to), mat = bigMat(track);
    const el = doc.createElement('div');
    el.id = 'lvl-up';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Level up');
    const picture = mat ? '<div class="lvl-up-mat"><img src="' + esc(G.MosjesPics.art(mat.mat)) + '" alt="" draggable="false">' +
      '<div class="lvl-cap"><i class="lvl-tag">Playmat</i><b>' + esc(mat.name || mat.mat) + '</b><span>Level ' + mat.level + ' · your playmat</span></div></div>' : '';
    el.innerHTML = '<div class="lvl-up-box"><span class="lvl-kicker">Level up</span><span class="lvl-up-ring">' + G.MosjesLevelUI.ring(news.to, 150) + '</span>' +
      '<b class="lvl-up-n">Level ' + news.to + '</b><p>' + ringText(news.to) + '</p>' + picture + rewards(news, track, mat) +
      '<div class="lvl-up-actions">' + (mat ? '<button class="btn primary lvl-up-use" type="button">Use this playmat</button>' : '') +
      '<button class="btn quiet lvl-up-ok" type="button">Nice</button></div></div>';
    const ok = () => { Save.changeMe((p) => { G.MosjesLevel.markSeen(p); }); close(); };
    const use = () => { Save.changeMe((p) => { G.MosjesLevel.markSeen(p); G.MosjesFlexShop.equip(p, 'mat', mat.mat); }); close(); };
    el.querySelector('.lvl-up-ok').onclick = ok;
    const useBtn = el.querySelector('.lvl-up-use');
    if (useBtn) useBtn.onclick = use;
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
