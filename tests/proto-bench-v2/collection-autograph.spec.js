// An autograph sits on the same spot of the card in the Collection's Slab Vault as in the Vault (and on Home): the Collection
// draws its own slab, and used to hang the autograph too low on the card.
// Run: BENCH_PORT=5522 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-autograph
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIGNS = {
  top: { signedBy: 'player', sign: { x: .85, y: .2, at: 1, name: '#1', font: 'brush', ink: 'gold' } },
  low: { signedBy: 'player', sign: { x: .3, y: .9, at: 1, name: 'Coert', font: 'pen:150', ink: 'silver' } },
  old: { signedBy: 'player', sign: { x: .4, y: .6, r: .5, at: 1, name: 'Coert' } },
  obby: { signedBy: 'obby', sign: { x: .2, y: .8, r: -.5, at: 1 } }
};

/* The autograph as a part of the card under it: middle, width and height. */
const spots = (page, slab, cardIn) => page.evaluate(([slab, cardIn, ids]) => Object.fromEntries(ids.map((id) => {
  const el = document.querySelector(slab.replace('ID', id)), m = el.querySelector('.mk').getBoundingClientRect(), c = el.querySelector(cardIn).getBoundingClientRect();
  return [id, [(m.left + m.width / 2 - c.left) / c.width, (m.top + m.height / 2 - c.top) / c.width, m.width / c.width, m.height / c.width]];
})), [slab, cardIn, Object.keys(SIGNS)]);

for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test(name + ': an autograph is on the same spot in the Collection as in the Vault', async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto(URL);
    await page.evaluate((signs) => {
      window.MosjesSave.reset(); window.MosjesSave.create('Coert');
      const cards = window.MOSJES_DECK.cards, prot = cards.find((c) => c.name === 'The Protector').id;
      window.MosjesSave.changeMe((me) => {
        Object.keys(signs).forEach((id, i) => me.slabs.push({ id, cardId: i ? cards[i].id : prot, grade: 9.5, finish: 'holo', at: i + 1, cert: 122 + i, studio: { case: 'gold' }, ...signs[id] }));
        me.slabVault = { featured: 'top', open: null, grading: [] };
      });
      window.MosjesCollection.giveStarter('sterke-jongens');
    }, SIGNS);
    const card = '.mslab-well .sfoil, .slab-card';
    await page.goto(URL + '#slabs');
    await expect(page.locator('[data-open=obby] .mk')).toBeVisible();
    const vault = await spots(page, '.slab-tile[data-open=ID] .mslab', card);
    await page.goto(URL + '#collection');
    await expect(page.locator('.vault .slab.big .mk')).toBeVisible();
    const coll = await spots(page, '.vault [data-slab=ID]', card);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/collection-' + name + '.png' });
    for (const id of Object.keys(SIGNS)) coll[id].forEach((v, i) => expect(Math.abs(v - vault[id][i]), id + ' ' + ['x', 'y', 'width', 'height'][i]).toBeLessThan(.02));
  });
}
