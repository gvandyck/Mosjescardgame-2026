// Bench v2 on the phone: a finger tilts the big card in a pop-up and in Zoom again; beside the card it scrolls (Gandalf, 29 Dec 2026:
// "removing or disabling the tilt on hover was a bad call ... as long as a user just scrolls via swiping next to the card").
// On Home and the Profile a swipe over a slab still scrolls the page. Real touches (CDP), so the browser decides what scrolls.
// Run: BENCH_PORT=5741 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs finger-tilt
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 412, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: +(process.env.DSF || 1) });

let cdp, errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  cdp = await page.context().newCDPSession(page);
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    localStorage.setItem('mosjes.bench.obbyMet.' + S.current().id, '1');   // Daggoe's first hello would lie over the slab
    S.changeMe((p) => {
      p.slabs = ['kannetje-melk', 'alyssa-bulldozer', 'binti-sharp-tongue'].map((cardId, i) => ({ id: 'sl' + i, cardId, grade: 10, finish: 'wavey', cert: 100 + i, at: i + 1 }));
      p.showcase = p.slabs.map((s) => s.id);
    });
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
async function drag(page, from, to) {
  await touch('touchStart', from.x, from.y);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', from.x + (to.x - from.x) * i / 8, from.y + (to.y - from.y) * i / 8); await page.waitForTimeout(16); }
}
const tiltOf = (page, sel) => page.locator(sel + ' .holo-3d').first().evaluate((e) => e.style.transform);

/* A finger drags over the card, also up and down: it follows all the way. Let go: flat again, and nothing closed. */
async function fingerTilts(page, sel, shot) {
  const card = page.locator(sel).first();
  await expect(card).toBeVisible();
  await page.waitForTimeout(450);   // it has landed
  const b = await card.boundingBox(), at = (fx, fy) => ({ x: b.x + b.width * fx, y: b.y + Math.min(b.height, 600) * fy });
  await drag(page, at(.5, .7), at(.15, .2));
  await expect.poll(() => tiltOf(page, sel)).toMatch(/rotateY\([5-9]\.?\d*deg\) rotateX\(-[4-9]/);
  await page.waitForTimeout(300);
  if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + shot + '.png' });
  for (const fx of [.4, .6, .85]) { const p = at(fx, .3); await touch('touchMove', p.x, p.y); }
  await expect.poll(() => tiltOf(page, sel)).toMatch(/rotateY\(-[5-9]/);
  await touch('touchEnd');
  await expect.poll(() => tiltOf(page, sel)).toBe('perspective(900px) rotateY(0deg) rotateX(0deg)');
  await expect(card).toBeVisible();
}
const scrolled = (page, sel) => page.evaluate((s) => {
  let n = 0;
  for (let e = document.querySelector(s); e; e = e.parentElement) n += e.scrollTop;
  return n;
}, sel);

test('a slab’s pop-up and its Zoom: a finger tilts it, a swipe beside it scrolls', async ({ page }) => {
  await page.goto(URL + '#profile');
  await page.locator('#screen .pf-show .slab-hl').first().waitFor();
  await page.evaluate(() => window.MosjesSlabs.peek('sl0'));
  const sel = '.mk-look .slab-hl';
  await fingerTilts(page, sel, 'slab-popup');
  expect(await scrolled(page, sel)).toBe(0);
  const b = await page.locator(sel).boundingBox(), side = await page.locator('.mk-look-in').boundingBox();
  const x = (side.x + b.x) / 2;
  expect(b.x - side.x).toBeGreaterThan(24);   // room for a thumb beside it
  await drag(page, { x, y: 600 }, { x, y: 300 });
  await touch('touchEnd');
  await expect.poll(() => scrolled(page, sel)).toBeGreaterThan(100);
  await page.locator('.mk-look [data-look=zoom]').click();
  await fingerTilts(page, '.czoom .slab-hl', 'slab-zoom');
});

test('Collection: the card pop-up and its Zoom tilt with a finger', async ({ page }) => {
  await page.goto(URL + '#collection');
  await page.locator('#screen .coll-grid [data-card]').first().click();
  await fingerTilts(page, '.coll-view .holo-host', 'card-popup');
  await page.locator('.coll-view [data-zoom-card]').click();
  await fingerTilts(page, '.czoom .holo-host', 'card-zoom');
});

test('battle: the card you open tilts with a finger', async ({ page }) => {
  await page.evaluate(() => {
    const b = window.__bench, E = b.E;
    b.start('holo-1', 'hot');
    const s = b.st.g;
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    s.players[0].active = E.toPlay({ uid: 'x1', id: 'jeffrey-strongman' });
    s.players[1].active = E.toPlay({ uid: 'x2', id: 'gandoe-cloude-wizard' });
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  });
  await page.locator('#app .handbtn[data-holo]').first().click();
  await fingerTilts(page, '#layer .panel .cardwrap .holo-host', 'battle-card');
});

for (const [hash, sel] of [['#dashboard', '#screen .hm-show .slab-hl'], ['#profile', '#screen .pf-show .slab-hl'], ['#collection', '#screen .coll-grid .holo-host, #screen .coll-grid [data-holo]']]) {
  test(hash + ': a swipe over a card scrolls the page and tilts nothing', async ({ page }) => {
    await page.goto(URL + hash);
    const c = page.locator(sel).first();
    await c.waitFor();
    await c.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(300);
    const top = () => page.evaluate((s) => { let n = 0; for (let e = document.querySelector(s); e; e = e.parentElement) n += e.scrollTop; return n; }, sel);
    const was = await top(), b = await c.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    const way = was > 250 ? 1 : -1;   // the way that has room to scroll
    await drag(page, { x, y }, { x, y: y + 250 * way });
    expect(await c.locator('.holo-3d').first().evaluate((e) => e.style.transform)).toBe('');
    await touch('touchEnd');
    await expect.poll(async () => (was - await top()) * way).toBeGreaterThan(60);
  });
}
