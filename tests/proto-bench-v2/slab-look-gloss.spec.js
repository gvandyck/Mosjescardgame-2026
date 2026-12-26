// Bench v2: the slab pop-up ("Look closer") is one sheet of glossy glass, as the grade pop-up (Gandalf, 26 Dec 2026: "same
// glossy bg pls"), and your own slab has a way to Sign a slab while Daggoe Van Obby is in town ("add a button to go to
// edit signature when daggoe van obby is available"). The Collection's card pop-up is the same glass. Phone and desktop.
// Run: BENCH_PORT=5598 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slab-look-gloss
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const IN_TOWN = '2026-12-26T12:00:00Z', AWAY = '2026-12-29T12:00:00Z';   // a Saturday, a Tuesday
const shot = async (page, name) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }); } };

/* Six slabs: sl0 is signed, sl1 is bare, sl2 is listed for players. */
async function seed(page, at) {
  await page.clock.setFixedTime(new Date(at));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id));
    S.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => {
      p.coins = 400000;
      p.slabs = Array.from({ length: 6 }, (_, i) => ({ id: 'sl' + i, cardId: ids[i * 7 % ids.length], grade: i % 2 ? 9 : 10,
        finish: ['wavey', 'normal', 'confetti'][i % 3], cert: 100 + i, at: i + 1 }));
      Object.assign(p.slabs[0], { signedBy: 'player', sign: { x: .5, y: .5, at: 7, name: 'Gandalf', font: 'brush' } });
      p.slabs[2].listing = { id: 'l1', price: 5000, at: 1 };
    });
  });
  await page.goto(URL + '#profile');
  await page.locator('#screen .pf-slab').first().waitFor();
}
const peek = (page, id) => page.evaluate((x) => window.MosjesSlabs.peek(x), id);

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: +(process.env.DSF || 1) });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('one sheet of glossy glass, flat boxes on it', async ({ page }) => {
      await seed(page, AWAY);
      await peek(page, 'sl0');
      const look = await page.locator('.mk-look').evaluate((el) => {
        const css = (q) => getComputedStyle(el.querySelector(q)), s = css('.mk-look-in');
        return { blur: s.backdropFilter, gloss: s.backgroundImage.includes('linear-gradient'), line: s.borderTopWidth,
          boxes: [...el.querySelectorAll('.report')].map((b) => [getComputedStyle(b).backdropFilter, getComputedStyle(b).backgroundImage]) };
      });
      expect(look.blur).toContain('blur(24px)');
      expect(look.gloss).toBe(true);
      expect(look.line).toBe('0px');
      expect(look.boxes.length).toBeGreaterThan(0);
      expect(await page.locator('.mk-look-in').evaluate((e) => e.offsetHeight <= innerHeight)).toBe(true);   // a taller sheet stops blurring
      for (const b of look.boxes) expect(b).toEqual(['none', 'none']);   // never glass on glass
      await shot(page, name + '-away');
    });

    test('the Collection’s card pop-up is the same glass', async ({ page }) => {
      await seed(page, AWAY);
      for (const theme of ['dark', 'light']) {
        await page.evaluate(() => window.Shell.go('collection'));
        await page.locator('#screen .coll-grid [data-card]').first().waitFor();
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        await page.locator('#screen .coll-grid [data-card]').first().click();
        const look = await page.locator('.coll-view').evaluate((el, phone) => {
          const s = phone ? getComputedStyle(el, '::before') : getComputedStyle(el.querySelector('.coll-view-in')), box = getComputedStyle(el.querySelector('.coll-cond'));
          return { blur: s.backdropFilter, gloss: s.backgroundImage.includes('linear-gradient'), line: s.borderTopWidth, box: [box.backdropFilter, box.backgroundImage], text: getComputedStyle(el).color };
        }, mobile);
        expect(look.blur).toContain('blur(24px)');
        expect(look).toMatchObject({ gloss: true, line: '0px', box: ['none', 'none'], text: 'rgb(246, 244, 251)' });
        await shot(page, name + '-collection-' + theme);
        await page.keyboard.press('Escape');
        await page.evaluate(() => window.Shell.go('profile'));
      }
    });

    test('in the light look the glass stays dark, with light text', async ({ page }) => {
      await seed(page, IN_TOWN);
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      await peek(page, 'sl0');
      expect(await page.locator('.mk-look h2').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(246, 244, 251)');
      await shot(page, name + '-light');
    });

    test('Daggoe in town: Edit signature opens Sign a slab with this slab', async ({ page }) => {
      await seed(page, IN_TOWN);
      await peek(page, 'sl0');
      const b = page.locator('.mk-look [data-look=extra]');
      await expect(b).toHaveText('Edit signature');
      await b.scrollIntoViewIfNeeded();
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await shot(page, name + '-in-town');
      await b.click();
      await expect(page.locator('.mk-look')).toHaveCount(0);
      await expect(page.locator('.tr-pk.on')).toHaveAttribute('data-slab', 'sl0');
      await shot(page, name + '-sign-page');
    });

    test('a bare slab says Add signature', async ({ page }) => {
      await seed(page, IN_TOWN);
      await peek(page, 'sl1');
      await expect(page.locator('.mk-look [data-look=extra]')).toHaveText('Add signature');
      await page.locator('.mk-look [data-look=extra]').click();
      await expect(page.locator('.tr-pk.on')).toHaveAttribute('data-slab', 'sl1');
    });

    test('no button when he is away, or for a slab that is for sale', async ({ page }) => {
      await seed(page, AWAY);
      await peek(page, 'sl0');
      await expect(page.locator('.mk-look')).toHaveCount(1);
      await expect(page.locator('.mk-look [data-look=extra]')).toHaveCount(0);
      await seed(page, IN_TOWN);
      await peek(page, 'sl2');
      await expect(page.locator('.mk-look')).toHaveCount(1);
      await expect(page.locator('.mk-look [data-look=extra]')).toHaveCount(0);
    });
  });
}
