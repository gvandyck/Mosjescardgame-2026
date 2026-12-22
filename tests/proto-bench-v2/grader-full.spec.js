// Gandalf, 7 Dec 2026: "when i have 3 slabs being graded, the 'send this copy to grading' should be disabled until
// theres a spot open". Same for "Slab a card" in the Slab Vault (their screenshot).
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function fullGrader(page) {
  await page.goto(URL);
  await page.evaluate(async () => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: { 'youri-speedrunner': 5 }, copies: {} }); window.MosjesCopies.sync(p); });
    for (let i = 0; i < 3; i++) await window.MosjesSlabs.send('youri-speedrunner', 0);
  });
}
const viewer = (page) => page.evaluate(() => {
  let box = document.getElementById('viewer');
  if (!box) { box = document.createElement('div'); box.id = 'viewer'; box.style.cssText = 'position:fixed;inset:0;z-index:100;overflow:auto;background:#0c0b11'; document.body.appendChild(box); }
  window.MosjesSlabs.mountCondition(box, 'youri-speedrunner');
});

test('with a full grader both buttons are off; a free spot turns them on again', async ({ page }) => {
  await fullGrader(page);
  await page.goto(URL + '#slabs');
  const cta = page.locator('#screen [data-do=grade]').first();
  await expect(page.locator('#screen')).toContainText('All 3 grading slots are full.');
  await expect(cta).toBeDisabled();
  await viewer(page);
  for (const b of await page.locator('#viewer [data-send]').all()) await expect(b).toBeDisabled();   // both speeds
  await expect(page.locator('#viewer')).toContainText('All 3 grading slots are full.');
  await expect(page.locator('#viewer [data-sell]')).toBeEnabled();   // selling still works

  await page.evaluate(() => { const S = window.MosjesSlabs, g = S.grading()[0]; S.rush(g.id); S.collect(g.id); });
  await viewer(page);
  for (const b of await page.locator('#viewer [data-send]').all()) await expect(b).toBeEnabled();
  await expect(page.locator('#viewer')).not.toContainText('slots are full');
  await page.evaluate(() => document.getElementById('viewer').remove());
  await page.goto(URL + '#dashboard');
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen [data-do=grade]').first()).toBeEnabled();
});

// Gandalf, 7 Dec: "make grader time half of what it is now". Cards already waiting get the new time too, from when they were sent.
test('a card sent under the old 24 h comes back 12 h after it was sent', async ({ page }) => {
  await fullGrader(page);
  await page.evaluate(() => window.MosjesSave.changeMe((p) => {
    const q = p.slabVault.grading, H = 3600e3, now = Date.now();
    [13, 2].forEach((ago, i) => { q[i].sent = now - ago * H; q[i].back = q[i].sent + 24 * H; });
    Object.assign(q[2], { express: true, sent: now - 0.6 * H, back: now + 0.4 * H });   // an old 1 h Express, 36 minutes ago
  }));
  await page.goto(URL + '#dashboard');
  await expect(page.locator('#screen [data-k=slabs]')).toHaveText('No slabs yet · 2 back from grading!');
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen .gr-item.back')).toHaveCount(2);
  await expect(page.locator('#screen [data-left]')).toHaveText(/^Back in (10 h|9 h 59 min)$/);
});

// Gandalf, 22 Dec 2026: "unlimited amount of grades for me now only". The owner's account (on the admin list, the same
// check as instant grading) has no slot limit; every other player still stops at 3.
test('the owner has no grading-slot limit; a normal player still stops at 3', async ({ page }) => {
  await page.goto(URL);
  const sent = (owner) => page.evaluate(async (owner) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 50000, collection: { 'youri-speedrunner': 8 }, copies: {} }); window.MosjesCopies.sync(p); });
    const was = { mode: S.mode, cloud: S.cloud };
    if (owner) { S.mode = 'cloud'; S.cloud = Object.assign({}, S.cloud, { onAdminList: () => true }); }
    const out = [];
    try { for (let i = 0; i < 6; i++) out.push(await window.MosjesSlabs.send('youri-speedrunner', 0)); }
    finally { S.mode = was.mode; S.cloud = was.cloud; }
    return { ok: out.filter((r) => r && r.sent).length, err: (out.find((r) => r && r.error) || {}).error || '' };
  }, owner);
  const normal = await sent(false);
  expect(normal.ok).toBe(3);
  expect(normal.err).toContain('All 3 grading slots are full.');
  const owner = await sent(true);
  expect(owner).toEqual({ ok: 6, err: '' });
});
