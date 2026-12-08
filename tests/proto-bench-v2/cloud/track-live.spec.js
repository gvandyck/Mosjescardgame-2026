// Bench v2 "Track" online: two friends on the Firebase emulator, through the real game code and rules. Anna tracks a card,
// Bob puts a copy up, Anna's Market item counts it; her own sale never counts. "Notify this device" shows once the sender
// has published its key, and a tapped message opens the card. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?emulator';
const P = 'demo-mosjes-bench', FS = 'http://127.0.0.1:8080', AUTH = 'http://127.0.0.1:9099';
const ID = 'michelle-iron-tuk';
const KEY = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';   // RFC 8291 example, public
const open = [];
test.use({ channel: 'chromium' });   // the full browser: the small headless one always says notifications are blocked
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(async ({ request }) => {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  await request.patch(FS + '/v1/projects/' + P + '/databases/(default)/documents/site/push',
    { headers: { Authorization: 'Bearer owner' }, data: { fields: { key: { stringValue: KEY } } } });
});

async function join(browser, email, name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['notifications'] });
  open.push(ctx);
  const page = await ctx.newPage();
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  return page;
}
const give = async (page) => {
  await page.evaluate((id) => MosjesSave.changeMe((p) => { MosjesCopies.add(p, id, 'holo'); }), ID);
  await page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
};
const sell = (page) => page.evaluate((id) => MosjesSellRaw.sell(id, MosjesCopies.list(MosjesSave.me(), id).findIndex((c) => c.finish === 'holo')), ID);
const dot = (page) => page.locator('.dnav a[href="#market"] .trk-dot').first();

test('track, a friend sells, the badge; your own sale stays quiet; a message opens the card', async ({ browser }) => {
  const anna = await join(browser, 'anna@test.nl', 'Anna'), bob = await join(browser, 'bob@test.nl', 'Bob');
  await give(anna); await give(bob);
  await anna.evaluate((id) => { MosjesMarketScreens.open(id); }, ID);
  await anna.locator('.mk-card-page [data-track]').click();
  await expect(anna.locator('.mk-confirm input[name=push]')).toBeChecked();
  await anna.locator('.mk-confirm label', { hasText: 'Slabs' }).click();   // loose only
  await anna.locator('.mk-confirm [data-c=yes]').click();
  await expect(anna.locator('.mk-card-page [data-track]')).toHaveText('Tracking');
  const saved = () => anna.evaluate(async () => { const a = MosjesSave.cloud.api(); const s = await a.fs.getDocFromServer(a.fs.doc(a.db, 'benchTracks/' + a.uid())); return s.exists() ? s.data() : null; });
  await expect.poll(async () => ((await saved()) || {}).cards).toEqual({ [ID]: { slabs: false, loose: true, off: [] } });

  expect((await sell(anna)).error).toBeUndefined();
  await expect.poll(async () => ((await saved()) || {}).mine.length).toBe(1);
  await anna.evaluate(() => MosjesTrack.refresh());
  await expect(dot(anna)).toHaveCount(0);
  expect((await sell(bob)).error).toBeUndefined();
  await expect(dot(anna)).toHaveText('1');

  await anna.goto(URL + '&card=' + ID + '#market');
  await expect(anna.locator('body')).toHaveAttribute('data-route', 'market-card');
  await expect(anna.locator('.mk-card-page [data-track]')).toHaveText('Tracking');

  /* The service worker shows what the sender sends (Chrome's own "deliver a push" for developers). */
  const cdp = await anna.context().newCDPSession(anna);
  let registrationId = null;
  cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { const r = e.registrations.find((x) => x.scopeURL.endsWith('/bench-v2/') && !x.isDeleted); if (r) registrationId = r.registrationId; });
  await cdp.send('ServiceWorker.enable');
  await anna.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
  await expect.poll(() => registrationId).not.toBeNull();
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: new globalThis.URL(anna.url()).origin, registrationId, data: JSON.stringify({ title: 'Michelle is for sale', body: 'Loose Holo', card: ID }) });
  await expect.poll(() => anna.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => n.title + ' / ' + n.body))).toEqual(['Michelle is for sale / Loose Holo']);
  expect(anna.errors.concat(bob.errors)).toEqual([]);
});

test('before the setup there is no notification choice; once the sender has written its key it is there, no reload', async ({ browser, request }) => {
  const doc = FS + '/v1/projects/' + P + '/databases/(default)/documents/site/push';
  await request.delete(doc, { headers: { Authorization: 'Bearer owner' } });
  const anna = await join(browser, 'anna@test.nl', 'Anna');
  await anna.setViewportSize({ width: 1920, height: 1080 });
  await anna.evaluate((id) => { MosjesMarketScreens.open(id); }, ID);
  await anna.locator('.mk-card-page [data-track]').click();
  await expect(anna.locator('.mk-confirm [data-c=yes]')).toBeVisible();
  await expect(anna.locator('.mk-confirm input[name=push]')).toHaveCount(0);
  await anna.locator('.mk-confirm [data-c=no]').click();
  await request.patch(doc, { headers: { Authorization: 'Bearer owner' }, data: { fields: { key: { stringValue: KEY } } } });
  await anna.locator('.mk-card-page [data-track]').click();
  await expect(anna.locator('.mk-confirm label.wide')).toHaveText('Notify this device');
  expect(anna.errors).toEqual([]);
});
