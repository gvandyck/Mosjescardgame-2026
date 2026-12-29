// Two trophies from the ObbyCasino: for the coins you won there and for the coins you lost there (Gandalf, 29 Dec 2026).
// Every game must count a round once, when it is over; a hand that waits for you is not lost yet.
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';
const URL = '/prototypes/bench-v2/index.html?local';
test.beforeEach(async ({ page }) => { await page.clock.install({ time: new Date('2026-12-29T12:00:00+01:00') }); });
async function start(page, game, coins = 5000) {
  await page.goto(URL);
  await page.evaluate((n) => { MosjesSave.reset(); localStorage.clear(); MosjesSave.create('Speler'); MosjesCollection.giveStarter('sterke-jongens'); MosjesSave.changeMe((p) => { p.coins = n; }); }, coins);
  await page.goto(URL + '#dashboard'); await page.reload();
  if (game) await page.evaluate((g) => Shell.go('casino/' + g), game);
  return page.frameLocator('#casino');
}
/* [won, lost, coins], after everything is saved. */
const count = (page) => page.evaluate(() => { MosjesCasinoWallet.flush(); const m = MosjesSave.me(), c = m.stats.casino; return [c.won, c.lost, m.coins]; });
const rig = async (f, fn) => { await expect(f.locator('#go')).toBeVisible(); await expect(f.locator('#go')).not.toBeEmpty(); return f.locator('#stage').evaluate(fn); };   // the game is there
const up = async (page, f) => { await f.locator('#home').click(); await expect(f.locator('.tile').first()).toBeVisible(); };

test('Hoger Lager: a wrong guess is lost, a pot you take is won, a waiting hand is neither', async ({ page }) => {
  const f = await start(page, 'hoger'), go = f.locator('#go');
  await rig(f, () => { const R = MGR.hilo; R.real = R.guess; R.guess = (s) => ({ ...s, card: 5, result: 'wrong', state: 'lost' }); });
  await go.click(); await expect(f.locator('.guess:not(:disabled)').first()).toBeVisible();
  await up(page, f); expect(await count(page)).toEqual([0, 0, 4980]);              // still in your hand
  await f.locator('.tile', { hasText: 'Hoger Lager' }).click(); await f.locator('.guess:not(:disabled)').first().click();
  await expect(f.locator('.note')).toHaveText('Wrong. The pot is gone'); await expect(go).toContainText('Deal'); expect(await count(page)).toEqual([0, 20, 4980]);
  await rig(f, () => { MGR.hilo.guess = (s) => ({ ...s, card: 5, right: 1, pot: 3, result: 'right', state: 'play' }); });
  await go.click(); await f.locator('.guess:not(:disabled)').first().click(); await expect(go).toContainText('Take'); await go.click();
  await expect(go).toContainText('Deal'); expect(await count(page)).toEqual([40, 20, 5020]);
});
test('Zwarte Jaap: a lost hand costs its price once', async ({ page }) => {
  const f = await start(page, 'blackjack'), go = f.locator('#go');
  await rig(f, () => { const next = [10, 9, 10, 10]; Math.random = ((old) => () => (next.length && /ranks\.js|draw/.test(new Error().stack) ? (next.shift() - 0.5) / 13 : old()))(Math.random); });
  await go.click(); await f.locator('#side').getByText('Stand').click(); await expect(go).toContainText('Deal', { timeout: 15000 });
  expect(await count(page)).toEqual([0, 20, 4980]);
});
test('Caribbean Stud: a hand that waits is not lost, a fold is', async ({ page }) => {
  const f = await start(page, 'stud'), go = f.locator('#go');
  await go.click(); await expect(go).toContainText('Raise 40', { timeout: 15000 }); await up(page, f); expect(await count(page)).toEqual([0, 0, 4980]);
  await f.locator('.tile', { hasText: 'Caribbean Stud' }).click(); await f.locator('#side button').click(); await expect(go).toContainText('Deal 20', { timeout: 15000 });
  expect(await count(page)).toEqual([0, 20, 4980]);
});
test('Obby Reels: a pack counts against the bet that opened it', async ({ page }) => {
  const f = await start(page, 'reels'), go = f.locator('#go');
  await rig(f, () => { const R = MGR.reels, real = R.spin; R.spin = (rng) => { const r = real(rng); return { ...r, pay: 0, wins: [], two: false, pack: [2, 2, 2, 2, 2] }; }; });
  await go.click(); for (let i = 0; i < 3; i++) await f.locator('.flip').nth(i).click({ timeout: 20000 });
  await expect(go).toContainText('Spin 20', { timeout: 20000 }); expect(await count(page)).toEqual([100, 0, 5100]);
});
test('Schoevoe: counted when you walk away, and closing the page counts too', async ({ page }) => {
  const f = await start(page, 'schuif'), go = f.locator('#go');
  await rig(f, () => { MGR.pusher.step = () => []; });
  for (let i = 0; i < 3; i++) { await go.click(); await page.clock.runFor(400); }
  expect(await count(page)).toEqual([0, 0, 4940]); await up(page, f); expect(await count(page)).toEqual([0, 60, 4940]);
  await f.locator('.tile', { hasText: 'Zwarte Jaap' }).click(); await expect(go).toContainText('Deal');
  await rig(f, () => { const next = [10, 6, 10, 10]; Math.random = ((old) => () => (next.length && /ranks\.js|draw/.test(new Error().stack) ? (next.shift() - 0.5) / 13 : old()))(Math.random); });
  await go.click(); await expect(f.locator('#side').getByText('Stand')).toBeVisible(); await page.reload(); await page.waitForFunction(() => window.MosjesSave && MosjesSave.me());
  expect(await count(page)).toEqual([0, 80, 4920]);                                // the hand is gone, so it is lost
});
for (const id of ['roulette', 'punto', 'tumble', 'knockout', 'blackjack', 'hoger', 'reels', 'stud']) {
  test(id + ': won minus lost is what your coins did', async ({ page }) => {
    const f = await start(page, id), go = f.locator('#go'), choice = f.locator('.guess:not(:disabled)').first();
    if (id === 'roulette') await f.locator('.kind.physical').click();
    for (let i = 0; i < 14; i++) {
      await page.waitForTimeout(150);
      if (await f.locator('.pack .flip:not(:disabled)').count()) await f.locator('.pack .flip:not(:disabled)').first().click();
      else if (id === 'hoger' && await choice.count()) await choice.click({ timeout: 1000 }).catch(() => {});   // it may just be playing
      else if (await go.isEnabled()) await go.click({ timeout: 1000 }).catch(() => {});
    }
    await page.evaluate(() => document.getElementById('casino').contentWindow.MG.cash());
    const [won, lost, coins] = await count(page); expect(won + lost).toBeGreaterThan(0); expect(won - lost).toBe(coins - 5000);
  });
}
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport });
    test('both are in All trophies, with their tiers, and on your card', async ({ page }) => {
      await start(page, null, 500000);
      await page.evaluate(() => MosjesSave.changeMe((p) => { p.stats = { ...p.stats, casino: { won: 1250000, lost: 104000000 } }; p.flex = { trophies: { 'casino-lost': 4 } }; }));
      await page.goto(URL + '#profile'); await menuButton(page, 'Showcase', 'All trophies');
      const shot = async (n) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-' + n + '.png' }); } };
      const won = page.locator('.sc-sheet [data-tr-row=casino-won]'), lost = page.locator('.sc-sheet [data-tr-row=casino-lost]');
      await expect(won).toContainText('Casino winner'); await expect(won).toContainText('Zilver is ready');
      await expect(lost).toContainText('Casino loser'); await expect(lost).toContainText('Platina is yours');
      await won.scrollIntoViewIfNeeded(); await shot('list'); await won.click();
      await expect(page.locator('.sc-sheet .sc-tier')).toHaveCount(4); await expect(page.locator('.sc-sheet .sc-tier').nth(1)).toContainText('1.000.000 coins'); await expect(page.locator('.sc-sheet .sc-tier').nth(3)).toContainText('100.000.000 coins');
      expect(await page.locator('.sc-sheet .sc-tier, .sc-sheet .sc-tier > *').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 && !e.closest('svg')).length)).toBe(0); await shot('winner');
      await page.locator('.sc-sheet [data-c=yes]').click(); await expect(page.locator('.cab-cell[data-tr=casino-won]')).toBeVisible();
      await page.locator('.cab-cell[data-tr=casino-lost]').scrollIntoViewIfNeeded(); await shot('card');
    });
  });
}
