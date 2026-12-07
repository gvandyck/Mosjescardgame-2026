// Bench v2 (Gandalf, 7 Dec 2026): an open game says when a newer version is online ("Coert still can't sell": an old tab).
// A small bar with Reload above the bottom menu; never during a battle; × hides it until you come back to the game.
// Run: BENCH_PORT=5693 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs new-version
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const URL = '/prototypes/bench-v2/index.html?local';

/* The game as the build serves it: version `mine` in the page, `online.v` in version.json. */
async function open(page, mine, online) {
  await page.route(/index\.html/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="build" content="' + mine + '">') });
  });
  await page.route(/version\.json/, (route) => route.fulfill({ json: { v: online.v } }));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Coert');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    window.Shell.go('dashboard');
  });
}
const comeBack = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('no bar while the version is the same; it shows once a newer one is online', async ({ page }) => {
  const online = { v: 'one' };
  await open(page, 'one', online);
  await comeBack(page);
  await expect(page.locator('.nv-bar')).toHaveCount(0);
  online.v = 'two';
  await comeBack(page);
  await expect(page.locator('.nv-bar')).toContainText('New version');
});

test('above the menu, gone in battle, × until you come back, Reload loads the page again', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await open(page, 'one', { v: 'two' });
  const bar = page.locator('.nv-bar');
  await expect(bar).toBeVisible();
  const b = await bar.boundingBox(), menu = await page.locator('.dnav:visible').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(menu.y);
  expect([b.x >= 0, b.x + b.width <= 390]).toEqual([true, true]);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });

  await page.evaluate(() => window.Shell.go('game'));
  await expect(bar).toHaveCount(0);
  await page.evaluate(() => window.Shell.showNow('dashboard'));
  await expect(bar).toBeVisible();

  await bar.locator('[data-nv=close]').click();
  await expect(bar).toHaveCount(0);
  await comeBack(page);
  await expect(bar).toBeVisible();

  await page.evaluate(() => { window.__old = true; });
  await bar.locator('[data-nv=reload]').click();
  await page.waitForFunction(() => !window.__old && !!window.Shell);
  expect(errors).toEqual([]);
});

test('the build puts the same version in the page and in version.json, and only the game changes it', () => {
  const build = () => {
    execFileSync(process.execPath, ['prototypes/bench-v2/tools/build-hosting.cjs'], { cwd: process.cwd() });
    const dist = 'prototypes/bench-v2/dist/prototypes/bench-v2/';
    return [/<meta name="build" content="([0-9a-f]{12})">/.exec(readFileSync(dist + 'index.html', 'utf8'))[1], JSON.parse(readFileSync(dist + 'version.json', 'utf8')).v];
  };
  const first = build();
  expect(first[0]).toBe(first[1]);
  expect(build()).toEqual(first);
});
