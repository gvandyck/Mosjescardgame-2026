// Bench v2 Home on tall (portrait) desktop windows. Gandalf, 19 Dec 2026: "make the container fit the slab and not
// stretch like this; vertical screens on PC now look bit weird". A friend's portrait monitor (1440x2560 at 125% = 1152x2048)
// stretched the showcase and the Battle panel to ~1,600 px, one small slab floating in the middle.
// Run: BENCH_PORT=5531 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs home-tall-screen
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

async function home(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 's1', cardId: 'gym', grade: 9, at: 1 }]; });
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  await page.evaluate(() => document.fonts.ready);
  return errors;
}
const box = async (page, sel) => { const l = page.locator('#screen ' + sel).first(); return (await l.count()) ? l.boundingBox() : null; };   // the phone has no showcase
/* The sizes that make the Lobby's look: logged so before/after can be compared on the usual screens. */
async function layout(page) {
  const out = {};
  for (const [k, sel] of [['hero', '.hero-battle'], ['title', '.hero-big'], ['btns', '.hero-btns'], ['worth', '.dworth'], ['glory', '.dglory'], ['slab', '.dglory-slab'], ['wheel', '[data-wheel-box]']]) {
    const b = await box(page, sel); out[k] = b && [b.x, b.y, b.width, b.height].map(Math.round);
  }
  out.page = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  return out;
}

for (const [w, h] of [[1152, 2048], [1200, 1920], [1100, 1600]]) {
  test(`Portrait desktop ${w}x${h}: the showcase hugs its slab, the Battle buttons stay near the title`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const errors = await home(page);
    const L = await layout(page);
    console.log(w + 'x' + h, JSON.stringify(L));
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/home-tall-${w}x${h}.png` });
    // The showcase panel: the slab plus its header and padding, not the whole row.
    expect(L.glory[3]).toBeLessThan(L.slab[3] + 140);
    // The Battle panel keeps a sensible height: the buttons close under the title, the panel not a tall column.
    expect(L.btns[1] - (L.title[1] + L.title[3])).toBeLessThan(420);
    expect(L.hero[3]).toBeLessThanOrEqual(760);
    // The Daily spin right under the showcase, the account worth right under the Battle panel.
    expect(L.wheel[1] - (L.glory[1] + L.glory[3])).toBeLessThan(40);
    expect(L.worth[1] - (L.hero[1] + L.hero[3])).toBeLessThan(40);
    expect(errors).toEqual([]);
  });
}

// The usual landscape screens and the phone: only logged + shot, to compare before/after the fix.
for (const [w, h] of [[1920, 1080], [1366, 768], [2560, 1440], [1080, 1920], [900, 1600], [412, 820]]) {
  test(`Layout log ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const errors = await home(page);
    console.log(w + 'x' + h, JSON.stringify(await layout(page)));
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/home-${w}x${h}.png` });
    expect(errors).toEqual([]);
  });
}
