// Gandalf, 7 Dec 2026: "when i have 3 slabs being graded, the 'send this copy to grading' should be disabled until
// theres a spot open". Same for "Slab a card" in the Slab Vault (their screenshot).
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function fullGrader(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: { 'youri-speedrunner': 5 }, copies: {} }); window.MosjesCopies.sync(p); });
    for (let i = 0; i < 3; i++) window.MosjesSlabs.send('youri-speedrunner', 0);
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
  await expect(page.locator('#viewer [data-send]')).toBeDisabled();
  await expect(page.locator('#viewer')).toContainText('All 3 grading slots are full.');
  await expect(page.locator('#viewer [data-sell]')).toBeEnabled();   // selling still works

  await page.evaluate(() => { const S = window.MosjesSlabs, g = S.grading()[0]; S.rush(g.id); S.collect(g.id); });
  await viewer(page);
  await expect(page.locator('#viewer [data-send]')).toBeEnabled();
  await expect(page.locator('#viewer')).not.toContainText('slots are full');
  await page.evaluate(() => document.getElementById('viewer').remove());
  await page.goto(URL + '#dashboard');
  await page.goto(URL + '#slabs');
  await expect(page.locator('#screen [data-do=grade]').first()).toBeEnabled();
});
