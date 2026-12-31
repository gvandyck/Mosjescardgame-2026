// Bench v2 "Track" a card in the real browser (Gandalf, 7 Dec 2026): track from All cards, the badge when it is for sale,
// stop from its sheet (31 Dec: the buttons say Hunt, the list is hunt-list.spec.js); the Weekend Trader and Trade offers (8 Dec); and what a device does with a message, on desktop
// Chrome, desktop Edge and Android Chrome. Screenshots: SHOT_DIR=<folder>.
import { test, expect, chromium, devices } from '@playwright/test';
import { createRequire } from 'node:module';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;

test('track a card, see it when it is for sale, stop again', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesMarketWorld.reset(); S.create('Gandalf');
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = 'market';
  });
  const tile = page.locator('#screen .mk-cell').first();
  await expect(tile).toBeVisible();
  const id = await tile.locator('.mk-tile').getAttribute('data-card');
  await tile.locator('[data-track]').click();
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-choose.png' });
  await page.locator('.mk-confirm label', { hasText: 'Loose cards' }).click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await expect(tile.locator('[data-track]')).toHaveText('Hunting');
  expect(await page.evaluate((c) => window.MosjesTrack.get(c), id)).toEqual({ slabs: true, loose: false, off: [] });

  await page.evaluate((cardId) => {
    const W = window.MosjesMarketWorld, st = W.load();
    st.stock.push({ id: 't1', cardId, grade: 9, finish: 'holo', holo: true, scores: window.MosjesCopies.scoresFor(9, Math.random), cert: 1, at: W.now(), inAt: W.now() });
    W.save(); location.hash = 'collection';
  }, id);
  await expect(page.locator('.dnav a[href="#market"] .trk-dot').first()).toHaveText('1');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-badge.png' });
  await page.evaluate(() => { location.hash = 'market'; });
  await page.locator('.mk-kinds [data-kind=hunt]').click();
  await expect(page.locator('#screen .mk-cell')).toHaveText(/1 slab/);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-board.png' });
  await page.locator('#screen .mk-cell [data-card]').click();
  await expect(page.locator('.mk-card-page [data-track]')).toHaveText('Hunting');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-card.png' });
  await page.evaluate(() => { location.hash = 'market'; });
  await page.locator('#screen .mk-cell [data-track]').click();
  await page.locator('.mk-confirm [data-stop]').click();
  await expect(page.locator('#screen .mk-cell')).toHaveCount(0);
  await expect(page.locator('.dnav a[href="#market"] .trk-dot')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Daggoe Van Obby’s card and your Trade offers count too; the sender works out the same visit', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const { prize, other, week } = await page.evaluate(async () => {
    const S = window.MosjesSave, M = window.MarketService;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    await M.dev.reset();
    window.MosjesMarketConfig.npcs.boosterEveryDays = 1e9;
    const h = window.MosjesRuil.hours(M.now());
    if (!h.open) await M.dev.jump(h.opensAt - M.now() + 3600e3);
    const prize = (await M.ruilVisit()).requests[0].prize;
    const other = window.MosjesMarketPrices.cards().find((c) => c.id !== prize && !c.foilOnly).id;
    const W = window.MosjesMarketWorld, st = W.load(), now = W.now();
    S.changeMe((p) => { p.slabs.push({ id: 'give', cardId: other, grade: 10, finish: 'holo', holo: true, cert: 7, at: now, scores: window.MosjesCopies.scoresFor(10, Math.random) }); });
    st.stock = []; st.listings = []; st.deals = []; st.loose = {};
    st.offers[S.me().id] = { week: window.MosjesMarketTime.cycleKey(now, window.MosjesMarketConfig.cycle), made: true, list: [{ id: 't1', ask: 'give', askCard: other, askGrade: 10, askFinish: 'holo',
      get: { cardId: other, grade: 9, finish: 'holo', scores: window.MosjesCopies.scoresFor(9, Math.random) }, giveValue: 1, getValue: 1, coins: 0, at: now, ends: now + 3600e3 }] };
    W.save();
    await window.MosjesTrack.set(prize, { slabs: true, loose: false, off: [] });
    await window.MosjesTrack.set(other, { slabs: true, loose: false, off: [] });
    location.hash = 'market';
    return { prize, other, week: h.week };
  });
  await page.locator('.mk-kinds [data-kind=hunt]').click();
  const row = (id) => page.locator('#screen .mk-cell:has([data-card="' + id + '"])');
  await expect(row(prize)).toHaveText(/At Daggoe Van Obby/);
  await expect(row(other)).toHaveText(/In your Trade offers/);
  await row(other).locator('[data-card]').click();
  await expect(page.locator('.trk-at')).toHaveText('In your Trade offers');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/track-offer.png' });
  await page.evaluate((id) => { window.MosjesMarketScreens.open(id); }, prize);
  await expect(page.locator('.trk-at')).toHaveText('At Daggoe Van Obby');
  await page.locator('.trk-at').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'trader');

  const sender = createRequire(import.meta.url)('../../prototypes/bench-v2/tools/push/send.cjs').game();
  const weeks = Array.from({ length: 30 }, (_, i) => week + i);
  const theirs = await page.evaluate((w) => JSON.stringify(w.map((n) => window.MosjesRuil.visit(n))), weeks);
  expect(JSON.stringify(weeks.map((n) => sender.MosjesRuil.visit(n)))).toBe(theirs);
  expect(errors).toEqual([]);
});

/* The service worker with the browser's own "deliver a push" (for developers), then a tap on what it showed: once with the
   game open, once with it closed. */
const DEVICES = [
  ['desktop Chrome', 'chromium', { viewport: { width: 1920, height: 1080 } }],
  ['desktop Edge', 'msedge', { viewport: { width: 1920, height: 1080 } }],
  ['Android Chrome', 'chromium', devices['Pixel 7']]
];
for (const [name, channel, device] of DEVICES) {
  test('a message shows and a tap opens the card: ' + name, async ({ baseURL }) => {
    const browser = await chromium.launch({ channel });
    const context = await browser.newContext({ ...device, baseURL, permissions: ['notifications'] });
    const page = await context.newPage();
    await page.goto(URL);
    const id = await page.evaluate(() => {
      window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
      location.hash = 'collection';
      return window.MosjesMarketPrices.cards()[0].id;
    });
    const cdp = await context.newCDPSession(page);
    let registrationId = null;
    cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { const r = e.registrations.find((x) => x.scopeURL.endsWith('/bench-v2/') && !x.isDeleted); if (r) registrationId = r.registrationId; });
    await cdp.send('ServiceWorker.enable');
    const started = context.waitForEvent('serviceworker');
    await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    const worker = context.serviceWorkers()[0] || await started;
    await expect.poll(() => registrationId).not.toBeNull();
    await cdp.send('ServiceWorker.deliverPushMessage', { origin: new globalThis.URL(page.url()).origin, registrationId, data: JSON.stringify({ title: 'Gym is for sale', body: 'Slab 9 Holo', card: id }) });
    const shown = () => worker.evaluate(async () => (await self.registration.getNotifications()).map((n) => [n.title, n.body, n.data.card]));
    await expect.poll(shown).toEqual([['Gym is for sale', 'Slab 9 Holo', id]]);

    const tap = () => worker.evaluate(async (card) => {
      await self.registration.showNotification('again', { data: { card } });
      const list = await self.registration.getNotifications();
      self.dispatchEvent(new NotificationEvent('notificationclick', { notification: list[list.length - 1] }));
      await new Promise((r) => setTimeout(r, 500));
      return self.opened || null;
    }, id);
    expect(await tap()).toBe(null);   // the game is open: no new window
    await expect(page.locator('body')).toHaveAttribute('data-route', 'market-card');

    /* The game is closed: a window opens on the card (a test may not open real windows, so note what is asked). */
    await worker.evaluate(() => { self.clients.matchAll = async () => []; self.clients.openWindow = async (u) => { self.opened = u; }; });
    const opened = await tap();
    expect(opened).toBe('./?card=' + id + '#market');
    await page.goto(new globalThis.URL(opened, worker.url()).href.replace('?card=', '?local&card='));
    await expect(page.locator('body')).toHaveAttribute('data-route', 'market-card');
    await expect(page.locator('.mk-card-page [data-track]')).toBeVisible();
    await browser.close();
  });
}
