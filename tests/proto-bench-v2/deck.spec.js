// Bench v2 deck-builder (Gandalf, 2 Dec 2026): one deck from your own copies, edited inside the Collection.
// Any size, at least 1 Mosje; max 2 of a card unless it prints its own max; Basic Energy: as many as you own.
// Run: BENCH_PORT=5522 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs deck
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function start(page, deck = 'sterke-jongens') {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((d) => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter(d); }, deck);
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const counts = (page) => page.evaluate(() => window.MosjesDeck.counts(window.MosjesSave.me()));
const give = (page, id, n) => page.evaluate(([id, n]) => window.MosjesSave.changeMe((p) => { for (let i = 0; i < n; i++) window.MosjesCopies.add(p, id, 'normal'); }), [id, n]);
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
const cell = (page, id) => page.locator('.cell').filter({ has: page.locator('[data-card="' + id + '"]') });

test('Your starter deck becomes your deck; an old save without a deck gets one too', async ({ page }) => {
  const errors = await start(page);
  const sj = await page.evaluate(() => window.MOSJES_DECK.decks.find((d) => d.id === 'sterke-jongens').cards);
  expect(await counts(page)).toEqual(sj);
  const p = await me(page);
  expect(p.deck.length).toBe(30);
  expect(new Set(p.deck).size).toBe(30);
  // An old save: no deck, copies without ids. Opening the Collection fixes it.
  await page.evaluate(() => window.MosjesSave.changeMe((q) => { delete q.deck; Object.values(q.copies).forEach((l) => l.forEach((c) => { delete c.uid; })); }));
  await page.evaluate(() => window.Shell.go('collection'));
  await expect(page.locator('.coll-grid')).toBeVisible();
  expect(await counts(page)).toEqual(sj);
  expect(errors).toEqual([]);
});

test('Desktop 1920: Edit deck, add and take out, the limits, at least 1 Mosje', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await start(page);
  await give(page, 'alyssa-bulldozer', 2);
  await give(page, 'kannetje-melk', 5);
  await give(page, 'nog-niet-klaar', 2);
  await give(page, 'energy-physical', 6);
  await page.evaluate(() => window.Shell.go('collection'));
  await page.click('[data-do=deck]');
  await expect(page.locator('.deck-panel')).toBeVisible();
  await expect(page.locator('[data-n=deck-size]')).toHaveText('30 cards');
  await expect(page.locator('.deck-ok')).toBeVisible();

  // Alyssa: 2 in the deck already, a 3rd is refused with a plain reason.
  await cell(page, 'alyssa-bulldozer').locator('[data-deck-add]').click({ force: true });   // a greyed-out + still says why
  await expect(page.locator('.deck-msg')).toContainText('Max 2 of this card');
  expect((await counts(page))['alyssa-bulldozer']).toBe(2);
  // Kannetje Melk prints max 4: 1 + 3 more, the 5th is refused.
  for (let i = 0; i < 4; i++) await cell(page, 'kannetje-melk').locator('[data-deck-add]').click({ force: true });   // a greyed-out + still says why
  expect((await counts(page))['kannetje-melk']).toBe(4);
  await expect(page.locator('.deck-msg')).toContainText('Max 4');
  // Nog Niet Klaar prints max 1.
  await page.click('[data-filter=snelle]');
  await cell(page, 'nog-niet-klaar').locator('[data-deck-add]').click({ force: true });   // a greyed-out + still says why
  await cell(page, 'nog-niet-klaar').locator('[data-deck-add]').click({ force: true });   // a greyed-out + still says why
  expect((await counts(page))['nog-niet-klaar']).toBe(1);
  await expect(page.locator('.deck-msg')).toContainText('Max 1');
  // Basic Energy: no max, but only the copies you own (8 in the deck + 6 more).
  await page.click('[data-filter=energy]');
  for (let i = 0; i < 7; i++) await cell(page, 'energy-physical').locator('[data-deck-add]').click({ force: true });   // a greyed-out + still says why
  expect((await counts(page))['energy-physical']).toBe(14);
  await expect(page.locator('.deck-msg')).toContainText('All your copies are already in the deck');
  await expect(page.locator('[data-n=deck-size]')).toHaveText('39 cards');   // 30 + 3 Kannetje + 1 Nog Niet Klaar + 6 Energy; 39 on the 152-card set (was 40)

  // Take every Mosje out: the deck can't be played, and says why.
  await page.click('[data-filter=mosje]');
  const ids = await page.evaluate(() => window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje').map((c) => c.id));
  for (const id of ids) {
    const n = (await counts(page))[id] || 0;
    for (let i = 0; i < n; i++) await cell(page, id).locator('[data-deck-rm]').click();
  }
  await expect(page.locator('.deck-bad')).toBeVisible();
  await expect(page.locator('.deck-reasons')).toContainText('Add at least 1 Mosje.');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/deck-desktop-no-mosje.png' });
  // One back in: playable again.
  await cell(page, 'ming-natural').locator('[data-deck-add]').click({ force: true });   // a greyed-out + still says why
  await expect(page.locator('.deck-ok')).toBeVisible();
  await page.click('[data-filter=all]');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/deck-desktop.png' });
  await noSideScroll(page);
  expect(errors).toEqual([]);
});

test('Pick the copy: the most worn goes in first, swap a better one in from the card viewer', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await start(page);
  // Give Gandoe a second, perfect copy; the deck keeps the starter copy until you swap.
  await page.evaluate(() => window.MosjesSave.changeMe((p) => {
    window.MosjesCopies.add(p, 'gandoe-destroyer', 'holo');
    const l = p.copies['gandoe-destroyer']; l[l.length - 1].scores = { centering: 10, corners: 10, surface: 10, print: 10 };
    l[0].scores = { centering: 6, corners: 5, surface: 6, print: 6 };
  }));
  await page.evaluate(() => window.Shell.go('collection'));
  await page.click('[data-do=deck]');
  const before = await page.evaluate(() => window.MosjesDeck.copiesOf(window.MosjesSave.me(), 'gandoe-destroyer'));
  const all = await page.evaluate(() => window.MosjesSave.me().copies['gandoe-destroyer'].map((c) => c.uid));
  expect(before).toEqual([all[0]]);
  await page.locator('.deck-panel [data-card="gandoe-destroyer"]').click();
  await expect(page.locator('.coll-view .cond')).toBeVisible();
  // 20 Dec: Which foil + strip. From the deck the viewer opens on the deck copy: the worn Plain.
  await expect(page.locator('.cc-foils [data-foil]')).toHaveCount(2);
  await expect(page.locator('.cc-foils [data-foil="normal"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cc-strip .cc-tile.in-deck')).toHaveCount(1);
  await expect(page.locator('.cond-deck.in')).toContainText('in your deck');
  await page.click('[data-foil="holo"]');
  await expect(page.locator('[data-swap]')).toHaveText('Swap it into my deck');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/deck-copy-picker.png' });
  await page.click('[data-swap]');
  expect(await page.evaluate(() => window.MosjesDeck.copiesOf(window.MosjesSave.me(), 'gandoe-destroyer'))).toEqual([all[1]]);
  await expect(page.locator('.cond-deck.in')).toContainText('Grading it takes it out of your deck');
  // Slab the deck copy: it leaves the deck.
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 2000; }));   // Gandoe is a Rare: grading costs 1300 (6 Dec)
  const r = await page.evaluate((u) => { const l = window.MosjesSave.me().copies['gandoe-destroyer']; return window.MosjesSlabs.seal('gandoe-destroyer', l.findIndex((c) => c.uid === u)); }, all[1]);
  expect(r.slab).toBeTruthy();
  expect(await page.evaluate(() => window.MosjesDeck.copiesOf(window.MosjesSave.me(), 'gandoe-destroyer'))).toEqual([]);
  expect((await me(page)).deck).not.toContain(all[1]);
  expect(errors).toEqual([]);
});

test('Vs bot plays your own deck; a deck without a Mosje gets a note with a way out', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await start(page);
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { window.MosjesDeck.removeOne(p, 'energy-physical'); window.MosjesDeck.removeOne(p, 'gym'); }));
  const mine = await counts(page);
  await page.evaluate(() => window.Shell.go('dashboard'));
  await expect(page.locator('#screen .hm-name')).toContainText('Sterke Jongens'); await expect(page.locator('#screen .hm-count')).toContainText('28 cards');   // the wide Lobby (7 Dec) has no tiles: the Battle panel says it
  await page.click('[data-do=bot]');
  await page.waitForFunction(() => window.UI.st.g);
  const used = await page.evaluate(() => ({ id: window.UI.st.g.players[0].deckId, n: window.UI.st.decksUsed[0] }));
  expect(used.id).toBe('my-deck');
  expect(used.n.cards).toEqual(mine);
  const cardsInGame = await page.evaluate(() => { const pl = window.UI.st.g.players[0]; return pl.deck.length + pl.hand.length + pl.bench.length + (pl.active ? 1 : 0) + pl.discard.length + (pl.prizes ? pl.prizes.length : 0); });
  expect(cardsInGame).toBeGreaterThanOrEqual(20);
  // Back to the dashboard, take all Mosjes out.
  await page.evaluate(() => { window.MosjesSave.changeMe((p) => { const D = window.MosjesDeck; window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje').forEach((c) => { while (D.removeOne(p, c.id)); }); }); window.Shell.go('dashboard'); });
  await expect(page.locator('#screen .hm-count')).toContainText('can’t play yet');
  await page.click('[data-do=bot]');
  await expect(page.locator('.deck-note')).toContainText('Add at least 1 Mosje.');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/deck-vsbot-note.png' });
  await page.click('.deck-note [data-do=deck]');
  await expect(page.locator('.deck-panel')).toBeVisible();
  await page.evaluate(() => window.Shell.go('dashboard'));
  await page.click('[data-do=bot]');
  await page.click('.deck-note [data-do=bot-random]');
  await page.waitForFunction(() => window.UI.st.g);
  expect(await page.evaluate(() => window.UI.st.g.players[0].deckId)).toBe('random');
  expect(errors).toEqual([]);
});

test('Phone 412: the deck drawer, no side-scroll', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  const errors = await start(page);
  await page.evaluate(() => window.Shell.go('dashboard'));
  await page.click('[data-tile=decks]');
  await expect(page.locator('.deck-panel:not([open])')).toBeVisible();   // starts folded on the phone (Gandalf, 4 Dec)
  await page.click('.deck-panel summary');
  await expect(page.locator('.deck-panel[open]')).toBeVisible();
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/deck-phone-open.png' });
  await page.click('.deck-panel summary');
  await expect(page.locator('.deck-panel:not([open])')).toBeVisible();
  await cell(page, 'ming-natural').locator('[data-deck-rm]').click();
  await expect(page.locator('[data-n=deck-size]')).toHaveText('29 cards');
  await expect(page.locator('.deck-panel:not([open])')).toBeVisible();   // stays closed while you edit
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/deck-phone-closed.png' });
  expect(errors).toEqual([]);
});

// Gandalf, 15 Dec 2026: two rows both said "Gandoe": one is The Destroyer, one The Cloude Wizard.
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]]) {
  test('Deck list, ' + name + ': Mosjes with the same first name show their title', async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = await start(page);
    await page.evaluate(() => window.MosjesSave.changeMe((p) => {
      ['gandoe-cloude-wizard', 'gandoe-destroyer', 'martin-precision-driver', 'coert-tech-savant', 'dj-8020'].forEach((id) => {
        for (let i = 0; i < 2; i++) window.MosjesCopies.add(p, id, 'holo');
        window.MosjesDeck.add(p, id); window.MosjesDeck.add(p, id);
      });
    }));
    await page.evaluate(() => window.Shell.go('deck'));
    if (name === 'phone') await page.locator('.deck-panel > summary').click();
    const rows = page.locator('.deck-panel .dr-name');
    await expect(rows.filter({ hasText: 'Gandoe' })).toHaveText(['Gandoe The Destroyer', 'Gandoe The Cloude Wizard']);   // grouped by type: Physical before Digital (24 Dec)
    const all = await rows.allTextContents();
    expect(new Set(all).size).toBe(all.length);   // no two rows read the same
    expect(await rows.evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth).length)).toBe(0);   // nothing cut off
    await expect(page.locator('.deck-panel [data-deck-rm=gandoe-destroyer]')).toHaveAttribute('aria-label', 'Take one Gandoe · The Destroyer out');
    if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/names-deck-' + name + '.png' }); }
    await page.evaluate(() => window.Shell.go('profile'));
    await expect(page.locator('#screen .pf-name small', { hasText: 'The Destroyer · Card' }).first()).toBeVisible();
    if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/names-profile-' + name + '.png' }); }
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}

// Gandalf, 15 Dec 2026: "should show what piecietype it is (tool/pet/substance) in the list". The words are the card's own.
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone-412', { width: 412, height: 915 }], ['phone-360', { width: 360, height: 780 }]]) {
  test('Deck list, ' + name + ': each Piecie shows the type its card prints', async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = await start(page);
    const ids = ['jeffreys-plates', 'senor-wests-sombrero', 'bowie-stormey', 'bong-hit-demolition', 'kleine-taks', 'chefs-special', 'magicprompt', 'stookerino'];
    await page.evaluate((ids) => window.MosjesSave.changeMe((p) => {
      ids.forEach((id) => { for (let i = 0; i < 2; i++) window.MosjesCopies.add(p, id, 'holo'); window.MosjesDeck.add(p, id); window.MosjesDeck.add(p, id); });
    }), ids);
    await page.evaluate(() => window.Shell.go('deck'));
    if (name !== 'desktop') await page.locator('.deck-panel > summary').click();
    const type = (id) => page.locator('.deck-panel .dr-card[data-card=' + id + '] .dr-name small');
    await expect(type('jeffreys-plates')).toHaveText('Tool · Gear');
    await expect(type('bowie-stormey')).toHaveText('Tool · Pet');
    await expect(type('bong-hit-demolition')).toHaveText('Substance');
    // every Piecie row says what its card's tag says
    const off = await page.evaluate(() => [...document.querySelectorAll('.deck-panel .dr-card')].map((b) => {
      const c = window.MOSJES_DECK.cards.find((x) => x.id === b.dataset.card); if (c.kind !== 'piecie') return null;
      const d = document.createElement('div'); d.innerHTML = window.MosjesCards.renderCard(Object.assign({}, c, { art: null }), {});
      const face = d.querySelector('.tag').textContent, list = 'Piecie · ' + (b.querySelector('.dr-name small') || {}).textContent;
      return face === list ? null : face + ' / ' + list;
    }).filter(Boolean));
    expect(off).toEqual([]);
    const rows = page.locator('.deck-panel .deck-row');
    expect(await rows.evaluateAll((l) => l.flatMap((r) => [...r.querySelectorAll('.dr-name, .dr-card')]).filter((e) => e.scrollWidth > e.clientWidth).length)).toBe(0);
    // no word breaks in the middle: with normal wrapping nothing sticks out either
    expect(await page.locator('.deck-panel .dr-name').evaluateAll((l) => l.filter((e) => { e.style.overflowWrap = 'normal'; const out = e.scrollWidth > e.clientWidth; e.style.overflowWrap = ''; return out; }).map((e) => e.textContent))).toEqual([]);
    // − and + each stay in one column, level with each other
    const pos = await rows.evaluateAll((l) => l.map((r) => [...r.querySelectorAll('.dr-btn')].map((b) => b.getBoundingClientRect())).map(([a, b]) => [Math.round(a.x), Math.round(b.x), Math.round(a.y - b.y)].join()));
    expect(new Set(pos).size).toBe(1);
    // the last row can be reached by scrolling
    const last = rows.last().locator('[data-deck-rm]');
    await last.scrollIntoViewIfNeeded();
    const before = await page.locator('[data-n=deck-size]').textContent();
    await last.click();
    await expect(page.locator('[data-n=deck-size]')).not.toHaveText(before);
    if (SHOTS) { await page.locator('.deck-panel .dr-card[data-card=senor-wests-sombrero]').evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/piecie-types-' + name + '.png' }); }
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}
