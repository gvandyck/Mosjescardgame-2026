// Gandalf, 15 Dec 2026: "also have a 'cancel grading' (no refund)". A card at the grader comes back as the same loose copy.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const ID = 'youri-speedrunner', SHOTS = process.env.SHOTS;
const SCORES = { centering: 9, corners: 8.5, surface: 10, print: 9.5, v: 3 };

/* Three cards at the grader: two Express, one normal. The first one sent is a Confetti with a known condition. */
async function fullGrader(page) {
  await page.goto(URL);
  await page.evaluate(async ({ ID, SCORES }) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: { [ID]: 1, arcade: 1, 'kannetje-melk': 1 },
        copies: { [ID]: [{ uid: 'mine', finish: 'confetti', scores: SCORES, got: 12345 }] } });
      window.MosjesCopies.sync(p);
      window.MosjesLedger.event(p, 'got-cards');   // their once-ever first copy XP, as when you open a pack
    });
    window.MosjesFlexRun.tick();
    await window.MosjesSlabs.send(ID, 0, { express: true });
    await window.MosjesSlabs.send('arcade', 0, { express: true });
    await window.MosjesSlabs.send('kannetje-melk', 0);
  }, { ID, SCORES });
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen .gr-item')).toHaveCount(3);
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const row = (page, name) => page.locator('#screen .gr-item', { hasText: name });
const yes = (page) => page.locator('.mk-confirm [data-c=yes]');
const no = (page) => page.locator('.mk-confirm [data-c=no]');

test('cancel: asks first, the same copy comes back, the slot is free, no coins and no count', async ({ page }) => {
  await fullGrader(page);
  const before = await me(page), fee = before.slabVault.grading[0].fee;
  expect(before.stats.graded).toBe(3);
  await expect(page.locator('#screen [data-cancel]')).toHaveCount(3);
  await expect(page.locator('#screen [data-do=grade]').first()).toBeDisabled();

  await row(page, 'Youri').locator('[data-cancel]').click();
  await expect(page.locator('.mk-confirm')).toContainText('comes back ungraded. The ' + fee + ' coins you paid are not refunded.');
  await expect(page.locator('.mk-confirm')).not.toContainText('8.5');
  await expect(no(page)).toHaveText('Keep grading');
  await expect(no(page)).toHaveClass(/primary/);
  await expect(no(page)).toBeFocused();
  await no(page).click();
  expect((await me(page)).slabVault.grading).toHaveLength(3);

  await row(page, 'Youri').locator('[data-cancel]').click();
  await yes(page).click();
  await expect(page.locator('#screen .gr-item')).toHaveCount(2);
  await expect(page.locator('#toast')).toContainText('is back in your collection.');
  await expect(page.locator('#screen [data-do=grade]').first()).toBeEnabled();
  await page.reload();
  const p = await me(page);
  expect(p.copies[ID]).toEqual([{ uid: 'mine', got: 12345, finish: 'confetti', scores: SCORES }]);
  expect(p.collection[ID]).toBe(1);
  expect(p.slabs).toEqual([]);
  expect([p.coins, p.stats.graded, p.xp]).toEqual([before.coins, 2, before.xp]);
  expect(p.ledger).toEqual(before.ledger);
});

test('sending and cancelling over and over earns nothing; a double cancel gives one card', async ({ page }) => {
  await fullGrader(page);
  const r = await page.evaluate(async (ID) => {
    const S = window.MosjesSave, M = window.MarketService, G = window.MosjesSlabs, first = G.grading()[0].id, xp = JSON.stringify(S.me().xp);
    const twice = await Promise.all([M.cancelGrading(first), M.cancelGrading(first)]);
    for (let i = 0; i < 5; i++) { const x = await G.send(ID, 0); await M.cancelGrading(x.sent.id); }
    const p = S.me();
    return { twice, count: p.collection[ID], uids: p.copies[ID].map((c) => c.uid), graded: p.stats.graded, sameXp: JSON.stringify(p.xp) === xp };
  }, ID);
  expect(r).toEqual({ twice: [{ cardId: ID }, { error: 'This card is not at the grader any more.' }], count: 1, uids: ['mine'], graded: 2, sameXp: true });
});

test('a second tab: the card is cancelled once', async ({ page, context }) => {
  await fullGrader(page);
  const other = await context.newPage();
  await other.goto(URL + '#slabs');
  for (const p of [page, other]) await row(p, 'Youri').locator('[data-cancel]').click();
  await yes(page).click();
  await yes(other).click();
  await expect(other.locator('#toast')).toContainText('not at the grader any more');
  await expect(other.locator('#screen .gr-item')).toHaveCount(2);
  expect((await me(page)).copies[ID]).toHaveLength(1);
});

test('finished while the question is open: not cancelled, you reveal it', async ({ page }) => {
  await fullGrader(page);
  await row(page, 'Youri').locator('[data-cancel]').click();
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabVault.grading[0].back = Date.now() - 1; }));
  await yes(page).click();
  await expect(page.locator('#toast')).toContainText('back from grading already');
  await expect(row(page, 'Youri').locator('[data-reveal]')).toBeVisible();
  await expect(row(page, 'Youri').locator('[data-cancel]')).toHaveCount(0);
  const p = await me(page);
  expect([p.slabVault.grading.length, p.collection[ID] || 0]).toEqual([3, 0]);
});

test('a card sent before this update (no uid kept) also comes back', async ({ page }) => {
  await fullGrader(page);
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { delete p.slabVault.grading[0].copy; }));
  await row(page, 'Youri').locator('[data-cancel]').click();
  await yes(page).click();
  await expect(page.locator('#screen .gr-item')).toHaveCount(2);
  const [c] = (await me(page)).copies[ID];
  expect(c).toMatchObject({ finish: 'confetti', scores: SCORES });
  expect(c.uid).toBeTruthy();
});

for (const [w, h] of [[1920, 1080], [412, 915], [360, 780]]) {
  test('fits at ' + w, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await fullGrader(page);
    for (const b of await page.locator('#screen [data-cancel]').all()) {
      const box = await b.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(w);
    }
    expect(await page.evaluate(() => [...document.querySelectorAll('.gr-text b')].every((b) => b.scrollWidth <= b.clientWidth + 1))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    await page.locator('#screen .grader').scrollIntoViewIfNeeded();
    if (SHOTS) await page.screenshot({ path: SHOTS + '/cancel-list-' + w + '.png' });
    await row(page, 'Youri').locator('[data-cancel]').click();
    for (const b of [yes(page), no(page)]) { const box = await b.boundingBox(); expect(box.x >= 0 && box.x + box.width <= w).toBe(true); }
    if (SHOTS) await page.screenshot({ path: SHOTS + '/cancel-ask-' + w + '.png' });
  });
}
