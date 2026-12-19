// Gandalf (20 Dec 2026): "add a sell cards next to it if nothing is your fancy". On the pack haul screen a "Sell cards"
// button sits next to "To collection" and "Open another": it sells every card from that pack (NEW ones too) at the shop's
// raw-copy price (MosjesSellRaw.price), after one "Sell these N cards for X coins?" check.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const IDS = ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'energy-physical'];

async function haul(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 2 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  await page.evaluate((ids) => { window.MosjesStore.roll = () => ids.map((id) => ({ id, finish: 'normal' })); }, IDS);
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('reveal');
  await page.locator('#screen [data-do=all]').click();
  await expect(page.locator('#screen .haul-act [data-do=again]')).toBeVisible();
  return errors;
}

/* The pulled copies still in the save, the coins, and what the shop pays for them. */
const look = (page) => page.evaluate(() => {
  const res = window.MosjesPacks.state().res, p = window.MosjesSave.me();
  const kept = res.cards.filter((c) => window.MosjesCopies.list(p, c.id).some((x) => x.uid === c.uid)).length;
  const price = res.cards.reduce((s, c) => s + window.MosjesSellRaw.price(c.id, c), 0);
  return { kept, coins: p.coins, price, uids: res.cards.map((c) => c.uid) };
});

for (const [name, size] of [['phone', { viewport: { width: 412, height: 915 } }], ['phone 360', { viewport: { width: 360, height: 780 } }],['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }]]) test.describe(name, () => {
test.use(size);

test('Sell cards sells the whole pack for the shop price after one check', async ({ page }) => {
  const errors = await haul(page);
  const sell = page.locator('#screen .haul-act [data-do=packsell]');
  await expect(sell).toHaveText('Sell cards');
  const before = await look(page);
  expect(before.kept).toBe(5);
  expect(before.uids.every(Boolean)).toBe(true);
  if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/pack-sell-' + page.viewportSize().width + '.png' }); }

  // Cancel first: nothing changes.
  await sell.click();
  const box = page.locator('.mk-confirm');
  await expect(box.locator('h3')).toHaveText('Sell these 5 cards for ' + before.price + ' coins?');
  await box.locator('[data-c=no]').click();
  expect((await look(page)).kept).toBe(5);

  await sell.click();
  await box.locator('[data-c=yes]').click();
  await expect.poll(async () => (await look(page)).kept).toBe(0);
  const after = await look(page);
  expect(after.coins).toBe(before.coins + before.price);
  await expect(page.locator('#screen .haul-act [data-do=packsell]')).toHaveCount(0);   // sold: no second sale
  await expect(page.locator('#screen .rip-status')).toContainText('Sold');
  await expect(page.locator('#screen .haul-act [data-do=again]')).toBeVisible();
  if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/pack-sold-' + page.viewportSize().width + '.png' }); }
  expect(errors).toEqual([]);
});

test('the three haul buttons stay on one line and are big enough to tap', async ({ page }) => {
  await haul(page);
  const boxes = await page.locator('#screen .haul-act .btn').evaluateAll((bs) => bs.map((b) => {
    const r = b.getBoundingClientRect();
    const t = document.createRange(); t.selectNodeContents(b.firstChild);   // the label's own text: one line, never cut
    return { top: Math.round(r.top), h: r.height, right: r.right, fits: b.scrollWidth <= b.clientWidth + 1, lines: t.getClientRects().length };
  }));
  expect(boxes.length).toBe(3);
  const vw = page.viewportSize().width;
  for (const b of boxes) { expect(b.h).toBeGreaterThanOrEqual(44); expect(b.fits).toBe(true); expect(b.lines).toBe(1); expect(b.right).toBeLessThanOrEqual(vw); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  if (vw >= 1000) expect(new Set(boxes.map((b) => b.top)).size).toBe(1);
});
});
