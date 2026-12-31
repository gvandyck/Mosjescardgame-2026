// Bench v2, 31 Dec 2026 (Gandalf: "make players visit their profile as 'view' only ... so they can still look at stuff just not
// open/use/play"): the usage brake closed the game (site/status brake: true). A player can look at their Profile, Collection and
// Slab Vault; nothing is written to the database, not even by code that tries; every other page stays closed. A break set by
// hand has no way in. On the Firebase emulator. Run: npm run test:bench-cloud   (READS=1 prints the reads, SHOTS=dir keeps pictures)
import { test, expect } from '@playwright/test';
import { install, count } from './read-counter.js';
import { URL, DOCS, OWNER, wipe, plant, saved } from './emu.js';

const slab = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', at: 1, cert: 1, scores: { centering: 10, corners: 10, surface: 10, print: grade, v: 2 } });
const route = (page, name) => expect(page.locator('body')).toHaveAttribute('data-route', name, { timeout: 20000 });   // a page still saving waits (max 8 s) before it closes
/* Everything in the database, to compare: a write anywhere changes it. */
async function dump(request, uid) {
  const out = {};
  for (const c of ['players/' + uid, 'benchProfiles', 'benchFlex', 'benchSupply', 'benchWorth', 'benchDecks', 'benchOnline', 'ledgerTotals', 'market', 'marketPlayers', 'stock', 'listings', 'weeklyDeals', 'swapPosts']) {
    const j = await (await request.get(DOCS + '/' + c + '?pageSize=300', { headers: OWNER })).json();
    out[c] = j.documents ? j.documents.map((d) => d.name + d.updateTime).sort() : j.updateTime || null;
  }
  return out;
}
/* site/status as tools/usage/watch.cjs writes it. */
const status = async (request, f) => expect((await request.patch(DOCS + '/site/status', { headers: OWNER, data: { fields: f } })).ok()).toBe(true);
const T = (ms) => ({ timestampValue: new Date(Date.now() + ms).toISOString() }), B = (v) => ({ booleanValue: v });
const brake = (request, opensIn) => status(request, { closed: B(true), brake: B(true), from: T(-60000), opens: T(opensIn || 5 * 3600000) });

async function player(page) {
  await install(page);
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('anna@test.nl'));
  await page.fill('#name', 'Anna');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await route(page, 'dashboard');
  await page.evaluate((list) => MosjesSave.changeMe((p) => {
    p.coins = 123456; p.packs = { eclipse: 3 }; p.slabs.push(...list);
    const now = Date.now();   // one card back from grading, one still away
    p.slabVault = Object.assign({}, p.slabVault, { featured: 'sa1', grading: [
      { id: 'g1', slab: Object.assign({}, list[1], { id: 'g1' }), sent: now - 9e7, back: now - 1000, fee: 50 }, { id: 'g2', slab: Object.assign({}, list[2], { id: 'g2' }), sent: now, back: now + 4e7, fee: 50 }] });
  }), [slab('sa1', 'michelle-iron-tuk', 9, 'holo'), slab('sa2', 'fps-coert', 8, 'wavey'), slab('sa3', 'ronald-kip', 9.5, 'normal')]);
  await saved(page);
  await page.waitForTimeout(2500);   // the game's own background saves are done (the emulator can miss a status change made in the middle of them)
  return page.evaluate(() => MosjesSave.cloud.uid());
}
const shot = async (page, name) => { if (process.env.SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }); } };

test.beforeEach(async ({ request }) => { await wipe(request); await plant(request, 'allowlist/gandalf@test.nl', { admin: false }); });   // as his account really is

for (const [size, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test(size + ': the brake is on: look at your Profile, Collection and Vault, nothing is written', async ({ page, request }) => {
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize(viewport);
    const uid = await player(page);
    await brake(request);
    await route(page, 'closed');   // it reloads itself onto the break page
    const before = await dump(request, uid), coins = 123456;
    await expect(page.getByRole('button', { name: 'Look at my cards' })).toBeVisible();
    await shot(page, size + '-1-break');
    await page.getByRole('button', { name: 'Look at my cards' }).click();

    await route(page, 'profile');
    await expect(page.locator('.pf-name-row h2')).toHaveText('Anna');
    await expect(page.locator('#look-bar')).toHaveText(/^Just looking\. The game opens at \d\d:\d\d\.$/);
    await expect(page.locator('.pf-total [data-k=total]')).not.toContainText('…');
    await expect(page.locator('.dnav a')).toHaveText([/Profile/, /Collection/, /Vault/]);
    for (const b of ['.sc-buy', '.sc-edit']) for (const x of await page.locator(b).all()) await expect(x).toBeHidden();
    await shot(page, size + '-2-profile');

    await page.locator('.dnav a', { hasText: 'Collection' }).click();
    await route(page, 'collection');
    for (const n of ['Edit deck', 'Sell cards', 'Sell bulk', 'Slab a raw card']) await expect(page.getByRole('button', { name: n })).toHaveCount(0);
    await shot(page, size + '-3-collection');
    await page.locator('.coll-grid [data-card]').first().click();
    await expect(page.locator('.coll-view')).toBeVisible();
    for (const n of [/^Grade ·/, /^Express/, /^Sell/, /into my deck/, /to my deck/]) await expect(page.locator('.coll-view').getByRole('button', { name: n })).toHaveCount(0);
    await expect(page.locator('.coll-view .cond-deck:visible, .coll-view .slab-hint:visible')).toHaveCount(0);
    await shot(page, size + '-4-card');
    await page.keyboard.press('Escape');
    await expect(page.locator('.coll-view')).toHaveCount(0);

    await page.locator('.dnav a', { hasText: 'Vault' }).click();
    await route(page, 'slabs');
    await expect(page.locator('.slab-tile')).toHaveCount(3);
    for (const n of ['Reveal grade', 'Select', /Cancel/]) await expect(page.getByRole('button', { name: n })).toHaveCount(0);
    await shot(page, size + '-5-vault');
    await page.locator('.slab-tile').nth(1).click();
    await route(page, 'slab');
    await expect(page.locator('.detail-actions .btn:visible')).toHaveText(['How grading works', /Zoom/]);
    await shot(page, size + '-6-slab');

    // Every other page: it says so and you stay; a typed address goes to your Profile.
    await page.evaluate(() => Shell.go('store'));
    await expect(page.locator('#toast')).toContainText('Just looking');
    await route(page, 'slab');
    for (const r of ['store', 'packs', 'market', 'game/bot', 'deck', 'looks', 'dashboard']) {
      await page.evaluate((h) => { location.hash = h; }, r);
      await route(page, 'profile');
    }
    // Your menu: only your profile and Sign out.
    await page.locator('[data-me-menu]:visible').first().click();
    await expect(page.locator('#me-menu .me-item')).toHaveCount(2);
    await page.keyboard.press('Escape');

    // Code that tries anyway: nothing changes here, and the database refuses before it leaves the device.
    const tried = await page.evaluate(async () => {
      MosjesSave.changeMe((p) => { p.coins = 1; p.slabs = []; });
      MosjesSlabs.reveal('g1');
      const a = MosjesSave.cloud.api(), no = (f) => f().then(() => 'allowed', (e) => e.code);
      return [MosjesSave.me().coins, MosjesSave.me().slabs.length, MosjesSave.cloud.saving(),
        await no(() => a.fs.setDoc(a.fs.doc(a.db, 'benchSupply', MosjesSave.cloud.uid()), { counts: {} })),
        await no(() => a.fs.runTransaction(a.db, async () => {})), await no(() => a.savePlayer(MosjesSave.cloud.uid(), {}))];
    });
    expect(tried).toEqual([coins, 3, 0, 'look-only', 'look-only', 'look-only']);
    await page.waitForTimeout(3000);
    const n = await count(page);
    if (process.env.READS) console.log(size, 'reads', n.n, JSON.stringify(n.by), 'writes', n.w);
    expect(n.w).toBe(0);
    expect(n.n).toBeLessThan(60);
    expect(await dump(request, uid)).toEqual(before);
    expect(errors).toEqual([]);

    // Gandalf says Yes: the game opens by itself, with everything still there.
    await status(request, { closed: B(false), brake: B(false) });
    await expect(page.locator('#look-bar')).toHaveCount(0, { timeout: 15000 });
    await expect.poll(() => page.evaluate(() => MosjesSave.cloud.state()).catch(() => '')).toBe('ready');
    expect(await page.evaluate(() => [MosjesSave.me().coins, MosjesSave.me().slabs.length, MosjesSave.cloud.looking()])).toEqual([coins, 3, false]);
  });
}

test('the clock runs out while you look: OPEN, and the game is back', async ({ page, request }) => {
  await player(page);
  await brake(request, 20000);
  await route(page, 'closed');
  await page.getByRole('button', { name: 'Look at my cards' }).click();
  await route(page, 'profile');
  await expect(page.getByRole('button', { name: 'OPEN' })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'OPEN' }).click();
  await expect.poll(() => page.evaluate(() => MosjesSave.cloud.state()).catch(() => ''), { timeout: 15000 }).toBe('ready');
});

test('a break set by hand: no way in, also not while you were looking; not signed in: sign in first', async ({ page, browser, request }) => {
  await player(page);
  await status(request, { shut: B(true) });
  await route(page, 'closed');
  await expect(page.getByRole('heading', { name: 'Take a break, people.' })).toBeVisible();
  await expect(page.locator('.closed-look')).toBeHidden();
  expect((await page.evaluate(() => MosjesSave.cloud.look())).error).toBeTruthy();
  await brake(request);
  await page.getByRole('button', { name: 'Look at my cards' }).click();
  await route(page, 'profile');
  await status(request, { shut: B(true), closed: B(true), brake: B(true) });
  await route(page, 'closed');
  await expect(page.locator('.closed-look')).toBeHidden();

  await brake(request);
  const other = await (await browser.newContext()).newPage();
  await other.goto(URL);
  await expect(other.getByRole('button', { name: 'Sign in to look at your cards' })).toBeVisible();
  await other.context().close();
});

test('the owner keeps the whole game while the brake is on', async ({ page, request }) => {
  await brake(request);
  await page.goto(URL);
  await route(page, 'closed');
  await page.evaluate(() => MosjesSave.cloud.testSignIn('gandalf@test.nl'));
  await expect(page.getByText('What’s your name?')).toBeVisible();
  expect(await page.evaluate(() => MosjesSave.cloud.looking())).toBe(false);
});
