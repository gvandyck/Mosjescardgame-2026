// Handing slabs to Daggoe (Gandalf, 25 Dec 2026: "WAY too small! cant read which cards are No1 etc.. also remove the dang
// glows from the cards already. and increase card sizes/pop-up clickable"): big slabs, a readable No. under each, a tap on
// the slab opens it big with its own pick button, and no coloured glow behind a slab here, in the pop-up, the Vault or a slab's page.
// Run: BENCH_PORT=5747 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trader-pick-size
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }, 240], ['phone', { viewport: { width: 390, height: 844 } }, 160]];
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };

/* 14 slabs in every finish, half of them No. 1, and a request that all of them fit. */
async function open(page) {
  await page.goto(URL);
  await page.evaluate(async () => {
    const S = window.MosjesSave, M = window.MarketService, R = window.MosjesRuil;
    S.reset(); S.create('Gandalf');
    await M.dev.reset();
    const h = R.hours(M.now());
    if (!h.open) await M.dev.jump(h.opensAt - M.now() + 3600e3);
    R.fits = (s) => !s.listing;   // any request: every slab may go in
    const ids = window.MosjesMarketPrices.cards().map((c) => c.id), fin = ['dubbel', 'wavey', 'confetti', 'holo', 'normal'];
    S.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 };
      p.slabs = Array.from({ length: 14 }, (_, i) => ({ id: 's' + i, cardId: ids[i * 3], grade: 10, finish: fin[i % 5], holo: fin[i % 5] !== 'normal', at: i + 1, cert: 400 + i,
        topper: { no: i % 2 ? i + 1 : 1, of: 20 }, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } }));
      window.MosjesLevel.settle(p); p.xp.seen = window.MosjesLevel.of(p);
    });
    window.MosjesTraderPick.open(0);
  });
  await expect(page.locator('#screen .tr-pk')).toHaveCount(14);
}

/* Coloured or wide outer shadows of every slab in `where`, plus coloured light painted behind it. */
const glows = (page, where) => page.evaluate((w) => {
  const bad = [];
  document.querySelectorAll(w).forEach((el) => {
    getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/).filter((s) => /rgb/.test(s) && !/inset/.test(s)).forEach((s) => {
      const m = s.match(/rgba?\(([^)]*)\)/), c = m[1].split(',').map(Number);
      if (c.length === 4 && c[3] === 0) return;
      const [x, y, blur, spread] = s.replace(m[0], '').match(/-?[\d.]+px/g).map(parseFloat);
      const reach = Math.max(Math.abs(x), Math.abs(y)) + blur + spread;
      if (reach > 18 || (reach > 2 && Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) > 60)) bad.push(el.className + ' ' + s);
    });
  });
  document.querySelectorAll('.detail-stage, .slab-hero').forEach((el) => { const b = getComputedStyle(el, '::before'); if (b.content !== 'none') bad.push('light behind ' + el.className); });
  return bad;
}, where);

for (const [name, use, least] of SIZES) {
  test.describe(name, () => {
    test.use({ deviceScaleFactor: SHOTS ? 2 : 1, ...use });

    test('big slabs with a readable No., and nothing glows', async ({ page }) => {
      await open(page);
      await shot(page, 'pick-' + name);
      const box = await page.locator('#screen .tr-pk .mslab').first().boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(least);
      const nos = page.locator('#screen .tr-pk .tr-no');
      await expect(nos).toHaveCount(14);
      expect((await nos.allTextContents()).filter((t) => t === 'No. 1')).toHaveLength(7);
      expect(await nos.first().evaluate((n) => parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(16);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(await glows(page, '#screen .mslab')).toEqual([]);
    });

    test('the slab opens big with its own pick; the row under it picks right away', async ({ page }) => {
      await open(page);
      const tile = page.locator('#screen .tr-pk').nth(2);
      const id = await tile.getAttribute('data-tile');
      await tile.locator('.tr-look').click();
      const pop = page.locator('.mk-look');
      await expect(pop).toBeVisible();
      await expect(page.locator('#screen .tr-pk.on')).toHaveCount(0);   // looking is not picking
      expect(await glows(page, '.mk-look .mslab')).toEqual([]);
      await shot(page, 'pop-' + name);
      await pop.locator('[data-look=go]').click();
      await expect(pop).toHaveCount(0);
      await expect(page.locator('#screen .tr-pk.on')).toHaveAttribute('data-tile', id);
      await shot(page, 'picked-' + name);
      await page.locator('.tr-look[data-look-slab="' + id + '"]').click();
      await expect(pop.locator('[data-look=go]')).toHaveText('Take it out');
      await page.keyboard.press('Escape');
      await expect(page.locator('#screen .tr-pk.on')).toHaveCount(1);
      await page.locator('.tr-tick[data-slab="' + id + '"]').click();
      await expect(page.locator('#screen .tr-pk.on')).toHaveCount(0);
    });

    test('no glow left in the Vault, on a slab\'s page, in Collection or on the signing page', async ({ page }) => {
      await open(page);
      for (const [route, where] of [['slabs', '#screen .mslab'], ['slab', '#screen .mslab'], ['collection', '#screen .slab'], ['trader-sign', '#screen .mslab']]) {
        await page.evaluate((r) => (r === 'slab' ? window.MosjesSlabs.open('s0') : window.Shell.go(r)), route);
        await expect(page.locator(where).first(), route).toBeVisible();
        await shot(page, route + '-' + name);
        if (route === 'trader-sign') {   // side by side on a phone too
          const [a, b] = await page.locator('#screen .tr-pk').evaluateAll((l) => l.slice(0, 2).map((x) => x.getBoundingClientRect().top));
          expect(a).toBe(b);
        }
        for (const theme of ['dark', 'light']) {
          await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
          expect(await glows(page, where), route + ' ' + theme).toEqual([]);
        }
        await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
      }
    });
  });
}
