// Bench v2 night break of 20 Dec 2026 (Gandalf: "set the game to 'take a break' until the firebase opens"): the Firestore
// reads ran out, so until 09:00 Dutch time (08:00 UTC) every visitor gets the break page and Firebase is never loaded.
// The time comes from the web server's Date header, faked here. ?pause turns it on away from the real sites.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs pause-break
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?pause';
const OPENS = Date.UTC(2026, 11, 20, 8, 0, 0);

/* The web server says it is `at()` o'clock; Firebase is counted and never answered. */
async function setup(page, at) {
  const firebase = [];
  await page.route(/index\.html\?clock=/, async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, headers: Object.assign({}, res.headers(), { date: new Date(at()).toUTCString() }) });
  });
  await page.route(/gstatic\.com\/firebasejs|googleapis\.com|js\/app\/cloud\/cloud\.js/, (r) => { firebase.push(r.request().url()); r.abort(); });
  return firebase;
}

test('before 09:00: only the break page with a countdown, no Firebase, no sign-in', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const firebase = await setup(page, () => OPENS - 2 * 3600 * 1000);
  await page.goto(URL);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'closed');
  await expect(page.getByRole('heading', { name: 'Take a break, people.' })).toBeVisible();
  await expect(page.getByText('We’re back at 09:00.')).toBeVisible();
  await expect(page.locator('.closed-count')).toHaveText(/^[12]:\d\d:\d\d$/);
  await expect(page.getByText('Owner sign-in')).toHaveCount(0);
  await expect(page.locator('#app-nav a')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/market'; });
  await page.waitForTimeout(1000);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'closed');
  expect(firebase).toEqual([]);
  expect(errors).toEqual([]);
});

test('the countdown ends: OPEN, and the page loads the game (Firebase) afresh', async ({ page }) => {
  let t = OPENS - 3000;
  const firebase = await setup(page, () => t);
  await page.goto(URL);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'closed');
  const open = page.getByRole('button', { name: 'OPEN' });
  await expect(open).toBeVisible({ timeout: 10000 });
  expect(firebase).toEqual([]);
  t = OPENS + 10000;
  await open.click();
  await expect.poll(() => firebase.length, { timeout: 10000 }).toBeGreaterThan(0);   // the normal start-up again
});

test('after 09:00: the game starts as normal, no break page', async ({ page }) => {
  const firebase = await setup(page, () => OPENS + 60000);
  await page.goto(URL);
  await expect.poll(() => firebase.length, { timeout: 10000 }).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { name: 'Take a break, people.' })).toHaveCount(0);
});

test('the break page shows every card one by one, #1 The Protector first, by itself and on a tap', async ({ page }) => {
  const firebase = await setup(page, () => OPENS - 3600 * 1000);
  await page.goto(URL);
  const on = page.locator('.bc-card.on');
  await expect(page.locator('.bc-card')).toHaveCount(await page.evaluate(() => MOSJES_DECK.cards.length));
  await expect(on.locator('article')).toHaveAttribute('aria-label', /^The Protector/);
  await expect(on.locator('article')).not.toHaveAttribute('aria-label', /^The Protector/, { timeout: 5000 });   // slid on by itself
  const now = await on.locator('article').getAttribute('aria-label');
  await page.locator('.bc').click();
  await expect(on.locator('article')).not.toHaveAttribute('aria-label', now);
  const box = await page.locator('.closed-count').boundingBox();
  expect(box.y + box.height).toBeLessThan(page.viewportSize().height);   // the countdown stays on screen
  expect(firebase).toEqual([]);
});
