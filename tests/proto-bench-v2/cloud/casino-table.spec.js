// Dikke Sp*n together: two players at the shared table, on the emulator. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { join, wipe, go, saved, pwned, bad, plant } from './emu.js';
let open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { await Promise.all(open.map((c) => c.close())); open = []; });

const inside = (page) => page.frameLocator('#casino');
const coins = (page) => page.evaluate(() => MosjesCasino.wallet.coins());
/* [won, lost] for the two casino trophies (29 Dec 2026). */
const tally = (page) => page.evaluate(() => { MosjesCasinoWallet.flush(); const c = MosjesTrophyCount.casino(MosjesSave.me()); return [c.won, c.lost]; });
async function sit(page) {
  await go(page, 'casino/roulette');
  await inside(page).locator('.btn.mode').click();
  await expect(inside(page).locator('.chair.me')).toBeVisible();
}

test('both see each other’s chips, one spin counts for both, and everybody pays out their own', async ({ browser }) => {
  const [a, b] = [await join(browser, open, 'gan@test.nl', 'Gandalf'), await join(browser, open, 'san@test.nl', 'Sander')];
  await sit(a); await expect(inside(a).locator('.chair.me .says')).toHaveText('Nobody else here yet');
  await sit(b);
  await expect(inside(a).locator('.chair.f0 b')).toHaveText('Sander'); await expect(inside(b).locator('.chair.f0 b')).toHaveText('Gandalf');
  await inside(a).locator('.kind.physical').click(); await inside(b).locator('.kind.digital').click();
  await expect(inside(b).locator('.kind.physical .chip.f0')).toHaveText('20'); await expect(inside(a).locator('.kind.digital .chip.f0')).toHaveText('20');
  const before = [await coins(a), await coins(b)];
  await inside(a).locator('#go').click();
  await expect(inside(b).locator('.chair.f0 .says')).toHaveText('Ready'); expect(await coins(a)).toBe(before[0] - 20);
  if (process.env.SHOT) await b.screenshot({ path: process.env.SHOT + '-choosing.png' });
  await inside(b).locator('#go').click();
  await expect(inside(a).locator('.chair.me .says')).toHaveText(/^(Wins|Loses) /, { timeout: 15000 }); await expect(inside(b).locator('.chair.me .says')).toHaveText(/^(Wins|Loses) /);
  if (process.env.SHOT) await a.screenshot({ path: process.env.SHOT + '-result.png' });
  const says = async (p) => [await inside(p).locator('.chair.me .says').textContent(), await inside(p).locator('.chair.f0 .says').textContent()];
  const [sa, sb] = [await says(a), await says(b)]; expect(sa).toEqual([sb[1], sb[0]]);
  const won = (s) => (/^Wins/.test(s) ? 60 : 0);
  expect([await coins(a), await coins(b)]).toEqual([before[0] - 20 + won(sa[0]), before[1] - 20 + won(sb[0])]);
  /* Leaving gives up the seat; the coins are in the save. */
  await go(b, 'dashboard'); await expect(inside(a).locator('.chair.f0')).toHaveCount(0);
  await saved(b); expect(await b.evaluate(() => MosjesSave.me().coins)).toBe(before[1] - 20 + won(sb[0]));
  expect([...a.errors, ...b.errors]).toEqual([]);
});

test('who leaves after Ready gets the chips back, and a strange name stays text', async ({ browser, request }) => {
  const a = await join(browser, open, 'gan@test.nl', 'Gandalf'), before = await coins(a);
  await plant(request, 'benchTables/spin', { v: 1, n: 2, at: 1, by: 'x', spunAt: 0, last: {}, seats: { x: { name: bad('n').slice(0, 20), pic: bad('p'), bets: { zero: 5, [bad('b')]: 5 }, n: 2, ready: false, readyAt: null, at: Date.now() + 60000 } } });
  await sit(a); await expect(inside(a).locator('.chair.f0')).toBeVisible();
  await inside(a).locator('.kind.physical').click(); await inside(a).locator('#go').click();
  await expect(inside(a).locator('.chair.me .says')).toHaveText(/^Ready, spins in /); expect(await coins(a)).toBe(before - 20);
  await go(a, 'dashboard'); await expect.poll(() => coins(a)).toBe(before); expect(await tally(a)).toEqual([0, 0]); expect(await pwned(a)).toEqual([]);
});

test('Caribbean Stud: the same cards on both phones, everybody chooses, and the cards open together', async ({ browser }) => {
  const [a, b] = [await join(browser, open, 'gan@test.nl', 'Gandalf'), await join(browser, open, 'san@test.nl', 'Sander')], both = [a, b];
  await go(a, 'casino/stud'); await inside(a).locator('.btn.mode').click(); await expect(inside(a).locator('.chair.me')).toBeVisible();
  /* The other one sees who sits there before joining. */
  await go(b, 'casino/stud'); await expect(inside(b).locator('.btn.mode')).toHaveText('Join Gandalf'); await inside(b).locator('.btn.mode').click(); await expect(inside(b).locator('.chair.me')).toBeVisible();
  for (const p of both) await expect(inside(p).locator('.chair.f0')).toBeVisible();
  const before = [await coins(a), await coins(b)], cards = (l) => l.locator('.pcf b').evaluateAll((all) => all.map((x) => x.textContent + x.innerHTML.slice(-60)));
  for (const p of both) await inside(p).locator('#go').click();
  for (const p of both) await expect(inside(p).locator('#go')).toContainText('Raise 40', { timeout: 20000 });
  const hand = (p, i) => cards(inside(p).locator('.ctable .hand').nth(i));
  expect(await hand(a, 0)).toEqual(await hand(b, 0)); expect(await hand(a, 1)).not.toEqual(await hand(b, 1));
  await inside(a).locator('#go').click();
  await expect(inside(b).locator('.chair.f0 .says')).toHaveText('Raises'); await expect(inside(a).locator('.chair.f0 .says')).toHaveText('Choosing');
  await expect(inside(a).locator('.note')).toHaveText('Waiting for the others'); await expect(inside(b).locator('.chair.f0 .pc.down')).toHaveCount(5);
  if (process.env.SHOT) { await b.screenshot({ path: process.env.SHOT + '-stud-choose.png' }); await b.setViewportSize({ width: 390, height: 844 }); await b.screenshot({ path: process.env.SHOT + '-stud-choose-phone.png' }); }
  await inside(b).locator('#side button').click();
  await expect(inside(a).locator('.chair.f0 .says')).toHaveText('Loses 20', { timeout: 15000 }); await expect(inside(b).locator('.chair.me .says')).toHaveText('Loses 20', { timeout: 15000 });
  await expect(inside(b).locator('.chair.f0 .pc.down')).toHaveCount(0); expect(await cards(inside(b).locator('.chair.f0 .fhand'))).toEqual(await hand(a, 1));
  if (process.env.SHOT) { await a.screenshot({ path: process.env.SHOT + '-stud-end.png' }); await b.screenshot({ path: process.env.SHOT + '-stud-end-phone.png' }); }
  const says = await inside(a).locator('.chair.me .says').textContent(); expect(await inside(b).locator('.chair.f0 .says').textContent()).toBe(says);
  const got = /^Wins ([\d,]+)/.exec(says); expect([await coins(a), await coins(b)]).toEqual([before[0] - 60 + (got ? +got[1].replace(/,/g, '') : 0), before[1] - 20]);
  expect(await tally(b)).toEqual([0, 20]); const mine = await tally(a); expect(mine[0] - mine[1]).toBe(await coins(a) - before[0]);
  /* The next hand comes at once when both are ready again. */
  for (const p of both) { await expect(inside(p).locator('#go')).toContainText('Ready 20', { timeout: 15000 }); await inside(p).locator('#go').click(); }
  for (const p of both) await expect(inside(p).locator('#go')).toContainText('Raise 40', { timeout: 15000 });
  /* Who leaves without choosing loses the bet; the other one plays on. */
  await go(a, 'dashboard'); await expect.poll(() => tally(a)).toEqual([mine[0], mine[1] + 20]); await inside(b).locator('#go').click(); await expect(inside(b).locator('#go')).toContainText('Ready 20', { timeout: 20000 });
  expect([...a.errors, ...b.errors]).toEqual([]);
});
