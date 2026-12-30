// Your results in the ObbyCasino: per game the rounds, wins, losses and plus or minus (Gandalf, 30 Dec 2026).
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
async function start(page, game) {
  await page.clock.install({ time: new Date('2026-12-30T12:00:00+01:00') });
  await page.goto(URL);
  await page.evaluate(() => { MosjesSave.reset(); localStorage.clear(); MosjesSave.create('Speler'); MosjesCollection.giveStarter('sterke-jongens'); MosjesSave.changeMe((p) => { p.coins = 5000; }); });
  await page.goto(URL + '#dashboard'); await page.reload();
  await page.evaluate((g) => Shell.go(g ? 'casino/' + g : 'casino'), game || '');
  const f = page.frameLocator('#casino');
  if (game) { await expect(f.locator('#go')).toBeVisible(); await expect(f.locator('#go')).not.toBeEmpty(); } else await expect(f.locator('.tile').first()).toBeVisible();
  return f;
}
const games = (page) => page.evaluate(() => { MosjesCasinoWallet.flush(); return (MosjesSave.me().stats.casino || {}).games || {}; });
const up = async (f) => { await f.locator('#home').click(); await expect(f.locator('.tile').first()).toBeVisible(); };

test('Punto Banco: your coins back counts as a round, not as a win or a loss', async ({ page }) => {
  const f = await start(page, 'punto'), go = f.locator('#go');
  await f.locator('#stage').evaluate(() => { MGR.punto.pay = () => 1; });
  await go.click(); await expect.poll(async () => (await games(page)).punto).toEqual({ rounds: 1, wins: 0, losses: 0, net: 0 });
});
test('Obby Reels: a line and a pack in one spin are one round', async ({ page }) => {
  const f = await start(page, 'reels'), go = f.locator('#go');
  await f.locator('#stage').evaluate(() => { const R = MGR.reels, real = R.spin; R.spin = (rng) => ({ ...real(rng), pay: 0.5, wins: [], two: false, pack: [2, 2, 2, 2, 2] }); });
  await go.click(); for (let i = 0; i < 3; i++) await f.locator('.flip').nth(i).click({ timeout: 20000 });
  await expect(go).toContainText('Spin 20', { timeout: 20000 }); expect((await games(page)).reels).toEqual({ rounds: 1, wins: 1, losses: 0, net: 110 });
});
test('looking at a game, or walking away before you bet, is not a round', async ({ page }) => {
  const f = await start(page, 'roulette'); await up(f);
  for (const name of ['Schoevoe', 'Caribbean Stud', 'Obby Reels']) { await f.locator('.tile', { hasText: name }).click(); await expect(f.locator('#go')).toBeVisible(); await up(f); }
  expect(await games(page)).toEqual({});
});
test('chips that come back from the shared table are not a round', async ({ page }) => {
  const f = await start(page, 'punto');
  await f.locator('#stage').evaluate(() => { const c = MG.live(); c.pay(100); c.refund(100); c.give(0); });
  expect(await games(page)).toEqual({}); expect(await page.evaluate(() => MosjesSave.me().coins)).toBe(5000);
});
test('closing the page: every game that waited counts for itself', async ({ page }) => {
  const f = await start(page, 'stud'), go = f.locator('#go');
  await go.click(); await expect(go).toContainText('Raise 40', { timeout: 15000 }); await up(f);
  await f.locator('.tile', { hasText: 'Hoger Lager' }).click(); await go.click(); await expect(f.locator('.guess:not(:disabled)').first()).toBeVisible();
  await page.evaluate(() => document.getElementById('casino').contentWindow.MG.cash());
  const g = await games(page); expect(g.stud).toEqual({ rounds: 1, wins: 0, losses: 1, net: -20 }); expect(g.hoger.rounds).toBe(1);
});
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['tv', { width: 1280, height: 585 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport });
    test('Your results in the lobby: nothing yet, then one line per game you played', async ({ page }) => {
      const f = await start(page), open = f.getByRole('button', { name: 'Your results' });
      await page.evaluate(() => MosjesSave.changeMe((p) => { p.coins = 1234567; })); await page.reload(); await expect(open).toBeVisible();
      expect(await f.locator('header').evaluate((h) => { const r = document.createRange(); r.selectNodeContents(h.querySelector('h1')); const next = [...h.children].slice(2).filter((e) => e.offsetWidth); return r.getBoundingClientRect().right <= next[0].getBoundingClientRect().left && next.at(-1).getBoundingClientRect().right <= innerWidth; })).toBe(true);   // the title keeps clear of the buttons
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-lobby.png' });
      await open.click(); await expect(f.locator('.pop')).toContainText('Nothing yet'); await f.locator('.pop').getByText('Close').click();
      await page.evaluate(() => MosjesSave.changeMe((p) => { const g = (rounds, wins, losses, net) => ({ rounds, wins, losses, net });
        p.stats = { ...p.stats, casino: { won: 9e6, lost: 9e6, games: { blackjack: g(212, 98, 101, 15400), hoger: g(64, 20, 44, -2360), roulette: g(1, 0, 1, -20), schuif: g(3, 1, 2, -1250000), stud: g(40, 18, 20, 0), reels: g(388, 131, 257, 4120), knockout: g(12, 5, 7, -900), tumble: g(77, 30, 47, 260), punto: g(1530, 702, 690, 122345678) } } }; }));
      await open.click(); const row = (t) => f.locator('.res li', { hasText: t });
      await expect(f.locator('.res li')).toHaveCount(9);
      await expect(row('Zwarte Jaap')).toContainText('212 rounds'); await expect(row('Zwarte Jaap')).toContainText('98 won'); await expect(row('Zwarte Jaap')).toContainText('101 lost'); await expect(row('Zwarte Jaap')).toContainText('+15,400');
      await expect(row('Hoger Lager')).toContainText('−2,360'); await expect(row('Dikke Sp*n')).toContainText('1 round'); await expect(row('Schoevoe')).toContainText('3 visits'); await expect(f.locator('.res-all')).toContainText('+121,112,178');
      expect(await f.locator('.pop, .pop *').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 && !e.closest('svg') && getComputedStyle(e).display !== 'inline').length)).toBe(0);
      if (process.env.SHOT_DIR) { await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }); }
      await f.locator('.pop').getByText('Close').click(); await f.locator('.tile', { hasText: 'Zwarte Jaap' }).click(); await expect(open).toBeHidden();
    });
  });
}
