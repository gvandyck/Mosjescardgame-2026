// Bench v2: the Profile page (Gandalf, 6 Dec 2026: estimated worth of your cards, slabs and coins; opened from your name
// in the Lobby's top bar) and the Collection's sort (# / Value / Rarity: "Holo > rare > uncommon etc").
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs profile
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const sc = { centering: 9, corners: 9, surface: 9, print: 9, v: 2 };

// A common (plain + Holo), an uncommon (plain), a rare (plain); one slab of the rare, grade 9.
async function seed(page) {
  await page.goto(URL);
  return page.evaluate((sc) => {
    const S = window.MosjesSave, P = window.MOSJES_PACKS;
    const of = (t) => Object.keys(P.rarity).find((id) => P.rarity[id] === t && window.MosjesEngine.def(id));
    const ids = { common: of('common'), uncommon: of('uncommon'), rare: of('rare') };
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: {}, slabs: [] });
      p.copies = { [ids.common]: [{ finish: 'normal', scores: sc }, { finish: 'holo', scores: sc }], [ids.uncommon]: [{ finish: 'normal', scores: sc }], [ids.rare]: [{ finish: 'normal', scores: sc }] };
      Object.keys(p.copies).forEach((id) => { p.collection[id] = p.copies[id].length; });
      window.MosjesCopies.sync(p);
      p.slabs.push({ id: 'sl1', cardId: ids.rare, grade: 9, finish: 'normal', at: 1 });
    });
    const M = window.MosjesMarketPrices, slab = M.sellFor(M.live(ids.rare, 9, 'normal', 1, false), 9, 'normal');   // what selling it brings
    // what the shop pays for the four loose copies: its base price at their grade 9 × finish (js/app/sell-raw.js)
    const R = window.MosjesSellRaw, cp = (id, finish) => R.price(id, { finish, scores: sc });
    const prices = { common: cp(ids.common, 'normal'), commonHolo: cp(ids.common, 'holo'), uncommon: cp(ids.uncommon, 'normal'), rare: cp(ids.rare, 'normal') };
    const cards = prices.common + prices.commonHolo + prices.uncommon + prices.rare;
    return { ids, slab, prices, cards, total: cards + slab + 1000 };
  }, sc);
}
const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the Lobby name opens Profile, which adds up cards, slabs and coins', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const s = await seed(page);
      await page.goto(URL + '#dashboard');
      await page.locator('.dash-top a.who').click();
      await expect(page).toHaveURL(/#profile$/);
      await expect(page.locator('.pf-total [data-k=total]')).toHaveText(num(s.total));
      await expect(page.locator('.pf-stat[data-k=cards] b')).toHaveText(num(s.cards));
      await expect(page.locator('.pf-stat[data-k=cards] span')).toHaveText('4 loose copies');
      await expect(page.locator('.pf-stat[data-k=slabs] b')).toHaveText(num(s.slab));
      await expect(page.locator('.pf-top li').first()).toContainText('Slab · grade 9');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/profile-' + name + '.png' });
      expect(errors).toEqual([]);
    });

    test('Collection sorts by Value and by Rarity (Holo first, then Rare > Uncommon > Common)', async ({ page }) => {
      const s = await seed(page);
      await page.goto(URL + '#collection');
      const order = () => page.locator('#screen .coll-grid [data-card]').evaluateAll((b) => b.map((x) => x.dataset.card));
      // Gandalf, 7 Dec: tap # again for last card first.
      const first = await order();
      await expect(page.locator('[data-sort=number] .sort-dir')).toHaveText('↑');
      await page.locator('[data-sort=number]').click();
      await expect(page.locator('[data-sort=number] .sort-dir')).toHaveText('↓');
      expect(await order()).toEqual(first.slice().reverse());
      await page.locator('[data-sort=number]').click();
      expect(await order()).toEqual(first);
      await page.locator('[data-sort=rarity]').click();
      expect(await order()).toEqual([s.ids.common, s.ids.rare, s.ids.uncommon]);
      await page.locator('[data-sort=value]').click();
      const rank = Object.entries({ [s.ids.rare]: s.prices.rare, [s.ids.common]: s.prices.commonHolo, [s.ids.uncommon]: s.prices.uncommon }).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      expect(await order()).toEqual(rank);   // most valuable copy first
      await expect(page.locator('[data-sort=value]')).toHaveAttribute('aria-pressed', 'true');
      // Gandalf, 7 Dec: tap Value again for low first; the cards you don't own stay at the end.
      const cells = () => page.locator('#screen .coll-grid .cell').evaluateAll((c) => c.map((x) => !x.classList.contains('missing')));
      await expect(page.locator('[data-sort=value] .sort-dir')).toHaveText('↓');
      await page.locator('[data-sort=value]').click();
      await expect(page.locator('[data-sort=value] .sort-dir')).toHaveText('↑');
      expect(await order()).toEqual(rank.slice().reverse());
      const owned = await cells();
      expect(owned).toEqual(owned.slice().sort((a, b) => b - a));
      await page.locator('[data-sort=rarity]').click();   // another sort starts high first again
      await expect(page.locator('[data-sort=rarity] .sort-dir')).toHaveText('↓');
      await page.locator('[data-sort=rarity]').click();
      expect(await order()).toEqual([s.ids.uncommon, s.ids.rare, s.ids.common]);
      await page.locator('[data-sort=value]').click();
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/coll-sort-' + name + '.png' });
    });
  });
}

// Gandalf, 6 Dec 2026: "have the top 3 slabs showcased in the top with the cool hover".
test('Profile: your top 3 slabs on top (most valuable in the middle) with the holo tilt; a tap opens the slab pop-up', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { ids } = await seed(page);
  await page.evaluate((ids) => window.MosjesSave.changeMe((p) => {
    p.slabs.push({ id: 'sl2', cardId: ids.rare, grade: 10, finish: 'holo', at: 2 }, { id: 'sl3', cardId: ids.common, grade: 8, finish: 'normal', at: 3 },
      { id: 'sl4', cardId: ids.uncommon, grade: 7, finish: 'normal', at: 4 });
  }), ids);
  await page.goto(URL + '#profile');
  const show = page.locator('#screen .pf-show .pf-slab');
  await expect(show).toHaveCount(3);
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl2');   // the Holo 10 is worth most
  await expect(page.locator('#screen .pf-show .holo-host, #screen .pf-show .slab-hl').first()).toBeAttached();   // the holo tilt wrapper
  await page.locator('#screen .pf-slab.first').click();
  await expect(page.locator('.mk-look')).toHaveCount(1);
  expect(await page.evaluate(() => location.hash)).toBe('#profile');
});

// Gandalf, 6 Dec 2026: "option: select for showcase (not based on value, based on user pick)".
test('Profile: choose your showcase slabs; your first pick stands in the middle; By value goes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { ids } = await seed(page);
  await page.evaluate((ids) => window.MosjesSave.changeMe((p) => {
    p.slabs.push({ id: 'sl2', cardId: ids.rare, grade: 10, finish: 'holo', at: 2 }, { id: 'sl3', cardId: ids.common, grade: 8, finish: 'normal', at: 3 });
  }), ids);
  await page.goto(URL + '#profile');
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl2');   // by value at first
  await page.locator('#screen [data-pf=pick]').click();
  await page.locator('#screen [data-pf-pick=sl3]').click();
  await expect(page.locator('#screen [data-pf-pick=sl3] .pf-pick-n')).toHaveText('1');
  await page.locator('#screen [data-pf=done]').click();
  await expect(page.locator('#screen .pf-show .pf-slab')).toHaveCount(1);
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl3');   // the cheapest, because you picked it
  await page.reload();
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl3');   // saved
  await page.locator('#screen [data-pf=pick]').click();
  await page.locator('#screen [data-pf=value]').click();
  await expect(page.locator('#screen .pf-slab.first')).toHaveAttribute('data-pf-slab', 'sl2');
});

// Gandalf, 6 Dec 2026: "do we have a shared profile page?" → "Yes: friends can open it".
test('Profile: friends are listed; tapping one opens their profile (worth, record, showcase) and Back returns', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { ids } = await seed(page);
  // a second player on this device, with a Holo 10 slab, a record and a 3-slab showcase pick
  await page.evaluate((ids) => {
    const S = window.MosjesSave;
    S.create('Sander');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 777, collection: { [ids.rare]: 1 } });
      p.copies = { [ids.rare]: [{ finish: 'normal', scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } }] };
      window.MosjesCopies.sync(p);
      p.slabs.push({ id: 'ss1', cardId: ids.rare, grade: 10, finish: 'holo', at: 1, cert: 5 });
      p.stats = { games: 4, wins: 3, losses: 1, packsOpened: 12, auto: { wins: 10, losses: 5, draws: 0 } };
    });
    S.use(S.findByName('Gandalf').id);
  }, ids);
  // Friends see the collection only (Gandalf, 14 Dec): Sander's cards + slabs, never the 777 coins
  const collection = await page.evaluate(() => {
    const w = window.MosjesWorth.of(window.MosjesSave.profiles().find((p) => p.name === 'Sander'));
    return w.cards.coins + w.slabs.coins;
  });
  await page.goto(URL + '#profile');
  const friend = page.locator('#screen .pf-friends .pf-friend');
  await expect(friend).toHaveCount(1);
  await expect(friend).toContainText('Sander');
  await expect(friend).toContainText('12 packs opened');
  await expect(friend.locator('.pf-worth')).toHaveText(num(collection) + 'collection');
  await friend.click();
  await expect(page.locator('#screen .profile-page.friend')).toHaveCount(1);
  await expect(page.locator('#screen .pf-who h2')).toHaveText('Sander');
  await expect(page.locator('#screen .pf-who p')).toContainText('13 wins · 6 losses');   // own games + Auto battles (15 Dec)
  await expect(page.locator('#screen .pf-total small')).toHaveText('Collection worth');
  await expect(page.locator('#screen [data-k=total]')).toHaveText(num(collection));
  await expect(page.locator('#screen .pf-total span')).toHaveText('cards + slabs');
  await expect(page.locator('#screen .pf-stat[data-k=coins]')).toHaveCount(0);
  await expect(page.locator('#screen .pf-stat[data-k=packs] b')).toHaveText('12');
  await expect(page.locator('#screen .pf-show .pf-slab')).toHaveCount(1);
  await page.locator('#screen .pf-slab').click();
  await expect(page.locator('.mk-look')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('profile');
});

test('Profile: the public summary has the right shape and no private numbers', async ({ page }) => {
  const { ids } = await seed(page);
  const s = await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()));
  expect(Object.keys(s).sort()).toEqual(['games', 'losses', 'name', 'owned', 'packsOpened', 'showcase', 'slabs', 'total', 'updatedAt', 'wins', 'worth']);
  expect(Object.keys(s.worth).sort()).toEqual(['cards', 'coins', 'slabs', 'total']);   // the shape older tabs and the rules expect
  expect(s.worth.coins).toBe(0);   // your wallet is yours (Gandalf, 14 Dec): the 1000 coins are not in it
  expect(s.worth.total).toBe(s.worth.cards + s.worth.slabs);
  expect(s.showcase).toHaveLength(1);
  expect(Object.keys(s.showcase[0]).every((k) => ['cardId', 'grade', 'finish', 'cert', 'scores'].includes(k))).toBe(true);
  expect(s.showcase[0].cardId).toBe(ids.rare);
});

// Review of the shared profile (6 Dec 2026): a friend's slab is outside data. Its scores must never reach the page as HTML.
test('Profile: a friend slab with text for scores shows plain numbers, no injected HTML', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const { ids } = await seed(page);
  await page.evaluate((ids) => {
    window.__xss = 0;
    window.MosjesMarketLook.open({ id: 'x1', cardId: ids.rare, grade: 9, finish: 'normal', cert: 1,
      scores: { centering: '<img src=x onerror="window.__xss=1">', corners: 9, surface: 'x'.repeat(50), print: 9 } }, { title: 'Test' });
  }, ids);
  await expect(page.locator('.mk-look')).toHaveCount(1);
  expect(await page.locator('.mk-look img[src="x"]').count()).toBe(0);
  expect(await page.evaluate(() => window.__xss)).toBe(0);
});

// Gandalf, 6 Dec 2026: "MARTIN made an account too" but did not show up: a profile is now published when the Lobby opens, not only the Profile page.
test('Lobby: opening it publishes your profile for friends', async ({ page }) => {
  await seed(page);
  await page.evaluate(() => { window.__pub = 0; window.MosjesShare.publish = async () => { window.__pub++; return false; }; });
  await page.goto(URL + '#dashboard');
  await page.evaluate(() => { window.__pub = 0; window.MosjesShare.publish = async () => { window.__pub++; return false; }; window.Shell.go('login'); window.Shell.go('dashboard'); });
  await expect.poll(() => page.evaluate(() => window.__pub)).toBeGreaterThan(0);
});

// Gandalf, 7 Dec 2026: "statistic per profile showing how many packs a player has opened".
for (const [name, viewport, mobile] of SIZES) {
  test.describe('packs opened, ' + name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('every opened pack counts (booster and free pack) and survives a reload; selling cards does not lower it', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await page.goto(URL + '#profile');
      const n = page.locator('#screen .pf-stat[data-k=packs] b');
      await expect(n).toHaveText('0');
      await page.evaluate(() => {
        const S = window.MosjesStore;
        window.MosjesSave.changeMe((p) => { p.coins = S.pack('obby-crew').price * 5; });   // enough, whatever a pack costs
        S.buy('obby-crew', 5); S.claimFree();
        for (const id of ['obby-crew', 'obby-crew', 'free-weekly']) S.open(id);
        S.open('free-weekly');   // none left: counts nothing
      });
      await page.reload();
      await expect(n).toHaveText('3');
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.copies = {}; p.collection = {}; }));
      await page.reload();
      await expect(n).toHaveText('3');
      expect(await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()).packsOpened)).toBe(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/packs-opened-' + name + '.png' });
      expect(errors).toEqual([]);
    });

    test('a save from before the count gets it once from its cards (the starter deck is not a pack)', async ({ page }) => {
      await seed(page);
      await page.evaluate(() => {
        const uid = (t, i) => 'c' + t.toString(36) + String(i).padStart(6, '0');
        const at = Date.UTC(2026, 11, 3), card = (t, i) => ({ uid: uid(t, i), finish: 'normal', scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 2 } });
        window.MosjesSave.changeMe((p) => {
          const l = [];
          for (let i = 0; i < 30; i++) l.push(card(at, i));                      // the starter deck
          for (let i = 0; i < 5; i++) l.push(card(at + 60000, i));               // a booster
          for (let i = 0; i < 3; i++) l.push(card(at + 120000 + i, i));          // a free pack, a few ms apart
          l.push(card(at + 180000, 0));                                          // what is left of another pack
          p.starterDeck.at = at;
          delete p.stats.packsOpened;
          p.copies = { gym: l }; p.collection = { gym: l.length };
        });
      });
      await page.goto(URL + '#profile');
      await expect(page.locator('#screen .pf-stat[data-k=packs] b')).toHaveText('3');
      expect(await page.evaluate(() => window.MosjesSave.me().stats.packsOpened)).toBe(3);   // written down
    });

    test('a friend profile published before the count shows a dash, not a made-up 0', async ({ page }) => {
      await seed(page);
      await page.evaluate(() => {
        const old = { key: 'old', name: 'Martin', updatedAt: 1, worth: { total: 900, cards: 300, slabs: 100, coins: 500 }, owned: 3, total: 75, slabs: 0, wins: 0, losses: 0, games: 0, showcase: [] };
        window.MosjesShare.publish = async () => false;
        window.MosjesShare.list = async () => [old];
        window.MosjesShare.get = async () => old;
      });
      await page.evaluate(() => window.Shell.go('profile'));
      const friend = page.locator('#screen .pf-friend');
      await expect(friend).toContainText('Martin');
      await expect(friend).not.toContainText('opened');
      await expect(friend.locator('.pf-worth')).toHaveText('400collection');   // published with coins in it: left out
      await friend.click();
      await expect(page.locator('#screen [data-k=total]')).toHaveText('400');
      await expect(page.locator('#screen .profile-page.friend')).not.toContainText('500');
      await expect(page.locator('#screen .pf-stat[data-k=packs] b')).toHaveText('–');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/packs-opened-old-friend-' + name + '.png' });
    });
  });
}

// Gandalf, 7 Dec 2026: "how do players set off/on animations?" → the battle menu's switch, also on your own Profile.
test('Profile: the Animations switch is the battle menu setting, applied at once and kept', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 412, height: 915 });
  await seed(page);
  await page.goto(URL + '#profile');
  const anim = () => page.evaluate(() => [window.UI.animSetting(), document.documentElement.dataset.anim]);
  for (const v of ['normal', 'fast', 'off']) {
    await page.locator('#screen .pf-anim [data-v=' + v + ']').click();
    await expect(page.locator('#screen .pf-anim [data-v=' + v + ']')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#screen .pf-anim [aria-pressed=true]')).toHaveCount(1);
    expect(await anim()).toEqual([v, v]);
  }
  await page.reload();
  await expect(page.locator('#screen .pf-anim [data-v=off]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#screen .pf-anim p')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('#screen .pf-anim p')).toHaveText('Stays off: your device asks for reduced motion.');
  if (process.env.SHOT_DIR) await page.locator('#screen .pf-anim').scrollIntoViewIfNeeded().then(() => page.screenshot({ path: process.env.SHOT_DIR + '/profile-anim.png' }));
  expect(errors).toEqual([]);
});
