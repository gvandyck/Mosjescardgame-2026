// Bench v2: a slab tilts toward the mouse again and its soft light follows it (Gandalf, 25 Dec: "Hover to Tilt a card has broken").
// Desktop only (fine pointer + hover). Reduced motion: only a small tilt.
// Run: BENCH_PORT=5731 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slab-hover-glow
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    const ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 3);
    S.reset();
    window.localStorage.removeItem('mosjes.benchv2.numbered');
    S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      p.slabs = ids.map((cardId, i) => ({ id: 'sl' + i, cardId, grade: 10, finish: 'holo', cert: 100 + i, at: i + 1 }));
      p.showcase = p.slabs.map((s) => s.id);
    });
  });
  await page.goto(URL + '#profile');
  await page.locator('#screen .pf-show .slab-hl').first().waitFor();
}

// The light and the tilt of the first showcase slab, read from the page.
const read = (page) => page.evaluate(() => {
  const host = document.querySelector('#screen .pf-show .slab-hl');
  const three = host.querySelector('.holo-3d');
  const light = host.querySelector('.hl-case');
  const cs = getComputedStyle(light);
  return {
    mx: cs.getPropertyValue('--mx').trim(),
    my: cs.getPropertyValue('--my').trim(),
    o: parseFloat(cs.opacity),
    transform: getComputedStyle(three).transform,
    inlineTransform: three.style.transform
  };
});

async function hoverAt(page, fx, fy) {
  const box = await page.locator('#screen .pf-show .slab-hl').first().boundingBox();
  await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy, { steps: 6 });
  await page.waitForTimeout(900);   // the springs settle (about a second at most)
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test('hovering a slab tilts it and moves its light', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await seed(page);
    const rest = await read(page);
    expect(rest.transform).toBe('none');

    await hoverAt(page, 0.25, 0.3);
    const a = await read(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/hover-a-25-30.png' });
    await hoverAt(page, 0.75, 0.7);
    const b = await read(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/hover-b-75-70.png' });
    expect(a.o).toBeGreaterThan(0.5);                          // the light is on
    expect(a.mx).not.toBe(rest.mx);                            // it moved (the CSS variables changed)
    expect(a.inlineTransform).toMatch(/rotateY\(\d/);           // the left side lifts toward you

    expect(b.mx).not.toBe(a.mx);                               // the light follows the mouse
    expect(b.my).not.toBe(a.my);
    expect(b.inlineTransform).toMatch(/rotateY\(-\d/);          // and now the right side

    await page.mouse.move(2, 2, { steps: 4 });                 // leave: the light fades out
    await page.waitForTimeout(900);
    const off = await read(page);
    expect(off.o).toBeLessThan(0.05);
    await expect.poll(() => read(page).then((s) => s.inlineTransform)).toBe('perspective(900px) rotateY(0deg) rotateX(0deg)');   // flat again
    expect(errors).toEqual([]);
  });

  test('Home, the slab pop-up from Edit deck and its Zoom: the slab tilts (the three screens Gandalf showed)', async ({ page }) => {
    await seed(page);
    const tilts = async (sel, shot) => {
      const box = await page.locator(sel).first().boundingBox();
      for (const [fx, side] of [[0.2, /rotateY\(\d/], [0.8, /rotateY\(-\d/]]) {
        await page.mouse.move(box.x + box.width * fx, box.y + box.height * 0.3, { steps: 6 });
        await expect.poll(() => page.locator(sel + ' .holo-3d').first().evaluate((e) => e.style.transform)).toMatch(side);
      }
      await page.waitForTimeout(500);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/tilt-' + shot + '.png' });
    };
    await page.goto(URL + '#dashboard');
    await tilts('#screen .hm-show .slab-hl', 'home');
    await page.goto(URL + '#deck');
    await page.locator('#screen [data-cell-slab]').first().click();
    await tilts('.detail-stage .slab-hl', 'popup');
    await page.locator('[data-look="zoom"]').click();
    await tilts('.czoom .slab-hl', 'zoom');
  });

  test('reduced motion: the slab tilts only a little', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seed(page);
    await hoverAt(page, 0.2, 0.8);
    const deg = Math.abs(parseFloat((await read(page)).inlineTransform.match(/rotateY\(([-\d.]+)deg/)[1]));
    expect(deg).toBeGreaterThan(0.5);
    expect(deg).toBeLessThanOrEqual(3);
  });
});
