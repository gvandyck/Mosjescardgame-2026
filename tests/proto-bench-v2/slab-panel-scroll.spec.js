// Bench v2 "Slab a card": the send buttons are always on screen (Gandalf, 17 Dec: with 13 copies the panel was taller than
// the window, so he had to scroll the whole card list to its end before the buttons came into view).
// Run: BENCH_PORT=5583 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slab-panel-scroll
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* One of every card, and many copies of one Mosje (13, like his) and of one Piecie (41). */
async function open(page, ids) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((list) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      window.MOSJES_DECK.cards.forEach((c) => { if (!c.foilOnly) window.MosjesCopies.add(p, c.id, 'normal'); });
      list.forEach(([id, n]) => { for (let i = 1; i < n; i++) window.MosjesCopies.add(p, id, i === n - 1 ? 'holo' : 'normal'); });
      p.deck = p.copies[list[0][0]].slice(0, 3).map((c) => c.uid);   // like a real save: the deck note and its swap buttons show too
    });
  }, ids);
  await page.goto(URL + '#slabs-grade');
  return errors;
}
const firstTwo = (page) => page.evaluate(() => Object.keys(window.MosjesEngine.defs).map((id) => window.MosjesEngine.def(id))
  .filter((d) => !d.foilOnly).sort((a, b) => a.number - b.number).slice(0, 2).map((d) => d.id));

const SIZES = [['full-hd', 1920, 1080, false], ['browser-window', 1920, 900, false], ['laptop', 1366, 700, false], ['phone', 412, 820, true]];
for (const [name, width, height, isMobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
    test('the send buttons and the picked copy are on screen without scrolling', async ({ page }) => {
      await page.goto(URL);
      const [a, b] = await firstTwo(page);
      const errors = await open(page, [[a, 13], [b, 41]]);
      for (const [id, last] of [[a, 12], [b, 40]]) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.locator('#screen [data-pick="' + id + '"]').dispatchEvent('click');
        await page.waitForTimeout(400);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-' + (last + 1) + '.png' });
        await expect(page.locator('[data-do=seal]')).toBeInViewport({ ratio: 1 });
        await expect(page.locator('[data-do=express]')).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.cond-look')).toBeInViewport({ ratio: 1 });
        const chip = (n) => page.locator('.cond-copies [data-copy="' + n + '"]');
        await expect(chip(last), 'the best copy is picked and in view').toHaveAttribute('aria-pressed', 'true');
        await expect(chip(last)).toBeInViewport({ ratio: 0.9 });

        // Picking another copy keeps the list of copies where it was.
        const top = () => page.locator('.cond-copies').evaluate((e) => e.scrollTop);
        const was = await top();
        await chip(last - 1).click();
        await expect(chip(last - 1)).toHaveAttribute('aria-pressed', 'true');
        expect(Math.abs(await top() - was)).toBeLessThan(2);

        // Nothing hides the buttons (the phone's menu sits under them), and half-way down the list they are still there.
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
        for (const what of ['seal', 'express']) {
          await expect(page.locator('[data-do=' + what + ']')).toBeInViewport({ ratio: 1 });
          expect(await page.locator('[data-do=' + what + ']').evaluate((e) => {
            const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 4));
          })).toBe(true);
        }
      }
      // The foil tags of the cards behind the panel stay behind it (Gandalf, 17 Dec, on his phone).
      const peeking = await page.evaluate(() => {
        const panel = document.querySelector('.seal-panel'), r = panel.getBoundingClientRect();
        const tag = document.querySelector('.pick .fin-tag');
        tag.style.cssText = 'position:fixed;left:' + (r.x + 40) + 'px;top:' + (r.y + 40) + 'px;pointer-events:auto';
        const b = tag.getBoundingClientRect();
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return tag === hit || tag.contains(hit);
      });
      expect(peeking, 'a foil tag on top of the panel').toBe(false);
      expect(errors).toEqual([]);
    });
  });
}

/* Gandalf, 17 Dec, on his Pixel 8 Pro: "There seems no way to close this on mobile." With Chrome's bars the page is about
   412 x 630: the panel covered the list, so the picked card (the only way to unpick) was behind it. */
test.describe('phone window with Chrome\'s bars', () => {
  test.use({ viewport: { width: 412, height: 630 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  test('the panel has a ×, leaves a row of cards in view, and only the copies scroll', async ({ page }) => {
    test.setTimeout(60000);
    page.setDefaultTimeout(8000);
    await page.goto(URL);
    const [a, b] = await firstTwo(page);
    const errors = await open(page, [[a, 26], [b, 2]]);
    await page.evaluate((id) => window.MosjesSave.changeMe((p) => { p.deck = [p.copies[id][0].uid, p.copies[id][2].uid]; }), a);
    await page.reload();
    const panel = page.locator('.seal-panel'), close = panel.getByRole('button', { name: 'Close', exact: true });
    const height = async () => (await panel.boundingBox()).height;
    const shot = (n) => SHOTS && page.screenshot({ path: SHOTS + '/phone-630-' + n + '.png' });
    const pick = (id) => page.locator('#screen [data-pick="' + id + '"]');
    await expect(panel).toBeVisible();
    await shot('nothing-picked');
    const idle = await height();

    await pick(a).tap({ position: { x: 40, y: 40 } });
    await expect(pick(a)).toHaveAttribute('aria-pressed', 'true');
    await shot('picked');
    const row = await pick(a).boundingBox(), box = await panel.boundingBox();
    expect.soft(idle, 'nothing picked: a small panel').toBeLessThan(130);
    expect.soft(row.y + row.height, 'the first row of cards is whole above the panel').toBeLessThanOrEqual(box.y);
    await expect(close).toBeInViewport({ ratio: 1 });
    const x = await close.boundingBox();
    expect(Math.min(x.width, x.height)).toBeGreaterThanOrEqual(44);

    // Nothing but the list of copies scrolls, for a loose copy and for one in the deck; every button is whole.
    for (const n of [25, 0]) {
      await page.locator('.cond-copies [data-copy="' + n + '"]').dispatchEvent('click');
      await expect(page.locator('.cond-copies [data-copy="' + n + '"]')).toBeInViewport({ ratio: 1 });
      await shot('copy-' + (n + 1));
      expect(Math.abs(await height() - box.height), 'the panel keeps its height').toBeLessThan(2);
      expect(await panel.evaluate((e) => [...e.querySelectorAll('*')].filter((c) => /auto|scroll/.test(getComputedStyle(c).overflowY) && c.scrollHeight > c.clientHeight).map((c) => c.className))).toEqual(['cond-copies']);
      for (const btn of await panel.locator('.seal-foot button').all()) {
        await expect(btn).toBeInViewport({ ratio: 1 });
        expect(await btn.evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
      }
    }

    // Further down the list: tapping another card picks that one, and × gives the list back where it was.
    await page.evaluate(() => window.scrollTo(0, 900));
    const other = await page.evaluate(() => [...document.querySelectorAll('.pick')].find((e) => { const r = e.getBoundingClientRect(); return r.top > 10 && r.top < 230; }).dataset.pick);
    const r = await pick(other).boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + 20);
    await expect(pick(other)).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.scrollY)).toBe(900);
    await shot('one-copy');
    await close.tap();
    await expect(page.locator('.pick[aria-pressed=true]')).toHaveCount(0);
    await expect(close).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(900);
    expect(Math.abs(await height() - idle)).toBeLessThan(2);
    expect(errors).toEqual([]);
  });
});

/* Gandalf, 17 Dec: Android's Back button closes the panel first; only the next Back leaves the page. */
test.describe('the Back button', () => {
  const start = async (page) => {
    page.setDefaultTimeout(8000);
    await page.goto(URL);
    const [a, b] = await firstTwo(page);
    const errors = await open(page, [[a, 3], [b, 2]]);
    await page.goto(URL + '#slabs');
    await page.locator('#screen [data-do=grade]').first().click();
    await expect(page.locator('.seal-panel')).toBeVisible();
    return { a, b, errors, pick: (id) => page.locator('#screen [data-pick="' + id + '"]') };
  };
  const none = (page) => expect(page.locator('.pick[aria-pressed=true]')).toHaveCount(0);
  const at = (page, hash) => expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);
  const back = (page) => page.evaluate(() => history.back());

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 412, height: 630 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    test('closes the panel at the same scroll position, then leaves', async ({ page }) => {
      const { a, b, pick, errors } = await start(page);
      await pick(a).click();
      await pick(b).click({ position: { x: 40, y: 40 } });   // another card: still one Back to close
      await page.evaluate(() => window.scrollTo(0, 700));
      await back(page);
      await none(page);
      await at(page, '#slabs-grade');
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.scrollY)).toBe(700);
      await back(page);
      await at(page, '#slabs');
      expect(errors).toEqual([]);
    });
    test('after ×, sending, or going away with the panel open, no Back press does nothing', async ({ page }) => {
      const { a, b, pick, errors } = await start(page);
      const closed = () => expect.poll(() => page.evaluate(() => !(history.state && history.state.backClose))).toBe(true);
      // ×, with the list scrolled since the pick
      await pick(a).click();
      await page.evaluate(() => window.scrollTo(0, 700));
      await page.locator('.seal-x').click();
      await none(page); await closed();
      await page.waitForTimeout(200);
      expect(await page.evaluate(() => window.scrollY)).toBe(700);
      // × and at once another card: that one stays picked, and Back still closes it
      await page.evaluate(([x, y]) => { const q = (s) => document.querySelector(s); q('[data-pick="' + x + '"]').click(); q('.seal-x').click(); q('[data-pick="' + y + '"]').click(); }, [a, b]);
      await page.waitForTimeout(300);
      await expect(pick(b)).toHaveAttribute('aria-pressed', 'true');
      await back(page);
      await none(page);
      await at(page, '#slabs-grade');
      // away by the menu and Back: nothing is picked, and the next Back leaves
      await pick(a).click({ position: { x: 40, y: 40 } });
      await page.evaluate(() => { location.hash = 'collection'; });
      await at(page, '#collection');
      await back(page);
      await at(page, '#slabs-grade');
      await none(page); await closed();
      // sent to grading: Back leaves the page at once
      await pick(a).click({ position: { x: 40, y: 40 } });
      await page.locator('[data-do=seal]').click();
      await expect(page.locator('.sent-page')).toBeVisible();
      await closed();
      await back(page);
      await at(page, '#slabs');
      expect(errors).toEqual([]);
    });
  });
  test.describe('on a desktop', () => {
    test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
    test('leaves the page as before: the panel covers nothing there', async ({ page }) => {
      const { a, pick } = await start(page);
      await pick(a).click();
      await back(page);
      await at(page, '#slabs');
    });
  });
});
