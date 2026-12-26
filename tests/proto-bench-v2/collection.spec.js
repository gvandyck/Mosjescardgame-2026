// Bench v2 screen 3: Collection + the Slab Vault row (read-only). Phone and desktop.
// Run: BENCH_PORT=5522 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;

async function login(page, name = 'Gandalf') {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((n) => { window.MosjesSave.reset(); window.MosjesSave.create(n); }, name);
  return errors;
}
async function withStarter(page, name) {
  const errors = await login(page, name);
  await page.evaluate(() => window.MosjesCollection.giveStarter('sterke-jongens'));
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const deck = (page) => page.evaluate(() => window.MOSJES_DECK.cards.map((c) => ({ id: c.id, kind: c.kind, copies: c.copies || 1 })));
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
// Test data for slabs (the Slabs screen makes real ones).
const SLABS = [
  { id: 's1', cardId: 'kannetje-melk', grade: 10, at: 3 },
  { id: 's2', cardId: 'gym', grade: 9, at: 2 },
  { id: 's3', cardId: 'alyssa-bulldozer', grade: 8, at: 1 },
  { id: 's4', cardId: 'protector', grade: 7, at: 4 }
];

test('Phone: a new player picks a starter deck first, gets its 30 cards once; counts, chips, Missing, new outline, viewer, back', async ({ page }) => {
  const errors = await login(page);
  const cards = await deck(page);
  const sj = await page.evaluate(() => window.MOSJES_DECK.decks.find((d) => d.id === 'sterke-jongens').cards);
  const owned = Object.keys(sj).length;
  // No starter deck yet: every screen sends you to the picker (2 Dec).
  await page.goto(URL + '#collection');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('starter');
  await expect(page.locator('#screen .st-deck')).toHaveCount(2);
  await page.locator('#screen [data-do=all][data-deck=gamekamer]').click();
  await expect(page.locator('#screen .st-list')).toContainText('Cless');
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await expect(page.locator('#screen .st-sure')).toContainText('You can’t change it later.');
  await page.locator('#screen [data-do=no]').click();
  await expect(page.locator('#screen .st-sure')).toHaveCount(0);
  expect((await me(page)).starterDeck).toBeFalsy();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');

  // The starter deck = its 30 cards, given once, all seen. The picker is gone for good.
  let p = await me(page);
  for (const id of Object.keys(sj)) expect(p.collection[id]).toBe(sj[id]);
  expect(Object.values(p.collection).reduce((a, b) => a + b, 0)).toBe(30);
  expect(p.starterDeck).toMatchObject({ id: 'sterke-jongens', name: 'Sterke Jongens' });
  await page.goto(URL + '#starter');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  await page.evaluate(() => window.MosjesCollection.giveStarter('gamekamer'));
  await page.reload();
  p = await me(page);
  expect(p.collection['energy-physical']).toBe(8); // not given twice
  expect(p.collection['energy-digital']).toBeFalsy(); // and not the other deck

  await page.goto(URL + '#collection');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('collection');
  await expect(page.locator('.coll-counts [data-n=owned]')).toContainText(owned + ' / ' + cards.length);
  await expect(page.locator('.coll-grid .cell')).toHaveCount(cards.length);
  await expect(page.locator('.cell.new')).toHaveCount(0);
  await expect(page.locator('.cell', { has: page.locator('[data-card=energy-physical]') }).locator('.count-badge')).toHaveText('×8');
  await expect(page.locator('.vault.empty')).toBeVisible();

  // Chips filter by kind; Energy is the extra chip Gandalf asked for.
  const chipIds = ['all', 'mosje', 'piecie', 'place', 'snelle', 'energy', 'substance', 'missing'];
  await expect(page.locator('.coll-chips .chip')).toHaveCount(chipIds.length);
  for (const k of ['mosje', 'piecie', 'place', 'snelle', 'energy']) {
    await page.locator('[data-filter=' + k + ']').click();
    await expect(page.locator('[data-filter=' + k + ']')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.coll-grid .cell')).toHaveCount(cards.filter((c) => c.kind === k).length);
    await page.locator('[data-filter=' + k + ']').click();   // chips add up (26 Dec): a second tap takes it out
  }
  await page.locator('[data-filter=missing]').click();
  await expect(page.locator('.coll-grid .cell.missing')).toHaveCount(cards.length - owned);

  // A card you don't own shows as "?", a new card gets the dashed outline once.
  await page.evaluate(() => window.MosjesSave.changeMe((m) => {
    delete m.collection['gym'];
    m.collection['arcade'] = 2; delete m.seen['arcade'];
  }));
  await page.locator('#app-nav a[href="#dashboard"]').click();   // Home is in the main menu; your picture took the back button's place (25 Dec)
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  await page.goto(URL + '#collection');
  await page.locator('[data-filter=all]').click();
  await expect(page.locator('.cell.missing')).toHaveCount(cards.length - owned); // gym gone, arcade in
  await expect(page.locator('.cell.new')).toHaveCount(1);
  await expect(page.locator('.cell.new .count-badge')).toHaveText('×2');
  expect((await me(page)).seen['arcade']).toBe(true);
  await page.locator('[data-filter=missing]').click();
  await expect(page.locator('.coll-grid .cell.missing')).toHaveCount(cards.length - owned);
  await page.locator('[data-filter=all]').click();
  await page.reload();
  await expect(page.locator('.cell.new')).toHaveCount(0); // seen now

  // Tap a card → big view → Close.
  await page.locator('[data-card=michelle-iron-tuk]').click();
  await expect(page.locator('.coll-view .mc').first()).toBeVisible();
  await expect(page.locator('.coll-view')).toContainText('You own 1 copy');
  // The grade guess per copy (the Slabs screen's block) shows when that code is loaded (after the merge).
  if (await page.evaluate(() => !!(window.MosjesSlabs && window.MosjesSlabs.mountCondition))) {
    await expect(page.locator('.coll-view .coll-cond')).not.toBeEmpty();
    if (SHOTS) await page.screenshot({ path: SHOTS + '/collection-viewer-phone.png' });
  } else {
    await expect(page.locator('.coll-view .coll-cond')).toHaveCount(0);
  }
  await page.locator('.coll-view [data-do=close]').click();
  await expect(page.locator('.coll-view')).toHaveCount(0);

  await noSideScroll(page);
  for (const b of await page.locator('#screen .btn:visible, #screen .chip:not(.coins):visible').all()) {
    expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  const w = (await page.locator('.coll-grid .cell-btn .mc').first().boundingBox()).width;
  expect(w).toBeGreaterThan(95);
  expect(errors).toEqual([]);
});

test('Phone: Slab Vault shows the showcase slab big, the rest in a row (best first); tapping opens it as a pop-up, with a way to the slab screen', async ({ page }) => {
  const errors = await withStarter(page);
  await page.evaluate((slabs) => window.MosjesSave.changeMe((m) => { m.slabs = slabs; }), SLABS);
  await page.goto(URL + '#collection');
  // No showcase picked yet: the Slabs screen's pick (MosjesSlabs.featured) is used, which is the newest slab (s4, at: 4).
  await expect(page.locator('.featured .slab')).toHaveAttribute('data-slab', 's4');
  // The player picked s1 as showcase on the Slabs screen (save field slabVault.featured).
  await page.evaluate(() => window.MosjesSave.changeMe((m) => { m.slabVault = { featured: 's1' }; }));
  await page.goto(URL + '#dashboard');
  await page.goto(URL + '#collection');
  await expect(page.locator('.featured .slab')).toHaveAttribute('data-slab', 's1');
  await expect(page.locator('.featured .slab')).toHaveClass(/ten/);
  await expect(page.locator('.slab-row .slab')).toHaveCount(3);
  await expect(page.locator('.slab-row .slab').first()).toHaveAttribute('data-slab', 's2');
  await expect(page.locator('.coll-counts [data-n=tens]')).toHaveText('1');
  await expect(page.locator('.coll-counts')).toContainText('4 slabs in your vault');
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/collection-phone.png' });
  if (SHOTS) await page.screenshot({ path: SHOTS + '/collection-phone-full.png', fullPage: true });
  await page.locator('.slab-row .slab').first().click();
  await expect(page.locator('.mk-look')).toHaveCount(1);   // a pop-up over the Collection (Gandalf, 6 Dec 2026)
  expect(await page.evaluate(() => window.Shell.current())).toBe('collection');
  await page.locator('.mk-look [data-look=go]').click();   // Open in Slab Vault: that slab's own page
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('slab');
  await page.goto(URL + '#collection');
  await page.locator('#app-nav a[href="#store"]').click();   // the phone has the main menu for the Shop
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('store');
  expect(errors).toEqual([]);
});

test('Desktop 1920×1080: vault on the left, a wide grid on the right, no sideways scrolling', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false });
  const page = await ctx.newPage();
  const errors = await withStarter(page);
  await page.evaluate((slabs) => window.MosjesSave.changeMe((m) => { m.slabs = slabs; }), SLABS);
  await page.goto(URL + '#collection');
  await expect(page.locator('.coll-grid .cell').first()).toBeVisible();
  const side = await page.locator('.coll-side').boundingBox();
  const main = await page.locator('.coll-main').boundingBox();
  expect(side.x + side.width).toBeLessThan(main.x);
  const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.coll-grid')).gridTemplateColumns.split(' ').length);
  expect(cols).toBeGreaterThanOrEqual(5);
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/collection-desktop.png' });
  await page.locator('[data-card=gandoe-destroyer]').click();
  const v = await page.locator('.coll-view .mc').first().boundingBox();
  expect(v.height).toBeLessThanOrEqual(1080);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/collection-viewer-desktop.png' });
  // A card has no rarity of its own (7 Dec): the line names the copy's version, and the plain one is "Common".
  await expect(page.locator('.coll-view .rarity')).toHaveText('Common');
  await page.keyboard.press('Escape');
  await page.goto(URL + '#dashboard');
  await page.goto(URL + '#collection');
  await expect(page.locator('[data-slab=s1] .slab-txt i')).toHaveText('COMMON');   // the foil on top (13 Dec)
  await page.locator('.dash-top .dnav-i', { hasText: 'Home' }).click();   // desktop: the top menu, no Back (7 Dec)
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  expect(errors).toEqual([]);
  await ctx.close();
});

test('Without a player, #collection goes to Login', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.goto(URL + '#collection');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('login');
});

// Regression (29 Nov walkthrough, then the one header of 4 Dec): the back button, the title and the right side never overlap,
// and the title is never cut off ("Col…" when Edit deck and Shop crowded the bar).
for (const [label, vp] of [['phone 412', { width: 412, height: 915 }], ['phone 390', { width: 390, height: 844 }], ['desktop', { width: 1920, height: 1080 }]]) {
  test('Header (' + label + '): back, the whole title and the coins sit side by side', async ({ page }) => {
    await page.setViewportSize(vp);
    await withStarter(page);
    for (const route of ['collection', 'deck']) {
      await page.goto(URL + '#' + route);
      await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe(route);
      const r = await page.evaluate(() => {
        const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
        const hd = document.querySelector('#screen .app-head.coll-top'), h1 = hd.querySelector('.app-title');
        return { back: box(hd.querySelector('.me-pic, .app-back')), title: box(h1), cut: h1.scrollWidth > h1.clientWidth + 1, right: box(hd.querySelector('.app-head-r')) };
      });
      const apart = (a, b) => a.r <= b.l + 0.5 || b.r <= a.l + 0.5 || a.b <= b.t + 0.5 || b.b <= a.t + 0.5;
      expect(r.cut, route).toBe(false);
      if (vp.width >= 1100) expect(r.back.w, route).toBe(0);   // desktop: the top menu instead of Back (7 Dec)
      else {
        expect(r.back.w).toBeGreaterThanOrEqual(44);
        expect(apart(r.back, r.title), route).toBe(true);
      }
      expect(apart(r.title, r.right), route).toBe(true);
    }
  });
}
