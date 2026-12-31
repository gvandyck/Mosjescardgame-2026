// Bench v2 coin sinks: the Looks shop (profile pictures, foil frames, playmats, rent) and where they show: battle, VS
// splash, friends list, profile, Auto battle. Phone and desktop.
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs looks
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 395, height: 800 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name, opts) => (SHOTS ? page.screenshot(Object.assign({ path: SHOTS + '/' + name + '.png' }, opts)) : null);
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/* Gandalf (level 31, rich) and a friend, Coert, who wears Stormey in a Confetti frame on the Arcade playmat. */
async function seed(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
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
  return errors;
}
const open = async (page, route) => { await page.goto(URL + '#' + route); await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe(route); };

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('from the Shop: buy a picture, rent a frame around it, buy a playmat', async ({ page }) => {
      const errors = await seed(page);
      await open(page, 'store');
      await page.locator('.lk-door[href="#looks"]').click();
      await expect(page).toHaveURL(/#looks$/);
      await expect(page.locator('.lk-grid.pics .lk-ware')).toHaveCount(await page.evaluate(() => 28 + window.MosjesFlexShop.matPics(window.MosjesSave.me()).length));     // your letter + 27 pictures
      await expect(page.locator('.lk-grid.frames .lk-ware')).toHaveCount(11);
      // Every playmat the shop lists: the ones with art, plus the level rewards (shown as "Level N" until you have them).
      const matsListed = await page.evaluate(() => window.MosjesFlexShop.items('mat').filter((x) => x.reward || window.MosjesPics.art(x.id)).length);
      await expect(page.locator('.lk-grid.playmats .lk-ware')).toHaveCount(matsListed);
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.looks img')].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'looks-shop-' + name, { fullPage: true });

      await page.locator('[data-lk="pic-snow"]').click();
      await expect(page.locator('#screen .app-title')).toHaveText('Snow');
      await page.getByRole('button', { name: 'Buy for 50.000' }).click();
      await expect(page.getByRole('button', { name: 'Back to your letter' })).toBeVisible();
      expect((await me(page)).coins).toBe(598250);
      await page.locator('#screen .app-back').click();
      await expect(page.locator('[data-lk="pic-snow"] small')).toHaveText('Wearing');

      await page.locator('[data-lk="frame-holo"]').click();
      await page.getByRole('button', { name: 'Rent for 10.000 a week' }).click();
      const card = page.locator('.rentcard');
      await expect(card.locator('.rc-tag')).toHaveText('Rented');
      await expect(card.locator('small')).toHaveText('7 days left');
      await expect(page.locator('.lk-stage .av')).toHaveClass(/fr-holo/);
      await expect(page.locator('.lk-stage .av img')).toHaveAttribute('src', /snow\.webp$/);
      await shot(page, 'looks-rented-' + name);
      await card.locator('.rc-toggle').click();
      await expect(card.locator('.rc-toggle')).toHaveAttribute('aria-checked', 'false');
      await expect(card).toContainText('Ends on ');
      await card.locator('.rc-toggle').click();
      await expect(card).toContainText('Next payment: 10.000 on ');

      await page.locator('#screen .app-back').click();
      await page.locator('[data-lk="mat-arcade"]').click();
      await page.getByRole('button', { name: 'Buy for 20.000' }).click();
      const p = await me(page);
      expect(p.flex.wear).toEqual({ pic: 'pic-snow', frame: 'frame-holo', mat: 'mat-arcade' });
      expect(p.coins).toBe(568250);
      expect(errors).toEqual([]);
    });

    test('rent: a warning a day before, and a message when it is gone', async ({ page }) => {
      const errors = await seed(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => {
        window.MosjesFlexShop.get(p, 'frame-wavey', { level: 31, now: Date.now() });
        p.flex.rent['frame-wavey'].due = Date.now() + 3600e3;
        p.coins = 8250;
      }));
      await open(page, 'store');
      await expect(page.locator('.lk-door[href="#looks"] small')).toHaveText('Rent due soon: not enough coins');
      await open(page, 'looks');
      await expect(page.locator('.rentcard .rc-tag')).toHaveText(/^Rent due (today|tomorrow)$/);
      await expect(page.locator('.rc-warn')).toHaveText('You have 8.250. The next week costs 10.000.');
      await shot(page, 'looks-warn-' + name);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex.rent['frame-wavey'].due = Date.now() - 3600e3; }));
      await open(page, 'store'); await open(page, 'looks');
      await expect(page.locator('.rentcard .rc-tag')).toHaveText('Gone');
      await expect(page.locator('.rentcard')).toContainText('Your picture stays.');
      await expect(page.getByRole('button', { name: 'Rent again · 10.000' })).toBeDisabled();
      await shot(page, 'looks-gone-' + name);
      // With the coins back, "Rent again" asks first, and you wear it again.
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 15000; }));
      await open(page, 'store'); await open(page, 'looks');
      await page.getByRole('button', { name: 'Rent again · 10.000' }).click();
      expect((await me(page)).coins).toBe(15000);
      await page.getByRole('button', { name: 'Pay 10.000' }).click();
      await expect(page.locator('.rentcard')).toHaveCount(0);
      const after = await me(page);
      expect(after.coins).toBe(5000);
      expect(after.flex.wear.frame).toBe('frame-wavey');
      expect(after.flex.gone).toBeUndefined();
      expect(errors).toEqual([]);
    });

    test('what you wear shows on Profile, friends, Auto battle and in the battle', async ({ page }) => {
      const errors = await seed(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => {
        const Shop = window.MosjesFlexShop;
        ['pic-swirl', 'frame-holo', 'mat-arcade'].forEach((id) => { Shop.get(p, id, { level: 31, now: Date.now() }); Shop.equip(p, Shop.item(id).kind, id); });
      }));
      await open(page, 'profile');
      await expect(page.locator('.pf-hero .av.fr-holo img')).toHaveAttribute('src', /swirl\.webp$/);
      await shot(page, 'looks-profile-' + name, { fullPage: true });
      await open(page, 'friends');   // friends have their own page since the Profile redesign (19 Dec)
      await expect(page.locator('.pf-friend .av.fr-confetti img')).toHaveAttribute('src', /stormey\.webp$/);
      await page.locator('.pf-friend').click();
      await expect(page.locator('.pf-hero .av.fr-confetti img')).toHaveAttribute('src', /stormey\.webp$/);

      await open(page, 'autobattle');
      const coert = page.locator('.ab-opp.friend');
      await expect(coert.locator('.av.fr-confetti img')).toHaveAttribute('src', /stormey\.webp$/);
      await shot(page, 'looks-autobattle-' + name);

      await page.evaluate(() => { window.__bench.anim('normal'); window.__bench.fxHold(true); window.MosjesWear.rng = () => 0.99; });
      await coert.click();
      await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
      await page.evaluate(() => {
        const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
        clearTimeout(UI.st.botTimer); UI.st.paused = true;
        for (let i = 0; i < 40 && UI.st.g.phase === 'setup'; i++) { UI.closeSheet(); UI.dispatch(B.next(UI.st.g, E.actor(UI.st.g))); clearTimeout(UI.st.botTimer); }
      });
      await expect(page.locator('#fx .fx-vs .vs-who.you .av.fr-holo')).toHaveCount(1);
      await expect(page.locator('#fx .fx-vs .vs-who.them .av.fr-confetti')).toHaveCount(1);
      await page.waitForTimeout(900);   // the splash slides in, then holds (for the picture only)
      await shot(page, 'looks-vs-' + name);
      await page.evaluate(() => { window.__bench.fxHold(false); window.__bench.fxSkip(); window.__bench.anim('off'); clearTimeout(window.UI.st.botTimer); window.UI.render(); clearTimeout(window.UI.st.botTimer); });
      await expect(page.locator('#app .bar.top .av.fr-confetti img')).toHaveAttribute('src', /stormey\.webp$/);
      await expect(page.locator('#app .bar.bottom .av.fr-holo img')).toHaveAttribute('src', /swirl\.webp$/);
      await expect(page.locator('#app .zone.you, #app .mat.you')).toHaveAttribute('style', /mat-art\/mat-gym\.webp/)   /* desktop: .mat on the tilted table */;
      await expect(page.locator('#app .zone.them, #app .mat.them')).toHaveAttribute('style', /mat-art\/mat-arcade\.webp/);
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'looks-battle-' + name);
      expect(errors).toEqual([]);
    });
  });
}
