// The move to mosjes.nl in a real browser (Gandalf, 21 Dec 2026; docs/proto-bench-v2/MOSJES-NL-PLAN.md). Two local addresses are
// two sites to the browser, with their own storage, like eightytwenty.nl and mosjes.nl: 127.0.0.1 plays the old one (the real
// /MCG/ build, and the old address's forward), localhost the new one (the real mosjes.nl copy). The build runs with "move" on.
// The online save needs nothing: it is keyed by the Google account. This checks what is on the device, and the address.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './cloud/short-url-server.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

let out, old, fresh, OLD, NEW;
const TYPES = { txt: 'text/plain', html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
/* mosjes.nl: plain files (its .htaccess only does www / https / index.html, checked in mosjes-nl.test.ts). */
const serveNew = (dir) => new Promise((ok) => {
  const s = createServer((req, res) => {
    let f = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (existsSync(f) && statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(readFileSync(f));
  });
  s.listen(0, '127.0.0.1', () => ok({ port: s.address().port, close: () => new Promise((r) => { s.closeAllConnections(); s.close(r); }) }));
});

test.beforeAll(async () => {
  out = mkdtempSync(path.join(tmpdir(), 'bench-mosjes-nl-'));
  old = await serve(out, 0); old.forward = true;
  fresh = await serveNew(path.join(out, 'dist-domain/site'));
  OLD = 'http://127.0.0.1:' + old.port; NEW = 'http://localhost:' + fresh.port;
  execFileSync(process.execPath, ['prototypes/bench-v2/tools/build-hosting.cjs'], { cwd: ROOT,
    env: { ...process.env, BENCH_OUT: out, DOMAIN_MOVE: '1', DOMAIN_FROM: '^127\\.0\\.0\\.1$', DOMAIN_TO: NEW } });
});
test.afterAll(async () => { await old.close(); await fresh.close(); rmSync(out, { recursive: true, force: true }); });

/* The address arrive.js put back, before the game could change it (a new device goes on to #login by itself). */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { const r = history.replaceState.bind(history); history.replaceState = (st, t, url) => { if (window.__arrived === undefined) window.__arrived = String(url); return r(st, t, url); }; });
});
const arrived = (page) => page.evaluate(() => window.__arrived);

/* The device as it is at the old address: settings, Card index notes, the upload key, maybe a change not sent yet. */
async function device(page, extra = {}) {
  await page.goto(OLD + '/MCG/version.json');
  await page.evaluate((x) => { for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v); }, {
    'mosjes.bench.theme': 'light', 'mosjes.bench.sound': 'off', 'mosjes.bench.cardNotes': JSON.stringify({ 'the-protector': 'keep as is' }),
    'mosjes.bench.cardTicks': '["coert"]', 'mosjes.bench.refKey': 'secret', ...extra });
}
const stored = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
const UNSENT = { 'mosjes.benchv2.unsent.u1': '{"was":["a"],"doc":{}}' };

test('the old address hands over at once: same page, invite and screen, settings and notes along, the upload key not', async ({ page }) => {
  await device(page);
  await page.goto(OLD + '/MCG/?local&play=abc#collection');
  await page.waitForURL(NEW + '/?local&play=abc**');
  expect(await arrived(page)).toBe('/?local&play=abc#collection');
  await expect(page.locator('body')).toHaveAttribute('data-route', /./);
  expect(page.url()).not.toContain('mv=');
  const s = await stored(page);
  expect(s['mosjes.bench.theme']).toBe('light');
  expect(s['mosjes.bench.sound']).toBe('off');
  expect(JSON.parse(s['mosjes.bench.cardNotes'])).toEqual({ 'the-protector': 'keep as is' });
  expect(s['mosjes.bench.refKey']).toBeUndefined();
});

test('the oldest address still gets there: /Mosjescardgame/ → /MCG/ → mosjes.nl, with its ?… part', async ({ page }) => {
  await device(page);
  await page.goto(OLD + '/Mosjescardgame/prototypes/bench-v2/?local&play=xyz');
  await page.waitForURL(NEW + '/?local&play=xyz**');
  expect(await arrived(page)).toBe('/?local&play=xyz');
});

test('a change not sent yet: the old address waits, then goes on by itself once it is sent', async ({ page }) => {
  await device(page, UNSENT);
  await page.goto(OLD + '/MCG/?local');
  await expect(page.getByRole('status').filter({ hasText: 'Saving your last changes here first' })).toBeVisible();
  expect(page.url()).toContain(OLD);
  await page.evaluate(() => localStorage.removeItem('mosjes.benchv2.unsent.u1'));   // the game sent it
  await page.waitForURL(NEW + '/?local**');
  expect((await stored(page))['mosjes.bench.theme']).toBe('light');
});

test('a change not sent yet: "Go now" goes anyway; nothing unsent travels', async ({ page }) => {
  await device(page, UNSENT);
  await page.goto(OLD + '/MCG/?local');
  await page.getByRole('button', { name: 'Go now' }).click();
  await page.waitForURL(NEW + '/?local**');
  expect(Object.keys(await stored(page)).filter((k) => k.includes('unsent'))).toEqual([]);
});

test('sent while the player was already playing again: a button, nobody is pulled out of a pack opening', async ({ page }) => {
  await page.clock.install();
  await device(page, UNSENT);
  await page.goto(OLD + '/MCG/?local');
  await page.clock.fastForward(20000);
  await page.evaluate(() => localStorage.removeItem('mosjes.benchv2.unsent.u1'));
  await page.clock.fastForward(2000);
  await expect(page.getByRole('status')).toContainText('All saved');
  expect(page.url()).toContain(OLD);
  await page.getByRole('button', { name: 'Go to mosjes.nl' }).click();
  await page.waitForURL(NEW + '/?local**');
});

test('mosjes.nl keeps what it already has, and the notes made on both sites', async ({ page }) => {
  await page.goto(NEW + '/robots.txt');
  await page.evaluate(() => { localStorage.setItem('mosjes.bench.theme', 'dark'); localStorage.setItem('mosjes.bench.cardNotes', JSON.stringify({ coert: 'new art' })); });
  await device(page);
  await page.goto(OLD + '/MCG/?local');
  await page.waitForURL(NEW + '/?local**');
  const s = await stored(page);
  expect(s['mosjes.bench.theme']).toBe('dark');
  expect(JSON.parse(s['mosjes.bench.cardNotes'])).toEqual({ 'the-protector': 'keep as is', coert: 'new art' });
});

test('mosjes.nl itself never hands over, and a visitor without #mv= just plays', async ({ page }) => {
  await page.goto(NEW + '/?local');
  await expect(page.locator('body')).toHaveAttribute('data-route', /./);
  expect(page.url()).toMatch(new RegExp('^' + NEW.replace(/[.]/g, '\\.') + '/\\?local(#login)?$'));
  expect((await stored(page))['mosjes.bench.theme']).toBeUndefined();
});
