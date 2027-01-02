// Gandalf, 9 Dec 2026: the Traded Slab from Daggoe Van Obby is a grade 10, so it gets a "No." like any 10: the first
// Traded Jeffrey is No. 1, the second No. 2 ... Since 2 Jan 2027 it is numbered with the card's Wavey 10s, on one list
// (js/market/toppers.js): a Traded Slab No. 1 is THE Wavey No. 1, so the first Wavey 10 from a pack is No. 2.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trader-no
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* A new player on this device, in the weekend, trades for his first request and gets the Traded Slab. */
async function tradeAs(page, name, stop) {
  return page.evaluate(async ([name, stop]) => {
    const S = window.MosjesSave, M = window.MarketService;
    if (S.me()) S.logout();
    S.create(name);
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    const h = window.MosjesRuil.hours(M.now());
    if (!h.open) await M.dev.jump(h.opensAt - M.now() + 3600e3);
    const r = (await M.ruilVisit()).requests[0];
    const finish = r.upTo ? 'dubbel' : r.finishes.length > 1 ? 'holo' : r.finishes[0];
    const dear = r.upTo ? r.cards.slice().sort((a, b) => window.MosjesMarketPrices.value(b, 10, 'dubbel') - window.MosjesMarketPrices.value(a, 10, 'dubbel')) : r.cards;
    const ids = [];
    S.changeMe((p) => {
      for (let i = 0; i < r.count; i++) {
        const id = name[0].toLowerCase() + 'g' + i;
        ids.push(id);
        p.slabs.push({ id, cardId: dear[i % dear.length], grade: 10, finish, holo: finish !== 'normal', at: 1000 + i, cert: 900 + i, topper: { no: 1, of: 1 },
          scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } });
      }
    });
    if (stop) return { ready: true };   // the player stands ready: he has not traded yet
    const got = await M.ruilTrade(0, ids);
    return { error: got.error, prize: r.prize, slab: got.slab && { cardId: got.slab.cardId, grade: got.slab.grade, ruil: !!got.slab.ruil, cert: got.slab.cert, topper: got.slab.topper } };
  }, [name, !!stop]);
}

/* The same player grades a Wavey 10 of `cardId` with the game's own send → reveal. */
async function gradeWavey(page, name, cardId) {
  return page.evaluate(async ([name, id]) => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    if (S.me()) S.logout();
    S.create(name);
    S.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 };
      p.coins = 10000;
      C.add(p, id, 'wavey');
      const list = p.copies[id];
      list[list.length - 1].scores = C.scoresFor(10, Math.random);
    });
    const sent = (await window.MosjesSlabs.send(id, S.me().copies[id].length - 1)).sent;
    window.MosjesSlabs.rush(sent.id);
    const g = await window.MosjesSlabs.reveal(sent.id);
    return { grade: g.grade, ruil: !!g.ruil, topper: g.topper };
  }, [name, cardId]);
}

test('the Traded Slab of one card: first one No. 1, second No. 2, third No. 3; own certs', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.evaluate(async () => { await window.MarketService.dev.reset(); });
  const a = await tradeAs(page, 'Gandalf'), b = await tradeAs(page, 'Coert'), c = await tradeAs(page, 'Marloes');
  for (const t of [a, b, c]) expect(t.error).toBeUndefined();
  expect([a, b, c].map((t) => t.slab.cardId)).toEqual([a.prize, a.prize, a.prize]);
  expect([a, b, c].map((t) => t.slab.ruil && t.slab.grade)).toEqual([10, 10, 10]);
  expect([a, b, c].map((t) => t.slab.topper && t.slab.topper.no)).toEqual([1, 2, 3]);
  expect(new Set([a, b, c].map((t) => t.slab.cert)).size).toBe(3);
});

// Gandalf, 2 Jan 2027: "buying a wavey 10 no. 1 also counts as 1 wavey, and no. 1 shouldn't be pullable from packs anymore".
test('a Traded Slab and a Wavey 10 from a pack share one row of numbers', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.evaluate(async () => { await window.MarketService.dev.reset(); });
  const a = await tradeAs(page, 'Gandalf');
  const own = await gradeWavey(page, 'Coert', a.prize);
  const b = await tradeAs(page, 'Marloes');
  const again = await gradeWavey(page, 'Jeroen', a.prize);
  expect(a.slab.topper.no).toBe(1);
  expect(own).toMatchObject({ grade: 10, ruil: false, topper: { no: 2 } });
  expect(b.slab.topper.no).toBe(3);
  expect(again.topper.no).toBe(4);
});

test('the slab page counts a Traded Slab as a Wavey 10 too', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.evaluate(async () => { await window.MarketService.dev.reset(); });
  const a = await tradeAs(page, 'Gandalf');
  await page.evaluate(() => window.MosjesSlabs.open(window.MosjesSave.me().slabs.find((s) => s.ruil).id));
  const chips = () => page.locator('.pop-box .pop-tens li').evaluateAll((l) => l.map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
  await expect(page.locator('.pop-box .pop-tens li')).toHaveCount(6);
  expect(await chips()).toEqual(['COMMON 0', 'HOLO 0', 'CONFETTI 0', 'WAVEY 1', 'FUZZY 0', 'TRADED SLAB 1']);
  await expect(page.locator('.pop-box li.here')).toContainText('Traded Slab');
  await gradeWavey(page, 'Coert', a.prize);
  await page.evaluate(() => window.MosjesSlabs.open(window.MosjesSave.me().slabs[0].id));
  await expect(page.locator('.pop-box .pop-tens li')).toHaveCount(6);
  expect((await chips())[3]).toBe('WAVEY 2');
});

/* Traded Slabs from before 2 Jan stand on a list of their own, with their No. printed: those numbers are taken too. */
test('a No. 1 traded before the lists were joined is taken: a pack gives No. 2', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.evaluate(async () => { await window.MarketService.dev.reset(); window.MosjesMarketWorld.load().toppers['fps-coert_ruil_vissa'] = ['old1']; });
  const next = () => page.evaluate(() => window.MarketService.nextNo({ cardId: 'fps-coert', grade: 10, finish: 'wavey' }));
  expect(await next()).toEqual({ no: 2 });
  expect((await gradeWavey(page, 'Coert', 'fps-coert')).topper.no).toBe(2);
  expect(await next()).toEqual({ no: 3 });
  expect(await page.evaluate(() => window.MosjesMarketWorld.load().toppers['fps-coert_vissa'][0])).toBe('old1');
});

// Gandalf, 9 Dec (screenshot): the "You get" slab on the Daggoe page read "Traded Slab" where every slab reads "Cert … · No. …".
test('the slab label of a Traded Slab reads like any slab: the preview says New cert · the next No., the real one Cert · its No.', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.evaluate(async () => { await window.MarketService.dev.reset(); });
  await tradeAs(page, 'Gandalf');   // takes No. 1
  await page.evaluate(() => window.Shell.go('slabs'));
  const mine = page.locator('.mslab').filter({ has: page.locator('.sl-no') }).first();
  await expect(mine.locator('.sl-text small')).toHaveText(/^Cert \d{5} · No\. 1$/);
  await page.evaluate(() => window.MosjesSave.logout());
  await tradeAs(page, 'Coert', true);
  await page.evaluate(() => window.Shell.go('trader'));
  await expect(page.locator('.tr-prize .sl-text small')).toHaveText('New cert · No. 2');
  await expect(page.locator('.tr-prize')).not.toContainText('Traded Slab');
  if (process.env.SHOT_DIR) { await page.setViewportSize({ width: 395, height: 800 }); await page.locator('.tr-prize').scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_DIR + '/youget-phone.png' }); }
});

// Gandalf, 1 Jan 2027 (screenshot): five slabs with a No. 1 read "Together they sell for 158.123", and Daggoe answered "140185. He wants
// at least 150000": his own check left out what a low No. adds (js/market/low-no.js, 26 Dec). He counts what the screen counts.
test('Daggoe counts the No. of a slab too: what the screen adds up is enough for the trade', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.MosjesSave.reset());
  await page.evaluate(async () => { await window.MarketService.dev.reset(); });
  await tradeAs(page, 'Gandalf', true);
  const plain = await page.evaluate(() => {
    const P = window.MosjesMarketPrices, W = window.MosjesMarketWorld;
    const all = P.cards().map((c) => ({ id: c.id, v: P.sellFor(W.price(c.id, 10, 'wavey'), 10, 'wavey') })).sort((a, b) => b.v - a.v);
    const sum = (i) => all.slice(i, i + 5).reduce((t, x) => t + x.v, 0);
    const at = all.findIndex((_, i) => sum(i) < 145000);   // too little without their No., enough with it (a No. 1 is half as much more)
    window.MosjesSave.changeMe((p) => { p.slabs = all.slice(at, at + 5).map((x, i) => ({ id: 'low' + i, cardId: x.id, grade: 10, finish: 'wavey', holo: true, at: 1000 + i, cert: 950 + i,
      topper: { no: 1, of: 1 }, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } })); });
    return sum(at);
  });
  expect(plain).toBeGreaterThan(100000);
  expect(plain).toBeLessThan(150000);
  await page.evaluate(() => window.Shell.go('trader'));
  await page.locator('[data-pick]').click();
  for (let i = 0; i < 5; i++) await page.locator('.tr-tick[data-slab="low' + i + '"]').click();
  expect(+(await page.locator('[data-total]').textContent()).replace(/\./g, '')).toBeGreaterThanOrEqual(150000);
  await page.locator('[data-next]').click();
  await page.locator('[data-give]').click();
  await expect(page.locator('.tr-won, .mk-msg')).toBeVisible();
  await expect(page.locator('.mk-msg')).toHaveCount(0);
  await expect(page.locator('.tr-won .mslab')).toBeVisible();
  if (process.env.SHOT_DIR) { await page.waitForTimeout(500); await page.screenshot({ path: process.env.SHOT_DIR + '/traded.png' }); }
  const after = await page.evaluate(() => window.MosjesSave.me().slabs.map((s) => !!s.ruil));
  expect(after).toEqual([true]);
});
