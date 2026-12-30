// Bench v2 screen 6: Pack opening (#packs), the Eclipse booster (Gandalf's brief, 29 Nov 2026).
// Drag along the top to rip (or the Rip it open button) → cards slide up and deal into a row → tap to flip, lowest first → Pack haul.
// The rip maths (tear, clip polygons, 0.55 threshold, spring-back) are unit-tested in rip.test.ts; this file drives the real page.
// Run: BENCH_PORT=5524 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs packs
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;

async function player(page, packs, collection) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(([pk, col]) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = pk; p.collection = col || {}; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); // exact cards: no starter deck on top
  }, [packs, collection]);
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const route = (page) => page.evaluate(() => window.Shell.current());
const step = (page) => page.locator('#screen').getAttribute('data-step');
const ripP = (page) => page.evaluate(() => window.MosjesPacks.rip().p());
const status = (page) => page.locator('#screen .rip-status');
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
/* The button route (keyboard / reduced motion): tear in 450 ms, then the finish and the deal. */
async function ripButton(page) {
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => step(page)).toBe('reveal');
}
/* A real finger: touch events through CDP (Chromium), along the tear line at 10% of the pack's height. */
async function touchDrag(page, from, to, { lift = true } = {}) {
  const r = await page.locator('#screen .rip-pack').boundingBox(), y = r.y + r.height * 0.1;
  const cdp = await page.context().newCDPSession(page);
  const t = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await t('touchStart', r.x + r.width * from);
  for (let i = 1; i <= 10; i++) await t('touchMove', r.x + r.width * (from + (to - from) * i / 10));
  if (lift) await t('touchEnd');
  return cdp;
}
const kinds = (page) => page.locator('#screen .rcard').evaluateAll((els) => els.map((e) => e.dataset.kind));

test('Phone: Rip it open, cards deal into a row lowest first, tap to flip each, Pack haul; the cards are saved and the pack is gone', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 2 }, { 'energy-physical': 1 });
  await expect(page.locator('#screen .open-hd')).toContainText('2 left');
  await expect(page.locator('#screen .rip-pack .rip-body .ep')).toBeVisible();
  await expect(page.locator('#screen .rip-body .ep-pill')).toHaveText('5 CARDS · SET 1');   // from data/packs.json "booster"; no price on the pack
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-phone-sealed.png' });
  // A fixed pack, handed over in a mixed order: the row puts the easiest to pull first and the Mosje last.
  await page.evaluate(() => { window.MosjesStore.roll = () => ['coert-tech-savant', 'rebouleh', 'energy-physical', 'kan-het', 'energy-digital'].map((id) => ({ id, finish: 'normal' })); });
  await page.locator('#screen [data-do=rip]').click();
  await expect(status(page)).toHaveText('Ripped! Here come your cards.');   // no hint about what's inside (Gandalf, 6 Dec 2026)
  // Opened = saved right away (a reload can't give the pack twice).
  expect((await me(page)).packs).toEqual({ 'obby-crew': 1 });
  await expect.poll(() => step(page)).toBe('reveal');
  await expect(page.locator('#screen .rcard')).toHaveCount(5);
  await expect(status(page)).toHaveText('Tap a card to flip it.');
  expect((await kinds(page))[4]).toBe('mosje');   // the hardest to pull comes last
  expect((await kinds(page))[0]).toBe('energy');
  // Face down: no card glows, not even the Rare ("it ruins the surprise", Gandalf 6 Dec 2026).
  await expect(page.locator('#screen .rcard[class*="gl-"]')).toHaveCount(0);
  await expect(page.locator('#screen .rcard .rglow')).toHaveCount(0);
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/packs-phone-row.png' }); }
  for (let i = 0; i < 5; i++) {
    await page.locator('#screen .rcard').nth(i).click();
    await expect(page.locator('#screen .rcard').nth(i)).toHaveClass(/up/);
    await expect(page.locator('#screen .rinfo').nth(i)).toBeVisible();
    if (i < 4) await expect(status(page)).toHaveText((4 - i) + ' to go.');
  }
  await expect(page.locator('#screen .rinfo').first().locator('.newtag')).toHaveCount(0);  // already had Physical Energy: no NEW
  await expect(page.locator('#screen .rinfo .dupe')).toHaveCount(0);                         // no collection counts in the haul
  await expect.poll(() => step(page)).toBe('summary');
  await expect(status(page)).toHaveText('');
  await expect(page.locator('#screen .open-hd h1')).toHaveText('Pack haul');
  await expect(page.locator('#screen .haul-wrap .sub')).toContainText('4 new');
  await noSideScroll(page);
  if (SHOTS) { await page.waitForTimeout(800); await page.screenshot({ path: SHOTS + '/packs-phone-haul.png' }); }
  const col = (await me(page)).collection;
  expect(Object.values(col).reduce((a, b) => a + b, 0)).toBe(6);
  expect(col['energy-physical']).toBe(2);
  for (const b of await page.locator('#screen .btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

  // Open another → the last pack, torn with a finger past the 0.55 mark; then Reveal all and back to the shop.
  await page.locator('#screen [data-do=again]').click();
  await expect.poll(() => step(page)).toBe('sealed');
  await touchDrag(page, 0.02, 0.7);
  await expect.poll(() => step(page)).toBe('reveal');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);   // dragging didn't scroll the page
  await page.locator('#screen [data-do=all]').click();
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
  await expect(page.locator('#screen .rinfo .newtag')).toHaveCount(0); // same rng → the same 5 cards
  expect((await me(page)).packs).toEqual({});
  await page.locator('#screen .haul-act [data-do=shop]').click();
  await expect.poll(() => route(page)).toBe('store');
  expect(errors).toEqual([]);
});

test('Phone: letting go at or under 0.55 springs back; 0.98 while dragging finishes; only the top 30% starts a rip', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1 });
  // Below the top 30%: nothing happens.
  const r = await page.locator('#screen .rip-pack').boundingBox();
  await page.mouse.move(r.x + 5, r.y + r.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.5, { steps: 5 });
  await page.mouse.up();
  expect(await ripP(page)).toBe(0);
  // Half way, then let go: it springs back to a sealed pack, nothing opened.
  const cdp = await touchDrag(page, 0.02, 0.45, { lift: false });
  await expect.poll(() => ripP(page)).toBeGreaterThan(0.44);   // touch events land a frame later
  const held = await ripP(page);
  expect(held).toBeGreaterThan(0.4);
  expect(held).toBeLessThanOrEqual(0.55);
  // Moving back left does not mend the tear.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r.x + r.width * 0.1, y: r.y + r.height * 0.1 }] });
  await page.waitForTimeout(100);
  expect(await ripP(page)).toBe(held);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-phone-half.png' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => ripP(page)).toBe(0);
  expect(await step(page)).toBe('sealed');
  expect((await me(page)).packs).toEqual({ 'obby-crew': 1 });
  await expect(page.locator('#screen .rip-flap')).toHaveCSS('transform', /matrix\(1, 0, 0, 1, 0, 0\)|none/);
  // All the way while still holding: it finishes without letting go.
  await touchDrag(page, 0.02, 0.99, { lift: false });
  await expect.poll(() => step(page)).not.toBe('sealed');
  expect((await me(page)).packs).toEqual({});
  await expect.poll(() => step(page)).toBe('reveal');
  expect(errors).toEqual([]);
});

test('Phone: a Confetti copy (design 30 Nov) has no glow face down, comes last, moves its finish, is saved as a Confetti copy with its condition', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1 });
  // Last card always Confetti for this test (normally 1 in 100 packs, the last card only).
  await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; window.MosjesStore.pack('obby-crew').slots[4].confetti = 100; });
  await ripButton(page);
  const last = page.locator('#screen .rcard').last();
  await expect(last).not.toHaveClass(/gl-/);
  await expect(last).toHaveAttribute('data-finish', 'confetti');
  await last.click();
  await expect(status(page)).toHaveText(/^Rainbow confetti… the top pull! ✦ Confetti .+!$/);
  await expect(last.locator('.mc.fin-confetti.anim .art .pat-base')).toHaveCount(1);   // the finish moves on its own once face up
  await expect(last.locator('.mc.fin-confetti .fline')).toHaveCount(await last.locator('.mc.k-mosje').count() ? 0 : 1);   // rainbow kind line, never on a Mosje
  await expect(last.locator('.elab.r')).toContainText('✦');                              // foil copies get a ✦ after the number
  await expect(page.locator('#screen .rslot').last().locator('.rinfo .rtag.r-confetti')).toHaveText('✦ Confetti');   // the tag under it
  const copies = Object.values((await me(page)).copies || {}).flat();
  const conf = copies.filter((c) => c.finish === 'confetti');
  expect(conf).toHaveLength(1);
  expect(Object.keys(conf[0].scores).sort()).toEqual(['centering', 'corners', 'print', 'surface', 'v']);   // condition rolled when it became yours
  expect(errors).toEqual([]);
});

test('Phone: a holo copy has no glow face down, says so when flipped, gets the foil and Slab it; no packs shows the way to the shop; two kinds of pack', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1, 'free-weekly': 1 });
  await expect(page.locator('#screen .pick .chip')).toHaveCount(2);
  await page.locator('#screen .pick [data-pick=free-weekly]').click();
  await expect(page.locator('#screen .open-hd h1')).toHaveText('Free Daily Pack');
  await expect(page.locator('#screen .rip-body .ep-pill')).toHaveText('3 CARDS · FREE');
  await page.locator('#screen .pick [data-pick=obby-crew]').click();
  // A fixed pack with a Holo Mosje, which comes out last (any card can come out holo; normally 1 in 5 boosters).
  await page.evaluate(() => {
    window.__roll = window.MosjesStore.roll;
    window.MosjesStore.roll = (pack) => (pack !== 'obby-crew' ? window.__roll(pack)   // the free pack stays a real one
      : ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh'].map((id) => ({ id, finish: 'normal' })).concat({ id: 'coert-tech-savant', finish: 'holo' }));
  });
  await ripButton(page);
  const last = page.locator('#screen .rcard').last();
  await expect(last).not.toHaveClass(/gl-/);   // Gandalf, 6 Dec 2026: no glow, it ruins the surprise
  if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/packs-phone-holo-hint.png' }); }
  await last.click();
  await expect(status(page)).toHaveText(/^✦ Holo .+! Worth slabbing\.$/);
  await expect(last.locator('.mc.fin-holo')).toHaveCount(1);   // the Holo finish on the card face (design 30 Nov)
  expect(Object.values((await me(page)).copies || {}).flat().filter((c) => c.finish === 'holo')).toHaveLength(1);   // saved as a holo copy
  await expect(last.locator('.holo-host')).toHaveCount(1);
  await expect(last.locator('.rglow')).toHaveCount(0);   // no glow at all (6 Dec 2026)
  await page.locator('#screen [data-do=all]').click();
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .slabcta')).toContainText('Holo');
  await expect(page.locator('#screen .haul-act [data-do=again]')).toContainText('Open your next pack');
  await page.locator('#screen [data-do=again]').click();
  await expect(page.locator('#screen .open-hd h1')).toHaveText('Free Daily Pack');
  await ripButton(page);
  await expect(page.locator('#screen .rcard')).toHaveCount(3);
  for (let i = 0; i < 3; i++) await page.locator('#screen .rcard').nth(i).click();
  await expect.poll(() => step(page)).toBe('summary');
  await page.locator('#screen .haul-act [data-do=shop]').click();
  await page.evaluate(() => window.Shell.go('packs'));
  await expect(page.locator('#screen .empty-packs')).toContainText('No packs to open');
  await page.locator('#screen .empty-packs [data-do=shop]').click();
  await expect.poll(() => route(page)).toBe('store');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.packs['obby-crew'] = 1; p.coins = 5000; }));   // enough to grade any copy (a Holo Rare is 1950)
  await page.evaluate(() => window.Shell.go('packs'));
  await ripButton(page);
  await page.locator('#screen [data-do=all]').click();
  // Slab it goes straight to "Slab a card" with the copy you just pulled picked (Gandalf, 2 Dec).
  const btn = page.locator('#screen .slabcta [data-do=slabs]');
  const [id, uid] = [await btn.getAttribute('data-slab-card'), await btn.getAttribute('data-slab-uid')];
  expect(uid).toBeTruthy();
  await btn.click();
  await expect.poll(() => route(page)).toBe('slabs-grade');
  await expect(page.locator('#screen [data-pick="' + id + '"]')).toHaveAttribute('aria-pressed', 'true');
  const at = await page.evaluate(([id, uid]) => window.MosjesCopies.list(window.MosjesSave.me(), id).findIndex((c) => c.uid === uid), [id, uid]);
  if (await page.locator('#screen .cond-copies .chip').count()) await expect(page.locator('#screen .cond-copies [data-copy="' + at + '"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#screen [data-do=seal]')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('Reduced motion: nothing moves, but a pack takes as long as always (30 Dec: no setting opens packs faster)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await player(page, { 'obby-crew': 1 });
  await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; });
  await touchDrag(page, 0.02, 0.8);
  // The same 1.25 s as with motion, then the row is there at once and the pack is gone.
  expect(await step(page)).toBe('opening');
  await expect.poll(() => step(page)).toBe('reveal');
  await expect(page.locator('body > .rip-pack')).toHaveCount(0);
  const card = page.locator('#screen .rcard').last();
  await expect(card.locator('.rglow')).toHaveCount(0);   // no face-down glow (6 Dec 2026)
  expect(await card.locator('.flip').evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0s');
  await card.click();
  expect(await card.locator('.flip').evaluate((e) => getComputedStyle(e).transform)).toMatch(/matrix\(1, 0, 0, 1, 0, 0\)|none|matrix3d\(1, 0, 0, 0, 0, 1/);
  // Reveal all: one after another, 160 ms apart, each without turning.
  await page.locator('#screen [data-do=all]').click();
  expect(await page.locator('#screen .rcard.up').count()).toBeLessThan(5);
  await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
  expect(await step(page)).toBe('summary');
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Mouse rip at 60 fps: big pack, the row of 5 in one line; fits the screen', async ({ page, browserName }) => {
    const errors = await player(page, { 'obby-crew': 1 });
    const r = await page.locator('#screen .rip-pack').boundingBox();
    expect(r.width).toBeGreaterThanOrEqual(300);
    expect(r.height / r.width).toBeCloseTo(520 / 300, 1);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-sealed.png' });
    await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; });
    // Count frames while the mouse tears the pack (one rAF per frame; only clip-paths, one transform and one offset change).
    await page.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const y = r.y + r.height * 0.1;
    await page.mouse.move(r.x + 4, y);
    await page.mouse.down();
    for (let i = 1; i <= 40; i++) { await page.mouse.move(r.x + r.width * 0.018 * i, y); await page.waitForTimeout(16); }
    expect(await ripP(page)).toBeGreaterThan(0.6);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-tearing.png' });
    const frames = await page.evaluate(() => window.__fr.slice(5));
    const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
    console.log('rip frames: ' + frames.length + ', average ' + avg.toFixed(1) + ' ms');
    if (browserName === 'chromium') expect(avg).toBeLessThan(20);   // headless WebKit on Windows can't hold 60 fps even idle
    await page.mouse.up();   // past 0.55: it finishes
    await expect.poll(() => step(page)).toBe('reveal');
    const ys = await page.locator('#screen .rslot').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(1);
    await page.locator('#screen [data-do=all]').click();
    await expect.poll(() => step(page)).toBe('summary');
    await page.waitForTimeout(900);
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size[0]).toBe(1920);
    expect(size[1]).toBeLessThanOrEqual(1080);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-haul.png' });
    expect(errors).toEqual([]);
  });
  test('Store tile: the Eclipse pack tilts toward the pointer with the holo springs', async ({ page }) => {
    await player(page, {});
    await page.evaluate(() => window.Shell.go('store'));
    const host = page.locator('#screen .booster .pack .holo-host');
    await expect(host).toBeVisible();
    const b = await host.boundingBox();
    await page.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.2, { steps: 4 });
    await expect.poll(() => host.locator('.holo-3d').evaluate((e) => e.style.transform)).toMatch(/rotateY\(-[1-9]/);
    await expect(host.locator('.ep-pill')).toHaveText('5 CARDS · SET 1');
  });
});

// Gandalf, 30 Nov: "text is a bit small on the cards, maybe enlarge the cards on screen?" At 1920x1080 the
// five revealed cards were ~190 px wide. Now they fill the row: each at least 300 px wide, all on one screen.
test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('revealed cards are big enough to read and still fit on one screen', async ({ page }) => {
    await player(page, { 'obby-crew': 1 });
    await page.locator('#screen [data-do=rip]').click();
    await expect.poll(() => step(page)).toBe('reveal');
    await page.locator('#screen [data-do=all]').click().catch(() => {});
    await page.waitForTimeout(1500);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-row-big.png' });
    const boxes = await page.locator('#screen .rcard').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return { w: b.width, top: b.top, bottom: b.bottom, right: b.right }; }));
    expect(boxes).toHaveLength(5);
    for (const b of boxes) {
      expect(b.w).toBeGreaterThanOrEqual(300);
      expect(b.bottom).toBeLessThanOrEqual(1080);
      expect(b.right).toBeLessThanOrEqual(1920);
    }
    const btn = await page.locator('#screen .reveal-act').boundingBox();
    expect(btn.y + btn.height).toBeLessThanOrEqual(1080);
  });
});
