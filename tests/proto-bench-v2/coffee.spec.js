// Bench v2 "Buy me a spliff" (Gandalf, 22 Dec 2026; was "Buy me a coffee" with a costs bar). Only the leaf (no words), in
// the top bar and on your Profile; nothing on Home. PayPal.me with €4,20 filled in. Hidden while the PayPal.me name
// in js/app/coffee.js is empty. Nothing in the top bar overlaps or wraps, at 1920x1080 and on a 390 px phone.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs coffee
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const LINK = 'https://paypal.me/test-spliff/4.20EUR';
const SHOTS = process.env.COFFEE_SHOTS;

async function seeded(page, name) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((n) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer');
    window.MosjesCoffee.PAYPAL = n;
    window.Shell.showNow('dashboard');
  }, name);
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
  await expect(b).toHaveAttribute('aria-label', 'Buy me a spliff');
  await expect(b).toHaveText('🌿');
  await expect(b).toHaveClass(/btn small/);
}

test.describe('desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

  test('The leaf is in the top bar and on the Profile, not on Home, no words, no bar', async ({ page }) => {
    const errors = await seeded(page, 'test-spliff');
    const top = page.locator('.dash-top a[data-coffee=top]');
    await expect(top).toBeVisible();
    await checkButton(top);
    await expect(page.locator('.coffee-fund')).toHaveCount(0);
    await expect(page.locator('#screen [data-coffee-box=home]')).toHaveCount(0);
    await expect(buttons(page)).toHaveCount(1);
    expect(await topBarClash(page)).toEqual([]);
    const tw = await top.evaluate((e) => e.getBoundingClientRect().width);
    expect(tw).toBeLessThanOrEqual(48);   // just the leaf
    const h = await top.evaluate((e) => e.getBoundingClientRect().height);
    expect(h).toBeLessThanOrEqual(48);   // one small button (--btn-h-s), one line
    if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: SHOTS + '/spliff-1920-home.png' }); }

    await show(page, 'profile');
    await expect(page.locator('.dash-top a[data-coffee=top]')).toBeVisible();
    const prof = page.locator('#screen a[data-coffee=profile]');
    await prof.scrollIntoViewIfNeeded();
    await expect(prof).toBeVisible();
    await checkButton(prof);
    // Other screens: only the one in the top bar
    for (const r of ['collection', 'store', 'market']) {
      await show(page, r);
      await expect(buttons(page), r).toHaveCount(1);
      expect(await topBarClash(page), r).toEqual([]);
    }
    if (SHOTS) { await show(page, 'dashboard'); await page.screenshot({ path: SHOTS + '/spliff-1920.png' }); }
    expect(errors).toEqual([]);
  });

  test('With no link the button is shown nowhere', async ({ page }) => {
    const errors = await seeded(page, '');
    await expect(page.locator('[data-coffee]')).toHaveCount(0);
    await page.evaluate(() => { window.MosjesCoffee.PAYPAL = 'bad name/x'; window.Shell.showNow('dashboard'); });
    await expect(page.locator('[data-coffee]')).toHaveCount(0);   // only a plain PayPal.me name makes a link
    await show(page, 'profile');
    await expect(page.locator('[data-coffee]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('The link that ships is Gandalf\'s PayPal.me with €4,20, or nothing', async ({ page }) => {
    await page.goto(URL);
    const [u, own] = await page.evaluate(() => [window.MosjesCoffee.link(), window.MosjesCoffee.URL]);
    expect(own).toBe('');
    expect(u === '' || /^https:\/\/paypal\.me\/[A-Za-z0-9_-]+\/4\.20EUR$/.test(u)).toBe(true);
  });
});

test('Phone 390 px: just the cup in the top bar and on the Profile, nothing on Home', async ({ page }) => {
  const errors = await seeded(page, 'test-spliff');
  const top = page.locator('.dash-top a[data-coffee=top]');
  await expect(top).toBeVisible();
  await checkButton(top);
  expect(await topBarClash(page)).toEqual([]);
  const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(w).toBeLessThanOrEqual(0);
  await expect(page.locator('#screen [data-coffee-box=home]')).toHaveCount(0);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/spliff-390-home.png' });
  await show(page, 'profile');
  const prof = page.locator('#screen a[data-coffee=profile]');
  await prof.scrollIntoViewIfNeeded();
  await expect(prof).toBeVisible();
  await checkButton(prof);
  expect(errors).toEqual([]);
});
