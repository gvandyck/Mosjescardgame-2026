// Bench v2 (Gandalf, 7 Dec 2026): "i want all holos to continously animate very gently, all holos/foils. in collection and vault."
// Run: BENCH_PORT=5683 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs foil-shimmer
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const FOIL = '.mc:is(.fin-holo, .fin-confetti, .fin-wavey)';
const VIEWS = {
  desktop: { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
};

/* Forty cards in turn Confetti, Holo, Wavey, Confetti and plain, a few slabs and a foil at the grader. */
async function setup(page, route, anim = 'normal', wait = true) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, scores = { centering: 8, corners: 9, surface: 10, print: 10, v: 3 };
    S.reset(); S.create('Tester');
    S.changeMe((p) => {
      const fins = ['confetti', 'holo', 'wavey', 'confetti', 'normal'], ids = window.MOSJES_DECK.cards.slice(0, 40).map((c) => c.id);
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 100, collection: {}, copies: {} });
      ids.forEach((id, i) => { p.copies[id] = [{ finish: fins[i % fins.length], scores }]; p.collection[id] = 1; });
      p.slabs = ['confetti', 'holo', 'wavey', 'normal'].map((finish, i) => ({ id: 's' + i, cardId: ids[i + 5], grade: 10 - i, finish, at: i ? i + 1 : 9, scores, cert: i + 1 }));
      p.slabVault = { featured: 's0', grading:[{ id: 'g1', slab: { cardId: ids[11], finish: 'holo', grade: 9, scores }, sent: Date.now(), back: Date.now() + 36e5 }] };
      window.MosjesCopies.sync(p);
    });
  });
  await page.goto(URL + '#' + route);
  await page.reload();
  await page.evaluate((a) => window.__bench.anim(a), anim);
  if (wait) await expect(page.locator('#screen ' + FOIL + '.shim').first()).toBeAttached();
  return errors;
}
/* Per foil in `where`: on screen, the animation of its light layer, and where in the loop it starts. */
const lights = (page, where) => page.evaluate(([w, foil]) => Array.from(document.querySelectorAll(w + ' ' + foil), (mc) => {
  const r = mc.getBoundingClientRect(), a = getComputedStyle(mc.querySelector('.art'), '::after');
  const on = r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth && r.width > 0;
  return { on, shim: mc.classList.contains('shim'), name: a.content === 'none' || a.display === 'none' ? 'none' : a.animationName, delay: a.animationDelay };
}), [where, FOIL]);
const plain = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#screen .mc:not(.fin-holo):not(.fin-confetti):not(.fin-wavey)'))
  .filter((mc) => mc.classList.contains('shim') || getComputedStyle(mc.querySelector('.art'), '::after').content !== 'none').length);

for (const [name, view] of Object.entries(VIEWS)) {
  test.describe(name, () => {
    test.use(view);
    for (const [route, places] of [['collection', ['.coll-grid', '.coll .vault']], ['slabs', ['.sh-slab', '.slab-grid', '.gr-card']]]) {
      test(route + ': foils on screen drift; off screen and plain cards are still', async ({ page }) => {
        const errors = await setup(page, route);
        await page.waitForTimeout(500);
        for (const where of places) {
          const list = await lights(page, where);
          expect(list.length, where).toBeGreaterThan(0);
          for (const l of list) if (l.on) expect([l.shim, l.name], where).toEqual([true, 'foil-drift']);
          else expect([l.shim, l.name], where).toEqual([false, 'none']);
        }
        expect(await plain(page)).toBe(0);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/shim-' + route + '-' + name + '.png' });
        const many = route === 'collection' ? '.coll-grid' : '.slab-grid';
        const delays = (await lights(page, many)).filter((l) => l.on).map((l) => l.delay);
        expect(new Set(delays).size).toBe(delays.length);   // never in step
        // Scrolling wakes the others and rests the ones that left.
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(500);
        for (const l of await lights(page, many)) expect(l.shim).toBe(l.on);
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(sw).toBeLessThanOrEqual(cw);
        expect(errors).toEqual([]);
      });
    }
  });
}

// Gandalf, 7 Dec: "homepage needs the animation too". Desktop: the showcase slab. Phone: the latest slab under the spin.
for (const [name, view, where] of [['desktop', VIEWS.desktop, '.dglory-slab'], ['phone', VIEWS.phone, '.dslab']]) {
  test.describe(name, () => {
    test.use(view);
    test('Home: a foil slab drifts', async ({ page }) => {
      const errors = await setup(page, 'dashboard', 'normal', false);
      const mc = page.locator('#screen ' + where + ' ' + FOIL);
      await expect(mc).toHaveCount(1);
      await mc.scrollIntoViewIfNeeded();
      await expect(mc).toHaveClass(/\bshim\b/);
      expect((await lights(page, where))[0].name).toBe('foil-drift');
      expect(await plain(page)).toBe(0);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/shim-home-' + name + '.png' });
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw);
      expect(errors).toEqual([]);
    });
  });
}

for (const [name, anim, reducedMotion] of [['Animations Off', 'off', 'no-preference'], ['Reduced motion', 'normal', 'reduce']]) {
  test(name + ': foils stand still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const errors = await setup(page, 'collection', anim);
    await page.waitForTimeout(300);
    for (const l of await lights(page, '.coll-grid')) expect(l.name).toBe('none');
    expect(errors).toEqual([]);
  });
}
