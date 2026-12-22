// Bench v2 Comets boost (Gandalf, 22 Dec 2026): the gift for a spliff. One boost goes on ONE slab, on top of its foil; it
// stays with the slab when it is listed or sold; the owner can only take it off, and that is final.
// The whole way: a boost arrives → the message → pick a slab → sure → it shows on the slab (still in lists, moving on the
// big view) → the listing's copy carries it → taking it off is final and gives no boost back.
// Run: BENCH_PORT=5967 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs comets
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = (page, name) => (SHOTS ? page.screenshot({ path: SHOTS + '/' + name + '.png' }) : null);
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/* A player with three slabs (a plain 10 of a Mosje, a Wavey 10, a Holo 9 that is not a Mosje) and `boosts` Comets boosts. */
async function seed(page, boosts) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(async (boosts) => {
    const S = window.MosjesSave, defs = window.MosjesEngine.defs;
    S.reset();
    S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    const ids = Object.keys(defs).filter((id) => defs[id].art);
    const mosjes = ids.filter((id) => defs[id].kind === 'mosje'), other = ids.find((id) => defs[id].kind !== 'mosje' && defs[id].kind !== 'energy');
    const ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
    S.changeMe((p) => {
      p.coins = 48250;
      p.slabs = [
        { id: 'a', cardId: mosjes[0], grade: 10, finish: 'normal', scores: ten, cert: 12346, at: 3 },
        { id: 'b', cardId: mosjes[1], grade: 10, finish: 'wavey', scores: ten, cert: 12347, at: 2 },
        { id: 'c', cardId: other, grade: 9, finish: 'holo', scores: { centering: 10, corners: 9, surface: 10, print: 10, v: 3 }, cert: 12348, at: 1 }
      ];
      p.slabVault = { featured: 'a', open: 'a' };
    });
    localStorage.removeItem(window.MosjesTicketStore.KEY);
    Object.keys(localStorage).filter((k) => k.indexOf('mosjes.bench.comets.seen.') === 0).forEach((k) => localStorage.removeItem(k));
    if (boosts) await window.MosjesCometStore.grant(boosts);
  }, boosts);
  return errors;
}
const slabData = (page, id) => page.evaluate((x) => window.MosjesSave.me().slabs.find((s) => s.id === x), id);
const count = (page) => page.evaluate(() => window.MosjesCometStore.read());
const pop = (page) => page.locator('.mk-confirm.cmt-pop');
const tile = (page, id) => page.locator('#screen .slab-grid [data-open="' + id + '"]');

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });

    test('a boost arrives: message → pick a slab → sure → on the slab, in the list and on the big view', async ({ page }) => {
      const errors = await seed(page, 1);
      await page.goto(URL + '#slabs');
      await page.reload();
      /* the message, by itself, once */
      await expect(pop(page).locator('h3')).toHaveText('You got a Comets boost');
      await shot(page, 'comets-message-' + name);
      await pop(page).locator('[data-c=yes]').click();
      /* the picker: all three slabs, Next only after a pick */
      await expect(pop(page).locator('[data-cmt-pick]')).toHaveCount(3);
      await expect(pop(page).locator('[data-c=yes]')).toBeDisabled();
      await pop(page).locator('[data-cmt-pick="b"]').click();
      await expect(pop(page).locator('[data-cmt-pick="b"]')).toHaveAttribute('aria-pressed', 'true');
      await shot(page, 'comets-picker-' + name);
      expect(await noSideScroll(page)).toBe(true);
      await pop(page).locator('[data-c=yes]').click();
      /* sure: the slab with its comets, and what it means */
      await expect(pop(page).locator('h3')).toHaveText('Put the comets on this slab?');
      await expect(pop(page).locator('.cmt-try .mc.cmt .cmt-run s').first()).toBeAttached();
      await expect(pop(page).locator('.cmt-how')).toContainText('then the boost is gone');
      await shot(page, 'comets-sure-' + name);
      expect((await slabData(page, 'b')).comets).toBeUndefined();   // nothing happened yet
      await pop(page).locator('[data-c=yes]').click();
      /* on: the slab opens, the boost is used, the foil is still the card's own */
      await expect(page).toHaveURL(/#slab$/);
      expect((await slabData(page, 'b')).comets).toBe(1);
      expect((await slabData(page, 'b')).finish).toBe('wavey');
      expect(await count(page)).toEqual({ got: 1, used: 1 });
      const big = page.locator('#screen .detail-stage .mc.cmt');
      await expect(big).toHaveClass(/fin-wavey/);
      await expect(big.locator('.cmt-line')).toBeVisible();
      await expect(big.locator('.cmt-run s')).toHaveCount(mobile ? 36 : 72);   // a phone gets the lighter build
      await shot(page, 'comets-big-' + name);
      /* the list: it stands still there (4 small elements), and only on that slab */
      await page.goto(URL + '#slabs');
      await expect(tile(page, 'b').locator('.mc.cmt .cmt-tails')).toBeVisible();
      await expect(tile(page, 'b').locator('.cmt-run s')).toHaveCount(2);
      await expect(tile(page, 'a').locator('.cmt-line')).toHaveCount(0);
      await expect(page.locator('#screen [data-cmt-row]')).toBeHidden();   // nothing left to place
      await shot(page, 'comets-vault-' + name);
      /* the Collection draws it too */
      await page.goto(URL + '#collection');
      await expect(page.locator('#screen .slab[data-slab="b"] .mc.cmt .cmt-line').first()).toBeAttached();
      await page.locator('#screen .slab[data-slab="b"]').first().scrollIntoViewIfNeeded();
      await shot(page, 'comets-collection-' + name);
      expect(await noSideScroll(page)).toBe(true);
      /* no second message for the same boost */
      await page.reload();
      await page.waitForTimeout(1600);
      await expect(pop(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('Later keeps the boost: the Slab Vault row and Slab Studio place it on a slab that is not a Mosje', async ({ page }) => {
      const errors = await seed(page, 2);
      await page.goto(URL + '#slabs');
      await page.reload();
      await pop(page).locator('[data-c=no]').click();   // Later
      await expect(pop(page)).toHaveCount(0);
      expect(await count(page)).toEqual({ got: 2, used: 0 });
      await expect(page.locator('#screen [data-cmt-row] .cmt-num')).toHaveText('2');
      await shot(page, 'comets-row-' + name);
      /* from the row: the picker again */
      await page.locator('#screen [data-cmt-open]').click();
      await expect(pop(page).locator('[data-cmt-pick]')).toHaveCount(3);
      await pop(page).locator('[data-c=no]').click();
      /* from Slab Studio, on the slab you have open: straight to "sure" */
      await page.evaluate(() => window.MosjesSlabs.open('c'));
      await page.locator('a.studio-open').click();
      /* the Studio's second option row, under the case colours: pick Comets, see it on the slab, nothing changed yet */
      await expect(page.locator('#screen .cmt-opts [data-cmt-opt]')).toHaveCount(2);
      await expect(page.locator('#screen .cmt-opts [data-cmt-opt=off]')).toHaveAttribute('aria-pressed', 'true');
      await page.locator('#screen .cmt-opts [data-cmt-opt=on]').click();
      await expect(page.locator('#screen .studio-stage .mc.cmt .cmt-line')).toBeVisible();
      expect((await slabData(page, 'c')).comets).toBeUndefined();
      await expect(page.locator('#screen .cmt-studio [data-cmt=on]')).toBeVisible();
      await shot(page, 'comets-studio-' + name);
      await page.locator('#screen .cmt-studio [data-cmt=on]').click();
      await expect(pop(page).locator('h3')).toHaveText('Put the comets on this slab?');
      await pop(page).locator('[data-c=yes]').click();
      await expect(page.locator('#screen .cmt-opts [data-cmt-opt=on] small')).toHaveText('Now');
      await expect(page.locator('#screen .cmt-studio [data-cmt]')).toHaveCount(0);   // nothing to do until you pick the other one
      expect((await slabData(page, 'c')).comets).toBe(1);
      expect(await count(page)).toEqual({ got: 2, used: 1 });
      /* a card that is not a Mosje: its kind line makes way for the comets' line, the edge words keep their black box */
      const card = page.locator('#screen .studio-stage .mc.cmt');
      await expect(card.locator('.fline')).toBeHidden();
      /* apart from the case colour: a gold case and the comets go together */
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs.find((x) => x.id === 'c').studio = { case: 'gold' }; }));
      await page.reload();
      await expect(page.locator('#screen .studio-stage .mslab.cs-gold .mc.cmt .cmt-line')).toBeVisible();
      await shot(page, 'comets-studio-gold-' + name);
      await expect(card.locator('.cmt-line')).toBeVisible();
      expect(await card.locator('.elab.r span').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
      await shot(page, 'comets-studio-on-' + name);
      expect(errors).toEqual([]);
    });

    test('the comets stay through a listing, and taking them off is final', async ({ page }) => {
      const errors = await seed(page, 1);
      await page.goto(URL + '#slabs');
      await page.reload();
      await pop(page).locator('[data-c=no]').click();
      expect((await page.evaluate(() => window.MosjesComets.place('c'))).slab.comets).toBe(1);
      /* for sale to players: the listing's own copy carries them, and so does the slab the Market draws from it */
      const listed = await page.evaluate(async () => {
        const r = await window.MarketService.listForPlayers('c', 900); if (!r.listing) throw new Error(JSON.stringify(r));
        const l = r.listing;
        const shown = window.MosjesMarketUI.asSlab(l.slab);
        return { copy: l.slab.comets, shown: shown.comets, html: window.MosjesSlabs.slab(shown, { width: '150px' }).indexOf('cmt-tails') > 0, id: l.id };
      });
      expect(listed).toMatchObject({ copy: 1, shown: 1, html: true });
      /* a friend's profile copy carries them too */
      expect(await page.evaluate(() => window.MosjesSlabExtras.copy(window.MosjesSave.me().slabs.find((s) => s.id === 'c'), {}).comets)).toBe(1);
      /* while it is for sale they can't come off; nor can a second boost go on */
      expect((await page.evaluate(() => window.MosjesComets.remove('c'))).error).toMatch(/Cancel the listing/);
      await page.evaluate((id) => window.MarketService.cancelListing(id), listed.id);
      expect((await page.evaluate(() => window.MosjesComets.place('c'))).error).toMatch(/already has comets/);
      /* Slab Studio: take them off, after a clear warning */
      await page.evaluate(() => window.MosjesSlabs.open('c'));
      await page.locator('a.studio-open').click();
      await page.locator('#screen .cmt-opts [data-cmt-opt=off]').click();
      await expect(page.locator('#screen .studio-stage .mc .cmt-line')).toHaveCount(0);   // the preview: without
      await page.locator('#screen .cmt-studio [data-cmt=off]').click();
      await expect(pop(page).locator('h3')).toHaveText('Take the comets off?');
      await expect(pop(page).locator('.cmt-how')).toContainText('This is final');
      await expect(pop(page).locator('[data-c=no]')).toBeFocused();   // the safe answer is the main button
      await shot(page, 'comets-off-' + name);
      await pop(page).locator('[data-c=no]').click();
      expect((await slabData(page, 'c')).comets).toBe(1);   // Keep them: nothing happened
      await page.locator('#screen .cmt-studio [data-cmt=off]').click();
      await pop(page).locator('[data-c=yes]').click();
      await expect(page.locator('#screen .cmt-opts [data-cmt-opt=off] small')).toHaveText('Now');
      expect((await slabData(page, 'c')).comets).toBeUndefined();
      await expect(page.locator('#screen .studio-stage .mc .cmt-line')).toHaveCount(0);
      /* the option stays in the Studio: without a boost you can still see it, and it says where one comes from */
      await page.locator('#screen .cmt-opts [data-cmt-opt=on]').click();
      await expect(page.locator('#screen .studio-stage .mc.cmt .cmt-line')).toBeVisible();
      await expect(page.locator('#screen .cmt-studio .cmt-get')).toContainText('with every spliff');
      await expect(page.locator('#screen .cmt-studio [data-cmt=on]')).toHaveCount(0);
      expect((await slabData(page, 'c')).comets).toBeUndefined();
      await shot(page, 'comets-studio-no-boost-' + name);
      /* final: the boost stays used, nothing can be placed */
      expect(await count(page)).toEqual({ got: 1, used: 1 });
      expect((await page.evaluate(() => window.MosjesComets.place('a'))).error).toMatch(/no Comets boost left/);
      expect(errors).toEqual([]);
    });
  });
}

test('the comets move only with animations on, and stand still for reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await seed(page, 1);
  await page.goto(URL + '#slabs');
  await page.reload();
  await pop(page).locator('[data-c=no]').click();
  await page.evaluate(() => window.MosjesComets.place('a'));
  await page.evaluate(() => window.MosjesSlabs.open('a'));
  const head = page.locator('#screen .detail-stage .cmt-run s.a.h');
  const anim = () => head.evaluate((el) => getComputedStyle(el).animationName);
  expect(await anim()).toBe('none');   // Playwright runs with Animations Off
  await page.evaluate(() => { document.documentElement.dataset.anim = 'normal'; });
  expect(await anim()).toBe('cmt-a');
  if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: SHOTS + '/comets-big-moving-desktop.png' }); }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await anim()).toBe('none');
});

/* Gandalf, 22 Dec: "do a testrun without the actual paypal payment". ?local&comets-test gives one boost on this device
   and runs the donor's flow; the slab's own page then offers the comets as an extra while a boost waits. */
test.describe('test run without paying', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('?comets-test: a boost without paying, the same flow, and the extra on the slab page', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL);
    await page.evaluate(() => { window.MosjesSave.reset(); localStorage.removeItem(window.MosjesTicketStore.KEY); });
    await page.goto(URL + '&comets-test');
    /* a test player with three slabs, one boost, and the message */
    await expect(pop(page).locator('h3')).toHaveText('You got a Comets boost');
    expect(await count(page)).toEqual({ got: 1, used: 0 });
    await shot(page, 'comets-test-1-message');
    await pop(page).locator('[data-c=yes]').click();
    await expect(pop(page).locator('[data-cmt-pick]')).toHaveCount(3);
    await pop(page).locator('[data-cmt-pick="cmt-b"]').click();
    await shot(page, 'comets-test-2-picker');
    await pop(page).locator('[data-c=yes]').click();
    await shot(page, 'comets-test-3-sure');
    await pop(page).locator('[data-c=yes]').click();
    await expect(page.locator('#screen .detail-stage .mc.cmt .cmt-line')).toBeVisible();
    await page.evaluate(() => { document.documentElement.dataset.anim = 'normal'; });
    if (SHOTS) await page.waitForTimeout(1200);
    await shot(page, 'comets-test-4-slab-on');
    /* opening the address again gives a second boost only because none waits; now the slab's own page offers it */
    await page.goto(URL + '&comets-test');
    await pop(page).locator('[data-c=no]').click();   // Later
    expect(await count(page)).toEqual({ got: 2, used: 1 });
    await page.evaluate(() => window.MosjesSlabs.open('cmt-a'));
    await expect(page.locator('#screen .detail-actions [data-cmt=on]')).toBeVisible();
    await shot(page, 'comets-test-5-slab-page-button');
    await page.locator('#screen .detail-actions [data-cmt=on]').click();
    await pop(page).locator('[data-c=yes]').click();
    await expect(page.locator('#screen .detail-stage .mc.cmt .cmt-line')).toBeVisible();
    await expect(page.locator('#screen .detail-actions [data-cmt=on]')).toHaveCount(0);   // used: the button is gone
    expect(await count(page)).toEqual({ got: 2, used: 2 });
    expect(errors).toEqual([]);
  });
});

/* Gandalf, 22 Dec: "We need a easier way to select which slab you want the comet on ... a row of filter/sorts in this
   pop-up ... just like vault". With many slabs: Sort and Show narrow the list down, the pick is kept clear. */
for (const [name, viewport, mobile] of SIZES) {
  test('the picker sorts and filters like the Vault · ' + name, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    const page = await ctx.newPage();
    const errors = await seed(page, 1);
    await page.evaluate(() => {
      const defs = window.MosjesEngine.defs, ids = Object.keys(defs).filter((id) => defs[id].art), fins = ['normal', 'holo', 'confetti', 'wavey', 'dubbel'];
      window.MosjesSave.changeMe((p) => {
        p.slabs = ids.slice(0, 40).map((cardId, i) => ({ id: 's' + i, cardId, grade: i % 4 ? 8 + (i % 3) * 0.5 : 10, finish: fins[i % 5], cert: 500 + i, at: 1000 + i,
          scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } }));
      });
    });
    await page.goto(URL + '#slabs');
    await page.reload();
    await pop(page).locator('[data-c=yes]').click();
    const picks = pop(page).locator('[data-cmt-pick]');
    await expect(picks).toHaveCount(40);
    await expect(picks.first()).toHaveAttribute('data-cmt-pick', 's39');   // New: the newest first
    /* Show: one finish, then also 10s only */
    await pop(page).locator('[data-cmt-fin="wavey"]').click();
    await expect(picks).toHaveCount(8);
    await pop(page).locator('[data-cmt-ten]').click();
    await expect(picks).toHaveCount(2);
    await pop(page).locator('[data-cmt-ten]').click();
    await pop(page).locator('[data-cmt-fin=""]').click();
    await expect(picks).toHaveCount(40);
    /* Sort: by grade, the 10s first; a second tap turns it round */
    await pop(page).locator('[data-sort="grade"]').click();
    expect(await picks.first().getAttribute('aria-label')).toMatch(/grade 10$/);
    await pop(page).locator('[data-sort="grade"]').click();
    expect(await picks.first().getAttribute('aria-label')).toMatch(/grade 8$/);
    await pop(page).locator('[data-sort="#"], [data-sort="number"], [data-sort="num"]').first().click();
    await picks.nth(3).click();
    await expect(pop(page).locator('[data-c=yes]')).toBeEnabled();
    if (SHOTS) await page.screenshot({ path: SHOTS + '/comets-picker-many-' + name + '.png' });
    expect(await noSideScroll(page)).toBe(true);
    await pop(page).locator('[data-c=yes]').click();
    await expect(pop(page).locator('h3')).toHaveText('Put the comets on this slab?');
    expect(errors).toEqual([]);
    await ctx.close();
  });
}
