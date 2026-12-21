// Bench v2 "Buy me a coffee" (Gandalf, 21 Dec 2026: "everywhere but consistent and it must be like one small button").
// One small button in the top bar, at the bottom of Home and on your Profile; same text and link; hidden while the link
// in js/app/coffee.js is empty. Nothing in the top bar overlaps or wraps, at 1920x1080 and on a 390 px phone.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs coffee
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const LINK = 'https://paypal.me/test-coffee';
const SHOTS = process.env.COFFEE_SHOTS;

async function seeded(page, link, fund) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(([u, f]) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
    window.MosjesCoffee.URL = u;
    window.MosjesCoffeeFund.set(f || null);
    window.Shell.showNow('dashboard');
  }, [link, fund]);
  return errors;
}
const show = (page, route) => page.evaluate((r) => window.Shell.showNow(r), route);
const buttons = (page) => page.locator('a[data-coffee]:visible');
/* Two boxes in the top bar overlap. */
const topBarClash = (page) => page.evaluate(() => {
  const bar = [...document.querySelectorAll('.dash-top')].find((b) => b.offsetParent);
  const kids = [...bar.children].filter((k) => k.offsetParent && getComputedStyle(k).position !== 'fixed').map((k) => [k.className, k.getBoundingClientRect()]);
  const out = [];
  for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
    const a = kids[i][1], b = kids[j][1];
    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(kids[i][0] + ' x ' + kids[j][0]);
  }
  return out;
});
async function checkButton(b) {
  await expect(b).toHaveAttribute('href', LINK);
  await expect(b).toHaveAttribute('target', '_blank');
  await expect(b).toHaveAttribute('rel', 'noopener');
  await expect(b).toHaveAttribute('aria-label', 'Buy me a coffee');
  await expect(b).toHaveClass(/btn small/);
}

test.describe('desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

  test('The coffee button is in the top bar, at the bottom of Home and on the Profile, the same everywhere', async ({ page }) => {
    const errors = await seeded(page, LINK, { cost: 24, raised: 9 });
    const top = page.locator('.dash-top a[data-coffee=top]');
    await expect(top).toBeVisible();
    await checkButton(top);
    await expect(top).toHaveText('☕Buy me a coffee');
    const home = page.locator('#screen a[data-coffee=home]');
    await home.scrollIntoViewIfNeeded();
    await expect(home).toBeVisible();
    await checkButton(home);
    await expect(home).toHaveText('☕Buy me a coffee');
    expect(await topBarClash(page)).toEqual([]);
    const h = await top.evaluate((e) => e.getBoundingClientRect().height);
    expect(h).toBeLessThanOrEqual(48);   // one small button (--btn-h-s), one line
    if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: SHOTS + '/coffee-1920-home.png' }); }

    await show(page, 'profile');
    await expect(page.locator('.dash-top a[data-coffee=top]')).toBeVisible();
    const prof = page.locator('#screen a[data-coffee=profile]');
    await prof.scrollIntoViewIfNeeded();
    await expect(prof).toBeVisible();
    await checkButton(prof);
    await expect(prof).toHaveText('☕Buy me a coffee');
    // Other screens: only the one in the top bar
    for (const r of ['collection', 'store', 'market']) {
      await show(page, r);
      await expect(buttons(page), r).toHaveCount(1);
      expect(await topBarClash(page), r).toEqual([]);
    }
    if (SHOTS) { await show(page, 'dashboard'); await page.screenshot({ path: SHOTS + '/coffee-1920.png' }); }
    expect(errors).toEqual([]);
  });

  test('The running-costs bar: red under half, orange from half, green when covered; none without a cost', async ({ page }) => {
    const errors = await seeded(page, LINK);
    await expect(page.locator('.coffee-fund')).toHaveCount(0);   // no numbers yet: the button alone
    for (const [raised, level, text] of [[6, 'low', '€6 of €24 this year'], [12, 'mid', '€12 of €24 this year'], [30, 'ok', '€30 of €24 this year · covered, thank you!']]) {
      await page.evaluate((x) => window.MosjesCoffeeFund.set({ cost: 24, raised: x }), raised);   // the numbers come in after the page is drawn
      await expect(page.locator('.dash-top [data-coffee=top] .coffee-fund')).toHaveAttribute('data-fund', level);
      await expect(page.locator('#screen [data-coffee-box=home] .coffee-fund')).toHaveAttribute('data-fund', level);
      await expect(page.locator('#screen [data-coffee-box=home] .coffee-fund-t')).toHaveText(text);
      await expect(page.locator('.dash-top [data-coffee=top]')).toHaveAttribute('title', 'Running costs: ' + text);
    }
    const w = await page.locator('#screen [data-coffee-box=home] .coffee-fill').evaluate((e) => e.style.width);
    expect(w).toBe('100%');   // more than the cost: a full bar, not past its end
    await show(page, 'profile');
    await expect(page.locator('#screen [data-coffee-box=profile] .coffee-fund')).toHaveAttribute('data-fund', 'ok');
    expect(await page.evaluate(() => window.MosjesCoffeeFund.view({ cost: 0, raised: 5 }))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('With no link the button is shown nowhere', async ({ page }) => {
    const errors = await seeded(page, '');
    await expect(page.locator('[data-coffee]')).toHaveCount(0);
    await page.evaluate(() => window.MosjesCoffeeFund.set({ cost: 24, raised: 5 }));
    await expect(page.locator('[data-coffee], .coffee-fund')).toHaveCount(0);
    await show(page, 'profile');
    await expect(page.locator('[data-coffee]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('The link that ships is Gandalf\'s own payment page (ING request or PayPal.me), or empty', async ({ page }) => {
    await page.goto(URL);
    const u = await page.evaluate(() => window.MosjesCoffee.URL);
    expect(u === '' || /^https:\/\/(www\.ing\.nl\/payreq\/|(www\.)?paypal\.me\/)/.test(u)).toBe(true);
  });
});

test('Phone 390 px: just the cup in the top bar, the full button at the bottom of Home and Profile', async ({ page }) => {
  const errors = await seeded(page, LINK, { cost: 24, raised: 9 });
  const top = page.locator('.dash-top a[data-coffee=top]');
  await expect(top).toBeVisible();
  await checkButton(top);
  await expect(top.locator('.coffee-word')).toBeHidden();
  expect(await topBarClash(page)).toEqual([]);
  const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(w).toBeLessThanOrEqual(0);
  const home = page.locator('#screen a[data-coffee=home]');
  await home.scrollIntoViewIfNeeded();
  await expect(home).toBeVisible();
  await expect(home.locator('.coffee-word')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/coffee-390-home.png' });
  await show(page, 'profile');
  const prof = page.locator('#screen a[data-coffee=profile]');
  await prof.scrollIntoViewIfNeeded();
  await expect(prof).toBeVisible();
  await checkButton(prof);
  expect(errors).toEqual([]);
});
