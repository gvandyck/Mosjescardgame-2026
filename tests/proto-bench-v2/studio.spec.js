// The Slab Studio screen (design-slab-studio.md, 8 Dec 2026): pick a case colour, "Sure?" with the damage risk, the result,
// and the colour wherever the slab is drawn. Phone and desktop.
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs studio
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 395, height: 731 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name) => (SHOTS ? page.screenshot({ path: SHOTS + '/' + name + '.png' }) : null);
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/* A level 8 player with three slabs: a numbered 10, a Wavey 10 and a Holo 9. */
async function seed(page, opts = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(({ coins, level }) => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    let total = 0;
    for (let i = 1; i < level; i++) total += R.need(i);
    S.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    const ids = Object.keys(window.MosjesEngine.defs).filter((id) => window.MosjesEngine.defs[id].art);
    const ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
    S.changeMe((p) => {
      window.MosjesLevel.settle(p);
      Object.assign(p.xp, { total, rewarded: level, seen: level });
      p.coins = coins;
      p.slabs = [
        { id: 'a', cardId: ids[0], grade: 10, finish: 'normal', scores: ten, cert: 12346, at: 3, topper: { no: 3, of: 3 } },
        { id: 'b', cardId: ids[1], grade: 10, finish: 'wavey', scores: ten, cert: 12347, at: 2, topper: { no: 1, of: 1 } },
        { id: 'c', cardId: ids[2], grade: 9, finish: 'holo', scores: { centering: 10, corners: 9, surface: 10, print: 10, v: 3 }, cert: 12348, at: 1 }
      ];
      p.slabVault = { featured: 'a', open: 'a' };
    });
  }, { coins: opts.coins ?? 48250, level: opts.level ?? 8 });
  await page.goto(URL + '#slabs');
  await page.reload();
  return errors;
}
const open = async (page, id) => {
  await page.evaluate((x) => window.MosjesSlabs.open(x), id);
  await page.locator('a.studio-open').click();
  await expect(page).toHaveURL(/#slab-studio$/);
};
const dice = (page, v) => page.evaluate((x) => { window.MosjesStudio.rng = () => x; }, v);
const slabData = (page, id) => page.evaluate((x) => window.MosjesSave.me().slabs.find((s) => s.id === x), id);
const coins = (page) => page.evaluate(() => window.MosjesSave.me().coins);
const swatch = (page, c) => page.locator('.studio-swatch[data-case="' + c + '"]');
const pay = (page) => page.locator('.studio-page [data-do=pay]');
const big = (page) => page.locator('.studio-page .studio-stage .mslab');
/* Wholly on screen and not under the phone's bottom menu. */
const clear = (button) => button.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return [r.top + 4, r.bottom - 4].every((y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
});

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('pick, "Sure?" with the risk, a clean swap, and the colour everywhere', async ({ page }) => {
      const errors = await seed(page);
      await open(page, 'a');
      await expect(page.locator('.app-title')).toHaveText('Slab Studio');
      await expect(page.locator('.dnav-i.here')).toHaveText('Vault');
      await expect(page.locator('.studio-swatch[data-case] span:not(.studio-sr)')).toHaveText(['Clear', 'Frost White', 'Midnight Black', 'Obby Red', 'Spiegelgoud']);
      await expect(swatch(page, 'gold').locator('small')).toHaveText('2.000');
      await expect(swatch(page, 'clear').locator('small')).toHaveText('Now');
      await expect(swatch(page, 'red').locator('small')).toHaveText('500');
      await expect(pay(page)).toBeDisabled();
      await expect(pay(page)).toHaveText('Nothing picked');

      await swatch(page, 'red').click();
      await expect(big(page)).toHaveClass(/cs-red/);
      await expect(pay(page)).toHaveText('Pay 500');
      expect(await clear(pay(page))).toBe(true);
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'studio-pick-' + name);

      await pay(page).click();
      await expect(page.locator('.studio-panel h2')).toHaveText('Swap the case?');
      await expect(page.locator('.studio-warn')).toHaveText('5% chance the card gets damaged: 10 becomes 9.5 and No. 3 is gone.');
      expect(await coins(page)).toBe(48250);   // nothing paid yet
      /* it is a part of the page, not a pop-up over it (a class name once clashed with the starter deck's box) */
      await expect(page.locator('.studio-page')).toHaveCSS('position', 'static');
      expect(await clear(page.locator('[data-do=back]'))).toBe(true);
      await shot(page, 'studio-sure-' + name);
      await page.locator('[data-do=back]').click();
      await expect(pay(page)).toHaveText('Pay 500');

      await dice(page, 0.99);
      await pay(page).click();
      await page.locator('[data-do=swap]').click();
      await expect(page.locator('.studio-clean')).toHaveText('Clean swap. Still a 10.');
      await expect(page.locator('.app-head-r b')).toHaveText('47750');
      expect(await slabData(page, 'a')).toMatchObject({ grade: 10, studio: { case: 'red' }, topper: { no: 3 } });
      await shot(page, 'studio-clean-' + name);
      await page.locator('[data-do=done]').click();
      await expect(page).toHaveURL(/#slab$/);
      await expect(page.locator('.detail-page .detail-stage .mslab')).toHaveClass(/cs-red/);

      /* the red really is drawn, and the label stays as it was */
      const looks = await page.locator('.detail-page .detail-stage .mslab').evaluate((el) => [getComputedStyle(el).backgroundImage, getComputedStyle(el.querySelector('.mslab-label')).backgroundImage]);
      expect(looks[0]).toContain('190, 30, 44');
      expect(looks[1]).not.toContain('190, 30, 44');

      await page.goto(URL + '#slabs');
      await expect(page.locator('.slab-tile[data-open=a] .mslab')).toHaveClass(/cs-red/);
      await page.goto(URL + '#collection');
      await expect(page.locator('.slab[data-slab=a]')).toHaveClass(/cs-red/);
      expect(await page.locator('.slab[data-slab=a]').evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('190, 30, 44');
      await page.goto(URL + '#profile');
      await expect(page.locator('.mslab.cs-red').first()).toBeVisible();
      expect(errors).toEqual([]);
    });

    test('a damaged 10: half a grade lower, no more "No.", and the Wavey 10 takes a colour too', async ({ page }) => {
      const errors = await seed(page);
      await open(page, 'b');
      await expect(swatch(page, 'clear').locator('span')).toHaveText('Original');   // its black glass
      await swatch(page, 'frost').click();
      expect(await big(page).evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('211, 220, 238');   // not the black case
      await dice(page, 0);
      await pay(page).click();
      await page.locator('[data-do=swap]').click();
      await expect(page.locator('.studio-warn')).toHaveText('Damaged while swapping: 10 is now 9.5. No. 1 is gone.');
      await expect(big(page).locator('.sl-grade .num')).toHaveText('9.5');
      await expect(big(page).locator('.sl-no')).toHaveCount(0);
      const s = await slabData(page, 'b');
      expect([s.grade, s.topper, s.studio]).toEqual([9.5, undefined, { case: 'frost' }]);
      await shot(page, 'studio-damaged-' + name);
      /* the vault does not hand the damaged slab a new number */
      await page.goto(URL + '#slabs');
      await expect(page.locator('.slab-tile[data-open=b] .sl-grade .num')).toHaveText('9.5');
      await expect(page.locator('.slab-tile[data-open=b] .sl-no')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('Spiegelgoud: 2,000 coins, gold in the Studio, the Vault, the Collection and the Profile (20 Dec)', async ({ page }) => {
      const errors = await seed(page, { coins: 2500 });
      await open(page, 'c');
      await swatch(page, 'gold').click();
      await expect(big(page)).toHaveClass(/cs-gold/);
      await expect(pay(page)).toHaveText('Pay 2.000');
      expect(await clear(pay(page))).toBe(true);
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'studio-gold-' + name);
      await dice(page, 0.99);
      await pay(page).click();
      await expect(page.locator('[data-do=swap]')).toHaveText('Swap it · 2.000');
      await page.locator('[data-do=swap]').click();
      expect(await coins(page)).toBe(500);
      expect(await slabData(page, 'c')).toMatchObject({ studio: { case: 'gold' } });
      /* the case is mirror gold, the label stays */
      const looks = await big(page).evaluate((el) => [getComputedStyle(el).backgroundImage, getComputedStyle(el.querySelector('.mslab-label')).backgroundImage]);
      expect(looks[0]).toContain('110, 76, 18');
      expect(looks[1]).not.toContain('110, 76, 18');
      await page.locator('[data-do=done]').click();
      /* back to another case: that case's normal price */
      await page.locator('a.studio-open').click();
      await swatch(page, 'red').click();
      await expect(pay(page)).toHaveText('Pay 500');
      /* the Common 10 (gold label) gets Spiegelgoud too: its label sits on a dark backing */
      await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.slabVault.featured = 'c'; p.slabs.find((s) => s.id === 'a').studio = { case: 'gold' }; }); });
      await page.goto(URL + '#slabs');
      await page.reload();
      const tileA = page.locator('.slab-tile[data-open=a] .mslab'), tileC = page.locator('.slab-tile[data-open=c] .mslab');
      await expect(tileC).toHaveClass(/cs-gold/);
      expect(await tileA.locator('.mslab-label').evaluate((el) => getComputedStyle(el).boxShadow)).toContain('45, 28, 3');
      /* still: no light band anywhere, the resting sheen is in the case itself */
      await expect(page.locator('.gold-band')).toHaveCount(0);
      await shot(page, 'vault-gold-' + name);
      if (!mobile) {
        /* animations off (Playwright's default): no band */
        await tileC.hover({ position: { x: 20, y: 120 } });
        await expect(page.locator('.gold-band')).toHaveCount(0);
        /* the light band: only on the slab under the pointer, and it moves with transform only */
        await page.evaluate(() => { localStorage.setItem('mosjes.bench.anim', 'normal'); });
        await page.reload();
        await page.mouse.move(5, 5);
        await tileC.hover({ position: { x: 20, y: 120 } });
        await expect(page.locator('.gold-band.on')).toHaveCount(1);
        await expect(tileC.locator('.gold-band.on')).toHaveCount(1);
        const t1 = await tileC.locator('.gold-band i').evaluate((el) => el.style.transform);
        await tileC.hover({ position: { x: 150, y: 120 } });
        await expect.poll(() => tileC.locator('.gold-band i').evaluate((el) => el.style.transform)).not.toBe(t1);
        await tileA.hover();
        await expect(page.locator('.gold-band.on')).toHaveCount(1);
        await expect(tileA.locator('.gold-band.on')).toHaveCount(1);
        await shot(page, 'vault-gold-lit-' + name);
      }
      await page.goto(URL + '#collection');
      expect(await page.locator('.slab[data-slab=c]').evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('110, 76, 18');
      expect(errors).toEqual([]);
    });

    test('light theme, not enough coins, and locked below level 5', async ({ page }) => {
      let errors = await seed(page, { coins: 250 });
      await page.evaluate(() => { localStorage.setItem('mosjes.bench.theme', 'light'); });
      await page.reload();
      await open(page, 'c');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await swatch(page, 'midnight').click();
      await expect(pay(page)).toBeDisabled();
      await expect(pay(page)).toHaveText('You need 250 more');
      await shot(page, 'studio-poor-' + name);
      await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.coins = 900; }); });
      await swatch(page, 'frost').click();
      await pay(page).click();
      await shot(page, 'studio-sure-light-' + name);
      await page.evaluate(() => { localStorage.removeItem('mosjes.bench.theme'); });
      errors = await seed(page, { level: 4 });
      await open(page, 'c');
      await expect(page.locator('.studio-swatch small svg')).toHaveCount(4);
      await swatch(page, 'red').click();
      await expect(pay(page)).toHaveText('Opens at level 5');
      await expect(pay(page)).toBeDisabled();
      expect(await noSideScroll(page)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}
