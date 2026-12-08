// Bench v2: the pack rip sound (js/app/tear-sound.js) in the real page: it follows a finger, is silent on a hold,
// plays for the Rip it open button, and stays off with Sound Off. Levels are read from the sound's own analyser.
// Run: BENCH_PORT=5524 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs tear-sound
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true });

async function player(page, sound) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((v) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 2 }; p.collection = {}; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    window.MosjesSfx.setting(v);
  }, sound);
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  await page.locator('#screen .open-hd').tap();   // any earlier tap, as in real play: the browser may now start audio
  return errors;
}
const tear = (page) => page.evaluate(() => window.MosjesTear.debug());

/* A real finger along the tear line, `ms` long; returns the loudest level heard on the way. */
async function finger(page, from, to, ms) {
  const r = await page.locator('#screen .rip-pack').boundingBox(), y = r.y + r.height * 0.1;
  const cdp = await page.context().newCDPSession(page);
  const send = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await send('touchStart', r.x + r.width * from);
  const start = Date.now();
  let loudest = 0, k = 0;
  while (k < 1) {
    await page.waitForTimeout(16);
    k = Math.min(1, (Date.now() - start) / ms);
    await send('touchMove', r.x + r.width * (from + (to - from) * k));
    loudest = Math.max(loudest, (await tear(page)).level);
  }
  return { loudest, lift: () => send('touchEnd') };
}

test('the tear follows the finger: faster is louder, holding still and letting go are silent', async ({ page }) => {
  const errors = await player(page, 'on');
  const slow = await finger(page, 0.02, 0.15, 900);
  expect(slow.loudest).toBeGreaterThan(0.001);
  await page.waitForTimeout(400);                       // finger still down, not moving
  const before = await tear(page);
  await page.waitForTimeout(300);
  const held = await tear(page);
  expect(held.grains).toBe(before.grains);
  expect(held.level).toBeLessThan(0.0004);
  await slow.lift();                                    // under 0.55: springs back, silent
  await page.waitForTimeout(300);
  expect((await tear(page)).held).toBe(false);
  expect((await tear(page)).level).toBeLessThan(0.0004);
  const fast = await finger(page, 0.02, 0.5, 150);
  expect(fast.loudest).toBeGreaterThan(slow.loudest * 1.5);
  await fast.lift();
  await expect.poll(async () => (await tear(page)).state, { timeout: 4000 }).toBe('suspended');   // audio sleeps when idle
  expect(errors).toEqual([]);
});

test('Rip it open plays the tear too and the pack still opens', async ({ page }) => {
  const errors = await player(page, 'on');
  await page.locator('#screen [data-do=rip]').tap();
  let loudest = 0;
  for (let i = 0; i < 25; i++) { await page.waitForTimeout(30); loudest = Math.max(loudest, (await tear(page)).level); }
  expect(loudest).toBeGreaterThan(0.006);
  expect(loudest).toBeLessThan(0.08);   // kept quiet
  await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('reveal');
  expect((await tear(page)).held).toBe(false);
  expect(errors).toEqual([]);
});

test('Sound Off on the Profile page: ripping makes no sound at all', async ({ page }) => {
  const errors = await player(page, 'off');
  await (await finger(page, 0.02, 0.9, 400)).lift();
  await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('reveal');
  expect(await tear(page)).toMatchObject({ state: 'none', grains: 0 });
  expect(errors).toEqual([]);
});
