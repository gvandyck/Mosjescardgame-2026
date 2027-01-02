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

test('Studio: your whole deck or nothing, one switch (Gandalf, 31 Dec 2026)', async ({ page }) => {
  await login(page, '#sleeves');
  await page.locator('[data-sl=buy]').click();
  await page.locator('[data-c=yes]').click();
  await expect(page.locator('.slv-stock')).toContainText('Your whole deck is in sleeves');
  await page.locator('[data-sl=all]').click();
  await expect(page.locator('.slv-stock')).toContainText('Your deck is not in sleeves');
  await expect(page.locator('.slv-stock b')).toHaveText('100 spare');
  await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.stats.sleeves.box = 20; }); });
  await page.locator('[data-sl=all]').click();
  const { s } = await mine(page);
  expect(s.sleeved).toBe(false);
  expect(s.on).toEqual({});
  await expect(page.locator('.slv-stock')).toContainText('Your deck needs ' + (s.want - 20) + ' more sleeves');
});

test('Battle: sleeved cards take no damage, your hand shows the sleeve, and one tap refills on Game over', async ({ page }) => {
  const { errors, uid } = await login(page, '#game/bot');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  await page.evaluate(() => { window.MosjesSave.changeMe((p) => window.MosjesSleeves.buy(p, 1)); window.MosjesWear.rng = () => 0; window.__bench.start('sleeves-1', 'bot'); window.UI.render(); });
  await expect(page.locator('.pile.deck .slv-back').first()).toBeAttached();
  // on the board too: every Mosje and card of yours, none of the bot's
  const seats = await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    for (let i = 0; i < 300 && UI.st.g.turn < 5; i++) { UI.closeSheet(); const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' }; if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' }); }
    UI.clearPopups(); UI.closeSheet(); UI.render();
    const all = (q) => Array.from(document.querySelectorAll('#app ' + q));
    return { you: all('.tile[data-mos^=p0]').map((t) => t.matches('.slv-tile')), them: all('.tile[data-mos^=p1]').map((t) => t.matches('.slv-tile')), hand: all('.hand .slv, .dhand .slv, [data-do=inspectHand] .slv').length };
  });
  expect(seats.you.length).toBeGreaterThan(0);
  expect(seats.you).not.toContain(false);
  expect(seats.them.length).toBeGreaterThan(0);
  expect(seats.them).not.toContain(true);
  expect(seats.hand).toBeGreaterThan(0);
  // in a friend match you see their sleeves as well
  expect(await page.evaluate(() => {
    const st = window.UI.st, was = [st.mode, st.live];
    st.mode = 'live'; st.live = { look: { sleeve: 'matte rays #f59e0b #17161d' } }; window.UI.render();
    const n = [document.querySelectorAll('.pile.deck[data-p="1"] .slv-b-rays').length > 0, document.querySelectorAll('#app .tile.them.slv-tile').length > 0];
    st.mode = was[0]; st.live = was[1]; window.UI.render();
    return n;
  })).toEqual([true, true]);
  const before = await page.evaluate(() => JSON.stringify(window.MosjesSave.me().copies));
  // the box is empty and every sleeve is on its last battle
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { const s = p.stats.sleeves; s.box = 0; Object.keys(s.on).forEach((u) => { s.on[u] = 49; }); }));
  await finish(page);
  expect(await page.evaluate(() => JSON.stringify(window.MosjesSave.me().copies))).toBe(before);   // rng 0 = every hit lands
  await expect(page.locator('.slv-end')).toContainText('safe in sleeves');
  await expect(page.locator('[data-slv-short]')).toBeVisible();
  const had = (await mine(page)).coins;
  await page.locator('[data-sleeve-refill]').click();
  await expect(page.locator('[data-sleeve-refill]')).toHaveText('Your deck is in sleeves');
  await expect(page.locator('[data-slv-short]')).toHaveCount(0);
  const now = await mine(page);
  expect(now.coins).toBe(had - 10000);
  expect(now.s.sleeved).toBe(true);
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
  await expect(page.locator('.slv, .slv-back, .slv-tile')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Studio: rank backs open at their level, "Your level" shows your number (Gandalf, 2 Jan 2027)', async ({ page }) => {
  const bad = [];
  page.on('response', (r) => { if (r.status() >= 400 && /sleeves/.test(r.url())) bad.push(r.url()); });
  await login(page, '#sleeves');
  await page.evaluate(() => { window.MosjesLevel.of = () => 30; });
  const shown = page.waitForResponse((r) => r.url().endsWith('/img/card/sleeves/r-level.svg') && r.ok());
  await page.locator('[data-set=ranks]').click();
  await shown;
  await expect(page.locator('[data-back=r-bottensloper]')).toBeEnabled();
  await expect(page.locator('[data-back=r-taksert]')).toBeDisabled();
  await expect(page.locator('[data-back=r-taksert]')).toContainText('Level 35');
  await page.locator('[data-back=r-level]').click();
  expect(await page.evaluate(() => window.MosjesSleeveLook.mine(window.MosjesSave.me()))).toMatchObject({ back: 'r-level', level: 30 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(bad).toEqual([]);
});
