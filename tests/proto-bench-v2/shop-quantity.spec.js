// Bench v2 Shop: buy any number of packs (Gandalf, 14 Dec 2026). Tap a booster → − / number / + (or the x5 deal) → Buy. Only exactly 5 is cheaper.
// Run: BENCH_PORT=5587 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs shop-quantity
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function player(page, coins) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((c) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { p.coins = c; p.ledger = { days: {} }; });
  }, coins);
  await page.goto(URL + '#store');
  await page.reload();
  await expect.poll(() => route(page)).toBe('store');
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const route = (page) => page.evaluate(() => window.Shell.current());
const tile = (page, id) => page.locator('#screen .booster[data-pack=' + id + ']');
const pop = (page) => page.locator('.buy-pop');
const field = (page) => page.locator('.buy-pop .qty-n');
const buyBtn = (page) => page.locator('.buy-pop [data-c=yes]');
const plus = (page) => page.getByRole('button', { name: 'One pack more' });
const minus = (page) => page.getByRole('button', { name: 'One pack less' });
const deal = (page) => page.locator('.buy-pop .qty-deal');
const openPop = async (page, id = 'obby-crew') => { await tile(page, id).locator('[data-do=buy]').click(); await expect(pop(page)).toBeVisible(); };
/* Count the coin changes with reason 'pack' (the ledger tells every one of them to its listeners). */
const spy = (page) => page.evaluate(() => { window.__packPays = []; window.MosjesLedger.on((p, ev) => { if (ev.kind === 'pack') window.__packPays.push(ev.coins); }); });
const pays = (page) => page.evaluate(() => window.__packPays);
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}

for (const [n, cost] of [[1, 100], [5, 400], [7, 700], [12, 1200]]) {
  test('Buy ' + n + ': costs ' + cost + ', adds ' + n + ' packs, one ledger entry, no XP yet', async ({ page }) => {
    const errors = await player(page, 5000);
    const xp = (await me(page)).xp?.total || 0;
    await spy(page);
    await openPop(page);
    await expect(field(page)).toHaveValue('1');
    await expect(buyBtn(page)).toHaveText('Buy · 100');
    await field(page).click();
    await page.keyboard.type(String(n));
    await expect(field(page)).toHaveValue(String(n));
    await expect(buyBtn(page)).toHaveText('Buy · ' + cost);
    await expect(deal(page)).toHaveAttribute('aria-pressed', String(n === 5));
    await buyBtn(page).click();
    await expect.poll(() => route(page)).toBe('packs');
    const p = await me(page);
    expect(p.coins).toBe(5000 - cost);
    expect(p.packs).toEqual({ 'obby-crew': n });
    expect(await pays(page)).toEqual([-cost]);
    expect(Object.values(p.ledger.days).map((d) => d.by.pack)).toEqual([-cost]);
    expect(p.xp?.total || 0).toBe(xp);   // XP comes when a pack is opened, as before
    await expect(page.locator('#screen .open-hd')).toContainText(n + ' left');
    expect(errors).toEqual([]);
  });
}

test('+ and −: the price follows; 10 costs 1000 (no discount), only 5 is 400', async ({ page }) => {
  const errors = await player(page, 5000);
  await openPop(page);
  await expect(minus(page)).toBeDisabled();
  const seen = ['Buy · 100'];
  for (let i = 2; i <= 10; i++) { await plus(page).click(); seen.push(await buyBtn(page).innerText()); }
  expect(seen.map((s) => +s.replace(/\D/g, ''))).toEqual([100, 200, 300, 400, 400, 600, 700, 800, 900, 1000]);
  await minus(page).click();
  await expect(field(page)).toHaveValue('9');
  await expect(buyBtn(page)).toHaveText('Buy · 900');
  expect(errors).toEqual([]);
});

test('Typed numbers are kept between 1 and what you can pay, at most 99', async ({ page }) => {
  const errors = await player(page, 750);
  await openPop(page);
  await field(page).fill('150');
  await expect(field(page)).toHaveValue('7');   // 750 coins
  await expect(buyBtn(page)).toHaveText('Buy · 700');
  await expect(plus(page)).toBeDisabled();
  await field(page).fill('0');
  await expect(buyBtn(page)).toHaveText('Buy · 100');
  await field(page).fill('');
  await field(page).blur();
  await expect(field(page)).toHaveValue('1');
  await field(page).fill('a-3x');
  await expect(field(page)).toHaveValue('3');
  await field(page).press('Enter');                          // closes the keyboard, never buys
  await expect(pop(page)).toBeVisible();
  await pop(page).locator('[data-c=no]').click();
  await expect(pop(page)).toHaveCount(0);
  expect((await me(page)).coins).toBe(750);
  expect((await me(page)).packs).toEqual({});

  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 100000; }));
  await openPop(page);
  await field(page).fill('500');
  await expect(field(page)).toHaveValue('99');
  await expect(buyBtn(page)).toHaveText('Buy · 9900');
  expect(await page.evaluate(() => [0, 100, 2.5, -1].map((n) => !!window.MosjesStore.buy('obby-crew', n).error))).toEqual([true, true, true, true]);
  expect((await me(page)).coins).toBe(100000);
  expect(errors).toEqual([]);
});

test('The shelf shows only one price per pack; the x5 deal is one tap in the popup', async ({ page }) => {
  const errors = await player(page, 500);
  await expect(page.locator('#screen .booster button')).toHaveCount(3);
  await expect(page.locator('#screen .shop-packs')).not.toContainText('save');
  await expect(page.locator('#screen .shop-packs')).not.toContainText('400');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-shelf-phone.png' });
  await spy(page);
  await openPop(page, 'frosty');
  await expect(deal(page)).toContainText('×5');
  await expect(deal(page)).toContainText('400');
  await expect(deal(page)).toContainText('save 100');
  await expect(deal(page)).toHaveAttribute('aria-pressed', 'false');
  expect((await deal(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await field(page).click();             // with the keyboard up, one tap on the deal still works
  await deal(page).click();
  await expect(field(page)).toHaveValue('5');
  await expect(buyBtn(page)).toHaveText('Buy · 400');
  await expect(deal(page)).toHaveAttribute('aria-pressed', 'true');
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-deal-phone.png' });
  await expect(plus(page)).toBeDisabled();                     // 500 coins: 6 would cost 600
  await minus(page).click();
  await expect(deal(page)).toHaveAttribute('aria-pressed', 'false');
  await deal(page).click();
  await buyBtn(page).click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).coins).toBe(100);
  expect((await me(page)).packs).toEqual({ frosty: 5 });
  expect(await pays(page)).toEqual([-400]);
  expect(errors).toEqual([]);
});

test('Duure has no 5-deal: 5 costs 2500', async ({ page }) => {
  const errors = await player(page, 3000);
  await openPop(page, 'duure');
  await expect(deal(page)).toHaveCount(0);
  await field(page).fill('5');
  await expect(buyBtn(page)).toHaveText('Buy · 2500');
  await buyBtn(page).click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await me(page)).coins).toBe(500);
  expect((await me(page)).packs).toEqual({ duure: 5 });
  expect(errors).toEqual([]);
});

test('Not enough coins: the Buy button is off and says so; the x5 deal is off too', async ({ page }) => {
  const errors = await player(page, 50);
  await openPop(page);
  await expect(deal(page)).toBeDisabled();
  await expect(buyBtn(page)).toHaveText('Not enough coins');
  await expect(buyBtn(page)).toBeDisabled();
  await expect(plus(page)).toBeDisabled();
  await expect(minus(page)).toBeDisabled();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-qty-poor.png' });
  await buyBtn(page).click({ force: true });
  await expect(pop(page)).toBeVisible();
  expect((await me(page)).coins).toBe(50);
  expect((await me(page)).packs).toEqual({});
  expect(errors).toEqual([]);
});

test('12 bought at once give the same opening XP as 12 bought one by one (daily booster cap)', async ({ page }) => {
  await player(page, 5000);
  const xp = await page.evaluate(() => {
    const S = window.MosjesSave, St = window.MosjesStore;
    const run = (buy) => {
      S.changeMe((p) => { p.coins = 5000; p.packs = {}; delete p.xp; });
      buy();
      for (let i = 0; i < 12; i++) St.open('obby-crew');
      return S.me().xp.day.booster;
    };
    return { bulk: run(() => St.buy('obby-crew', 12)), single: run(() => { for (let i = 0; i < 12; i++) St.buy('obby-crew', 1); }),
      cap: window.MosjesSinks.level.xp.boosterDayMax };
  });
  expect(xp.bulk).toBe(xp.cap);
  expect(xp.bulk).toBe(xp.single);
});

test('Phone: the popup fits, big buttons; 99 packs open one after another', async ({ page }) => {
  const errors = await player(page, 20000);
  await openPop(page);
  await field(page).fill('7');
  await noSideScroll(page);
  for (const b of await pop(page).locator('button:visible').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-qty-phone.png' });
  await field(page).fill('99');
  await buyBtn(page).click();
  await expect.poll(() => route(page)).toBe('packs');
  await expect(page.locator('#screen .open-hd')).toContainText('99 left');
  await noSideScroll(page);
  await page.locator('#screen [data-do=rip]').click();
  await page.locator('#screen [data-do=all]').click();
  await expect(page.locator('#screen')).toHaveAttribute('data-step', 'summary');
  await expect(page.locator('#screen [data-do=again]')).toContainText('98 left');
  await noSideScroll(page);
  await page.goto(URL + '#store');
  await expect(page.locator('#screen .mypacks')).toContainText('98 unopened packs');
  await noSideScroll(page);
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Popup: 12 packs, Escape closes without buying', async ({ page }) => {
    const errors = await player(page, 5000);
    await openPop(page);
    await field(page).fill('12');
    await expect(buyBtn(page)).toHaveText('Buy · 1200');
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-twelve-desktop.png' });
    await deal(page).click();
    await expect(buyBtn(page)).toHaveText('Buy · 400');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-qty-desktop.png' });
    await page.keyboard.press('Escape');
    await expect(pop(page)).toHaveCount(0);
    expect((await me(page)).coins).toBe(5000);
    expect(errors).toEqual([]);
  });
});

/* ---------- "See the cards" (14 Dec 2026): which cards a booster can give ---------- */
const names = (page) => page.locator('.pc-list li').evaluateAll((els) => els.map((e) => e.dataset.card).sort());
/* What the game itself can roll from a pack: every card it gives a chance above 0. */
const canDrop = (page, id) => page.evaluate((p) => window.MOSJES_DECK.cards.filter((c) => window.MosjesStore.chance(p, c.id) > 0).map((c) => c.id).sort(), id);
const notCut = (page) => page.locator('.pc-list li').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis').map((e) => e.textContent));

test('See the cards: each booster lists exactly what it can give; Back returns to the same number', async ({ page }) => {
  const errors = await player(page, 5000);
  await expect(page.locator('#screen .shop-packs .see-cards')).toHaveCount(0);   // the shelf stays pack + price
  for (const id of ['obby-crew', 'frosty', 'duure']) {
    await openPop(page, id);
    await field(page).fill('3');
    await page.locator('.buy-pop .see-cards').click();
    await expect(page.locator('.pc-list')).toBeVisible();
    await expect(buyBtn(page)).toBeHidden();
    expect(await names(page)).toEqual(await canDrop(page, id));
    await expect(page.locator('.pc-list li[data-card=protector]')).toContainText('The Protector ✦ only Holo, Confetti or Wavey');
    await expect(page.locator('.pc-list')).not.toContainText('%');
    expect(await notCut(page)).toEqual([]);
    await noSideScroll(page);
    if (SHOTS && id === 'obby-crew') await page.screenshot({ path: SHOTS + '/shop-cards-phone.png' });
    expect(await page.locator('.pc-list').evaluate((l) => { l.scrollTop = l.scrollHeight; return l.scrollTop > 0; })).toBe(true);   // scrolls inside the popup
    const back = await page.locator('.buy-pop .pc-back').boundingBox();
    expect(back.y + back.height).toBeLessThanOrEqual(844);
    await page.locator('.buy-pop .pc-back').click();
    await expect(field(page)).toHaveValue('3');
    await expect(page.locator('.pc-list')).toBeHidden();
    await pop(page).locator('[data-c=no]').click();
  }
  expect((await me(page)).coins).toBe(5000);
  expect(errors).toEqual([]);
});

test('See the cards on the opening screen: the free daily pack and an unopened booster', async ({ page }) => {
  const errors = await player(page, 500);
  await page.locator('#screen [data-do=claim]').click();
  await expect.poll(() => route(page)).toBe('packs');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-sealed-phone.png' });
  await page.locator('#screen .see-cards').click();
  await expect(page.locator('.cards-pop h3')).toHaveText('Free Daily Pack');
  expect(await names(page)).toEqual(await canDrop(page, 'free-weekly'));
  await expect(page.locator('.cards-pop [data-c=no]')).toBeHidden();
  await page.locator('.cards-pop [data-c=yes]').click();
  await expect(page.locator('.cards-pop')).toHaveCount(0);
  await page.locator('#screen [data-do=rip]').click();           // the pack still opens as before
  await page.locator('#screen [data-do=all]').click();
  await expect(page.locator('#screen')).toHaveAttribute('data-step', 'summary');
  expect(errors).toEqual([]);
});

test.describe('Card list 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Fits the screen and scrolls inside', async ({ page }) => {
    const errors = await player(page, 500);
    await openPop(page, 'duure');
    await page.locator('.buy-pop .see-cards').click();
    const box = await page.locator('.buy-pop section').boundingBox();
    expect(box.height).toBeLessThanOrEqual(1080);
    expect(await notCut(page)).toEqual([]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/shop-cards-desktop.png' });
    await page.keyboard.press('Escape');
    await expect(pop(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
