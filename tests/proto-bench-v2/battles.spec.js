// Bench v2 battle tracking (Gandalf, 9 Dec 2026): every finished fight is written down; the owner's #battles page shows win rates.
// ?local: records stay on this device (localStorage mosjes.benchv2.battles). The database side: cloud/battle-live.spec.js + battle-rules.cloud.mjs.
// Run: BENCH_PORT=5541 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs battles
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

async function setup(page, godmode = false) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL + (godmode ? '&godmode' : ''));
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesAutoPool.reset(); localStorage.removeItem('mosjes.benchv2.battles');
    S.create('Sander'); window.MosjesCollection.giveStarter('gamekamer');
    S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
  });
  await page.goto(URL + (godmode ? '&godmode' : '') + '#dashboard');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  await page.evaluate(() => { window.__bench.anim('off'); window.MosjesWear.rng = () => 0.99; });
  return errors;
}
const records = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mosjes.benchv2.battles') || '[]'));
/* Play the open game to the end with the bot's moves for both seats, through the real UI.dispatch. */
const autoplay = (page) => page.evaluate(() => {
  const UI = window.UI, E = window.MosjesEngine, B = window.MosjesBot;
  for (let i = 0; i < 20000 && UI.st.g.phase !== 'over'; i++) {
    const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' };
    if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
  }
  UI.clearPopups(); UI.clearFx(); UI.tick();   // the pop-ups and effects of the last moves are skipped, so the end comes at once
});

test('Player vs Bot: a finished fight is recorded once, with both decks and the cards you played', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.__bench.start('pvb1', 'bot'));
  await autoplay(page);
  await expect.poll(async () => (await records(page)).length).toBe(1);
  const [r] = await records(page);
  const me = await page.evaluate(() => window.MosjesSave.me().id);
  expect(r).toMatchObject({ v: 1, uid: me, name: 'Gandalf', mode: 'bot', seed: 'pvb1', n0: 'Gandalf', n1: 'Bot' });
  expect(['ko', 'nomosje']).toContain(r.end);
  expect([0, 1]).toContain(r.winner);
  expect(r.d0.split(',').length).toBeGreaterThan(5);
  expect(r.p0.length).toBeGreaterThan(5);
  expect(r.at).toBe(await page.evaluate(() => window.UI.st.g.startedAt));
  await page.waitForTimeout(500);
  expect(await records(page)).toHaveLength(1);   // the end screen and Leave don't write it again
  expect(errors).toEqual([]);
});

test('Auto battle (Skip) and Bot vs Bot are recorded too, each with its own kind', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(async () => { await window.MosjesAutoPlay.fight((await window.MosjesAutoPool.list()).opponents[0]); });
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  await page.locator('#app [data-do=skip]').click();
  await expect.poll(async () => (await records(page)).length).toBe(1);
  let r = (await records(page))[0];
  expect(r).toMatchObject({ mode: 'auto', l0: 'my-deck', n0: 'Gandalf', n1: 'Sander' });
  expect(r.l1).toMatch(/^opp:/);
  expect(r.turns).toBeLessThanOrEqual(61);
  expect(r.p0.length).toBeGreaterThan(5);   // Skip counts the cards played too

  await page.evaluate(() => { window.UI.leaveGame(); window.__bench.start('bvb1', 'watch'); });
  await page.evaluate(() => window.UI.skipToEnd());
  await expect.poll(async () => (await records(page)).length).toBe(2);
  r = (await records(page))[1];
  expect(r).toMatchObject({ mode: 'watch', n0: 'Bot 1', n1: 'Bot 2', l0: 'sterke-jongens', l1: 'gamekamer', seed: 'bvb1' });
  expect(errors).toEqual([]);
});

test('a fight you leave halfway, hot-seat and a replay are not recorded', async ({ page }) => {
  await setup(page);
  await page.evaluate(() => window.__bench.start('half', 'bot'));
  await page.evaluate(() => window.UI.leaveGame());   // not over
  await page.evaluate(() => { window.__bench.start('hot1', 'hot'); });
  await autoplay(page);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.UI.st.g.phase)).toBe('over');   // the hot-seat game really finished
  await page.evaluate(() => { const st = window.UI.st; window.__bench.replay({ seed: 'rp', mode: 'watch', limit: 0, decks: ['sterke-jongens', 'gamekamer'], actions: [] }); });
  await page.waitForTimeout(500);
  expect(await records(page)).toEqual([]);
});

test('a recording that breaks never breaks the fight: the end screen still comes', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => { window.MosjesBattleRecord.build = () => { throw new Error('boom'); }; window.__bench.start('boom', 'bot'); });
  await autoplay(page);
  await expect(page.locator('#layer .panel.end')).toBeVisible();
  expect(await page.evaluate(() => window.UI.st.reward.result)).toMatch(/win|loss|draw/);   // coins and stats still paid
  expect(await records(page)).toEqual([]);
  expect(errors).toEqual([]);

  /* and a full or blocked localStorage is no problem either */
  await page.evaluate(() => {
    delete window.MosjesBattleRecord.build;   // the shadow on the object goes; the real one is back only after a reload
  });
  await page.reload();
  await page.evaluate(() => { Storage.prototype.setItem = function (k, v) { if (k === 'mosjes.benchv2.battles') throw new Error('full'); return Object.getPrototypeOf(this).setItem.call(this, k, v); }; });
  const ok = await page.evaluate(() => window.MosjesBattles.save({ uid: 'x', at: 1 }));
  expect(ok).toBe(true);
});

test('the Battles page: only for the owner (godmode here), win rates per deck and per card, and a download', async ({ page }) => {
  const errors = await setup(page, true);
  const rec = (o) => Object.assign({ v: 1, uid: 'u', name: 'Gandalf', at: 1, mode: 'watch', seed: 's', n0: 'Bot 1', n1: 'Bot 2', l0: 'sterke-jongens', l1: 'gamekamer',
    d0: 'energy-physical:10,jeffrey-strongman:2', d1: 'energy-digital:10,jeffrey-strongman:1', winner: 0, end: 'ko', turns: 12, ko: [3, 1], first: 0, p0: 'jeffrey-strongman:2,energy-physical:5', p1: '' }, o);
  const rows = [1, 2, 3, 4, 5].map((i) => rec({ at: i, winner: i === 5 ? 1 : 0 }));
  await page.evaluate((r) => localStorage.setItem('mosjes.benchv2.battles', JSON.stringify(r)), rows);
  await page.evaluate(() => { location.hash = '#dashboard'; });
  await expect(page.locator('.dash-top a[href="#battles"]')).toBeVisible();
  await page.locator('.dash-top a[href="#battles"]').click();
  await expect(page).toHaveURL(/#battles$/);
  const decks = page.locator('.bt-card', { hasText: 'Decks' }).locator('tbody tr');
  await expect(decks).toHaveCount(2);
  await expect(decks.nth(0)).toContainText('Sterke Jongens');
  await expect(decks.nth(0)).toContainText('80%');
  await expect(decks.nth(1)).toContainText('Gamekamer');
  await expect(decks.nth(1)).toContainText('20%');
  await expect(page.locator('.bt-sum')).toContainText('5 fights');
  const cards = page.locator('.bt-card', { hasText: 'Cards in at least' }).locator('tbody tr');
  await expect(cards.first()).toContainText('%');
  await page.locator('[data-mode=auto]').click();
  await expect(page.locator('.bt-body')).toContainText('No fights recorded yet of this kind');
  await page.locator('[data-mode=watch]').click();
  await expect(decks).toHaveCount(2);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-do=download]').click()]);
  expect(dl.suggestedFilename()).toMatch(/^mosjes-battles-\d{4}-\d\d-\d\d\.json$/);
  await page.screenshot({ path: test.info().outputPath('battles.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('without the owner switch there is no link and the address goes back Home', async ({ page }) => {
  await setup(page, false);
  await expect(page.locator('.dash-top a[href="#battles"]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#battles'; });
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
});
