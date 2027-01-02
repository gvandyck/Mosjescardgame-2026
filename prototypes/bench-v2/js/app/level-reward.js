/* Bench v2: the reward track (22 Dec 2026). One place that pays what you have reached, once:
   a free booster at every level-up (as before), then the line of js/app/level-track-config.js for each level you reached.
   p.xp.given = { 'boost:7': 1, 'coins:6': 1, 'packs:10': 1, 'mat:mat-daken': 1 } — a reward is never paid twice.
   A mat with no art yet (MosjesPics.matReady) is not given: it stays due and is given by itself once the art is there.
   Coins at a level-up go through MosjesLedger.change with the reason 'level'.
   Old saves (p.xp.rewarded, no p.xp.given yet) keep their boosters and get the rest of the track now.
   Pure data in, no DOM. The one caller is js/app/level.js (reward()). */
(function (G) {
  'use strict';
  const C = () => G.MosjesSinks.level;
  const R = () => G.MosjesLevelRules;
  const track = () => G.MosjesSinks.levelTrack || [];
  const ready = (id) => !!(G.MosjesPics && G.MosjesPics.matReady && G.MosjesPics.matReady(id));
  const owns = (p, id) => !!(G.MosjesFlexShop && G.MosjesFlexShop.has && G.MosjesFlexShop.has(p, id));

  /* p.xp.given. A save from before this change has no given yet: its boosters up to xp.rewarded were paid by the old code
     (one per level, and nothing else), so those are marked now. Idempotent. */
  function givenOf(p) {
    const given = p.xp.given || (p.xp.given = {}), old = p.xp.rewarded || 1, every = C().packEvery;
    for (let L = 2; L <= old; L++) if (L % every === 0) given['boost:' + L] = given['boost:' + L] || 1;
    return given;
  }

  /* The coins of line e are paid: marked, or the player got what this level gave before (e.was). */
  const coinsPaid = (given, e) => !!(given['coins:' + e.level] || (e.was && given[e.was]));

  /* What is due for the level you have now (not yet paid, mats not ready included as waiting). */
  function due(p) {
    const level = R().progress((p.xp || {}).total).level, given = givenOf(p || { xp: {} });
    const out = { level, boosters: [], coins: [], packs: [], mats: [], cases: [], frames: [] };
    for (let L = 2; L <= level; L++) if (L % C().packEvery === 0 && !given['boost:' + L]) out.boosters.push(L);
    track().forEach((e) => {
      if (e.level > level) return;
      if (e.coins && !coinsPaid(given, e)) out.coins.push({ level: e.level, coins: e.coins });
      if (e.packs && !given['packs:' + e.level]) out.packs.push({ level: e.level, packs: e.packs });
      if (e.mat && !given['mat:' + e.mat]) out.mats.push({ level: e.level, mat: e.mat, ready: ready(e.mat) });
      if (e.case && !given['case:' + e.case]) out.cases.push({ level: e.level, case: e.case });
      if (e.frame && !given['frame:' + e.frame]) out.frames.push({ level: e.level, frame: e.frame });
    });
    return out;
  }

  /* While fn runs, the track's coins wait: they stay due, and the next pay() gives them. For a buy that is checked by
     firestore.rules (coins down by exactly the price), when its own XP brings a level (24 Dec 2026, numbered-store.js). */
  let waiting = false;
  function holdCoins(fn) {
    const was = waiting;
    waiting = true;
    try { return fn(); } finally { waiting = was; }
  }

  /* Pays everything due. Returns what was paid now: { boosters, coins, packs, mats: [id] }. Safe to call again. */
  function pay(p) {
    const level = R().progress(p.xp.total).level, given = givenOf(p), paid = { boosters: 0, coinSum: 0, packs: 0, mats: [] };
    p.xp.rewarded = Math.max(p.xp.rewarded || 1, level);
    for (let L = 2; L <= level; L++) {
      if (L % C().packEvery !== 0 || given['boost:' + L]) continue;
      given['boost:' + L] = 1;
      p.packs = p.packs || {};
      p.packs[C().pack] = (p.packs[C().pack] || 0) + 1;
      paid.boosters += 1;
    }
    track().forEach((e) => {
      if (e.level > level) return;
      if (e.coins && !waiting && !coinsPaid(given, e)) {
        given['coins:' + e.level] = 1;
        G.MosjesLedger.change(p, e.coins, 'level', { level: e.level });
        paid.coinSum += e.coins;
      }
      if (e.packs && !given['packs:' + e.level]) {
        given['packs:' + e.level] = 1;
        p.packs = p.packs || {};
        p.packs[C().trackPack] = (p.packs[C().trackPack] || 0) + e.packs;
        paid.packs += e.packs;
      }
      /* An Auto opener speed: this mark is what unlocks it (js/app/auto-speed.js). */
      if (e.speed && !given['speed:' + e.speed]) {
        given['speed:' + e.speed] = 1;
        paid.speeds = (paid.speeds || []).concat(e.speed);
      }
      /* A mat you already own (bought before it became a reward, e.g. Gym) counts as given: nothing is granted twice. */
      if (e.mat && !given['mat:' + e.mat] && ready(e.mat) && (owns(p, e.mat) || G.MosjesFlexShop.grant(p, e.mat))) {
        given['mat:' + e.mat] = 1;
        paid.mats.push(e.mat);
      }
      /* A look for the display case (js/app/case-styles.js). */
      if (e.case && !given['case:' + e.case] && (owns(p, e.case) || (G.MosjesFlexShop && G.MosjesFlexShop.grant(p, e.case)))) {
        given['case:' + e.case] = 1;
        paid.cases = (paid.cases || []).concat(e.case);
      }
      /* A frame around your picture (level 74: Fire). */
      if (e.frame && !given['frame:' + e.frame] && (owns(p, e.frame) || (G.MosjesFlexShop && G.MosjesFlexShop.grant(p, e.frame)))) {
        given['frame:' + e.frame] = 1;
        paid.frames = (paid.frames || []).concat(e.frame);
      }
    });
    return paid;
  }

  /* The next line of the track above your level: { level, text } or null when you have it all. */
  function next(p) {
    const level = R().progress((p.xp || {}).total).level;
    const e = track().find((x) => x.level > level);
    if (!e) return null;
    return { level: e.level, text: 'Level ' + e.level + ': ' + label(e) };
  }

  /* How a track line reads: the mat's name, or "500 coins", or "2 Duure packs"; joined with " + " when a line has more than one. */
  function label(e) {
    const parts = [];
    if (e.mat) parts.push((e.name || e.mat) + (e.case ? ' playmat' : ''));
    if (e.case) parts.push(e.caseName + ' display case');
    if (e.frame) parts.push(e.frameName + ' frame');
    if (e.coins) parts.push(num(e.coins) + ' coins');
    if (e.packs) parts.push(e.packs + (e.packs === 1 ? ' Duure pack' : ' Duure packs'));
    if (e.speed) parts.push('Auto opener ' + e.speed);
    return parts.join(' + ');
  }
  const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* Track lines for levels from < L <= to, for the level-up screen. */
  function between(from, to) { return track().filter((e) => e.level > from && e.level <= to); }

  G.MosjesLevelReward = { pay, holdCoins, due, next, label, between, givenOf };
})(typeof window !== 'undefined' ? window : globalThis);
