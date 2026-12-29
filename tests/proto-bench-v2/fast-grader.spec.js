// Bench v2 fast grader (Gandalf, 21 Dec 2026): a third speed paid with 1 fast ticket and no coins. Since 22 Dec it is Instant
// ("the fast tickets but 0min"), never takes a grading spot, and the tickets come from a spliff (js/app/spliff.js).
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

test('Slab a card shows Instant next to the others; a ticket sends it back at once for 0 coins', async ({ page }) => {
  const { id, errors } = await start(page, 25);
  await page.goto(URL + '#slabs-grade');
  await page.locator('#screen [data-pick="' + id + '"]').click();
  await expect(page.locator('#screen .seal-foot .btn')).toHaveCount(3);
  await expect(fastIn(page, '.seal-foot')).toHaveText(/Instant · 1 ticket/);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/fast-grader-options.png' });
  await fastIn(page, '.seal-foot').click();
  await expect(page.locator('#screen .sent-text .eyebrow')).toHaveText('Instant grading');
  const after = await page.evaluate((key) => ({ coins: window.MosjesSave.me().coins, g: window.MosjesSlabs.grading(), t: JSON.parse(localStorage.getItem(key)) }), await page.evaluate(() => window.MosjesTicketStore.KEY));
  expect(after.coins).toBe(5000);
  expect(after.g[0].fast).toBe(true);
  expect(after.g[0].fee).toBe(0);
  expect(after.g[0].back - after.g[0].sent).toBe(0);
  expect(after.t.used).toBe(1);
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen .ft-row [data-tickets-left]')).toHaveText('24');
  await expect(page.locator('#screen .gr-express')).toHaveText('Instant');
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

test('the Collection pop-up has Instant too; with no tickets nothing is sent and it says why', async ({ page }) => {
  const { id, errors } = await start(page, 0);
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + id + '"]').first().click();
  await expect(fastIn(page, '.coll-cond')).toHaveText(/Instant · 1 ticket/);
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

test('Instant never takes a grading spot: with 3 cards at the grader a ticket still sends (Gandalf, 22 Dec)', async ({ page }) => {
  const { id, errors } = await start(page, 5);
  const r = await page.evaluate(async (id) => {
    const S = window.MosjesSlabs, out = [];
    window.MosjesSave.changeMe((p) => { for (let i = 0; i < 3; i++) window.MosjesCopies.add(p, id, 'normal'); });
    for (let i = 0; i < 3; i++) out.push(!!(await S.send(id, 0, { speed: 'regular' })).error);
    out.push((await S.send(id, 0, { speed: 'regular' })).error || '');
    out.push((await S.send(id, 0, { speed: 'fast' })).error || 'sent');
    return out;
  }, id);
  expect(r.slice(0, 3)).toEqual([false, false, false]);
  expect(r[3]).toMatch(/grading slots are full/);
  expect(r[4]).toBe('sent');
  expect(errors).toEqual([]);
});

for (const small of [false, true]) for (const phone of [false, true]) test('A spliff: the leaf (or +50 on the Vault) opens PayPal in the game, a paid order is filed for the check, never tickets by itself (' + (small ? '€1,33' : '€4,20') + (phone ? ', phone)' : ')'), async ({ page }) => {
  if (phone) await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await start(page, 0, true);
  await page.evaluate(() => {
    window.__claims = [];
    window.MosjesCoffee.PAYPAL = 'test-spliff';
    window.MosjesSpliff.on = () => true;
    window.MosjesSpliff.claim = async (id) => { window.__claims.push(id); };
    window.__waits = 0; window.MosjesSpliff.wait = (p) => { window.__waits++; window.__got = p.tickets; };   // looks for the Comets boost after paying
    window.paypal = { Buttons: (o) => ({ render: async (el) => {
      el.insertAdjacentHTML('beforeend', '<button class="btn" data-fake-pp>PayPal</button>');
      el.querySelector('[data-fake-pp]').addEventListener('click', () => { o.createOrder({}, { order: { create: (x) => { window.__paid = x.purchase_units[0].amount.value; } } }); o.onApprove({ orderID: 'ORDER12345678' }, { order: { capture: async () => ({ status: 'COMPLETED' }) } }); });
    } }) };
    window.MosjesSave.cloud = Object.assign({}, window.MosjesSave.cloud, { uid: () => 'u1' });
    window.Shell.showNow('slabs');
  });
  await expect(page.locator('#screen .ft-row [data-ft-buy]')).toHaveText('🌿 +50');
  await page.locator(phone ? '#screen [data-ft-buy]' : '.dash-top a[data-coffee=top]').click();
  await expect(page.locator('.mk-confirm h3')).toHaveText('🌿 Buy me a spliff');
  await expect(page.locator('.mk-confirm')).toContainText('€4,20');
  await expect(page.locator('.mk-confirm')).toContainText('50 Instant gradings');
  await expect(page.locator('.mk-confirm')).toContainText('a Comets boost');
  await expect(page.locator('.mk-confirm [data-c]')).toHaveCount(1);   // only Close: PayPal's buttons pay
  await expect(page.locator('.sp-pack')).toHaveText([/€4,20.*50 Instant gradings and a Comets boost/, /€1,33.*7 free signatures and 15 Instant gradings$/]);
  await expect(page.locator('.sp-pack[aria-pressed=true]')).toContainText('€4,20');
  if (small) await page.locator('.sp-pack', { hasText: '€1,33' }).click();
  await expect(page.locator('.sp-pack[aria-pressed=true]')).toHaveCount(1);
  await expect(page.locator('.sp-pack[aria-pressed=true]')).toContainText(small ? '€1,33' : '€4,20');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/' + (phone ? 'phone' : 'desktop') + (small ? '-small' : '') + '.png' });
  await page.locator('.mk-confirm [data-fake-pp]').click();
  await expect(page.locator('#toast')).toContainText(small ? 'Your 7 free signatures and 15 Instant gradings arrive soon' : 'Your 50 Instant gradings and a Comets boost arrive soon');
  await expect(page.locator('.mk-confirm')).toHaveCount(0);
  expect(await page.evaluate(() => window.__claims)).toEqual(['ORDER12345678']);
  expect(await page.evaluate(() => window.MosjesSpliffExtras.waiting())).toEqual(small ? ['ORDER12345678'] : []);
  expect(await page.evaluate(() => [window.__waits, window.__got, window.__paid])).toEqual([1, small ? 15 : 50, small ? '1.33' : '4.20']);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem(window.MosjesTicketStore.KEY)).bought)).toBe(0);
  expect(errors).toEqual([]);
});

test('The small spliff: its extras come once the check says paid, once only, and a refused payment gives nothing', async ({ page }) => {
  const { errors } = await start(page, 0, true);
  const r = await page.evaluate(async () => {
    const X = window.MosjesSpliffExtras, S = window.MosjesSave, docs = {}, have = () => [S.me().stats.freeSigns | 0, S.me().packs.duure | 0];
    X.read = async (id) => { if (!docs[id]) throw new Error('denied'); return docs[id]; };
    const out = [], base = have(), diff = () => have().map((n, i) => n - base[i]);
    X.remember('A'); X.remember('B');
    docs.B = { done: false };
    await X.collect(); out.push([diff(), X.waiting()]);
    docs.A = { done: true, result: 'paid', signs: 7 }; docs.B = { done: true, result: 'refused' };
    await Promise.all([X.collect(), X.collect()]); await X.collect(); out.push([diff(), X.waiting()]);
    X.remember('C'); docs.C = { done: true, result: 'paid', duure: 7 };
    await X.collect(); out.push([diff(), X.waiting()]);
    return out;
  });
  expect(r).toEqual([[[0, 0], ['A', 'B']], [[7, 0], []], [[7, 7], []]]);
  await expect(page.locator('.gift-pop')).toContainText('Thank you for the spliff');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/present.png' });
  await page.locator('.gift-pop .gift-btns [data-do=open]').click();
  await expect(page.locator('.gift-pop h2')).toHaveText('7 free signatures');
  await expect(page.locator('.gift-pop .gift-art')).toBeVisible();
  if (SHOTS) { await page.waitForTimeout(1800); await page.screenshot({ path: SHOTS + '/present-open.png' }); }
  await page.locator('.gift-pop [data-do=close]').click();
  await page.locator('.gift-pop .gift-btns [data-do=open]').click();
  await expect(page.locator('.gift-pop h2')).toHaveText('7 Duure packs');
  if (SHOTS) { await page.waitForTimeout(1800); await page.screenshot({ path: SHOTS + '/present-duure.png' }); }
  expect(errors).toEqual([]);
});
