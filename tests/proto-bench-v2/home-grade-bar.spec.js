// Home "Your showcase": the grading bar only shows when a card is ready to pick up (Gandalf, 24 Dec 2026). While cards are
// still at the grader there is no bar over the showcase slab.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['desktop', { width: 1920, height: 1080 }], ['small desktop', { width: 1100, height: 800 }], ['phone', { width: 412, height: 915 }]];
const HOUR = 3600000;

/* A showcase slab plus three cards at the grader; the first `ready` of them are already back. */
async function home(page, ready) {
  await page.goto(URL);
  await page.evaluate(([ready, HOUR]) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => {
      p.slabs = [{ id: 's2', cardId: 'gym', grade: 10, at: 2 }];
      p.slabVault = { featured: 's2', grading: [0, 1, 2].map((i) => ({ id: 'g' + i, slab: { id: 'g' + i + 's', cardId: 'gym', grade: 9, finish: 'normal' },
        sent: Date.now() - HOUR, back: Date.now() + (i < ready ? -1000 : 12 * HOUR) })) };
    });
  }, [ready, HOUR]);
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect(page.locator('#screen .hm-show [data-peek]')).toBeVisible();
}

for (const [name, vp] of SIZES) {
  test(`${name}: no grading bar on the showcase while cards are still at the grader`, async ({ page }) => {
    await page.setViewportSize(vp);
    await home(page, 0);
    await expect(page.locator('#screen .hm-show .hm-grade-bar')).toHaveCount(0);
  });

  test(`${name}: the bar shows once a card is ready to pick up`, async ({ page }) => {
    await page.setViewportSize(vp);
    await home(page, 1);
    await expect(page.locator('#screen .hm-show .hm-grade-text')).toHaveText('1 back from grading');
    await expect(page.locator('#screen .hm-show .hm-grade-btn')).toHaveText('See grade');
    if (SHOTS) await page.locator('#screen .hm-show').screenshot({ path: SHOTS + `/grade-ready-${name}.png` });
  });

  test(`${name}: the bar stands clear of the slab and the title`, async ({ page }) => {
    await page.setViewportSize(vp);
    await home(page, 1);
    const box = (sel) => page.locator('#screen .hm-show ' + sel).boundingBox();
    const title = await box('.hm-card-title'), slab = await box('.hm-slab'), bar = await box('.hm-grade-bar');
    expect(bar.y - (slab.y + slab.height), 'room between the slab and the bar').toBeGreaterThanOrEqual(12);
    expect(slab.y - (title.y + title.height), 'room between the title and the slab').toBeGreaterThanOrEqual(8);
  });
}
