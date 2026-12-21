// Bench v2 fast grader (Gandalf, 21 Dec 2026): a third speed, Fast · 10 minutes, paid with 1 fast ticket and no coins.
// €1 = 25 tickets, paid with a free bank link; Gandalf presses Paid on his Slab Vault (js/app/fast-tickets.js).
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/fast-grader.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });

async function start(page, tickets, off) {
  const errors = [];
  // Hidden for everyone since 21 Dec (config tickets.on: false); these tests switch it on before the app boots.
  if (!off) await page.addInitScript(() => window.addEventListener('DOMContentLoaded', () => { window.MosjesMarketConfig.tickets.on = true; }));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const id = await page.evaluate((tickets) => {
    const S = window.MosjesSave, d = window.MOSJES_DECK.cards.find((c) => !c.foilOnly);
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      window.MosjesCopies.add(p, d.id, 'normal'); window.MosjesCopies.add(p, d.id, 'normal');
    });
    localStorage.setItem(window.MosjesTicketStore.KEY, JSON.stringify({ bought: tickets, used: 0, asks: [] }));
    return d.id;
  }, tickets);
  return { id, errors };
}
const fastIn = (page, where) => page.locator('#screen ' + where + ' [data-speed="fast"], #screen ' + where + ' [data-do="fast"]');

test('Off for everyone (Gandalf, 21 Dec: "hide it for now"): no Fast button, no tickets row', async ({ page }) => {
  const { id, errors } = await start(page, 25, true);
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen .slab-cta [data-do="grade"]')).toBeVisible();
  await expect(page.locator('#screen [data-ft]')).toHaveCount(0);
  await page.goto(URL + '#slabs-grade');
  await page.locator('#screen [data-pick="' + id + '"]').click();
  await expect(page.locator('#screen .seal-foot .btn')).toHaveCount(2);
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + id + '"]').first().click();
  await expect(page.locator('#screen .coll-cond [data-speed]')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('Slab a card shows Fast next to the others; a ticket sends it back in 10 minutes for 0 coins', async ({ page }) => {
  const { id, errors } = await start(page, 25);
  await page.goto(URL + '#slabs-grade');
  await page.locator('#screen [data-pick="' + id + '"]').click();
  await expect(page.locator('#screen .seal-foot .btn')).toHaveCount(3);
  await expect(fastIn(page, '.seal-foot')).toHaveText(/Fast · 10 minutes · 1 ticket/);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/fast-grader-options.png' });
  await fastIn(page, '.seal-foot').click();
  await expect(page.locator('#screen .sent-text .eyebrow')).toHaveText('Fast grading');
  const after = await page.evaluate((key) => ({ coins: window.MosjesSave.me().coins, g: window.MosjesSlabs.grading(), t: JSON.parse(localStorage.getItem(key)) }), await page.evaluate(() => window.MosjesTicketStore.KEY));
  expect(after.coins).toBe(5000);
  expect(after.g[0].fast).toBe(true);
  expect(after.g[0].fee).toBe(0);
  expect(Math.round((after.g[0].back - after.g[0].sent) / 60000)).toBe(10);
  expect(after.t.used).toBe(1);
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen .ft-row [data-tickets-left]')).toHaveText('24');
  await expect(page.locator('#screen .gr-express')).toHaveText('Fast');
  expect(errors).toEqual([]);
});

test('Vault at 1920 with many slabs: the tickets sit in the Slab a card row, no stretched card (Gandalf, 21 Dec)', async ({ page }) => {
  const { id, errors } = await start(page, 25);
  await page.evaluate((id) => window.MosjesSave.changeMe((p) => {
    for (let i = 0; i < 8; i++) p.slabs.push({ id: 's' + i, cardId: id, grade: 9, at: i, cert: 100 + i, finish: 'normal', scores: { centering: 9, corners: 9, surface: 9, print: 9 } });
  }), id);
  await page.evaluate(() => { localStorage.setItem('mosjes.market.dev', '1'); return window.MosjesTicketStore.ask('Coert', 1); });
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen .slab-cta .ft-row [data-tickets-left]')).toHaveText('25');
  await expect(page.locator('#screen .ft-asks li')).toHaveText(/Coert · €1/);
  const box = await page.locator('#screen .ft-row').boundingBox();
  expect(box.height).toBeLessThan(140);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/fast-tickets-vault.png' });
  expect(errors).toEqual([]);
});

test('the Collection pop-up has Fast too; with no tickets nothing is sent and it says why', async ({ page }) => {
  const { id, errors } = await start(page, 0);
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + id + '"]').first().click();
  await expect(fastIn(page, '.coll-cond')).toHaveText(/Fast · 10 minutes · 1 ticket/);
  await fastIn(page, '.coll-cond').click();
  await expect(page.locator('#screen .coll-cond [data-send-why]')).toHaveText('You have no fast tickets.');
  expect(await page.evaluate(() => window.MosjesSlabs.grading().length)).toBe(0);
  expect(errors).toEqual([]);
});

test('Done after paying in the bank app: the request is sent, it says so, and it is on the Paid list (Gandalf, 21 Dec: "pressing done does nothing")', async ({ page }) => {
  const { errors } = await start(page, 0);
  await page.evaluate(() => { window.MosjesMarketConfig.tickets.url = 'https://example.com/pay'; localStorage.setItem('mosjes.market.dev', '1'); });
  await page.evaluate(() => window.Shell.go('slabs'));
  await page.locator('#screen [data-ft-buy]').click();
  await page.locator('.mk-confirm [data-c="yes"]').click();   // paid on the phone's bank app, never tapped Pay here
  await expect(page.locator('#toast')).toContainText('Gandalf adds your tickets');
  await expect(page.locator('#screen .ft-asks li')).toHaveText(/Gandalf · €1/);
  expect(errors).toEqual([]);
});

test('buying: Pay files a request; Gandalf presses Paid and 25 tickets arrive', async ({ page, context }) => {
  const { errors } = await start(page, 0);
  await page.evaluate(() => { window.MosjesMarketConfig.tickets.url = 'https://example.com/pay'; localStorage.setItem('mosjes.market.dev', '1'); });
  await context.route('https://example.com/**', (r) => r.fulfill({ body: 'paid' }));
  await page.evaluate(() => { location.hash = '#slabs'; });
  await page.evaluate(() => window.Shell.go('slabs'));
  await page.locator('#screen [data-ft-buy]').click();
  const tab = context.waitForEvent('page');
  await page.locator('.mk-confirm [data-ft-pay]').click();
  await (await tab).close();
  await page.locator('.mk-confirm [data-c="yes"]').click();
  await expect(page.locator('#screen .ft-asks li')).toHaveText(/Gandalf · €1/);
  await page.locator('#screen [data-ft-paid]').click();
  await expect(page.locator('#screen .ft-row [data-tickets-left]')).toHaveText('25');
  await expect(page.locator('#screen .ft-asks')).toBeHidden();
  expect(errors).toEqual([]);
});
