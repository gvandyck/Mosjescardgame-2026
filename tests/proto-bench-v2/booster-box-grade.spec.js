// Bench v2: "Grade" on the opened booster box (Gandalf, 15 Dec 2026): sends exactly the free card to the grader, from this screen.
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'v2.booster-box-grade'
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

/* A player with `after` coins left over once the box is open (animations off), who already had another copy of the same card. */
async function opened(page, after, opts = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#store');
  await page.reload();
  await page.evaluate(async ([c, queue, anim]) => {
    const S = window.MosjesSave, id = 'arcade';
    window.UI.animSetting(anim);
    S.changeMe((p) => { p.coins = 99999; });
    for (let i = 0; i < queue; i++) { S.changeMe((p) => { window.MosjesCopies.add(p, 'gym', 'normal'); }); await window.MosjesSlabs.send('gym', 0); }
    S.changeMe((p) => { window.MosjesCopies.add(p, id, 'wavey'); p.coins = 10000 + c; });
    window.MosjesStore.pickWeighted = () => window.MosjesStore.card(id);   // the free card is one they already have
    const buy = window.MosjesBox.buy;
    window.MosjesBox.buy = (...a) => { const r = buy(...a); window.__got = r.cards[0]; return r; };
  }, [after, opts.queue || 0, opts.anim || 'off']);
  await page.locator('[data-buybox=frosty]').click();
  await page.locator('.box-pop [data-c=yes]').click();
  return errors;
}
const grade = (page) => page.locator('.boxm-grade');
const pop = (page) => page.locator('.grade-pop');
const now = (page) => page.evaluate(() => {
  const p = window.MosjesSave.me(), g = window.__got;
  return { coins: p.coins, packs: p.packs.frosty, loose: window.MosjesCopies.list(p, g.id).map((c) => c.uid), got: g.uid, queue: window.MosjesSlabs.grading(),
    scores: g.scores, finish: g.finish, fee: window.MosjesSlabs.fee(g.id, g.finish) };
});

test('sends exactly the free card, not the other copies; back on the box, once only', async ({ page }) => {
  const errors = await opened(page, 5000);
  await expect(grade(page)).toHaveText('Grade');
  const a = await now(page);
  expect(a.loose).toContain(a.got);
  expect(a.loose.length, 'two copies of the same card').toBe(2);
  await grade(page).click();
  await expect(pop(page).locator('[data-do=seal]')).toHaveText('Send to grading · ' + a.fee + ' coins');
  await expect(pop(page).locator('[data-do=express]')).toHaveText('Express · 30 minutes · ' + a.fee * 3 + ' coins');
  await pop(page).locator('[data-do=seal]').evaluate((b) => { b.click(); b.click(); });   // a double tap
  await expect(pop(page)).toHaveCount(0);
  await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');
  await expect(grade(page)).toBeDisabled();
  await expect(grade(page)).toHaveText('At the graderBack in 12 h');
  const b = await now(page);
  expect(b.loose).toEqual(a.loose.filter((u) => u !== a.got));
  expect([b.coins, b.queue.length, b.queue[0].slab.finish, b.packs]).toEqual([a.coins - a.fee, 1, a.finish, 50]);
  expect(b.queue[0].slab.scores).toEqual(a.scores);
  await grade(page).evaluate((x) => x.click());
  await expect(pop(page)).toHaveCount(0);
  await page.locator('[data-box=open]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  expect(errors).toEqual([]);
});

test('Express: back in 30 minutes, three times the fee', async ({ page }) => {
  await opened(page, 5000);
  const a = await now(page);
  await grade(page).click();
  await pop(page).locator('[data-do=express]').click();
  await expect(grade(page)).toHaveText('At the graderBack in 30 min');
  expect((await now(page)).coins).toBe(a.coins - a.fee * 3);
});

test('cancel (button, Escape, beside it): nothing changes, the box stays; look closer', async ({ page }) => {
  const errors = await opened(page, 5000);
  const a = await now(page);
  for (const how of ['button', 'escape', 'beside']) {
    await grade(page).click();
    await page.locator('[data-gp=look]').click();
    await expect(page.locator('.cond-zoom')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.cond-zoom')).toHaveCount(0);
    await expect(pop(page)).toBeVisible();
    if (how === 'button') await page.locator('[data-gp=no]').click();
    if (how === 'escape') await page.keyboard.press('Escape');
    if (how === 'beside') await pop(page).click({ position: { x: 4, y: 4 } });
    await expect(pop(page)).toHaveCount(0);
    await expect(grade(page)).toBeEnabled();
  }
  expect(await now(page)).toEqual(a);
  await page.locator('[data-box=done]').click();
  await expect(page.locator('.boxm')).toHaveCount(0);
  expect(await page.evaluate(() => window.Shell.current())).toBe('store');
  expect(errors).toEqual([]);
});

test('too few coins: the same words as on Slab a card, nothing can be sent', async ({ page }) => {
  await opened(page, 10);
  const a = await now(page);
  await grade(page).click();
  await expect(pop(page).locator('[data-why]')).toHaveText('You need ' + a.fee + ' coins; you have 10.');
  await expect(pop(page).locator('[data-do=seal]')).toBeDisabled();
  await expect(pop(page).locator('[data-do=express]')).toBeDisabled();
});

test('a full grader: the same words as elsewhere, nothing can be sent', async ({ page }) => {
  await opened(page, 5000, { queue: 3 });
  await grade(page).click();
  await expect(pop(page).locator('[data-why]')).toContainText('All 3 grading slots are full.');
  await expect(pop(page).locator('[data-do=seal]')).toBeDisabled();
});

test('the grader cannot be reached: it says so, nothing is paid, you can try again', async ({ page }) => {
  await opened(page, 5000);
  const a = await now(page);
  await page.evaluate(() => { const M = window.MarketService; window.__claim = M.claimCert; M.claimCert = () => Promise.resolve({ error: 'No grader.' }); });
  await grade(page).click();
  await pop(page).locator('[data-do=seal]').click();
  await expect(pop(page).locator('[data-why]')).toHaveText('No grader.');
  expect(await now(page)).toEqual(a);
  await page.evaluate(() => { window.MarketService.claimCert = window.__claim; });
  await pop(page).locator('[data-do=seal]').click();
  await expect(grade(page)).toBeDisabled();
});

test('reload: unsent the card is just in the Collection, sent it is at the grader', async ({ page }) => {
  const uids = () => page.evaluate(() => [window.MosjesCopies.list(window.MosjesSave.me(), 'arcade').map((c) => c.uid), window.MosjesSlabs.grading().map((g) => g.slab.cardId)]);
  await opened(page, 5000);
  const a = await now(page);
  await grade(page).click();
  await page.reload();
  expect(await uids()).toEqual([a.loose, []]);
  await opened(page, 5000);
  const b = await now(page);
  await grade(page).click();
  await pop(page).locator('[data-do=seal]').click();
  await expect(grade(page)).toBeDisabled();
  await page.reload();
  expect(await uids()).toEqual([b.loose.filter((u) => u !== b.got), ['arcade']]);
});

test('with animations: only there once the card has turned over, also after a skip', async ({ page }) => {
  await opened(page, 5000, { anim: 'normal' });
  expect(await grade(page).evaluate((b) => !!b.closest('[inert]'))).toBe(true);
  await page.locator('.boxm').click({ position: { x: 20, y: 20 } });
  await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');
  await expect(grade(page)).toBeEnabled();
  await grade(page).click();
  await expect(pop(page)).toBeVisible();
});

for (const [w, h] of [[1920, 1080], [412, 780], [360, 640]]) {
  test.describe(w + ' wide', () => {
    test.use({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    test('Later, Open packs, Grade in one row of equal buttons; sending moves nothing and cuts no text', async ({ page }) => {
      await opened(page, 5000);
      await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');   // the Shop always plays in full (30 Dec)
      await page.waitForTimeout(700);
      const r = (s) => page.locator(s).first().boundingBox();
      let first;
      for (const step of ['before', 'sent']) {
        const row = await page.locator('.boxm-act .btn').evaluateAll((all) => all.map((b) => {
          const q = b.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(b); const x = t.getBoundingClientRect();
          return { what: b.dataset.box, x: q.x, y: q.y, w: q.width, h: q.height, fits: x.left >= q.left && x.right <= q.right && x.top >= q.top && x.bottom <= q.bottom };
        }));
        expect(row.map((b) => b.what)).toEqual(['done', 'open', 'grade']);
        for (const b of row) { expect(b.fits, b.what + ' ' + step).toBe(true); expect(b.y).toBe(row[0].y); expect(b.h).toBe(row[0].h); expect(b.w).toBeCloseTo(row[0].w, 1); }
        expect(row[0].h).toBeGreaterThanOrEqual(48);
        expect((row[0].x + row[2].x + row[2].w) / 2, 'the row is centred').toBeCloseTo(w / 2, 0);
        expect(row[2].y + row[2].h).toBeLessThanOrEqual(h);
        if (step === 'before') first = row; else expect(row).toEqual(first);
        if (step === 'sent') break;
        await grade(page).click();
        const p = await r('.grade-pop section');
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y + p.height).toBeLessThanOrEqual(h);
        await pop(page).locator('[data-do=seal]').click();
        await expect(grade(page)).toBeDisabled();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  });
}
