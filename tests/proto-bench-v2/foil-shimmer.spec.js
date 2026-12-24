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
for (const [name, view, where] of [['desktop', VIEWS.desktop, '.hm-slab'], ['phone', VIEWS.phone, '.dslab']]) {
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

// Gandalf, 7 Dec, on the card pop-up: "add the animatin on the cards here also". Switching copy follows that copy's finish.
for (const [name, view] of Object.entries(VIEWS)) {
  test.describe(name, () => {
    test.use(view);
    test('Card pop-up and slab Look closer: the foil drifts, a plain copy does not', async ({ page }) => {
      const errors = await setup(page, 'collection');
      const id = await page.evaluate(() => {
        const id = window.MOSJES_DECK.cards[1].id;   // a Holo copy, plus a plain one
        window.MosjesSave.changeMe((p) => { p.copies[id].push({ finish: 'normal', scores: p.copies[id][0].scores }); p.collection[id] = 2; window.MosjesCopies.ids(p); });
        return id;
      });
      await page.reload();
      await page.evaluate(() => window.__bench.anim('normal'));
      const big = () => page.evaluate(() => {
        const mc = document.querySelector('.coll-view-card .mc'), a = getComputedStyle(mc.querySelector('.art'), '::after');
        return [(mc.className.match(/fin-\w+/) || ['plain'])[0], a.content === 'none' ? 'still' : a.animationName];
      });
      await page.locator('#screen .coll-grid [data-card="' + id + '"]').click();
      await expect.poll(big).toEqual(['fin-holo', 'foil-drift']);
      if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: SHOTS + '/shim-popup-' + name + '.png' }); }
      await page.locator('.coll-view [data-foil="normal"]').click();   // 20 Dec: Which foil
      await expect.poll(big).toEqual(['plain', 'still']);
      await page.locator('.coll-view [data-foil="holo"]').click();
      await expect.poll(big).toEqual(['fin-holo', 'foil-drift']);
      await page.keyboard.press('Escape');
      await page.evaluate(() => window.MosjesSlabs.peek('s0'));
      expect((await lights(page, '.mk-look .detail-stage'))[0].name).toBe('foil-drift');
      await page.evaluate(() => window.__bench.anim('off'));
      expect((await lights(page, '.mk-look .detail-stage'))[0].name).toBe('none');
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

// Gandalf, 24 Dec: "i want the fuzzy/confetti foils to be animating in the case" (the Profile's display case).
const CASE = '#screen .vf';
async function openCase(page, anim) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, scores = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, cards = window.MOSJES_DECK.cards;
    const sub = cards.filter((c) => /substance/i.test(c.subtype || '')).map((c) => c.id), rest = cards.map((c) => c.id).filter((id) => !sub.includes(id));
    S.reset(); S.create('Tester');
    S.changeMe((p) => {
      const fins = ['confetti', 'wavey', 'confetti', 'dubbel', 'dubbel', 'dubbel', 'holo', 'normal', 'confetti'];
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, collection: {}, copies: {}, flex: { own: { 'vitrine-6': 1, 'vitrine-9': 1 } } });
      p.slabs = fins.map((finish, i) => ({ id: 's' + i, cardId: (finish === 'dubbel' ? sub : rest)[i], grade: 10, finish, at: i + 1, scores, cert: i + 1 }));
      p.slabVault = { featured: 's0', profile: p.slabs.map((s) => s.id), grading: [] };
    });
  });
  await page.goto(URL + '#profile');
  await page.reload();
  await page.evaluate((a) => window.__bench.anim(a), anim);
  await expect(page.locator(CASE + ' .vf-slab')).toHaveCount(9);
  return errors;
}
/* Where the moving layers of each foil in the case are now: the ghosts of a Fuzzy, the light of the others. */
const spots = (page) => page.evaluate((c) => Array.from(document.querySelectorAll(c + ' .mc'), (mc) => {
  const fin = (mc.className.match(/fin-\w+/) || ['plain'])[0], art = mc.querySelector('.art');
  const at = fin === 'fin-dubbel' ? Array.from(mc.querySelectorAll('.dz'), (d) => getComputedStyle(d).translate).join('|') : getComputedStyle(art, '::after').transform;
  return { fin, at };
}), CASE);

for (const [name, view] of Object.entries(VIEWS)) {
  test.describe(name, () => {
    test.use(view);
    for (const anim of ['normal', 'off']) {
      test('Display case: Fuzzy, Confetti and the other foils ' + (anim === 'off' ? 'stand still with Animations Off' : 'move, a plain card does not'), async ({ page }) => {
        const errors = await openCase(page, anim);
        await page.locator(CASE).scrollIntoViewIfNeeded();
        await page.evaluate((c) => document.querySelector(c).scrollIntoView({ block: 'center' }), CASE);
        await page.waitForTimeout(500);
        const a = await spots(page);
        const later = [];   // the light rests between two crossings, so look three times
        for (let i = 0; i < 3; i++) { await page.waitForTimeout(600); later.push(await spots(page)); }
        expect(a.map((x) => x.fin).sort()).toEqual(['fin-confetti', 'fin-confetti', 'fin-confetti', 'fin-dubbel', 'fin-dubbel', 'fin-dubbel', 'fin-holo', 'fin-wavey', 'plain']);
        expect(a.map((x, i) => x.fin + (later.some((b) => b[i].at !== x.at) ? ' moves' : ' still'))).toEqual(a.map((x) => x.fin + (anim === 'off' || x.fin === 'plain' ? ' still' : ' moves')));
        if (SHOTS && anim === 'normal') await page.locator(CASE).screenshot({ path: SHOTS + '/case-foils-' + name + '.png' });
        expect(errors).toEqual([]);
      });
    }
  });
}

// Gandalf, 24 Dec, with the drift above already running in the case: the highlights on the texture are "not moving around which is what
// happens when i hover over it with a mouse normally. automate that effect" (css/case-foils.css; the mouse: js/holo.js).
/* Per card in the case, over 14 seconds: where the light spots and the Fuzzy ghosts go, as a share of the art (0 = left / top, 1 = right / bottom),
   and how far the texture inside a spot slips off its place. */
const travel = (page) => page.evaluate((c) => {
  const all = document.getAnimations().filter((a) => a.effect.target.closest(c)), start = all.map((a) => { a.pause(); return +a.currentTime; });
  const off = (el, pseudo) => { const s = getComputedStyle(el, pseudo), m = s.transform === 'none' ? new DOMMatrix() : new DOMMatrix(s.transform), t = s.translate === 'none' ? [0] : s.translate.split(' ').map(parseFloat); return [m.m41 + t[0], m.m42 + (t[1] || 0)]; };
  const cards = Array.from(document.querySelectorAll(c + ' .mc'), (mc) => {
    const art = mc.querySelector('.art'), one = (q) => mc.querySelector('.art ' + q);
    return { art, fin: (mc.className.match(/fin-\w+/) || ['plain'])[0], spots: [one('.pat-lit:not(.b)') || one('.prism'), one('.pat-lit.b')].filter(Boolean), ghosts: [one('.dz-red'), one('.dz-cyan')].filter(Boolean),
      seen: { spot: [], twin: [], red: [], cyan: [] }, slip: 0 };
  });
  for (let t = 0; t <= 14000; t += 100) {
    all.forEach((a, i) => { a.currentTime = start[i] + t; });
    for (const k of cards) {
      const w = k.art.offsetWidth, h = k.art.offsetHeight;
      k.spots.forEach((el, i) => {
        const [x, y] = off(el), [bx, by] = off(el, '::before'), s = getComputedStyle(el);
        k.seen[i ? 'twin' : 'spot'].push([(el.offsetLeft + parseFloat(s.width) / 2 + x) / w, (el.offsetTop + parseFloat(s.height) / 2 + y) / h]);
        k.slip = Math.max(k.slip, Math.abs(x + bx) / w, Math.abs(y + by) / w);
      });
      k.ghosts.forEach((el, i) => k.seen[i ? 'cyan' : 'red'].push([off(el)[0] / w, 0]));
    }
  }
  all.forEach((a, i) => { a.currentTime = start[i]; a.play(); });
  const span = (l, i) => (l.length ? Math.max(...l.map((p) => p[i])) - Math.min(...l.map((p) => p[i])) : 0);
  return cards.map((k) => ({ fin: k.fin, slip: k.slip, x: span(k.seen.spot, 0), y: span(k.seen.spot, 1), red: span(k.seen.red, 0), cyan: span(k.seen.cyan, 0),
    mirror: Math.max(0, ...k.seen.twin.map((p, i) => Math.max(Math.abs(p[0] + k.seen.spot[i][0] - 1), Math.abs(p[1] + k.seen.spot[i][1] - 1)))) }));
}, CASE);

for (const [name, view] of Object.entries(VIEWS)) {
  test.describe(name, () => {
    test.use(view);
    test('Display case: the light on the foils roams by itself like under a mouse, and Fuzzy swings left and right', async ({ page }) => {
      const errors = await openCase(page, 'normal');
      await page.evaluate((c) => document.querySelector(c).scrollIntoView({ block: 'center' }), CASE);
      await expect(page.locator(CASE + ' .mc.shim')).toHaveCount(8);
      for (const k of await travel(page)) {
        if (k.fin === 'plain') { expect([k.x, k.y, k.red], k.fin).toEqual([0, 0, 0]); continue; }
        if (k.fin === 'fin-dubbel') { expect(Math.min(k.red, k.cyan), k.fin).toBeGreaterThan(.06); continue; }   // as far as a mouse from edge to edge
        expect(k.x, k.fin + ' left and right').toBeGreaterThan(.9);
        expect(k.y, k.fin + ' up and down').toBeGreaterThan(.7);
        expect(k.slip, k.fin + ': the texture stays put, only the light moves').toBeLessThan(.005);
        expect(k.mirror, k.fin + ': the second spot is on the other side').toBeLessThan(.01);
      }
      expect(errors).toEqual([]);
    });
  });
}
test('Display case, reduced motion: every foil stands still and looks as it did', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openCase(page, 'normal');
  await page.evaluate((c) => document.querySelector(c).scrollIntoView({ block: 'center' }), CASE);
  await expect(page.locator(CASE + ' .mc.shim')).toHaveCount(8);
  for (const k of await travel(page)) expect([k.x, k.y, k.red, k.cyan], k.fin).toEqual([0, 0, 0, 0]);
  expect(await page.locator(CASE + ' .fin-wavey .pat-lit').first().evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('wavey-lit');
  expect(errors).toEqual([]);
});
