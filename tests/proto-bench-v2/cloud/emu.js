// Shared helpers for the Bench v2 emulator specs about other players' data (security fixes, 8 Dec 2026).
// Everything stays on the Firebase emulator. Other ports (when 8080 / 9099 are in use): EMU_FS=8484 EMU_AUTH=9499.
import { expect } from '@playwright/test';

export const URL = '/prototypes/bench-v2/index.html?emulator';
const FS_PORT = +(process.env.EMU_FS || 8080), AUTH_PORT = +(process.env.EMU_AUTH || 9099);
const P = 'demo-mosjes-bench';
export const FS = 'http://127.0.0.1:' + FS_PORT, AUTH = 'http://127.0.0.1:' + AUTH_PORT;
export const DOCS = FS + '/v1/projects/' + P + '/databases/(default)/documents';
export const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

/* A plain value → the shape Firestore's REST API wants. */
export const val = (v) => (v === null ? { nullValue: null }
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } }
  : typeof v === 'object' ? { mapValue: { fields: fields(v) } }
  : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : { stringValue: v });
export const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));

/* Write a record straight into the database, past the rules: stands for a record that is already there. */
export async function plant(request, path, data) {
  const at = path.lastIndexOf('/'), col = path.slice(0, at), id = path.slice(at + 1);
  const res = await request.patch(DOCS + '/' + col + '/' + encodeURIComponent(id), { headers: OWNER, data: { fields: fields(data) } });
  expect(res.ok(), await res.text()).toBe(true);
}

export async function wipe(request) {
  await request.delete(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents');
  await request.delete(AUTH + '/emulator/v1/projects/' + P + '/accounts');
  /* No computer traders: only what the test puts there is for sale. */
  await plant(request, 'config/market', { npcs: { boosterEveryDays: 1000000000, takeHours: { big: [1000, 1000], other: [1000, 1000] } } });
}

/* The marker a planted text tries to set. Anything in window.__pwned means another player's text ran as code. */
export const bad = (tag) => '<img src=x onerror="(window.__pwned=window.__pwned||[]).push(\'' + tag + '\')">';
export const pwned = (page) => page.evaluate(() => window.__pwned || []);

export async function join(browser, open, email, name) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', AUTH).replace("'127.0.0.1', 8080", "'127.0.0.1', " + FS_PORT) });
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(URL);
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  return page;
}
export const saved = (page) => page.waitForFunction(() => MosjesSave.cloud.saving() === 0);
export async function go(page, route) {
  await page.evaluate((r) => Shell.go(r), route);
  await expect(page.locator('body')).toHaveAttribute('data-route', route);
}
