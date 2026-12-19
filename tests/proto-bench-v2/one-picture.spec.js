// Bench v2: one profile picture for every place (Gandalf, 15 Dec 2026: "they both should be the same icon and username so
// we don't have these differences everywhere"). The rented effect shows to everyone and goes when the rent ends.
// Run: BENCH_PORT=5641 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs one-picture
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone-360', { width: 360, height: 780 }, true], ['phone-412', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const bar = (page) => page.locator('.dash-top .who .av');
const go = (page, route) => page.evaluate((r) => window.Shell.go(r), route);

/* Coert wears Stormey in Wavey; w3st has no picture but rents Holo; Gandalf wears Swirl in Wavey. */
async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, Shop = window.MosjesFlexShop;
    S.reset(); window.MosjesAutoPool.reset();
    [['Coert', ['pic-stormey', 'frame-wavey']], ['w3st', ['frame-holo']], ['Gandalf', ['pic-swirl', 'frame-wavey']]].forEach(([name, ids]) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => {
        p.coins = 900000;
        ids.forEach((id) => { Shop.get(p, id, { level: 99, now: Date.now() }); Shop.equip(p, Shop.item(id).kind, id); });
      });
    });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}
/* What a picture is made of, apart from its size. */
const make = (loc) => loc.evaluate((el) => {
  const s = getComputedStyle(el);
  return { cls: [...el.classList].filter((c) => !/^av-/.test(c)).join(' '), round: s.borderTopLeftRadius, outline: s.outlineStyle, border: s.borderTopWidth, inner: el.firstElementChild.className };
});
const nameStyle = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { font: s.fontFamily, weight: s.fontWeight, cut: el.scrollWidth > el.clientWidth + 1 || s.textOverflow === 'ellipsis' }; });

for (const [size, viewport, mobile] of SIZES) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });

    test('the top bar, the profile and the Friends list draw the same picture and name', async ({ page }) => {
      const errors = await seed(page);
      const top = await make(bar(page)), topName = await nameStyle(page.locator('.dash-top .who-name b'));
      expect(top).toEqual({ cls: 'av fr fr-wavey', round: '28%', outline: 'none', border: '0px', inner: 'av-in' });
      expect(topName.cut).toBe(false);
      await expect(page.locator('.dash-top .who')).toHaveText('Gandalf');
      await expect(page.locator('.dash-top .who')).toHaveAttribute('aria-label', 'Your profile and settings: Gandalf');
      if (SHOTS) { await page.evaluate(() => window.__bench.anim('normal')); await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/home-' + size + '.png' }); }

      await go(page, 'profile');
      expect(await make(page.locator('.pf-hero .av'))).toEqual(top);
      expect(await nameStyle(page.locator('.pf-hero h2'))).toEqual(topName);
      await go(page, 'friends');   // their own page since the Profile redesign (19 Dec)
      const coert = page.locator('.pf-friend', { hasText: 'Coert' }), west = page.locator('.pf-friend', { hasText: 'w3st' });
      await expect(coert.locator('.av.fr-wavey img')).toHaveAttribute('src', /stormey\.webp$/);   // seen by another player
      expect(await make(coert.locator('.av'))).toEqual(top);
      await expect(west.locator('.av.fr-holo .av-plain')).toHaveText('W');                         // a letter, and still the effect
      expect((await make(west.locator('.av'))).round).toBe('28%');
      expect(await nameStyle(coert.locator('.pf-name b'))).toEqual(topName);
      expect((await coert.locator('.pf-name b').boundingBox()).height).toBeLessThan(30);           // one line, also on a phone
      if (SHOTS) { await page.locator('.pf-friends').scrollIntoViewIfNeeded(); await page.waitForTimeout(600); await page.locator('.pf-friends').screenshot({ path: SHOTS + '/friends-' + size + '.png' }); }

      await go(page, 'autobattle');
      expect(await make(page.locator('.ab-opp', { hasText: 'Coert' }).locator('.av'))).toEqual(top);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('what changes while you look', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test('another frame or picture is in the top bar at once', async ({ page }) => {
    await seed(page);
    await go(page, 'looks');
    await page.locator('[data-lk="frame-holo"]').click();
    await page.getByRole('button', { name: /^Rent for/ }).click();
    expect(await bar(page).getAttribute('class')).toContain('fr-holo');   // no waiting
    await page.getByRole('button', { name: 'Take off' }).click();
    expect(await bar(page).getAttribute('class')).not.toContain('fr-');
  });

  test('your frame goes when the rent ends', async ({ page }) => {
    await seed(page);
    await go(page, 'profile');
    await expect(bar(page)).toHaveClass(/fr-wavey/);
    await page.evaluate(() => {
      window.MosjesSave.changeMe((p) => { Object.assign(p.flex.rent['frame-wavey'], { due: Date.now() - 1000, auto: false }); });
      document.dispatchEvent(new Event('visibilitychange'));   // you come back to the game
    });
    await expect(bar(page)).not.toHaveClass(/fr-/);
    await expect(page.locator('.pf-hero .av')).not.toHaveClass(/fr-/);
    await expect(bar(page).locator('img')).toHaveAttribute('src', /swirl\.webp$/);
  });

  test('a friend’s frame goes too, also while their own copy still says they wear it', async ({ page }) => {
    await seed(page);
    await page.evaluate(() => {
      const c = window.MosjesSave.profiles().find((p) => p.name === 'Coert'), flex = JSON.parse(JSON.stringify(c.flex));
      flex.rent['frame-wavey'].due = Date.now() + 3600e3;   // an hour to go
      window.MosjesSave.update(c.id, { flex });
    });
    await go(page, 'friends');
    const pic = page.locator('.pf-friend', { hasText: 'Coert' }).locator('.av');
    await expect(pic).toHaveClass(/fr-wavey/);
    // Coert never opens the game again; the clock passes the due time while you look at the list.
    await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 2 * 3600e3; document.dispatchEvent(new Event('visibilitychange')); });
    await expect(pic).not.toHaveClass(/fr-/);
    await expect(pic.locator('img')).toHaveAttribute('src', /stormey\.webp$/);
  });

  test('the player picker shows everyone’s picture and frame', async ({ page }) => {
    await seed(page);
    await page.locator('#screen [data-me-menu]').click();   // Switch player is in your menu (js/app/me-menu.js)
    await page.locator('#screen [data-do=switch]').click();
    await expect(page.locator('.profile', { hasText: 'Coert' }).locator('.av.fr-wavey img')).toHaveAttribute('src', /stormey\.webp$/);
    await expect(page.locator('.profile', { hasText: 'w3st' }).locator('.av.fr-holo .av-plain')).toHaveText('W');
  });

  test('Animations Off and reduced motion hold the frames still', async ({ page }) => {
    await seed(page);
    const moves = () => bar(page).evaluate((el) => getComputedStyle(el, '::before').animationName);
    await page.evaluate(() => window.__bench.anim('normal'));
    await expect.poll(moves).toBe('av-turn');
    await page.evaluate(() => window.__bench.anim('off'));
    await expect.poll(moves).toBe('none');
    await page.evaluate(() => window.__bench.anim('normal'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(moves).toBe('none');
  });
});
