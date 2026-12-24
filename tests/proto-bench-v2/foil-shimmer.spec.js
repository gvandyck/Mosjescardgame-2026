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

// Gandalf, 24 Dec, with the drift above already running in the case: "still not seeing the wavey effect go across the card (the
// foil), same with fuzzy not moving left and right". So in the case the movement has to be big enough to see (css/case-foils.css).
/* Per card in the case, over 9 seconds: how far each moving layer travels, as a share of the art's width. */
const travel = (page) => page.evaluate((c) => {
  const all = document.getAnimations().filter((a) => a.effect.target.closest(c)), start = all.map((a) => { a.pause(); return +a.currentTime; });
  const x = (el, pseudo) => { const s = getComputedStyle(el, pseudo); return (s.transform === 'none' ? 0 : new DOMMatrix(s.transform).m41) + (s.translate === 'none' ? 0 : parseFloat(s.translate)); };
  const cards = Array.from(document.querySelectorAll(c + ' .mc'), (mc) => {
    const art = mc.querySelector('.art'), glow = mc.querySelector('.pat-glow:not(.b)');
    return { fin: (mc.className.match(/fin-\w+/) || ['plain'])[0], w: art.offsetWidth, slip: 0,
      look: { light: () => x(art, '::after'), scales: glow && (() => x(glow)), pattern: glow && (() => x(glow, '::before')), red: mc.querySelector('.dz-red') && (() => x(mc.querySelector('.dz-red'))),
        cyan: mc.querySelector('.dz-cyan') && (() => x(mc.querySelector('.dz-cyan'))), picture: () => x(art.querySelector('img')) }, seen: {} };
  });
  for (let t = 0; t <= 9000; t += 100) {
    all.forEach((a, i) => { a.currentTime = start[i] + t; });
    for (const k of cards) {
      for (const [n, f] of Object.entries(k.look)) if (f) { const v = f() / k.w, s = k.seen[n] || (k.seen[n] = [v, v]); s[0] = Math.min(s[0], v); s[1] = Math.max(s[1], v); }
      if (k.look.scales) k.slip = Math.max(k.slip, Math.abs(k.look.scales() + k.look.pattern()) / k.w);
    }
  }
  all.forEach((a, i) => { a.currentTime = start[i]; a.play(); });
  return cards.map(({ fin, seen, slip }) => ({ fin, seen, slip }));
}, CASE);

for (const [name, view] of Object.entries(VIEWS)) {
  test.describe(name, () => {
    test.use(view);
    test('Display case: the light crosses the whole card, the scales light up with it, and Fuzzy swings left and right', async ({ page }) => {
      const errors = await openCase(page, 'normal');
      await page.evaluate((c) => document.querySelector(c).scrollIntoView({ block: 'center' }), CASE);
      await expect(page.locator(CASE + ' .mc.shim')).toHaveCount(8);
      const cards = await travel(page), wide = ([a, b]) => b - a;
      for (const { fin, seen, slip } of cards) {
        if (fin === 'plain') { expect([wide(seen.light), wide(seen.picture)]).toEqual([0, 0]); continue; }
        if (fin === 'fin-dubbel') {
          for (const n of ['red', 'cyan']) expect(wide(seen[n]), fin + ' ' + n).toBeGreaterThan(.06);
          expect(wide(seen.picture), 'the picture itself').toBeGreaterThan(.02);
          continue;
        }
        expect(seen.light[0], fin).toBeLessThan(-1.2);   // starts off the left side, ends off the right side
        expect(seen.light[1], fin).toBeGreaterThan(1.2);
        if (fin === 'fin-holo') continue;
        expect(seen.scales[0], fin).toBeLessThan(-1.2);
        expect(seen.scales[1], fin).toBeGreaterThan(1.2);
        expect(slip, fin + ': the pattern stays put on the card').toBeLessThan(.005);
      }
      expect(errors).toEqual([]);
    });
  });
}
