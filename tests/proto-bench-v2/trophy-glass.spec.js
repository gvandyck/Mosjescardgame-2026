// Bench v2: the trophy cabinet is one sheet of glossy glass over your own playmat (Gandalf's pick, 24 Dec 2026), a friend's
// over theirs. The boxes on it are one flat light fill, and the trophies are thick metal, not flat icons.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-glass
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const TROPHIES = { packs: 3, graded: 1, tycoon: 2, 'set-alyssa': 2, 'set-binti': 2, 'set-ming': 3, 'set-ronald': 4 };

async function seed(page, mat, friendMat) {
  await page.goto(URL);
  await page.evaluate(([mine, theirs, trophies]) => {
    const S = window.MosjesSave; S.reset();
    const player = (name, m) => {
      S.create(name);
      S.changeMe((p) => {
        Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 50000 });
        p.stats = { wins: 120, packsOpened: 1840, graded: 30 };
        p.flex = { mos: 1, trophies, own: m ? { [m]: 1 } : {}, wear: m ? { mat: m } : {} };
      });
    };
    player('Coert', theirs);
    player('Gandalf', mine);
  }, [mat, friendMat, TROPHIES]);
  await page.goto(URL + '#profile');
}
const glow = (page) => page.locator('#screen .cab-glow').evaluate((e) => ({ img: getComputedStyle(e).backgroundImage, blur: getComputedStyle(e).filter }));
const shot = async (page, name) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(500); await page.locator('#screen .sc-slot[data-sc=cabinet], #screen .cab-wrap').first().screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }); } };

for (const [name, viewport, mobile] of [['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('your playmat glows through the glass, with flat light boxes', async ({ page }) => {
      await seed(page, 'mat-dragon-waves', '');
      const g = await glow(page);
      expect(g.img).toContain('mat-dragon-waves.webp');
      expect(g.blur).toContain('blur(');
      const boxes = await page.locator('#screen .cab-top, #screen .cab-cell:not(.empty)').evaluateAll((l) => l.map((e) => {
        const s = getComputedStyle(e); return [s.backgroundImage, s.backgroundColor, s.boxShadow, s.backdropFilter].join('|');
      }));
      expect(boxes.length).toBe(9);   // De Gouden Mos, 7 placed, Wins ready
      expect(new Set(boxes)).toEqual(new Set(['none|rgba(255, 255, 255, 0.12)|none|none']));
      // no name is cut, nothing scrolls sideways
      expect(await page.locator('#screen .cab-cell').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).length)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await shot(page, 'mat-' + name);
    });

    test('a placed trophy is thick metal, an empty one stays a pale shape', async ({ page }) => {
      await seed(page, '', '');
      expect(await page.locator('#screen [data-tr=packs] .tr-art .tr-side').count()).toBeGreaterThan(3);
      await expect(page.locator('#screen [data-tr=wins] .tr-art.ghost path')).toHaveCount(1);
      const w = await page.locator('#screen [data-tr=packs] .tr-art').evaluate((e) => e.getBoundingClientRect().width);
      expect(w).toBeGreaterThanOrEqual(mobile ? 34 : 66);
      const mos = await page.locator('#screen .cab-top .cab-mos').evaluate((e) => e.getBoundingClientRect().height);
      expect(mos).toBeGreaterThanOrEqual(mobile ? 88 : 150);
      // every gradient and clip id on the page is its own
      const ids = await page.locator('#screen .tr-art [id]').evaluateAll((l) => l.map((e) => e.id));
      expect(new Set(ids).size).toBe(ids.length);
    });

    test('without a playmat the glass still has colour behind it', async ({ page }) => {
      await seed(page, '', '');
      const g = await glow(page);
      expect(g.img).toContain('gradient');
      expect(g.img).not.toContain('url(');
      await shot(page, 'no-mat-' + name);
    });

    test('nothing earned yet: no empty strip of glass, All trophies is still there', async ({ page }) => {
      await seed(page, '', '');
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex = {}; p.stats = {}; }));
      await page.reload();
      await expect(page.locator('#screen [data-tr-all]')).toBeVisible();
      await expect(page.locator('#screen .cab')).toHaveCount(0);
    });

    test('a friend’s cabinet shows their playmat, not yours', async ({ page }) => {
      await seed(page, 'mat-dragon-waves', 'mat-burning-sky');
      await page.evaluate(() => window.Shell.go('friends'));
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await expect(page.locator('#screen .cab-top')).toBeVisible();
      expect((await glow(page)).img).toContain('mat-burning-sky.webp');
      await shot(page, 'friend-' + name);
    });
  });
}

// Coert's phone (Gandalf, 24 Dec 2026: "text overlaps, maybe add a row"): two prices of 250.000 side by side ran into each other.
for (const width of [360, 375, 390, 402, 430, 600, 1366, 1920]) {
  test.describe('text fits at ' + width, () => {
    test.use({ viewport: { width, height: 874 }, isMobile: width < 700, hasTouch: width < 700, deviceScaleFactor: 2 });
    for (const mos of [2, 0]) {
      test('every name and price stays inside its own tile' + (mos ? '' : ', without De Gouden Mos'), async ({ page }) => {
        await seed(page, 'mat-cockpit', '');
        await page.evaluate((mos) => {
          const T = window.MosjesTrophies, real = T.view;   // two sets are ready for the dearest price, like on the phone
          T.view = (me) => real(me).map((v) => (['set-binti', 'set-chris'].includes(v.id) ? { ...v, placed: 0, reached: Math.max(...window.MosjesSinks.flex.trophies.price.map((x, i) => i + 1)) } : v));
          window.MosjesSave.changeMe((p) => { p.flex.mos = mos; p.flex.trophies = { packs: 3, graded: 1, collection: 2, toptier: 1, tycoon: 2, 'set-west': 3 }; });
          window.Shell.go('home'); window.Shell.go('profile');
        }, mos);
        await expect(page.locator('#screen .cab-cell small')).not.toHaveCount(0);
        const out = await page.locator('#screen .cab-cell:not(.empty)').evaluateAll((l) => l.flatMap((cell) => {
          const c = cell.getBoundingClientRect();
          return [...cell.children].filter((x) => { const r = document.createRange(); r.selectNodeContents(x); const b = r.getBoundingClientRect(); return b.left < c.left + 3 || b.right > c.right - 3 || b.bottom > c.bottom; }).map((x) => x.textContent);
        }));
        await shot(page, 'fit-' + width + '-' + mos);
        expect(out).toEqual([]);
        // full rows: no hole at the end
        const [n, cols] = await page.locator('#screen .cab-grid').evaluate((g) => [[...g.children].filter((e) => getComputedStyle(e).display !== 'none').length, getComputedStyle(g).gridTemplateColumns.split(' ').length]);
        expect(cols).toBe(width < 700 ? 3 : 4);
        expect(n % cols).toBe(0);
      });
    }
  });
}
