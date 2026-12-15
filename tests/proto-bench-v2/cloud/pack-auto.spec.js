// The Auto button on the pack opening, online (15 Dec 2026): real saves on the emulator with the real rules. It waits for a slow
// save before the next pack, stops when a save failed, and no pack is opened twice after a reload or in a second tab.
// Run: with the emulators up: npx playwright test -c tests/proto-bench-v2/cloud/playwright.cloud.config.cjs pack-auto.spec
import { test, expect } from '@playwright/test';
import { wipe, join, saved, go, DOCS, OWNER } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { while (open.length) await open.pop().close(); });

const quick = (page) => page.evaluate(() => {
  MosjesSinks.level.packEvery = 100000;
  Object.assign(MosjesPackAuto.T, { sealed: 50, dealt: 50, card: 60, shiny: 60, haul: 60, poll: 40 });
  const roll = MosjesStore.roll;
  MosjesStore.roll = (id) => roll(id).map((c) => Object.assign(c, { finish: 'normal' }));
});
const mine = (page) => page.evaluate(() => { const p = MosjesSave.me(); return { left: p.packs['obby-crew'] || 0, opened: p.stats.packsOpened || 0 }; });
const server = async (request) => {
  const f = (await (await request.get(DOCS + '/players', { headers: OWNER })).json()).documents[0].fields;
  const packs = f.packs.mapValue.fields || {};
  return { left: packs['obby-crew'] ? +packs['obby-crew'].integerValue : 0, opened: +f.stats.mapValue.fields.packsOpened.integerValue };
};
async function player(browser, packs) {
  const page = await join(browser, open, 'coert@test.nl', 'Coert');
  await page.evaluate((n) => MosjesSave.changeMe((p) => { p.packs = { 'obby-crew': n }; }), packs);
  await saved(page);
  await quick(page);
  await go(page, 'packs');
  return page;
}
const auto = (page) => page.locator('#screen [data-do=auto]');

test('a slow save: the next pack waits for it, one write at a time, all packs reach the server', async ({ browser, request }) => {
  const page = await player(browser, 3);
  const first = (await mine(page)).opened;
  await page.evaluate(() => {
    const api = MosjesSave.cloud.api(), real = api.savePlayer;
    window.__most = 0;
    api.savePlayer = (u, d) => { window.__most = Math.max(window.__most, MosjesSave.cloud.saving()); return new Promise((r) => setTimeout(r, window.__slow)).then(() => real(u, d)); };
    window.__slow = 5000;
  });
  await auto(page).click();
  await expect(page.locator('#screen')).toHaveAttribute('data-step', 'summary', { timeout: 20000 });
  await page.waitForTimeout(900);
  expect(await mine(page)).toEqual({ left: 2, opened: first + 1 });   // the save is still under way: it waits
  await page.evaluate(() => { window.__slow = 200; });
  await expect(page.locator('#screen .rip-status')).toHaveText('That was your last Eclipse Booster.', { timeout: 40000 });
  await saved(page);
  expect(await server(request)).toEqual({ left: 0, opened: first + 3 });
  expect(await page.evaluate(() => window.__most)).toBe(1);
  expect(page.errors).toEqual([]);
});

test('a failed save stops it; a reload shows what the server has and no pack is opened twice', async ({ browser, request }) => {
  const page = await player(browser, 3);
  const first = (await mine(page)).opened;
  await page.evaluate(() => { const api = MosjesSave.cloud.api(); api.savePlayer = () => Promise.reject(new Error('no')); });
  await auto(page).click();
  await expect(page.locator('#screen .rip-status')).toHaveText('Not saved: reload the game', { timeout: 20000 });
  await expect(auto(page)).toHaveText('Auto');
  expect((await mine(page)).opened).toBe(first + 1);
  expect(await server(request)).toEqual({ left: 3, opened: first });
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'packs');
  await expect(auto(page)).toHaveText('Auto');   // off after a reload
  expect(await mine(page)).toEqual({ left: 3, opened: first });
});

test('two tabs, one after the other: the second goes on where the first is, every pack once', async ({ browser, request }) => {
  const page = await player(browser, 4);
  const first = (await mine(page)).opened;
  const other = await page.context().newPage();
  await other.goto(page.url());
  await expect(other.locator('body')).toHaveAttribute('data-route', 'packs');
  await quick(other);
  await auto(page).click();
  await expect.poll(async () => (await mine(page)).opened, { timeout: 20000 }).toBe(first + 2);
  await auto(page).click();
  await saved(page);
  const left = (await mine(page)).left;
  await expect.poll(async () => (await mine(other)).left).toBe(left);
  await auto(other).click();
  await expect(other.locator('#screen .rip-status')).toHaveText('That was your last Eclipse Booster.', { timeout: 30000 });
  await saved(other);
  expect(await server(request)).toEqual({ left: 0, opened: first + 4 });
});
