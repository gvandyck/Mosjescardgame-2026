// Bench v2: the Profile redesign (Gandalf, 19 Dec 2026: "make it cleaner, more focussed on the cards and have the stats all
// displayed in one part instead of all over the page"). The slabs come first, every number sits in one stats panel,
// friends moved to their own page (your menu > Friends), and a friend's profile has the same order.
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs profile-layout
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 412, height: 820 }, true], ['laptop', { width: 1366, height: 768 }, false], ['desktop', { width: 1920, height: 1080 }, false]];

/* Gandalf and Coert, each with 3 slabs and some loose cards; Gandalf at level 8. */
async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, P = window.MOSJES_PACKS, R = window.MosjesLevelRules;
    const ids = Object.keys(P.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 6);
    const to = (level) => { let sum = 0; for (let i = 1; i < level; i++) sum += R.need(i); return sum; };
    const make = (name, at, level) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => {
        window.MosjesLevel.settle(p);
        Object.assign(p.xp, { total: to(level) + 300, road: { duelist: 300, collector: 600 }, rewarded: level, seen: level });
        p.coins = 64052;
        p.slabs = [10, 9, 8].map((g, i) => ({ id: name + i, cardId: ids[at + i], grade: g, finish: i ? 'normal' : 'holo', at: i + 1, cert: 100 + i }));
        p.stats = Object.assign(p.stats || {}, { games: 10, wins: 6, losses: 4, packsOpened: 31 });
      });
    };
    S.reset();
    make('Coert', 3, 10);
    make('Gandalf', 0, 8);
  });
  await page.goto(URL + '#profile');
}
const top = (loc) => loc.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('slabs first, then one stats panel that holds every number; no friends list on Profile', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      const root = page.locator('#screen .profile-page');
      await expect(root.locator('.pf-show .pf-slab')).toHaveCount(3);
      // order: who you are, the slabs, the stats panel, then the next case step and the trophy cabinet
      const hero = await top(root.locator('.pf-hero')), slabs = await top(root.locator('.pf-show')), panel = await top(root.locator('.pf-panel'));
      const cab = await top(root.locator('[data-sc=cabinet]'));
      expect(hero).toBeLessThan(slabs);
      expect(slabs).toBeLessThan(panel);
      expect(panel).toBeLessThan(cab);
      await expect(root.locator('.pf-panel')).toHaveCount(1);
      // every stat lives in the panel: worth, the 4 numbers, cards collected, record, level, play style, most valuable
      for (const css of ['[data-k=total]', '.pf-stat[data-k=cards]', '.pf-stat[data-k=slabs]', '.pf-stat[data-k=coins]', '.pf-stat[data-k=packs]',
        '.pf-fact[data-k=owned]', '.pf-fact[data-k=record]', '.lvl-card', '.lvl-style', '.pf-top']) {
        await expect(root.locator(css)).toHaveCount(1);
        await expect(root.locator('.pf-panel ' + css)).toHaveCount(1);
      }
      await expect(root.locator('.pf-panel .lvl-card b')).toHaveText('Level 8');
      await expect(root.locator('.pf-stat[data-k=packs] b')).toHaveText('31');
      await expect(root.locator('.pf-fact[data-k=record] b')).toContainText('6 wins');
      await expect(root.locator('.pf-friends, .pf-friend')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      // desktop: the top of the panel is in view on the first screen, under the slabs
      if (!mobile) expect(panel).toBeLessThan(viewport.height);
      await page.waitForTimeout(500);
      if (SHOTS) {
        await page.screenshot({ path: SHOTS + '/profile-own-' + name + '.png' });
        await page.screenshot({ path: SHOTS + '/profile-own-' + name + '-full.png', fullPage: true });
      }
      expect(errors).toEqual([]);
    });

    test('your menu has Friends; a friend opens with the same order and Back goes to Friends', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await page.goto(URL + '#dashboard');
      await page.locator('.dash-top [data-me-menu]').first().click();
      await page.locator('#me-menu').getByRole('link', { name: 'Friends' }).click();
      await expect(page).toHaveURL(/#friends$/);
      const friend = page.locator('#screen .pf-friend', { hasText: 'Coert' });
      await expect(friend).toHaveCount(1);
      await friend.click();
      const root = page.locator('#screen .profile-page.friend');
      await expect(root.locator('.pf-who h2')).toHaveText('Coert');
      await expect(root.locator('.pf-show .pf-slab')).toHaveCount(3);
      expect(await top(root.locator('.pf-show'))).toBeLessThan(await top(root.locator('.pf-panel')));
      await expect(root.locator('.pf-panel .pf-stat')).toHaveCount(3);   // no coins: a friend's wallet is theirs
      await expect(root.locator('.pf-panel .lvl-card b')).toHaveText('Level 10');
      await expect(root.locator('[data-pf=pick], [data-pf-buy], .pf-top')).toHaveCount(0);   // your own things only
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.waitForTimeout(500);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/profile-friend-' + name + '.png' });
      await page.locator('#screen .app-back').click();
      await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('friends');
      expect(errors).toEqual([]);
    });
  });
}

// Gandalf, 19 Dec 2026: "include option to show card prices on your profile (for others to see - you can hide it from
// people if you want)". On by default; Hide sends no coin number at all, and a friend sees none.
// Gandalf, 19 Dec: the switch lives in your menu in the top bar ("move to profile click settings screen"), not on Profile.
test('Prices for friends: Show by default; Hide keeps every coin number off your shared profile', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await seed(page);
  await expect(page.locator('#screen .profile-page [data-do=prices], #screen .profile-page .pf-prices')).toHaveCount(0);
  const openMenu = async () => { if (!(await page.locator('#me-menu').count())) await page.locator('[data-me-menu]').first().click(); };
  const show = page.locator('#me-menu [data-do=prices][data-v=show]'), hide = page.locator('#me-menu [data-do=prices][data-v=hide]');
  await openMenu();
  await expect(page.locator('#me-menu .me-set', { hasText: 'Friends see my prices' })).toBeVisible();
  await expect(show).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()).worth.total)).toBeGreaterThan(0);
  await hide.click();
  await expect(hide).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#screen .pf-panel [data-k=total]')).toHaveCount(1);   // you still see your own numbers
  const w = await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()).worth);
  expect(w).toEqual({ total: 0, cards: 0, slabs: 0, coins: 1 });                 // nothing to read in the shared copy
  if (SHOTS) await page.screenshot({ path: SHOTS + '/me-menu-prices-desktop.png' });
  await page.reload();
  await openMenu();
  await expect(hide).toHaveAttribute('aria-pressed', 'true');                     // saved
  await page.keyboard.press('Escape');
  // Coert looks at Gandalf
  await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Coert').id); window.Shell.go('friends'); });
  const row = page.locator('#screen .pf-friend', { hasText: 'Gandalf' });
  await expect(row).toHaveCount(1);
  await expect(row.locator('.pf-worth')).toHaveCount(0);
  await row.click();
  const root = page.locator('#screen .profile-page.friend');
  await expect(root.locator('.pf-who h2')).toHaveText('Gandalf');
  await expect(root.locator('[data-k=total], .pf-total, .pf-stat svg')).toHaveCount(0);
  await expect(root.locator('.pf-stat[data-k=slabs] b')).toHaveText('3');
  await root.locator('.pf-slab.first').click();
  await expect(page.locator('.mk-look')).toHaveCount(1);
  await expect(page.locator('.mk-look .mk-look-worth')).toHaveCount(0);
  if (SHOTS) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/profile-friend-hidden-prices.png' }); }
  // and Show brings them back
  await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Gandalf').id); window.Shell.go('profile'); });
  await openMenu();
  await show.click();
  expect(await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()).worth.total)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

// Gandalf, 19 Dec 2026: "better alignment here. the cards should be clickable to show details. these cards need to
// show their worth below it".
test('Profile: worth under each showcase slab, Most valuable rows open the slab or the card, Level lines up with Play style', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await seed(page);
  await expect(page.locator('#screen .pf-show .pf-slab .pf-slab-worth')).toHaveCount(3);
  await expect(page.locator('#screen .pf-slab-worth').first()).toHaveText(/^[\d.]+$/);
  // a slab row opens the slab pop-up
  await page.locator('#screen [data-pf-top-slab]').first().click();
  await expect(page.locator('.mk-look')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.mk-look')).toHaveCount(0);
  // a loose card row opens the card big
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs = p.slabs.slice(0, 1); }));
  await page.evaluate(() => { window.Shell.go('dashboard'); window.Shell.go('profile'); });
  await page.locator('#screen [data-pf-top-card]').first().click();
  await expect(page.locator('.czoom .czoom-stage')).toHaveCount(1);
  await page.keyboard.press('Escape');
  // Level and Play style: same label line, same title line, same bar line
  const tops = await page.evaluate(() => ['.lvl-card .lvl-kicker', '.lvl-style > small', '.lvl-card b', '.lvl-style > b', '.lvl-card .lvl-bar', '.lvl-style .lvl-split']
    .map((c) => Math.round(document.querySelector('#screen .pf-panel ' + c).getBoundingClientRect().top)));
  expect(Math.abs(tops[0] - tops[1])).toBeLessThanOrEqual(2);
  expect(Math.abs(tops[2] - tops[3])).toBeLessThanOrEqual(2);
  expect(Math.abs(tops[4] - tops[5])).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

// Gandalf, 20 Dec 2026: "scale issue with numbers, pls fix" - in a narrow window the four stat numbers (millions) ran into
// the next tile. Every number must fit inside its own tile at any width; no "…", no overlap.
for (const vw of [412, 560, 700, 900, 1100, 1280, 1920]) {
  test('Profile stats: big numbers fit their tiles at ' + vw + ' px', async ({ page }) => {
    await page.setViewportSize({ width: vw, height: 1000 });
    await seed(page);
    await page.evaluate(() => {   // Gandalf-size numbers in all four tiles (keeps the coin icon)
      const big = ['157.201', '1.710.231', '12.327.444', '13.558'];
      document.querySelectorAll('#screen .pf-stat b').forEach((b, i) => {
        const t = [...b.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
        if (t) t.textContent = big[i]; else b.append(big[i]);
      });
    });
    const bad = await page.evaluate(() => [...document.querySelectorAll('#screen .pf-stat')].flatMap((tile, i, all) => {
      const r = tile.getBoundingClientRect(), b = tile.querySelector('b'), br = b.getBoundingClientRect();
      const out = [];
      if (b.scrollWidth > b.clientWidth + 1 || br.right > r.right - 4 || br.left < r.left) out.push('number ' + i + ' spills');
      for (const s of tile.querySelectorAll('small')) if (s.getBoundingClientRect().right > r.right) out.push('label ' + i + ' spills');
      all.forEach((o, j) => { if (j > i) { const q = o.getBoundingClientRect(); if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) out.push('tiles ' + i + '/' + j + ' overlap'); } });
      return out;
    }));
    if (SHOTS) await page.locator('#screen .pf-panel').screenshot({ path: SHOTS + '/stats-big-' + vw + '.png' });
    expect(bad).toEqual([]);
  });
}
