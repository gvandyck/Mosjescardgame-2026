// Bench v2: the Fire set (Gandalf, 30 Dec 2026): a burning stone frame, embers on the Fire banner, and the Fire case with dark red
// charcoal, embers behind and in front of the slabs, and a glow that creeps along the cracks. Embers only go up, in one curve.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fire-set
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Coert and Gandalf (you), both at level 75. `o` = what both wear. */
async function seed(page, o, hash = '#profile', anim = 'normal') {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((o) => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    const ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 16);
    S.reset();
    ['Coert', 'Gandalf'].forEach((name) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => {
        window.MosjesLevel.settle(p);
        Object.assign(p.xp, { total: R.toReach(75), rewarded: 75, seen: 75 });
        p.slabs = ids.map((c, i) => ({ id: name + i, cardId: c, grade: 10, finish: ['gold', 'wavey', 'holo'][i % 3], at: i + 1, cert: 100 + i }));
        p.flex = { own: Object.assign({ 'frame-fire': 1, 'mat-fire': 1, 'mat-gym': 1, 'case-fire': 1, 'pic-bowie-scar': 1 }, o.own), wear: Object.assign({ pic: 'pic-bowie-scar' }, o.wear) };
        p.stats = Object.assign({ games: 10, wins: 5, losses: 5 }, o.stats);
      });
    });
  }, o);
  await page.goto(URL + hash); await page.reload();
  await page.evaluate((a) => window.UI.animSetting(a), anim);
  return errors;
}
const FRAME = { wear: { frame: 'frame-fire' } }, ALL = { wear: { frame: 'frame-fire', mat: 'mat-fire' }, stats: { case: 'case-fire' } };
/* What is painted on the canvases that match: how many, how much ink, and the picture itself. */
const paint = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((c) => {
  if (!c.width || !c.height) return { ink: 0, data: '' };
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let ink = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) ink++;
  return { ink, data: c.toDataURL() };
}), sel);
const least = async (page, sel) => { const all = await paint(page, sel); return all.length ? Math.min(...all.map((c) => c.ink)) : 0; };
const moves = async (page, sel) => { const was = (await paint(page, sel)).map((c) => c.data); await expect.poll(async () => (await paint(page, sel)).every((c, i) => c.data !== was[i])).toBe(true); };
const wide = (page) => page.evaluate(() => { window.scrollTo(500, 0); const x = window.scrollX; window.scrollTo(0, 0); return x; });
const PIC = '.pf-hero .av.fr-fire canvas', BAN = '.pf-hero > canvas.fire', CASE = '.vf.cs-lava canvas.fire';

for (const [size, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });

    test('the Profile: the frame, the banner and the case all burn', async ({ page }) => {
      const errors = await seed(page, ALL);
      await expect(page.locator(PIC)).toHaveCount(2);          // the glow in the cracks, the embers
      await expect(page.locator(BAN)).toHaveCount(1);
      await expect(page.locator(CASE)).toHaveCount(4, { timeout: 30000 });   // the glow, the sparks off the edge, embers behind and in front
      for (const sel of [PIC, BAN]) { await expect.poll(() => least(page, sel)).toBeGreaterThan(20); await moves(page, sel); }
      await page.locator('.vf').scrollIntoViewIfNeeded();
      await expect.poll(() => least(page, CASE)).toBeGreaterThan(20);
      await moves(page, CASE);
      /* one behind the slabs, one in front, and you can still tap a slab */
      expect(await page.locator('.vf-mat > canvas.fire').count()).toBe(1);
      expect(await page.locator('.vf-hole').first().evaluate((h) => { const r = h.getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('.vf-hole'); })).toBe(true);
      expect(await wide(page)).toBe(0);
      if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/' + size + '-profile.png', fullPage: true }); }
      expect(errors).toEqual([]);
    });

    test('Looks: the frame says level 74 until you have it, then you wear it', async ({ page }) => {
      const errors = await seed(page, {}, '#looks');
      const tile = page.locator('[data-lk="frame-fire"]');
      await expect(tile).toContainText('Yours');
      await tile.scrollIntoViewIfNeeded();
      await expect.poll(() => least(page, '[data-lk="frame-fire"] canvas')).toBeGreaterThan(20);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + size + '-looks.png' });
      await tile.click();
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/' + size + '-frame.png' }); }
      await page.getByRole('button', { name: 'Wear', exact: true }).click();
      expect(await page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).frame)).toBe('frame-fire');
      expect(errors).toEqual([]);
    });

    test('a friend sees your fire', async ({ page }) => {
      await seed(page, ALL, '#friends');
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await expect(page.locator(BAN)).toHaveCount(1);
      await expect(page.locator(PIC)).toHaveCount(2);
      await expect(page.locator(CASE)).toHaveCount(4, { timeout: 30000 });
    });
  });
}

test('another banner has no embers, another frame no fire', async ({ page }) => {
  await seed(page, { wear: { mat: 'mat-gym' } });
  await expect(page.locator('.pf-ban')).toBeVisible();
  await expect(page.locator('canvas.fire')).toHaveCount(0);
});

test('an ember only goes up, bends one way, and dims until it is gone', async ({ page }) => {
  await seed(page, FRAME);
  const bad = await page.evaluate(() => {
    const out = [];
    for (let n = 0; n < 300; n++) {
      const e = window.MosjesEmbers.ember({ x: 100, y: 200, rise: 150, size: 3, life: 5 }), way = [];
      let was = null;
      for (let k = 0; k <= 1.0001; k += .05) {
        const p = window.MosjesEmbers.at(e, Math.min(1, k));
        if (was) { if (p.y >= was.y) out.push('down'); way.push(Math.sign(+(p.x - was.x).toFixed(6))); if (k > .2 && p.light > was.light + 1e-9) out.push('brighter'); }
        was = p;
      }
      if (new Set(way.filter(Boolean)).size > 1) out.push('back');
      if (was.light > .01) out.push('not out');
    }
    return out;
  });
  expect(bad).toEqual([]);
});

for (const still of ['animations off', 'reduced motion']) {
  test(still + ': the fire is there and stands still', async ({ page }) => {
    if (still === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    await seed(page, ALL, '#profile', still === 'reduced motion' ? 'normal' : 'off');
    await expect(page.locator(CASE)).toHaveCount(4, { timeout: 30000 });
    await page.waitForTimeout(500);
    for (const sel of [PIC, BAN, CASE]) {
      expect(await least(page, sel)).toBeGreaterThan(20);
      const was = (await paint(page, sel)).map((c) => c.data);
      await page.waitForTimeout(300);
      expect((await paint(page, sel)).map((c) => c.data)).toEqual(was);
    }
  });
}

test('the biggest case (16 slabs) burns too', async ({ page }) => {
  const errors = await seed(page, { stats: { case: 'case-fire' }, own: { 'vitrine-6': 1, 'vitrine-9': 1, 'vitrine-12': 1, 'vitrine-16': 1 } });
  await expect(page.locator('.vf.cs-lava .vf-hole')).toHaveCount(16);
  await expect(page.locator(CASE)).toHaveCount(4, { timeout: 30000 });
  await page.locator('.vf').scrollIntoViewIfNeeded();
  await expect.poll(() => least(page, CASE)).toBeGreaterThan(20);
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/big-case.png', fullPage: true }); }
  expect(errors).toEqual([]);
});

test('reaching level 74 shows the frame on the level-up screen', async ({ page }) => {
  await seed(page, { own: { 'frame-fire': 0 } }, '#home');
  await page.evaluate(() => {
    window.MosjesSave.changeMe((p) => { p.xp.total = window.MosjesLevelRules.toReach(74); p.xp.seen = 73; });
    window.MosjesLevelUp.force = true; window.MosjesLevelUp.check('home');
  });
  const tile = page.locator('#lvl-up .lvl-gift-frame');
  await expect(tile).toContainText('Fire');
  await tile.scrollIntoViewIfNeeded();
  await expect.poll(() => least(page, '#lvl-up .lvl-gift-frame canvas')).toBeGreaterThan(20);
  /* the picture never lies over the words */
  expect(await tile.evaluate((t) => { const box = t.querySelector('.av').getBoundingClientRect(); return [...t.querySelectorAll('b, span:not(.av)')].every((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect().right < box.left; }); })).toBe(true);
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/level-up.png' }); }
});
