// Gandalf, 7 Dec 2026: "i just got a holo on spot 2...how is that possible? thought holos only come at last card?"
// The shiny copy is rolled on the last slot, but the row was laid out by how hard each card is to pull.
import { test, expect } from '@playwright/test';

test('a pack always ends on its shiny card, Holo included', async ({ page }) => {
  await page.goto('/prototypes/bench-v2/index.html?local&dev');
  const r = await page.evaluate(() => {
    const Store = window.MosjesStore, bad = [];
    let shiny = 0;
    for (let n = 0; n < 600; n++) {
      const pack = window.MosjesReveal.order(Store.roll('obby-crew'));
      const at = pack.findIndex((c) => c.finish !== 'normal');
      if (at < 0) continue;
      shiny += 1;
      if (at !== pack.length - 1) bad.push(pack[at].finish + ' ' + pack[at].id + ' on spot ' + (at + 1));
    }
    return { shiny, bad: bad.slice(0, 5) };
  });
  expect(r.shiny).toBeGreaterThan(50);
  expect(r.bad).toEqual([]);
});
