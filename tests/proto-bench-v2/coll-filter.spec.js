// Bench v2 Collection + Edit deck: sort by Name, filter by Mosje type and Piecie type, Owned only (Gandalf, 15 Dec 2026:
// "in deck builder, give me more filter/sort options, like sort on mosje type, substance, name etc. just a few good ones").
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs coll-filter
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function start(page, size, route = 'deck') {
  if (size) await page.setViewportSize(size);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((r) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => ['jeffreys-plates', 'senor-wests-sombrero', 'bowie-stormey', 'bong-hit-demolition', 'kleine-taks', 'chefs-special', 'te-hard-gaan', 'gandoe-destroyer', 'alyssa-bulldozer']
      .filter((id) => window.MOSJES_DECK.cards.some((c) => c.id === id)).forEach((id) => window.MosjesCopies.add(p, id, 'holo')));
    window.Shell.go(r);
  }, route);
  await expect(page.locator('.coll-grid')).toBeVisible();
  return errors;
}
const cards = (page) => page.evaluate(() => window.MOSJES_DECK.cards.map(({ id, kind, type, subtype, name, epithet }) => ({ id, kind, type, subtype, name, epithet })));
const owned = (page) => page.evaluate(() => Object.entries(window.MosjesSave.me().collection).filter((x) => x[1] > 0).map((x) => x[0]));
const shown = (page) => page.locator('#screen .coll-grid [data-card]').evaluateAll((l) => l.map((b) => b.dataset.card));
const cells = (page) => page.locator('#screen .coll-grid .cell').count();
const tap = (page, sel) => page.locator('#screen ' + sel).click();
const type = (page, t) => tap(page, '[data-cardtype="' + t + '"]');
const typeChips = (page) => page.locator('#screen .coll-types .chip').allTextContents();

for (const route of ['deck', 'collection']) {
  test(route + ': Name sorts A to Z, again Z to A, missing cards last', async ({ page }) => {
    const errors = await start(page, { width: 1920, height: 1080 }, route);
    const all = await cards(page), full = (id) => { const c = all.find((x) => x.id === id); return [c.name, c.epithet || '']; };
    const abc = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
    const az = (a, b) => abc(full(a)[0], full(b)[0]) || abc(full(a)[1], full(b)[1]);
    await tap(page, '[data-sort=name]');
    const up = await shown(page);
    expect(up).toEqual(up.slice().sort(az));
    expect(new Set(up)).toEqual(new Set(await owned(page)));
    await expect(page.locator('[data-sort=name] .sort-dir')).toHaveAttribute('aria-label', 'A to Z');
    const firstMissing = () => page.locator('.coll-grid .cell').evaluateAll((l) => l.findIndex((c) => c.classList.contains('missing')));
    expect(await firstMissing()).toBe(up.length);
    await tap(page, '[data-sort=name]');
    const down = await shown(page);
    expect(down).toEqual(up.slice().sort((a, b) => az(b, a)));
    expect(await firstMissing()).toBe(up.length);
    await expect(page.locator('[data-sort=name] .sort-dir')).toHaveAttribute('aria-label', 'Z to A');
    expect(errors).toEqual([]);
  });

  test(route + ': the type row, every type shows just its cards', async ({ page }) => {
    const errors = await start(page, { width: 1920, height: 1080 }, route);
    const all = await cards(page);
    await expect(page.locator('.coll-types')).toHaveCount(0);   // the normal view is not busier
    for (const [kind, want, has] of [
      ['mosje', ['Physical', 'Creative', 'Digital'], (c, t) => c.type === t],
      ['piecie', ['Substance', 'Tool', 'Pet', 'Food', 'Gear', 'Attack', 'Trick'], (c, t) => c.subtype.split(' · ').includes(t)]
    ]) {
      await tap(page, '[data-filter=all]');
      await tap(page, '[data-filter=' + kind + ']');
      expect(await typeChips(page)).toEqual(['All', ...want]);
      const own = await owned(page);
      for (const t of want) {
        await type(page, '');
        await type(page, t);
        await expect(page.locator('[data-cardtype="' + t + '"]')).toHaveAttribute('aria-pressed', 'true');
        const fit = all.filter((c) => c.kind === kind && has(c, t));
        expect(await cells(page)).toBe(fit.length);
        expect((await shown(page)).sort()).toEqual(fit.map((c) => c.id).filter((id) => own.includes(id)).sort());
      }
      await type(page, '');
      expect(await cells(page)).toBe(all.filter((c) => c.kind === kind).length);
    }
    for (const kind of ['place', 'snelle', 'energy', 'missing', 'all']) {
      await tap(page, '[data-filter=all]');
      await tap(page, '[data-filter=' + kind + ']');
      await expect(page.locator('.coll-types')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

test('"Tool · Pet" is under Tool and under Pet; a Piecie goes by what its card prints; taking the kind out clears its type', async ({ page }) => {
  const errors = await start(page, { width: 1920, height: 1080 });
  await tap(page, '[data-filter=piecie]');
  for (const t of ['Tool', 'Pet']) { await type(page, ''); await type(page, t); expect(await shown(page)).toContain('bowie-stormey'); }
  await type(page, '');
  await type(page, 'Attack');
  expect(await shown(page)).toContain('te-hard-gaan');
  await tap(page, '[data-filter=piecie]');
  await tap(page, '[data-filter=mosje]');
  await expect(page.locator('[data-cardtype=""]')).toHaveAttribute('aria-pressed', 'true');
  await tap(page, '[data-filter=piecie]');
  await expect(page.locator('[data-cardtype=""]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

for (const route of ['deck', 'collection']) {
  test(route + ': Substance shows every card with the tag, of any kind', async ({ page }) => {
    const errors = await start(page, { width: 1920, height: 1080 }, route);
    const tagged = await page.evaluate(() => window.MOSJES_DECK.cards.filter((c) => c.substance).map((c) => c.id));
    for (const id of ['fles-fireman', 'dikke-jonko', 'coerts-bong', 'turblow', 'ff-haaltje-nemen', 'te-hard-gaan', 'malibu-cola', 'warm-kannetje-melk']) expect(tagged).toContain(id);
    expect(tagged).not.toContain('kannetje-melk');   // Gandalf, 26 Dec: only the warm one
    const own = await owned(page);
    await tap(page, '[data-filter=substance]');
    await expect(page.locator('.coll-types')).toHaveCount(0);
    expect(await cells(page)).toBe(tagged.length);
    expect((await shown(page)).sort()).toEqual(tagged.filter((id) => own.includes(id)).sort());
    // own them all: exactly these, and Name and the pop-up go along
    await page.evaluate((ids) => window.MosjesSave.changeMe((p) => ids.forEach((id) => window.MosjesCopies.add(p, id, 'normal'))), tagged);
    if (route === 'deck') await tap(page, '[data-owned-only]');
    await tap(page, '[data-sort=name]');
    const list = await shown(page);
    expect(list.slice().sort()).toEqual(tagged.slice().sort());
    await page.locator('.coll-grid [data-card="' + list[0] + '"]').click();
    const pop = page.locator('#screen .coll-view');
    for (const id of list.slice(1).concat(list[0])) {
      await pop.locator('[data-step="1"]').click();
      await expect(pop).toHaveAttribute('aria-label', await page.evaluate((id) => window.MosjesMarketUI.cardName(id), id));
    }
    expect(errors).toEqual([]);
  });
}

test('Owned only: no question marks in Edit deck, and only there; with Missing the last tap wins', async ({ page }) => {
  const errors = await start(page, { width: 1920, height: 1080 });
  expect(await page.locator('.cell.missing').count()).toBeGreaterThan(0);
  await tap(page, '[data-owned-only]');
  await expect(page.locator('.cell.missing')).toHaveCount(0);
  expect((await shown(page)).sort()).toEqual((await owned(page)).sort());
  await tap(page, '[data-filter=missing]');
  await expect(page.locator('[data-owned-only]')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.locator('.cell.missing').count()).toBeGreaterThan(0);
  await tap(page, '[data-owned-only]');
  await expect(page.locator('[data-filter=missing]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.cell.missing')).toHaveCount(0);
  // Nothing of this kind: one short line
  await page.evaluate(() => window.MosjesSave.changeMe((p) => window.MOSJES_DECK.cards.filter((c) => c.subtype === 'Trick').forEach((c) => { delete p.collection[c.id]; delete p.copies[c.id]; })));
  await tap(page, '[data-filter=piecie]');
  await type(page, 'Trick');
  await expect(page.locator('.coll-empty')).toHaveText('You own none of these yet.');
  await page.evaluate(() => window.Shell.go('collection'));
  await expect(page.locator('.coll-counts')).toBeVisible();
  await expect(page.locator('[data-owned-only]')).toHaveCount(0);
  expect(await page.locator('.cell.missing').count()).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Sell cards keeps its own chips', async ({ page }) => {
  const errors = await start(page, { width: 1920, height: 1080 }, 'collection');
  await tap(page, '[data-filter=mosje]');
  await type(page, 'Physical');
  await menuButton(page, 'Cards', 'Sell cards');
  await expect(page.locator('.coll-types')).toHaveCount(0);
  expect(await page.locator('.coll-sort .chip').evaluateAll((l) => l.map((b) => b.dataset.sort))).toEqual(['number', 'value', 'rarity']);
  const mosjes = (await cards(page)).filter((c) => c.kind === 'mosje').length;
  expect(await cells(page)).toBe(mosjes);
  await tap(page, '[data-do=sellcancel]');
  await expect(page.locator('[data-cardtype=Physical]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone-412', { width: 412, height: 915 }], ['phone-360', { width: 360, height: 780 }]]) {
  test(name + ': adding and taking out keeps filter, sort and place; next and previous follow the list', async ({ page }) => {
    const errors = await start(page, size);
    if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/deck-filters-' + name + '-all.png' }); }
    const shot = async (tag) => { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/deck-filters-' + name + '-' + tag + '.png' }); } };
    await tap(page, '[data-owned-only]');
    await tap(page, '[data-sort=name]');
    await tap(page, '[data-filter=substance]');
    const lines = await page.locator('.coll-chips:not(.coll-types) .chip').evaluateAll((l) => new Set(l.map((b) => Math.round(b.getBoundingClientRect().top))).size);
    expect(lines).toBe(name === 'desktop' ? 1 : 2);
    await shot('substance');
    await tap(page, '[data-filter=substance]');
    await tap(page, '[data-filter=piecie]');
    await shot('piecies');
    await type(page, 'Trick');   // the far end of the row
    const left = await page.locator('.coll-types').evaluate((e) => e.scrollLeft);
    if (name === 'phone-360') expect(left).toBeGreaterThan(0);   // it swiped, and the tap did not throw it back
    await type(page, 'Trick');
    await type(page, 'Tool');
    const list = await shown(page);
    expect(list.length).toBeGreaterThan(2);
    // every chip is a full finger tall and no page scrolls sideways
    const small = await page.locator('.coll-tools .chip').evaluateAll((l) => l.filter((b) => b.getBoundingClientRect().height < 44 || b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
    expect(small).toEqual([]);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
    const sort = await page.locator('.coll-sort .chip').evaluateAll((l) => new Set(l.map((b) => Math.round(b.getBoundingClientRect().top))).size);
    expect(sort).toBe(1);   // the sort chips fit on one line
    await shot('tools');

    // With all cards in view: scroll down, add and take out: same list, same place.
    await type(page, '');
    await tap(page, '[data-owned-only]');   // more rows, so there is something to scroll
    const before = await shown(page), id = 'jeffreys-plates', add = page.locator('.cell [data-deck-add="' + id + '"]');
    await add.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const place = () => add.evaluate((e) => [Math.round(window.scrollY), Math.round(e.getBoundingClientRect().top)]);
    const at = await place();
    expect(at[0]).toBeGreaterThan(0);
    const n = () => page.evaluate((id) => window.MosjesDeck.counts(window.MosjesSave.me())[id] || 0, id);
    await add.click();
    expect(await n()).toBe(1);
    expect(await shown(page)).toEqual(before);
    const still = async () => { const now = await place(); expect(Math.abs(now[1] - at[1])).toBeLessThan(3); };
    await still();
    await page.locator('.cell [data-deck-rm="' + id + '"]').click();
    expect(await n()).toBe(0);
    await still();
    await expect(page.locator('[data-sort=name]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-filter=piecie]')).toHaveAttribute('aria-pressed', 'true');

    // The pop-up walks the filtered, sorted list and wraps round.
    await tap(page, '[data-owned-only]');
    await type(page, 'Tool');
    const label = (id) => page.evaluate((id) => { const c = window.MOSJES_DECK.cards.find((x) => x.id === id); return c.epithet ? c.name + ' · ' + c.epithet : c.name; }, id);
    const pop = page.locator('#screen .coll-view');
    await page.locator('.coll-grid [data-card="' + list[0] + '"]').click();
    for (const id of list.slice(1).concat(list[0])) {
      await pop.locator('[data-step="1"]').click();
      await expect(pop).toHaveAttribute('aria-label', await label(id));
    }
    await pop.locator('[data-step="-1"]').click();
    await expect(pop).toHaveAttribute('aria-label', await label(list[list.length - 1]));
    expect(errors).toEqual([]);
  });
}

for (const [name, size] of [['412', { width: 412, height: 915 }], ['360', { width: 360, height: 780 }]]) {
  test('Collection on a phone, ' + name + ': the chips fit beside the sell buttons', async ({ page }) => {
    const errors = await start(page, size, 'collection');
    await tap(page, '[data-filter=substance]');
    expect(await page.locator('.coll-tools .chip').evaluateAll((l) => l.filter((b) => b.getBoundingClientRect().height < 44 || b.scrollWidth > b.clientWidth + 1).length)).toBe(0);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
    if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/collection-phone-' + name + '-substance.png' }); }
    expect(errors).toEqual([]);
  });
}

for (const route of ['deck', 'collection']) {
  test(route + ': several filters at once: what is all of them, else each group (Gandalf, 26 Dec: "Substance + energy")', async ({ page }) => {
    const errors = await start(page, { width: 1920, height: 1080 }, route);
    const all = await page.evaluate(() => { window.MosjesSave.changeMe((p) => window.MOSJES_DECK.cards.forEach((c) => window.MosjesCopies.add(p, c.id, 'normal'))); return window.MOSJES_DECK.cards; });
    const shows = async (f) => expect((await shown(page)).sort()).toEqual(all.filter(f).map((c) => c.id).sort());
    const f = (k) => tap(page, '[data-filter=' + k + ']'), has = (c, t) => c.kind === 'piecie' && c.subtype.split(' · ').includes(t);
    await f('all'); await f('substance'); await f('energy');
    for (const k of ['substance', 'energy']) await expect(page.locator('[data-filter=' + k + ']')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-filter=all]')).toHaveAttribute('aria-pressed', 'false');
    expect((await shown(page)).sort()).toEqual(['coerts-bong', 'fles-fireman', 'turblow']);
    await f('snelle');   // both kinds, still only Substances
    await shows((c) => c.substance && ['energy', 'snelle'].includes(c.kind));
    await f('substance');
    await shows((c) => ['energy', 'snelle'].includes(c.kind));
    await f('energy'); await f('snelle');   // all taken out: back to All
    await expect(page.locator('[data-filter=all]')).toHaveAttribute('aria-pressed', 'true');
    await shows(() => true);
    await f('place'); await f('substance');   // no Place is a Substance: each group, never an empty page
    await shows((c) => c.kind === 'place' || c.substance);
    await f('all'); await f('piecie');
    await type(page, 'Substance'); await type(page, 'Food');
    await shows((c) => has(c, 'Substance') && has(c, 'Food'));
    await type(page, 'Food'); await type(page, 'Substance'); await type(page, 'Pet'); await type(page, 'Trick');
    await shows((c) => has(c, 'Pet') || has(c, 'Trick'));
    await f('mosje'); await type(page, 'Digital');   // a type narrows its own kind only
    await shows((c) => has(c, 'Pet') || has(c, 'Trick') || c.type === 'Digital' && c.kind === 'mosje');
    await f('piecie');   // its types go with it
    await shows((c) => c.type === 'Digital' && c.kind === 'mosje');
    await f('all'); await f('energy'); await f('missing');
    await expect(page.locator('.coll-empty')).toHaveText('Nothing missing here.');
    expect(errors).toEqual([]);
  });
}

for (const [route, size] of [['collection', { width: 1920, height: 1080 }], ['deck', { width: 1920, height: 1080 }], ['collection', { width: 390, height: 844 }]]) {
  test(route + ' ' + size.width + ': a small line above the cards says how many results there are (Gandalf, 26 Dec)', async ({ page }) => {
    const errors = await start(page, size, route);
    const says = async (n) => { await expect(page.locator('.coll-n')).toHaveText(n + (n === 1 ? ' result' : ' results')); expect(await cells(page)).toBe(n); };
    const all = await page.evaluate(() => window.MOSJES_DECK.cards);
    await says(all.length);
    await tap(page, '[data-filter=substance]');
    await says(all.filter((c) => c.substance).length);
    await tap(page, '[data-filter=energy]');
    await says(3);
    await page.locator('[data-coll-q]').fill('Turblow');
    await says(1);
    const [n, tools, grid] = await Promise.all(['.coll-n', '.coll-tools', '.coll-grid'].map((s) => page.locator(s).boundingBox()));
    expect(n.y).toBeGreaterThanOrEqual(tools.y + tools.height + 12);   // not stuck to the sort buttons
    expect(n.y + n.height).toBeLessThanOrEqual(grid.y - 7);   // clear of the badges that stick out above the cards
    await page.locator('[data-coll-q]').fill('zzzz');
    await expect(page.locator('.coll-empty')).toBeVisible();
    await expect(page.locator('.coll-n')).toHaveCount(0);   // the empty line already says it
    expect(errors).toEqual([]);
  });
}
