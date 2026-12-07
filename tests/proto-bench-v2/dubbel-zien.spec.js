// The "Dubbel zien" finish on screen (Gandalf, 7 Dec 2026): the doubled art with sharp text, the pack opening (nothing
// shows face down), the Collection, reduced motion and the Market filter. Odds and value: dubbel-zien.test.ts.
// Run: BENCH_PORT=5690 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs dubbel-zien
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const DESKTOP = { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 };

async function setup(page, hash) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, scores = { centering: 10, corners: 10, surface: 9.5, print: 10, v: 3 };
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 100, collection: {}, copies: {}, packs: { 'obby-crew': 1 } });
      [['dikke-jonko', 'dubbel'], ['kan-het', 'dubbel'], ['coerts-bong', 'dubbel'], ['pot-of-weed', 'wavey'], ['bong-hit-demolition', 'normal']]
        .forEach(([id, finish]) => { p.copies[id] = [{ finish, scores }]; p.collection[id] = 1; });
      window.MosjesCopies.sync(p);
    });
  });
  await page.goto(URL + '#' + hash);
  await page.reload();
  await page.evaluate(() => window.__bench.anim('normal'));   // a test browser starts with Animations Off
  return errors;
}
/* The two ghosts of one card: how they are drawn and whether they move. */
const ghosts = (card) => card.evaluate((mc) => Array.from(mc.querySelectorAll('.art .dz'), (g) => {
  const s = getComputedStyle(g);
  return { cls: g.className, x: new DOMMatrix(s.transform).m41, blend: s.mixBlendMode, opacity: s.opacity, anim: s.animationName, pic: s.backgroundImage };
}));

test('the card: a red and a cyan copy of its own art, apart even at rest; the words are not touched', async ({ page }) => {
  const errors = await setup(page, 'collection');
  const r = await page.evaluate(() => {
    const R = window.MosjesCards, d = (id) => window.MOSJES_DECK.cards.find((c) => c.id === id);
    const box = document.createElement('div');
    box.id = 'dz-box';
    box.innerHTML = R.renderCard(d('kan-het'), { art: '../../' + d('kan-het').art, width: '400px', finish: 'dubbel' }) +
      R.renderCard(d('fles-fireman'), { art: null, width: '400px', finish: 'dubbel' });
    document.body.appendChild(box);
    const mc = box.querySelector('.mc');
    return {
      order: Array.from(mc.querySelector('.art').children, (e) => e.className || e.tagName),
      noArt: box.querySelectorAll('.mc')[1].querySelectorAll('.dz').length,
      outside: mc.querySelectorAll('.dz').length - mc.querySelectorAll('.art .dz').length,
      words: ['.hd', '.body', '.tag', '.elab.r'].map((s) => getComputedStyle(mc.querySelector(s)).filter),
      mark: mc.querySelector('.elab.r').textContent
    };
  });
  expect(r.order).toEqual(['IMG', 'dz dz-red', 'dz dz-cyan', 'fade-top', 'fade-bottom']);
  expect(r.noArt).toBe(0);
  expect(r.outside).toBe(0);
  expect(r.words).toEqual(['none', 'none', 'none', 'none']);
  expect(r.mark).toContain('✦');
  const g = await ghosts(page.locator('#dz-box .mc').first());
  expect(g.map((x) => x.blend)).toEqual(['screen', 'screen']);
  expect(g.map((x) => x.opacity)).toEqual(['0.5', '0.5']);
  expect(g[0].x).toBeCloseTo(4.8, 1);    // 1,2% of 400 px
  expect(g[1].x).toBeCloseTo(-4.8, 1);
  expect(g.map((x) => x.anim)).toEqual(['none', 'none']);   // a card that is only lying there stands still
  expect(g[0].pic).toContain('Kan%20het');
  expect(errors).toEqual([]);
});

test('on a phone: the split follows a finger, and settles back when it lifts', async ({ page }) => {
  const errors = await setup(page, 'collection');
  await page.locator('#screen .coll-grid .cell-btn:has(.mc.fin-dubbel)').first().click();
  await page.waitForTimeout(900);
  const big = page.locator('#screen .coll-view .mc.fin-dubbel');
  const x = async () => (await ghosts(big))[0].x / (await big.evaluate((e) => e.offsetWidth));
  const finger = (type, fx) => page.locator('#screen .coll-view .holo-host').evaluate((h, [type, fx]) => {
    const r = h.getBoundingClientRect();
    h.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', clientX: r.left + r.width * fx, clientY: r.top + r.height / 2 }));
  }, [type, fx]);
  await finger('pointerdown', 0.98);
  await expect.poll(x).toBeGreaterThan(0.035);
  await finger('pointerup', 0.98);
  await expect.poll(x).toBeCloseTo(0.012, 3);
  expect(errors).toEqual([]);
});

test('on a phone: the tag in the grid is short enough to leave the count free', async ({ page }) => {
  const errors = await setup(page, 'collection');
  const cell = page.locator('#screen .coll-grid .cell:has(.fin-tag-dubbel)').first();
  await expect(cell.locator('.fin-tag-dubbel')).toHaveText('Dubbel', { useInnerText: true, ignoreCase: true });
  const tag = await cell.locator('.fin-tag-dubbel').boundingBox(), count = await cell.locator('.count-badge').boundingBox();
  expect(tag.x + tag.width).toBeLessThanOrEqual(count.x);
  expect(errors).toEqual([]);
});

test.describe('on a desktop', () => {
  test.use(DESKTOP);

  test('pack opening: nothing shows face down; after the flip the double glow, the words and the tag', async ({ page }) => {
    const errors = await setup(page, 'packs');
    // The version roll lands in the Dubbel zien share (1 in 1000 packs in real life); the card rolls stay in the middle.
    await page.evaluate(() => { let i = 0; window.MosjesStore.rng = () => (i++ % 2 ? 0 : 0.5); });
    await page.locator('#screen [data-do=rip]').click();
    const last = page.locator('#screen .rcard').last();
    await expect(last).toHaveAttribute('data-finish', 'dubbel');
    await expect(page.locator('#screen .pull-aura')).toHaveCount(0);
    await expect(page.locator('#screen .rip-status')).not.toContainText('Dubbel');
    await expect(last.locator('.rglow')).toHaveCount(0);
    if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: SHOTS + '/dz-pack-face-down.png' }); }
    await last.click();
    await expect(page.locator('#screen .rip-status')).toContainText('Seeing double… Dubbel zien!');
    const slot = page.locator('#screen .rslot').last();
    await expect(slot.locator('.pull-aura.pull-dubbel .pull-ghost')).toHaveCount(2);
    await expect(slot.locator('.rinfo .rtag.r-dubbel')).toHaveText('✦ Dubbel zien');
    const g = await ghosts(last.locator('.mc.fin-dubbel'));
    expect(g.map((x) => x.anim)).toEqual(['dz-sway, dz-in', 'dz-sway, dz-in']);   // plain first, then it starts to see double
    if (SHOTS) { await page.waitForTimeout(1600); await page.screenshot({ path: SHOTS + '/dz-pack-flipped.png' }); }
    const mine = await page.evaluate(() => Object.entries(window.MosjesSave.me().copies).flatMap(([id, l]) => l.filter((c) => c.got).map((c) => [id, c.finish, window.MosjesCopies.gradeOfCopy(c)])));
    const pulled = mine.filter((c) => c[1] === 'dubbel');
    expect(pulled).toHaveLength(1);
    expect(pulled[0][2]).toBeGreaterThanOrEqual(9.5);
    expect(errors).toEqual([]);
  });

  test('Collection: the tag, the sway on screen, "Digital only" under the big card', async ({ page }) => {
    const errors = await setup(page, 'collection');
    const tile = page.locator('#screen .coll-grid .mc.fin-dubbel').first();
    await tile.scrollIntoViewIfNeeded();   // only cards on screen move
    await expect(tile).toHaveClass(/shim/);
    await expect(page.locator('#screen .coll-grid .fin-tag-dubbel').first()).toHaveText('Dubbel zien');
    const g = await ghosts(tile);
    expect(g.map((x) => x.anim)).toEqual(['dz-sway', 'dz-sway']);
    expect(await tile.evaluate((mc) => getComputedStyle(mc.querySelector('.art'), '::after').content)).toBe('none');   // no drifting light on this one
    await page.locator('#screen .coll-chips [data-filter=energy]').click();
    await page.locator('#screen .coll-chips [data-filter=all]').click();
    await page.locator('#screen [data-sort=rarity]').click();   // your best versions first: the three Dubbel zien lead
    await expect(page.locator('#screen .coll-grid .mc').first()).toHaveClass(/fin-dubbel/);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/dz-collection.png' }); }
    await page.locator('#screen .coll-grid .cell-btn:has(.mc.fin-dubbel)').first().click();
    await expect(page.locator('#screen .coll-view p.rarity')).toHaveText('Dubbel zien · Digital only');
    await expect(page.locator('#screen .coll-view .mc.fin-dubbel.anim .art .dz')).toHaveCount(2);
    if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: SHOTS + '/dz-collection-view.png' }); }
    expect(errors).toEqual([]);
  });

  test('reduced motion: no sway, no fade-in, only the offset that is always there, also under the pointer', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await setup(page, 'collection');
    await page.locator('#screen .coll-grid .cell-btn:has(.mc.fin-dubbel)').first().click();
    const big = page.locator('#screen .coll-view .mc.fin-dubbel');
    const box = await big.boundingBox();
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.2);
    await page.waitForTimeout(400);
    const g = await ghosts(big);
    expect(g.map((x) => x.anim)).toEqual(['none', 'none']);
    expect(g[0].x).toBeCloseTo(-g[1].x, 1);
    expect(g[0].x / box.width).toBeCloseTo(0.012, 3);
    expect(errors).toEqual([]);
  });

  test('the split follows the tilt', async ({ page }) => {
    const errors = await setup(page, 'collection');
    await page.locator('#screen .coll-grid .cell-btn:has(.mc.fin-dubbel)').first().click();
    await page.waitForTimeout(900);
    const big = page.locator('#screen .coll-view .mc.fin-dubbel');
    const x = async () => (await ghosts(big))[0].x / (await big.evaluate((e) => e.offsetWidth));
    const box = await page.locator('#screen .coll-view .holo-host').boundingBox();
    await page.mouse.move(box.x + box.width * 0.98, box.y + box.height / 2);
    await expect.poll(x).toBeGreaterThan(0.035);   // 1,2% at rest, up to 4,6% at the right edge
    await page.mouse.move(box.x + box.width * 0.02, box.y + box.height / 2);
    await expect.poll(x).toBeLessThan(-0.01);
    expect(errors).toEqual([]);
  });

  test('Track: Dubbel zien is a choice on a substance card only', async ({ page }) => {
    const errors = await setup(page, 'market');
    const choices = async (id) => {
      await page.reload();
      await expect(page.locator('#screen select[data-f=finish]').first()).toBeAttached();   // the Market is drawn (its filters are folded away)
      await page.evaluate((id) => {
        const b = document.createElement('div');
        b.innerHTML = window.MosjesTrackUI.button(id);
        document.querySelector('#screen').appendChild(b);
        b.firstElementChild.click();
      }, id);
      const row = page.locator('.trk-row[aria-label=Version]');
      await expect(row).toBeVisible();
      return (await row.locator(':scope > *').allTextContents()).map((t) => t.trim());
    };
    expect(await choices('kan-het')).toContain('Dubbel zien');
    expect(await choices('ming-natural')).not.toContain('Dubbel zien');
    expect(errors).toEqual([]);
  });

  test('Market: the finish filter has Dubbel zien', async ({ page }) => {
    const errors = await setup(page, 'market');
    await expect(page.locator('#screen select option[value=dubbel]').first()).toHaveText('Dubbel zien');
    expect(errors).toEqual([]);
  });
});
