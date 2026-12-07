// Bench v2: Confetti and Wavey must stay cheap to draw (Gandalf, 7 Dec 2026: on a Pixel, parts of Coert's Confetti slab
// went blank under a finger). The glitch itself only happens on the phone's graphics; this guards what caused the load:
// vector tiles and a live blur, redrawn in every frame of the moving light. Ready-made tiles: tools/make-foil-tiles.cjs.
// Run: BENCH_PORT=5582 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs foil-cost
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 448, height: 880 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });

for (const [finish, tile] of [['confetti', 'obby-confetti'], ['wavey', 'wavey']]) {
  test(finish + ' slab pop-up: picture tiles, one lit layer per light, nothing blurred live', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL);
    await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); });
    await page.goto(URL + '#profile');
    await page.evaluate((finish) => window.MosjesMarketLook.open({ id: 'x', cardId: 'fps-coert', grade: 10, finish, cert: 1 }, { title: 'Test' }), finish);
    const layers = await page.locator('.mk-look .mc .art > *').evaluateAll((els) => els.map((el) => {
      const s = getComputedStyle(el);
      return { cls: el.className, shown: s.display !== 'none', image: s.backgroundImage, filter: s.filter };
    }));
    const shown = layers.filter((l) => l.shown && /^pat-/.test(l.cls));
    expect(shown.map((l) => l.cls).sort()).toEqual(['pat-base', 'pat-lit', 'pat-lit b']);
    for (const l of shown) {
      expect(l.image, l.cls).toContain('/img/card/' + tile + (l.cls === 'pat-base' ? '.png' : '-lit.png'));
      expect(l.filter, l.cls).toBe('none');
    }
    expect(layers.filter((l) => l.shown && /blur/.test(l.filter))).toEqual([]);
    // the tiles are really there (a missing file would just show a card without a pattern)
    const sizes = await page.evaluate((tile) => Promise.all([tile + '.png', tile + '-lit.png'].map(async (f) => {
      const img = new Image(); img.src = 'img/card/' + f; await img.decode(); return img.naturalWidth;
    })), tile);
    sizes.forEach((w) => expect(w).toBeGreaterThan(500));
    expect(errors).toEqual([]);
  });
}
