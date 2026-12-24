// Home "Your showcase" while the slab is tilted: no dark, hard-edged fill behind the card (Gandalf, 24 Dec 2026).
// Cause: the slab's drop shadow was a CSS filter (drop-shadow) on the tilting card. Chrome clips a filtered, 3D-tilted
// layer to its own box, so the shadow was cut off in a hard edge below and to the right of the card.
// The check samples the pixels in the tile beside the tilted card and compares them to the plain glow on the left.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]];

for (const [name, vp] of SIZES) {
  test(`${name}: the tilted showcase has no dark fill behind the card`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto(URL);
    await page.evaluate(() => {
      window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
      window.MosjesSave.changeMe((p) => { p.slabs = [{ id: 's2', cardId: 'kannetje-melk', grade: 10, at: 2 }]; });
    });
    await page.goto(URL + '#dashboard'); await page.reload();
    await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
    await page.evaluate(() => document.fonts.ready);
    const show = page.locator('#screen .hm-show');
    const slab = page.locator('#screen .hm-show .holo-3d').first();
    await show.scrollIntoViewIfNeeded();
    const sl = await slab.boundingBox();
    await page.mouse.move(sl.x + sl.width / 2, sl.y + sl.height / 2);
    await page.mouse.move(sl.x + sl.width - 6, sl.y + 6, { steps: 12 });   // tilt toward the top-right corner
    await expect.poll(() => slab.evaluate((e) => e.style.transform)).toContain('rotate');
    await page.waitForTimeout(1500);

    const tile = await show.boundingBox();
    const card = await slab.boundingBox();
    // Sample regions in page pixels: under the card, right of the card, and a plain-glow reference on the left.
    const regions = {
      under: { x0: card.x + 20, x1: card.x + card.width - 20, y0: card.y + card.height + 6, y1: card.y + card.height + 36 },
      right: { x0: card.x + card.width + 6, x1: card.x + card.width + 30, y0: card.y + 30, y1: card.y + card.height - 30 },
    };
    const ref = { x0: tile.x + 8, x1: tile.x + 20, y0: regions.under.y0, y1: regions.under.y1 };
    const png = await page.screenshot({ clip: { x: tile.x, y: tile.y, width: tile.width, height: tile.height } });
    if (SHOTS) await page.screenshot({ path: SHOTS + `/showcase-tilt-${name}.png`, clip: { x: tile.x - 30, y: tile.y - 30, width: tile.width + 60, height: tile.height + 60 } });
    const mean = (r) => page.evaluate(async ({ data, r, t }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
      const k = c.width / t.width;   // screenshot pixels per css pixel
      let sum = 0, n = 0;
      for (let y = Math.round((r.y0 - t.y) * k); y < Math.round((r.y1 - t.y) * k); y++)
        for (let x = Math.round((r.x0 - t.x) * k); x < Math.round((r.x1 - t.x) * k); x++) {
          const i = (y * c.width + x) * 4; sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++;
        }
      return sum / n;
    }, { data: png.toString('base64'), r, t: tile });
    const refL = await mean(ref);
    const underL = await mean(regions.under), rightL = await mean(regions.right);
    console.log(name, 'ref', refL.toFixed(1), 'under', underL.toFixed(1), 'right', rightL.toFixed(1));
    // A dark box behind the card is 10+ darker than the plain glow beside it; a soft shadow is not.
    expect(underL - refL, 'under the tilted card').toBeGreaterThan(-8);
    expect(rightL - refL, 'right of the tilted card').toBeGreaterThan(-8);
  });
}
