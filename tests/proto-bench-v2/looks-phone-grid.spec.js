// Bench v2 Looks shop at two widths: a 390 x 844 iPhone and a 1024 x 768 desktop window (Coert's Mac, 23 Dec 2026).
// The tiles must not overlap each other, and nothing inside a tile (picture, name, price, Yours / Wearing label)
// may spill out of its own tile or sit on top of another part of it.
// Gandalf, 23 Dec 2026: "the Looks tiles stack on top of each other on my iPhone"; then the same on a 1024 px desktop.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs looks-phone-grid
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const TOL = 1;   // px, sub-pixel rounding
const SIZES = [
  ['390x844 phone', { width: 390, height: 844 }, true],
  ['1024x768 desktop', { width: 1024, height: 768 }, false],
  ['1920x1080 desktop', { width: 1920, height: 1080 }, false],
  ['2000x1000 wide desktop', { width: 2000, height: 1000 }, false],
];

/* Same seed as looks.spec.js: Gandalf (level 31, rich), Stormey, Confetti frame, Arcade playmat already worn. */
async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, R = window.MosjesLevelRules, Shop = window.MosjesFlexShop;
    const to = (level) => { let sum = 0; for (let i = 1; i < level; i++) sum += R.need(i); return sum; };
    const make = (name, deck, coins) => {
      S.create(name);
      window.MosjesCollection.giveStarter(deck);
      S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total: to(31), rewarded: 31, seen: 31 }); p.coins = coins; });
    };
    S.reset(); window.MosjesAutoPool.reset();
    make('Coert', 'gamekamer', 900000);
    S.changeMe((p) => {
      ['pic-stormey', 'frame-confetti', 'mat-arcade'].forEach((id) => {
        Shop.get(p, id, { level: 31, now: Date.now() });
        Shop.equip(p, Shop.item(id).kind, id);
      });
    });
    make('Gandalf', 'sterke-jongens', 648250);
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
}

/* Every tile, its parts and their boxes, measured in the page (CSS px). */
const measure = (page) => page.evaluate(() => {
  const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const tiles = [...document.querySelectorAll('.looks .lk-ware')].filter((e) => e.offsetParent);
  return tiles.map((t) => {
    // The visible parts of a tile: picture, name, price line and label (the things a player reads or sees).
    const parts = [...t.children].filter((c) => c.offsetParent).map((c) => ({ tag: c.tagName.toLowerCase(), cls: String(c.className), ...rect(c) }));
    return { id: t.dataset.lk || t.dataset.lkOff || '?', tile: rect(t), parts };
  });
});

const overlap = (a, b) => Math.min(a.r, b.r) - Math.max(a.x, b.x) > TOL && Math.min(a.b, b.b) - Math.max(a.y, b.y) > TOL;
const inside = (p, t) => p.x >= t.x - TOL && p.y >= t.y - TOL && p.r <= t.r + TOL && p.b <= t.b + TOL;

for (const [label, viewport, mobile] of SIZES) {
  test.describe(label, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });

    test('Looks: no tile over another tile, nothing in a tile spills out or stacks on another part', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await page.evaluate(() => window.Shell.showNow('store'));
      await page.locator('.lk-door[href="#looks"]').click();
      await expect(page).toHaveURL(/#looks$/);
      await expect(page.locator('.lk-grid.pics .lk-ware')).toHaveCount(await page.evaluate(() => 28 + window.MosjesFlexShop.matPics(window.MosjesSave.me()).length));
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.looks img')].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/looks-' + viewport.width + 'x' + viewport.height + '-' + (process.env.SHOT_TAG || 'run') + '.png', fullPage: true });

      const tiles = await measure(page);
      expect(tiles.length).toBeGreaterThanOrEqual(20);
      const problems = [];
      for (let i = 0; i < tiles.length; i++) {
        for (let j = i + 1; j < tiles.length; j++) {
          if (overlap(tiles[i].tile, tiles[j].tile)) problems.push('tile ' + tiles[i].id + ' sits on tile ' + tiles[j].id);
        }
      }
      for (const t of tiles) {
        for (const p of t.parts) {
          if (!inside(p, t.tile)) problems.push(t.id + ': ' + p.tag + '.' + p.cls + ' spills out of its tile');
        }
        for (let i = 0; i < t.parts.length; i++) {
          for (let j = i + 1; j < t.parts.length; j++) {
            if (overlap(t.parts[i], t.parts[j])) problems.push(t.id + ': ' + t.parts[i].tag + '.' + t.parts[i].cls + ' is on ' + t.parts[j].tag + '.' + t.parts[j].cls);
          }
        }
      }
      expect(problems, 'overlaps at ' + label).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}
