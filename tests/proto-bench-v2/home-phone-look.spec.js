// Phone Home look: the same cards as desktop (26 Dec). Screenshot only when SHOT_DIR is set.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
test('phone Home shows the five cards of the desktop Home', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  for (const sel of ['.hm-hero', '.hm-show', '.hm-chal', '.hm-spin', '.hm-worth']) await expect(page.locator('#screen .home-grid ' + sel)).toBeVisible();
  const small = await page.evaluate(() => [...document.querySelectorAll('#screen .btn, #screen .dnav-i, #screen a, #screen button')]
    .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44)
    .map((b) => b.className + ' | ' + b.textContent.trim().slice(0, 30) + ' | ' + b.getBoundingClientRect().height));
  console.log('SMALL', JSON.stringify(small));
  if (SHOTS) await page.screenshot({ path: SHOTS + '/home-phone-412-full.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('phone Home showcase shows the featured slab', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 }]; }));
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect(page.locator('#screen .hm-show [data-peek]')).toBeVisible();
  const box = await page.locator('#screen .hm-show').boundingBox();
  console.log('SHOW', JSON.stringify(box));
  if (SHOTS) await page.locator('#screen .hm-show').screenshot({ path: SHOTS + '/home-phone-showcase.png' });
});

test('a finger does not tilt the showcase slab (phone swipes the page)', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 }]; }));
  await page.evaluate(() => localStorage.setItem('mosjes.bench.obbyMet.' + MosjesSave.current().id, '1'));   // Daggoe's first "Hey, pssst..." would lie over the slab
  await page.goto(URL + '#dashboard'); await page.reload();
  const slab = page.locator('#screen .hm-show .holo-3d').first();
  await expect(slab).toBeVisible();
  const tilt = () => slab.evaluate((e) => e.style.transform);
  await page.locator('#screen .hm-show .hm-slab').scrollIntoViewIfNeeded();
  const b = await page.locator('#screen .hm-show').boundingBox();
  const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  // A finger: pointerdown, then move across the card. No tilt.
  await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch', isPrimary: true }));
    el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x + 30, clientY: y - 40, pointerType: 'touch', isPrimary: true }));
  }, [at.x, at.y]);
  await page.waitForTimeout(300);
  expect(await tilt()).toBe('');
  // A mouse still tilts it.
  await page.mouse.move(at.x, at.y); await page.mouse.move(at.x + 40, at.y + 30);
  await expect.poll(tilt).toContain('rotate');
});

test('a swipe on the showcase slab scrolls the page (touch-action pan-y on the phone)', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 }]; }));
  await page.goto(URL + '#dashboard'); await page.reload();
  const touch = await page.locator('#screen .hm-show .slab-hl').first().evaluate((e) => getComputedStyle(e).touchAction);
  expect(touch).toBe('pan-y');
});
