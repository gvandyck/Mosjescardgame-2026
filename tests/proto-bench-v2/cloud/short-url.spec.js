// Moving to eightytwenty.nl/MCG costs nobody a save, sign-in, setting or link (Gandalf, 16 Dec 2026; docs/proto-bench-v2/SHORT-URL-PLAN.md).
// The real build, under its online names, with the .htaccess files the build wrote; a throwaway player on the emulator.
// Run: npm run test:bench-cloud
import { test, expect, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as at } from 'node:path';
import { wipe, plant, saved, go, DOCS, OWNER, FS, AUTH } from './emu.js';
import { serve } from './short-url-server.mjs';

const OLD = '/Mosjescardgame/prototypes/bench-v2/';
let out, site, base, ctx;
test.beforeAll(async () => {
  out = mkdtempSync(at(tmpdir(), 'bench-move-'));
  execFileSync(process.execPath, ['prototypes/bench-v2/tools/build-hosting.cjs'], { env: { ...process.env, BENCH_OUT: out } });
  site = await serve(out, 0); base = 'http://127.0.0.1:' + site.port;
});
test.afterAll(async () => { await site.close(); rmSync(out, { recursive: true, force: true }); });
test.beforeEach(async ({ request }) => { await wipe(request); await plant(request, 'site/status', { closed: false }); site.forward = false; site.missing.length = 0; });
test.afterEach(async () => { await ctx.close(); });

const server = async (request) => {
  const all = (await (await request.get(DOCS + '/players', { headers: OWNER })).json()).documents;
  return { players: all.length, frosty: +(all[0].fields.packs?.mapValue.fields?.frosty?.integerValue || 0) };
};
const ready = (page) => page.waitForFunction(() => window.MosjesSave && MosjesSave.cloud.state() === 'ready', null, { timeout: 60000 });
const buy = (page, n) => page.evaluate((x) => { MosjesSave.changeMe((p) => { p.packs.frosty = (p.packs.frosty || 0) + x; }); }, n);
const frosty = (page) => page.evaluate(() => MosjesSave.me().packs.frosty || 0);
async function open(path) {
  const page = await ctx.newPage();
  await page.goto(base + path);
  await ready(page);
  return page;
}
/* A player with 7 packs and the light theme, playing at the old address. */
async function player(browser, options) {
  ctx = await browser.newContext(options);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS.split(':').pop()) });
  });
  const page = await ctx.newPage();
  await page.goto(base + OLD + '?emulator');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate(() => MosjesSave.cloud.testSignIn('throwaway@test.nl'));
  await page.fill('#name', 'Throwaway');
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await buy(page, 7);
  await page.evaluate(() => localStorage.setItem('mosjes.bench.theme', 'light'));
  await saved(page);
  return page;
}

for (const [device, options] of [['desktop', { viewport: { width: 1920, height: 1080 } }], ['Android phone', devices['Pixel 7']]]) {
  test(device + ': both addresses open the same save, signed in, also in a tab that was already open', async ({ browser, request }) => {
    const old = await player(browser, options), page = await open('/MCG/?emulator');
    expect(await frosty(page)).toBe(7);
    await buy(page, 1); await saved(page);
    await expect.poll(() => frosty(old)).toBe(8);
    expect(await server(request)).toEqual({ players: 1, frosty: 8 });
  });

  test(device + ': a tab left open at the old address still saves, offers Reload, and never overwrites a newer save', async ({ browser, request }) => {
    const old = await player(browser, options);
    site.forward = true;
    await buy(old, 2); await saved(old);
    expect((await server(request)).frosty).toBe(9);
    await old.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(old.locator('.nv-bar')).toBeVisible();

    await old.evaluate(() => { const a = MosjesSave.cloud.api(), send = a.savePlayer; a.savePlayer = async (...x) => { await new Promise((r) => { window.__go = r; }); return send(...x); }; });
    await buy(old, 1);                       // made from the old save, still on its way
    const page = await open('/MCG/?emulator');
    await buy(page, 100); await saved(page);
    const newest = (await server(request)).frosty;
    expect(newest).toBeGreaterThanOrEqual(109);
    await old.evaluate(() => window.__go());
    await expect.poll(() => frosty(old)).toBe(newest);   // refused, and it took the newest one over
    expect((await server(request)).frosty).toBe(newest);
  });

  test(device + ': a change that was not sent yet arrives from the new address; settings and the old bookmark work', async ({ browser, request }) => {
    const old = await player(browser, options);
    await old.evaluate(() => { MosjesSave.cloud.api().savePlayer = () => new Promise(() => {}); });
    await buy(old, 5);
    await old.close();
    expect((await server(request)).frosty).toBe(7);
    site.forward = true;
    const page = await open(OLD + 'index.html?emulator#store');
    await saved(page);
    expect(page.url()).toBe(base + '/MCG/?emulator#store');
    await expect(page.locator('body')).toHaveAttribute('data-route', 'store');
    expect(await page.evaluate(() => localStorage.getItem('mosjes.bench.theme'))).toBe('light');
    expect(await server(request)).toEqual({ players: 1, frosty: 12 });
  });

  test(device + ': old invites and card links land, and every screen at /MCG/ has its files', async ({ browser }) => {
    const errors = [];
    await (await player(browser, options)).close();
    ctx.on('weberror', (e) => errors.push(e.error().message));
    site.forward = true;
    const invite = await open(OLD + '?emulator&play=abc123');
    await expect(invite.locator('.live-invite')).toBeVisible();
    expect(new URL(invite.url()).pathname).toBe('/MCG/');
    await invite.close();
    const card = await open(OLD + '?emulator&card=ronald-kip#market');
    await expect(card.locator('body')).toHaveAttribute('data-route', 'market-card');
    await card.close();

    const page = await open('/mcg?emulator');
    for (const route of ['dashboard', 'collection', 'store', 'packs', 'slabs', 'market', 'profile', 'looks', 'play', 'deck', 'trader', 'autobattle']) {
      await go(page, route);
      await page.evaluate(() => document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }));
      await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
      await page.waitForTimeout(400);
    }
    await page.evaluate(() => Shell.go('game/bot'));
    await expect(page.locator('body')).toHaveAttribute('data-route', 'game');
    await page.waitForTimeout(1500);
    expect(site.missing).toEqual([]);
    expect(errors).toEqual([]);
  });
}
