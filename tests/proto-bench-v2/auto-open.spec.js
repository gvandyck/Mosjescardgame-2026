// Bench v2: the admin's auto opener (Gandalf, 14 Dec 2026). One Start / Stop button. Buys and opens through Store.buy /
// Store.open, stops on one tap, stops by itself on Confetti / Wavey / Fuzzy and before the save gets too big; admin only.
// Run: BENCH_PORT=5677 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs auto-open
// Which foils stop it is his own pick (25 Dec 2026): js/app/auto-foils.js.
// Who gets it online (the admin list): cloud/auto-open.spec.js.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

async function shop(page, godmode, { coins = 100000, packs = {} } = {}) {
  await page.goto(URL + (godmode ? '&godmode' : ''));
  await page.evaluate(([c, pk]) => {
    window.MosjesSinks.level.packEvery = 100000;   // no free level-up boosters in the middle of a count
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = c; p.packs = pk; });
    location.hash = '#store';
  }, [coins, packs]);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'store');
}
const me = (page) => page.evaluate(() => {
  const p = window.MosjesSave.me();
  return { coins: p.coins, packs: p.packs, opened: p.stats.packsOpened || 0, cards: Object.values(p.copies).reduce((n, l) => n + l.length, 0),
    out: Object.values((p.ledger && p.ledger.days) || {}).reduce((n, d) => n + (d.by.pack || 0), 0) };
});
/* Every card comes out plain (no pause), or the last card of each pack in this finish. */
const finish = (page, f) => page.evaluate((x) => {
  const S = window.MosjesStore;
  S._roll = S._roll || S.roll;
  S.roll = (id) => S._roll(id).map((c, i, l) => Object.assign(c, { finish: x && i === l.length - 1 ? x : 'normal' }));
}, f);
const open = async (page) => { await page.locator('.ao-door a').click(); await expect(page.locator('body')).toHaveAttribute('data-route', 'auto-open'); };
const note = (page) => page.locator('.ao-panel .ao-note');
const button = (page) => page.locator('[data-do=toggle]');
const why = (page) => page.locator('.ao-count small');
const packs = (page) => page.locator('.ao-count').evaluate((e) => parseInt(e.textContent, 10));

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('uses your unopened packs first, then buys with the 5-pack price, and counts it all', async ({ page }, info) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await shop(page, true, { packs: { 'obby-crew': 2 } });
      await finish(page, null);
      await open(page);
      await expect(note(page)).toHaveText('2 unopened first');
      await expect(button(page)).toHaveText('Start');
      const before = await me(page), place = await button(page).boundingBox();
      await button(page).click();
      await expect(button(page)).toHaveText('Stop');
      expect(await button(page).boundingBox()).toEqual(place);   // the same button, in the same place
      await expect.poll(() => packs(page), { timeout: 15000 }).toBeGreaterThanOrEqual(12);
      await button(page).click();
      await expect(why(page)).toHaveText('Stopped');
      await expect(button(page)).toHaveText('Start');
      expect(await button(page).boundingBox()).toEqual(place);
      const n = await packs(page), after = await me(page), spent = before.coins - after.coins;
      expect((n - 2) % 5).toBe(0);
      expect(spent).toBe((n - 2) / 5 * 1250);
      expect(after.opened - before.opened).toBe(n);
      expect(after.cards - before.cards).toBe(n * 5);
      expect(after.packs['obby-crew'] || 0).toBe(0);
      expect(-after.out).toBe(spent);   // every coin is in the ledger
      await expect(note(page)).toContainText(spent + ' coins spent');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath('stopped.png') });
      expect(errors).toEqual([]);
    });

    test('stops by itself on a great pull, Start goes on counting, and Stop ends it for good', async ({ page }, info) => {
      await shop(page, true);
      await finish(page, 'wavey');
      await open(page);
      await page.screenshot({ path: info.outputPath('setup.png') });
      await button(page).click();
      await expect(why(page)).toHaveText('Wavey!');
      await expect(button(page)).toHaveText('Start');
      await expect(page.locator('.ao-hit .ao-card').first()).toContainText('Wavey');
      await page.screenshot({ path: info.outputPath('rare.png') });
      // Tap a card: the same "Look closer" view as the pack reveal (cond-zoom.js, bare: the card only).
      await page.locator('.ao-hit .ao-card').first().click();
      await expect(page.locator('.cond-zoom .cz-panel.cz-bare')).toBeVisible();
      await expect(page.locator('.cond-zoom .eyebrow')).toHaveText('Look closer');
      await expect(page.locator('.cond-zoom .cz-card .mc')).toBeVisible();
      await page.screenshot({ path: info.outputPath('look.png') });
      await page.locator('.cond-zoom [data-zclose]').click();
      await expect(page.locator('.cond-zoom')).toHaveCount(0);
      await expect(button(page)).toHaveText('Start');
      const paused = await me(page);
      await page.waitForTimeout(1500);
      expect(await me(page)).toEqual(paused);   // nothing happens while it waits for you

      await finish(page, null);
      await button(page).click();
      await expect(page.locator('.ao-hit .ao-card')).toHaveCount(0);
      await expect(page.locator('.ao-count')).toContainText('10 packs');
      await page.screenshot({ path: info.outputPath('running.png') });
      await button(page).click();
      await expect(why(page)).toHaveText('Stopped');
      const stopped = await me(page);
      await page.waitForTimeout(2000);
      expect(await me(page)).toEqual(stopped);
    });

    test('you pick the foils it stops on, also while it runs, and the pick is still there after a reload', async ({ page }, info) => {
      await shop(page, true);
      await finish(page, 'holo');
      await open(page);
      const foil = (f) => page.locator('[data-foil=' + f + ']');
      const picked = () => page.locator('[data-foil][aria-pressed=true]').evaluateAll((l) => l.map((b) => b.dataset.foil));
      await expect(page.locator('[data-foil]')).toHaveText(['Holo', 'Trippy', 'Grinna', 'Confetti', 'Wavey', 'Fuzzy']);
      expect(await picked()).toEqual(['woozy', 'grinna', 'confetti', 'wavey', 'dubbel']);   // as it always was, with the two foils of 29 Dec
      await button(page).click();
      await expect.poll(() => packs(page), { timeout: 15000 }).toBeGreaterThanOrEqual(10);   // a Holo does not stop it
      await foil('holo').click();   // picked while it runs: the next Holo does
      await expect(why(page)).toHaveText('Holo!');
      await expect(page.locator('.ao-hit .ao-card').first()).toContainText('Holo');
      await page.screenshot({ path: info.outputPath('foils.png') });

      for (const f of ['holo', 'woozy', 'grinna', 'confetti', 'wavey']) await foil(f).click();
      expect(await picked()).toEqual(['dubbel']);
      await finish(page, 'wavey');
      await expect(button(page)).toBeEnabled();
      const n = await packs(page);
      await button(page).click();
      await expect.poll(() => packs(page), { timeout: 15000 }).toBeGreaterThanOrEqual(n + 10);   // Wavey no longer stops it
      await expect(button(page)).toHaveText('Stop');
      await button(page).click();

      await foil('dubbel').click();
      expect(await picked()).toEqual([]);   // none is allowed: it never stops for a foil
      await foil('holo').click();
      await page.reload();
      await expect(page.locator('[data-foil]')).toHaveCount(6);
      expect(await picked()).toEqual(['holo']);
      expect(await page.evaluate(() => window.MosjesAutoRun.rare({ id: 'gym', finish: 'holo' }))).toBe(false);   // the players' Auto button keeps its own stops
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    /* Gandalf, 30 Dec 2026: "make the autopacker be able to only stop on selected cards+foils (alyssa fissa fissa wavey only)". */
    test('Chosen cards: it stops only on the cards and foils you picked, and remembers them', async ({ page }, info) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await shop(page, true);
      const pull = (id, f) => page.evaluate(([i, x]) => {   // the last card of every pack is this one
        const S = window.MosjesStore;
        S._roll = S._roll || S.roll;
        S.roll = (p) => S._roll(p).map((c, n, l) => (n === l.length - 1 ? { ...c, id: i, finish: x } : { ...c, finish: 'normal' }));
      }, [id, f]);
      await pull('alyssa-bulldozer', 'wavey');
      await open(page);
      await page.locator('[data-stop=cards]').click();
      await expect(page.locator('[data-foil]:visible')).toHaveCount(0);
      await expect(button(page)).toBeDisabled();   // nothing picked: it would never stop
      await expect(why(page)).toHaveText('Pick a card first');
      await page.locator('[data-ao-q]').fill('alyssa fissa');
      await expect(page.locator('[data-add]')).toHaveCount(1);
      await page.screenshot({ path: info.outputPath('search.png') });
      await page.locator('[data-add=alyssa-fissa-fissa]').click();
      await expect(page.locator('[data-add]')).toHaveCount(0);
      const row = page.locator('.ao-want[data-want=alyssa-fissa-fissa]');
      const on = () => row.locator('[data-want-foil][aria-pressed=true]');
      await expect(row).toContainText('Fissa Fissa');
      await expect(row.locator('[data-want-foil]')).toHaveText(['Holo', 'Confetti', 'Wavey']);   // no Fuzzy: this card never has it
      await expect(on()).toHaveText(['Wavey']);   // its highest foil to begin with
      expect(await page.evaluate(() => ['protector', window.MOSJES_DECK.cards.find((x) => x.altOf).id].map((id) => {   // a card's own foils, an Alt Art's foils
        const A = window.MosjesAutoCards, L = window.MosjesCopies.FINISHES;
        A.add(id); L.forEach((f) => { if (!A.has(id, f)) A.toggle(id, f); });
        const got = L.filter((f) => A.has(id, f)); A.drop(id); return got.join(' ');
      }))).toEqual(['holo confetti wavey coderegen', 'holo woozy grinna confetti wavey']);

      await button(page).click();
      await expect.poll(() => packs(page), { timeout: 15000 }).toBeGreaterThanOrEqual(10);   // another card in Wavey does not stop it
      await pull('protector', 'wavey');
      const n = await packs(page);
      await expect.poll(() => packs(page), { timeout: 15000 }).toBeGreaterThanOrEqual(n + 10);   // nor The Protector
      await pull('alyssa-fissa-fissa', 'holo');
      const m = await packs(page);
      await expect.poll(() => packs(page), { timeout: 15000 }).toBeGreaterThanOrEqual(m + 10);   // nor the right card in another foil
      await expect(button(page)).toHaveText('Stop');
      await pull('alyssa-fissa-fissa', 'wavey');
      await expect(why(page)).toHaveText('Wavey!');
      await expect(page.locator('.ao-hit .ao-card').first()).toContainText('Wavey');
      await page.screenshot({ path: info.outputPath('chosen.png') });

      await page.locator('[data-pack=frosty]').click();   // Alyssa is an Eclipse card
      await expect(row).toContainText('Not in Frosty');
      await expect(why(page)).toHaveText('Not in this booster');
      await expect(button(page)).toBeDisabled();
      await page.locator('[data-ao-q]').fill('jonko');
      await page.locator('[data-add]').first().click();
      await page.screenshot({ path: info.outputPath('two.png') });
      await page.reload();
      await expect(page.locator('.ao-want')).toHaveCount(2);
      await expect(on()).toHaveText(['Wavey']);
      await row.locator('[data-drop]').click();
      await expect(page.locator('.ao-want')).toHaveCount(1);
      await page.locator('[data-stop=any]').click();   // back to any card: the four foils as before
      await expect(page.locator('[data-foil]:visible')).toHaveCount(6);   // Trippy and Grinna came with the Alt Arts
      await expect(button(page)).toBeEnabled();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}

test('leaving the screen stops it', async ({ page }) => {
  await shop(page, true);
  await finish(page, null);
  await open(page);
  await button(page).click();
  await page.locator('.app-back').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'store');
  const left = await me(page);
  await page.waitForTimeout(2000);
  expect(await me(page)).toEqual(left);
});

test('it stops when the coins are gone, and never spends more than you have', async ({ page }) => {
  await shop(page, false, { coins: 1600 });   // no godmode: it would top the coins up
  await page.evaluate(() => { window.MosjesCardIndex.canSee = () => true; location.hash = '#auto-open'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'auto-open');
  await finish(page, null);
  await button(page).click();
  await expect(why(page)).toHaveText('Not enough coins', { timeout: 15000 });
  await expect(button(page)).toBeDisabled();
  expect((await me(page)).coins).toBe(50);
  expect((await me(page)).opened).toBe(6);   // 5 for 1250, then 1 for 300
});

test('it stops before the save gets too big', async ({ page }) => {
  await shop(page, true);
  await finish(page, null);
  await page.evaluate(() => { const S = window.MosjesStore; S.saveMax = S.saveSize() + 7 * 5 * 150 + 100; });   // room for 7 packs
  await open(page);
  await button(page).click();
  await expect(why(page)).toHaveText('Save almost full: sell some cards', { timeout: 15000 });
  await expect(button(page)).toBeDisabled();
  /* A card you never had also adds a few bytes of bookkeeping: small next to the 148 KB under the real limit. */
  const over = await page.evaluate(() => window.MosjesStore.saveSize() - window.MosjesStore.saveMax);
  expect(over).toBeLessThan(4000);
  expect((await me(page)).opened).toBeLessThan(12);
});

test('without admin there is no button, the address goes to the Shop and no key starts it', async ({ page }) => {
  await shop(page, false);
  await expect(page.locator('.booster').first()).toBeVisible();
  await expect(page.locator('.ao-door, a[href="#auto-open"]')).toHaveCount(0);
  const before = await me(page);
  await page.evaluate(() => { location.hash = '#auto-open'; });
  await expect(page).toHaveURL(/#store$/);
  await expect(page.locator('body')).toHaveAttribute('data-route', 'store');
  await expect(page.locator('.ao-panel')).toHaveCount(0);
  for (const key of ['Space', 'a', 's', 'Enter', 'Escape']) await page.keyboard.press(key);
  await page.waitForTimeout(1200);
  expect(await me(page)).toEqual(before);
});

/* Gandalf, 27 Dec 2026: "i cant open more cards while i have like 2k left". His unopened packs of another booster kept every
   free place, so the opener would not buy. It opens what it buys at once: only the real room counts. */
test('unopened packs of another booster do not stop it while there is room', async ({ page }) => {
  await shop(page, true, { packs: { frosty: 40 } });
  await finish(page, null);
  await page.evaluate(() => { const S = window.MosjesStore; S.saveMax = S.saveSize() + 30 * 5 * 150 + 100; });   // room for 30 packs, 40 wait
  await open(page);
  await expect(page.locator('.ao-panel [data-pack=frosty]')).toHaveText('Frosty ×40');   // which booster the Shop count is about
  await expect(page.locator('.ao-panel [data-pack=obby-crew]')).toHaveText('Eclipse');
  await expect(button(page)).toBeEnabled();
  await button(page).click();
  await expect(why(page)).toHaveText('Save almost full: sell some cards', { timeout: 25000 });
  const m = await me(page);
  expect(m.opened).toBeGreaterThanOrEqual(15);   // a card you never had takes a little extra room
  expect(m.packs).toEqual({ frosty: 40 });   // still there, nothing half bought
  expect(await page.evaluate(() => window.MosjesStore.saveSize() - window.MosjesStore.saveMax)).toBeLessThan(4000);   // the same bookkeeping as above
});
