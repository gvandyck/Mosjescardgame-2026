// Bench v2: reference pictures on Card index notes (Gandalf, 20 Dec 2026). The picture server (eightytwenty.nl/mcg-refs/upload.php)
// is faked here; the real one is checked against the live site after deploy (tools/hosting/mcg-refs/README.md).
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-refs
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

const THUMBS = 'prototypes/bench-v2/img/card-thumbs/';
const PIC = readFileSync(THUMBS + readdirSync(THUMBS).find((f) => f.endsWith('.webp')));
const GOOD = 'owner-login';
const SIZES = [['phone', { width: 412, height: 630 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

/* A fake upload.php: the game login, upload, delete. */
async function server(page) {
  const log = { uploads: 0, deleted: [], logins: [] };
  let n = 0;
  await page.route('**/mcg-refs/upload.php', async (route) => {
    const body = route.request().postDataBuffer().toString('latin1');
    const field = (k) => (body.match(new RegExp('name="' + k + '"\\r\\n\\r\\n([^\\r]*)')) || [])[1];
    log.logins.push(field('login'));
    if (field('login') !== GOOD) return route.fulfill({ status: 403, json: { error: 'not allowed' } });
    if (field('action') === 'delete') { log.deleted.push(field('name')); return route.fulfill({ json: { deleted: true } }); }
    log.uploads++;
    const name = String(++n).padStart(32, 'a') + '.webp';
    return route.fulfill({ json: { name, path: '/mcg-refs/img/' + name } });
  });
  await page.route('**/mcg-refs/img/**', (route) => route.fulfill({ body: PIC, contentType: 'image/webp' }));
  return log;
}
/* Signed in as: null = signed out. The specs run on the local save, so the login is a stand-in here. */
const signIn = (page, login) => page.evaluate((t) => { window.MosjesSave.cloud = { api: () => ({ idToken: () => Promise.resolve(t) }) }; }, login);
async function index(page) {
  await page.goto('/prototypes/bench-v2/index.html?local&godmode');
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = '#card-index';
  });
}
const row = (page, id) => page.locator('.ci-list tbody tr[data-id="' + id + '"]');
const pic = (name) => ({ name, mimeType: 'image/webp', buffer: PIC });

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('add pictures to a note with the game login: no key, not allowed, not a picture, remove, cancel, copy', async ({ page, context }, info) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const log = await server(page);
      await index(page);
      const pop = page.locator('.ci-note-pop'), file = pop.locator('.ci-ref-file');
      const m = row(page, 'michelle-iron-tuk');
      await m.locator('.ci-note-btn').click();
      await pop.locator('textarea').fill('needs a better image, see the ref');

      // Not a picture: nothing is sent
      await file.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
      expect(log.logins).toEqual([]);

      // Signed out, or a login that may not: said in the pop-up, no picture added, and never a key to type
      await signIn(page, null);
      await file.setInputFiles(pic('ref1.webp'));
      await expect(pop.locator('.ci-ref-msg')).toHaveText('Sign in to add pictures.');
      expect(log.logins).toEqual([]);
      await signIn(page, 'a-friend');
      await file.setInputFiles(pic('ref1.webp'));
      await expect(pop.locator('.ci-ref-msg')).toHaveText('This account can\'t add pictures.');
      await expect(pop.locator('.ci-ref img')).toHaveCount(0);
      await signIn(page, GOOD);
      await file.setInputFiles(pic('ref1.webp'));
      await expect(pop.locator('.ci-ref img')).toHaveCount(1);
      await expect(pop.locator('.ci-ref-msg')).toHaveText('');
      await expect(pop.locator('input[type=password], .ci-key')).toHaveCount(0);

      // A second one, then remove it before saving: deleted on Save
      await file.setInputFiles(pic('ref2.webp'));
      await expect(pop.locator('.ci-ref img')).toHaveCount(2);
      await expect.poll(() => pop.locator('.ci-ref img').first().evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
      await page.screenshot({ path: info.outputPath('pop.png') });
      await pop.locator('.ci-ref-x').nth(1).click();
      await expect(pop.locator('.ci-ref img')).toHaveCount(1);
      await pop.locator('[data-c=yes]').click();
      await expect.poll(() => log.deleted).toEqual(['a'.repeat(31) + '2.webp']);
      await expect(m.locator('.ci-row-refs img')).toHaveCount(1);
      await expect(m.locator('.ci-note-btn')).toHaveText('Edit note');
      await expect.poll(() => m.locator('.ci-row-refs img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
      await m.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath('row.png') });

      // A note with only a picture counts as a note; Cancel deletes what was added this time
      const j = row(page, 'jeffrey-strongman');
      await j.locator('.ci-note-btn').click();
      await file.setInputFiles(pic('ref3.webp'));
      await expect(pop.locator('.ci-ref img')).toHaveCount(1);
      await pop.locator('[data-c=no]').click();
      await expect.poll(() => log.deleted.length).toBe(2);
      await expect(j.locator('.ci-note')).toBeHidden();
      await j.locator('.ci-note-btn').click();
      await file.setInputFiles(pic('ref4.webp'));
      await expect(pop.locator('.ci-ref img')).toHaveCount(1);
      await pop.locator('[data-c=yes]').click();
      await expect(j.locator('.ci-note-btn')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.ci-only')).toHaveText('With notes (2)');

      // After a reload the pictures are still there, and Copy notes gives their full address
      await page.reload();
      await signIn(page, GOOD);
      await expect(row(page, 'michelle-iron-tuk').locator('.ci-row-refs img')).toHaveCount(1);
      const origin = await page.evaluate(() => location.origin);
      await page.locator('.ci-copy').click();
      const text = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
      expect(text).toContain('#012 Michelle · Iron Tuk (id michelle-iron-tuk): needs a better image, see the ref\n  ref image: ' + origin + '/mcg-refs/img/' + 'a'.repeat(31) + '1.webp');
      expect(text).toContain('(id jeffrey-strongman): \n  ref image: ' + origin + '/mcg-refs/img/' + 'a'.repeat(31) + '4.webp');
      expect(await page.evaluate(() => JSON.stringify(window.MosjesSave.me()))).not.toContain('mcg-refs');

      // Clear note deletes its pictures too
      await row(page, 'michelle-iron-tuk').locator('.ci-note-btn').click();
      await pop.locator('.ci-note-clear').click();
      await expect.poll(() => log.deleted).toContain('a'.repeat(31) + '1.webp');
      await expect(row(page, 'michelle-iron-tuk').locator('.ci-note')).toBeHidden();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}

test('an upload key typed before is wiped from the device', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mosjes.bench.refKey', 'old'));
  await page.goto('/prototypes/bench-v2/index.html?local');
  expect(await page.evaluate(() => localStorage.getItem('mosjes.bench.refKey'))).toBeNull();
});
