/* Bench v2: the level-up screen (design-level.md): the ring big, "Level 20", one card per reward, one button.
   It shows on the next screen change after you levelled up, never over a battle or a pack opening (router.js).
   Rewards are already yours (js/app/level.js); this only tells you. "Nice" remembers that you saw it.
   Unlock cards come from MosjesSinks.level.announce: a line there once that screen exists.
   Tests: navigator.webdriver hides it unless MosjesLevelUp.force (like Animations, js/ui/fx-settings.js). */
(function (G, Save) {
  'use strict';
  const QUIET = ['login', 'starter', 'closed', 'packs'];
  const RING = { bronze: 'bronze', silver: 'silver', gold: 'gold', colours: 'four colours', ice: 'ice' };
  const doc = G.document;
  const gift = (title, sub) => '<div class="lvl-gift"><b>' + G.Shell.esc(title) + '</b>' + G.Shell.esc(sub) + '</div>';

  function rewards(news) {
    const C = G.MosjesSinks.level, out = [];
    if (news.packs > 0) out.push(gift(news.packs === 1 ? 'Free Obby Crew Booster' : news.packs + ' free Obby Crew Boosters', 'Waiting in your packs.'));
    Object.keys(C.announce || {}).forEach((key) => {
      const at = C.unlocks[key];
      if (at > news.from && at <= news.to) out.push(gift(C.announce[key], 'You can use it now.'));
    });
    return out.join('');
  }

  function ringText(level) {
    const U = G.MosjesLevelUI, b = U.band(level);
    return b ? 'Your ring: ' + b + ' of 5, in ' + RING[U.BANDS[b]] + '.' : 'Your ring starts filling at level ' + G.MosjesSinks.level.badgeEvery + '.';
  }

  const close = () => { const el = doc.getElementById('lvl-up'); if (el) el.remove(); };

  function show(news) {
    const el = doc.createElement('div');
    el.id = 'lvl-up';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Level up');
    el.innerHTML = '<div class="lvl-up-box"><span class="lvl-kicker">Level up</span><span class="lvl-up-ring">' + G.MosjesLevelUI.ring(news.to, 150) + '</span>' +
      '<b class="lvl-up-n">Level ' + news.to + '</b><p>' + ringText(news.to) + '</p>' + rewards(news) +
      '<button class="btn lvl-up-ok" type="button">Nice</button></div>';
    const ok = () => { Save.changeMe((p) => { G.MosjesLevel.markSeen(p); }); close(); };
    el.querySelector('.lvl-up-ok').onclick = ok;
    el.onkeydown = (ev) => { if (ev.key === 'Escape') ok(); };
    doc.body.appendChild(el);
    el.querySelector('.lvl-up-ok').focus();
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
