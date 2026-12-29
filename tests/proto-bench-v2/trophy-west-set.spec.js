// Bench v2: Martin and West are one friend, so one "West set" trophy (18 Dec 2026). An old save with a placed Martin set
// opens with the West set at that tier, and the All trophies list has no Martin set.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-west-set
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });

test('a placed Martin set shows as the West set', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave; S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000 }); });
    // An old save, written as it was before the merge: the Martin set placed at Zilver.
    const d = JSON.parse(localStorage.getItem(S.KEY));
    d.profiles[d.current].flex = { trophies: { 'set-martin': 2, packs: 1 } };
    localStorage.setItem(S.KEY, JSON.stringify(d));
  });
  await page.goto(URL + '#profile');
  expect(await page.evaluate(() => window.MosjesSave.me().flex.trophies)).toEqual({ 'set-west': 2, packs: 1 });
  expect(await page.evaluate(() => localStorage.getItem(window.MosjesSave.KEY).includes('set-martin'))).toBe(false);
  await menuButton(page, 'Showcase', 'All trophies');
  const list = page.locator('.sc-list');
  await expect(list).toContainText('West set');
  await expect(list).not.toContainText('Martin set');
  await expect(page.locator('.sc-sheet [data-tr-row=set-west]')).toContainText('of 4 Mosjes');
  if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/all-trophies-1920.png' });
  expect(errors).toEqual([]);
});

// Platina (20 Dec): every West Mosje as a Wavey 10 reaches the 4th tier; placed, it shows in the cabinet in platinum.
test('a set trophy at Platina', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave; S.reset(); S.create('Gandalf');
    const west = ['martin-precision-driver', 'martin-senor-west', 'parkour-west', 'fps-west'];
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 300000 });
      p.slabs = west.map((c, i) => ({ id: 'w' + i, cardId: c, grade: 10, finish: 'wavey', at: 1 }));
      p.flex = { trophies: { 'set-west': 3 } };
    });
  });
  await page.goto(URL + '#profile');
  await page.locator('#screen [data-tr=set-west]').click();
  await expect(page.locator('.sc-sheet .sc-tier')).toHaveCount(4);
  await expect(page.locator('.sc-sheet .sc-tier').nth(3)).toContainText('Platina');
  await expect(page.locator('.sc-sheet .sc-tier').nth(3)).toContainText('All Wavey or rarer');
  if (process.env.SHOT_DIR) await page.locator('.sc-sheet section').screenshot({ path: process.env.SHOT_DIR + '/west-set-platina-popup.png' });
  await page.locator('.sc-sheet [data-c=yes]').click();
  await expect.poll(() => page.evaluate(() => window.MosjesSave.me().flex.trophies['set-west'])).toBe(4);
  expect(await page.evaluate(() => window.MosjesSave.me().coins)).toBe(50000);
  expect(await page.evaluate(() => window.MosjesFlexShare.summary(window.MosjesSave.me()).trophies['set-west'])).toBe(4);   // friends see Platina too (rules allow 4 since 20 Dec)
  if (process.env.SHOT_DIR) await page.locator('#screen .cab-wrap').screenshot({ path: process.env.SHOT_DIR + '/west-set-platina-cabinet.png' });
  expect(errors).toEqual([]);
});
