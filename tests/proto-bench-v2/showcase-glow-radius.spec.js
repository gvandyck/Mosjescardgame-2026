// Home "Your showcase": no big glow around the card (Gandalf, 24 Dec 2026, screenshot 21.png: a Piecie Substance slab with
// a large soft dark halo and a faint red/blue wash). The only glow allowed is the small black back-glow
// (0 0 22px rgba(0,0,0,.5)) that the battle caption uses.
// The check measures the pixels: it screenshots the tile once with the card and once with the card hidden. The difference
// is only what the card itself paints outside its edge (its shadow). It finds how far from the card edge that paint reaches.
// A 22px blur reaches about 22px; the old 0 28px 40px shadow reached about 60px. It also asserts the coloured blurred
// glow layers behind the slab are gone.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]];
const MAX_RADIUS = 24;   // css px: the small back-glow (22px blur) plus a pixel of rounding

for (const [name, vp] of SIZES) {
  test(`${name}: the showcase card has only a small back-glow, no big halo`, async ({ page }) => {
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
    await page.mouse.move(0, 0);
    await page.waitForTimeout(600);

    // The coloured glow layers behind the slab: they must not be blurred any more.
    const blurred = await slab.evaluate((el) => {
      const host = el.closest('.hm-slab') || el.parentElement;
      return ['::before', '::after'].map((p) => getComputedStyle(host, p).filter);
    });
    expect.soft(blurred, 'red/blue blurred glow layers behind the slab').toEqual(['none', 'none']);

    const tile = await show.boundingBox();
    const card = await slab.boundingBox();
    const shot = async (hide) => {
      await slab.evaluate((el, h) => { el.style.visibility = h ? 'hidden' : ''; }, hide);
      await page.waitForTimeout(150);
      return page.screenshot({ clip: { x: tile.x, y: tile.y, width: tile.width, height: tile.height } });
    };
    const withCard = await shot(false);
    const noCard = await shot(true);
    await slab.evaluate((el) => { el.style.visibility = ''; });
    if (SHOTS) await page.screenshot({ path: SHOTS + `/showcase-glow-${name}.png`, clip: { x: tile.x - 30, y: tile.y - 30, width: tile.width + 60, height: tile.height + 60 } });

    // For each pixel: its distance (css px) outside the card, and how much the card changed its luminance there.
    const rings = await page.evaluate(async ({ a, b, t, c }) => {
      const load = async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        const g = cv.getContext('2d'); g.drawImage(img, 0, 0); return { w: cv.width, d: g.getImageData(0, 0, cv.width, cv.height).data }; };
      const A = await load(a), B = await load(b);
      const k = A.w / t.width;
      const sums = new Array(80).fill(0), ns = new Array(80).fill(0);
      for (let y = 0; y < A.d.length / 4 / A.w; y++) for (let x = 0; x < A.w; x++) {
        const px = (x + 0.5) / k + t.x, py = (y + 0.5) / k + t.y;
        const dx = Math.max(c.x - px, 0, px - (c.x + c.width)), dy = Math.max(c.y - py, 0, py - (c.y + c.height));
        const dist = Math.hypot(dx, dy); if (dist <= 0 || dist >= 80) continue;
        const i = (y * A.w + x) * 4;
        const lum = (d) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        sums[Math.floor(dist)] += Math.abs(lum(A.d) - lum(B.d)); ns[Math.floor(dist)]++;
      }
      return sums.map((s, i) => (ns[i] ? s / ns[i] : 0));
    }, { a: withCard.toString('base64'), b: noCard.toString('base64'), t: tile, c: card });

    // Radius of the card's own paint: the furthest ring where the card still changes the pixels by more than 1.5 luminance steps.
    let radius = 0;
    rings.forEach((v, d) => { if (v > 1.5) radius = d; });
    console.log(name, 'card paint radius (css px):', radius, 'rings 0..60:', rings.slice(0, 61).map((v) => v.toFixed(1)).join(' '));
    expect(radius, 'how far the card paints outside its edge (css px)').toBeLessThanOrEqual(MAX_RADIUS);
  });
}
