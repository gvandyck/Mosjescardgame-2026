// Bench v2: play sleeves and the Sleeve Studio (Gandalf, 31 Dec 2026; js/app/sleeves.js, sleeves-ui.js, js/ui/sleeved.js).
// Run: BENCH_PORT=5527 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs sleeves
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

/* A player with a starter deck and a Wavey Protector 10 in it. */
async function login(page, hash) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  const uid = await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    let id;
    S.changeMe((p) => {
      p.coins = 35000;
      const c = window.MosjesCopies.add(p, 'protector', 'wavey');
      c.scores = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
      window.MosjesDeck.ensure(p); window.MosjesDeck.addCopy(p, c.uid);
      id = c.uid;
    });
    return id;
  });
  await page.goto(URL + hash);
  return { errors, uid };
}
const mine = (page) => page.evaluate(() => { const p = window.MosjesSave.me(); return { coins: p.coins, s: window.MosjesSleeves.state(p) }; });
const finish = (page) => page.evaluate(() => {
  const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
  for (let i = 0; i < 4000 && UI.st.g.phase !== 'over'; i++) {
    UI.closeSheet();
    const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' };
    if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
  }
  UI.clearPopups(); UI.closeSheet(); UI.tick();
});

test('Studio: buy 100, the whole deck is in a sleeve, and your own look is still there after a reload', async ({ page }) => {
  const { errors } = await login(page, '#sleeves');
  await page.locator('[data-sl=buy]').click();
  await page.locator('[data-c=yes]').click();
  await expect(page.locator('.slv-stock b')).toHaveText('69 spare');
  expect((await mine(page)).coins).toBe(25000);
  await page.locator('[data-colour="#2b6be0"]').click();
  await page.locator('[data-ink="#d6a53a"]').click();
  await page.locator('[data-front=rainbow]').click();
  expect((await page.locator('.slv-opt[data-back=waves] > i').boundingBox()).width).toBeGreaterThan(40);   // the back's picture shows on a phone
  await page.locator('[data-back=waves]').click();
  // only Rotate turns the card, never a new colour or print (Gandalf, 31 Dec 2026)
  await expect(page.locator('.slv-stage .slv')).not.toHaveClass(/turned/);
  await page.getByRole('button', { name: 'Rotate' }).click();
  await page.locator('[data-colour="#0e7490"]').click();
  await expect(page.locator('.slv-stage .slv')).toHaveClass(/turned/);
  await expect(page.locator('input[type=color]')).toHaveCount(0);   // hidden for now
  await page.reload();
  await expect(page.locator('.slv-stage .slv')).toBeVisible();
  const { s, coins } = await mine(page);
  expect(s.look).toEqual({ front: 'rainbow', back: 'waves', colour: '#0e7490', ink: '#d6a53a' });
  expect(coins).toBe(25000);   // looks are free
  // like a real sleeve: only a hair bigger than the card (Gandalf, 31 Dec 2026)
  const [card, sleeve] = await page.evaluate(() => ['.slv-stage .mc', '.slv-stage .slv'].map((q) => document.querySelector(q).offsetWidth));
  expect(card / sleeve).toBeGreaterThan(0.96);
  expect(card).toBeLessThan(sleeve);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('Studio: only the cards you tap', async ({ page }) => {
  const { uid } = await login(page, '#sleeves');
  await page.locator('[data-sl=buy]').click();
  await page.locator('[data-c=yes]').click();
  await page.locator('[data-sl=all]').click();
  let { s } = await mine(page);
  expect(Object.keys(s.on)).toEqual([uid]);   // it starts with your best card, The Protector
  await page.locator('.slv-pick').nth(1).click();
  ({ s } = await mine(page));
  expect(s.sleeved).toBe(2);
  expect(s.left).toBe(98);
});

test('Battle: sleeved cards take no damage, your hand shows the sleeve, and one tap refills on Game over', async ({ page }) => {
  const { errors, uid } = await login(page, '#game/bot');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  await page.evaluate(() => { window.MosjesSave.changeMe((p) => window.MosjesSleeves.buy(p, 1)); window.MosjesWear.rng = () => 0; window.__bench.start('sleeves-1', 'bot'); window.UI.render(); });
  await expect(page.locator('.pile.deck .slv-back').first()).toBeAttached();
  const before = await page.evaluate(() => JSON.stringify(window.MosjesSave.me().copies));
  // the box is empty and every sleeve is on its last battle
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { const s = p.stats.sleeves; s.box = 0; Object.keys(s.on).forEach((u) => { s.on[u] = 49; }); }));
  await finish(page);
  expect(await page.evaluate(() => JSON.stringify(window.MosjesSave.me().copies))).toBe(before);   // rng 0 = every hit lands
  await expect(page.locator('.slv-end')).toContainText('safe in a sleeve');
  await expect(page.locator('[data-slv-short]')).toBeVisible();
  const had = (await mine(page)).coins;
  await page.locator('[data-sleeve-refill]').click();
  await expect(page.locator('[data-sleeve-refill]')).toHaveText('Sleeves are on');
  await expect(page.locator('[data-slv-short]')).toHaveCount(0);
  const now = await mine(page);
  expect(now.coins).toBe(had - 10000);
  expect(now.s.bare).toBe(0);
  await expect(page.locator('.end-tile').first()).toContainText(now.coins.toLocaleString('de-DE') + ' now');
  expect(now.s.on[uid]).toBeDefined();
  expect(errors).toEqual([]);
});

test('Battle: without sleeves nothing changes', async ({ page }) => {
  const { errors } = await login(page, '#game/bot');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  await page.evaluate(() => { window.MosjesWear.rng = () => 0; window.__bench.start('wear-1', 'bot'); });
  await finish(page);
  expect(await page.evaluate(() => window.UI.st.wear.length)).toBeGreaterThan(5);
  await expect(page.locator('.slv-end')).toHaveCount(0);
  await expect(page.locator('.slv, .slv-back')).toHaveCount(0);
  expect(errors).toEqual([]);
});
