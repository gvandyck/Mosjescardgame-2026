// Bench v2 Alt Arts in the real game (Gandalf, 29 Dec 2026): the Alt Art Booster in the Shop and opened, the two new foils
// (Trippy, Grinna) in the haul, the Collection, the Vault and close up, and an Alt Art played in a battle.
// SHOT_DIR=<folder> saves screenshots for a look by eye.
// Run: BENCH_PORT=5539 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs alt-art --trace off
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local', SHOTS = process.env.SHOT_DIR;
const TEN = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
/* The Grinna canvas is drawn (not empty). */
const drawn = (loc) => expect.poll(() => loc.evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i]) n++; return n; }), { timeout: 15000 }).toBeGreaterThan(50);

for (const [name, use] of [
  ['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: SHOTS ? 2 : 1 }],
  ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]
]) test.describe(name, () => {
  test.use(use);
  let bad;
  const shot = async (page, what) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + name + '-' + what + '.png' }); } };
  const fits = async (page) => { const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); expect(sw).toBeLessThanOrEqual(cw); };
  async function start(page, where, setup, arg) {
    bad = [];
    page.on('pageerror', (e) => bad.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && /assets\/|img\/|css\/|js\//.test(r.url())) bad.push(r.url()); });
    await page.goto(URL);
    await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Tester'); S.changeMe((p) => { p.coins = 5000; p.packs = {}; p.collection = {}; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); });
    if (setup) await page.evaluate(setup, arg);
    await page.goto(URL + where); await page.reload();
    await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe(where.slice(1).split('/')[0]);
  }

  test('Duure is off the shelf: not for sale, but the ones you have still open', async ({ page }) => {
    await start(page, '#store', () => window.MosjesSave.changeMe((p) => { p.packs = { duure: 2 }; }));
    await expect(page.locator('.booster[data-pack=duure]')).toHaveCount(0);
    const r = await page.evaluate(() => {
      const S = window.MosjesStore, coins = () => window.MosjesSave.me().coins, before = coins();
      return { buy: S.buy('duure', 1).error, same: coins() === before, cards: S.open('duure').cards.length, auto: window.MosjesAutoRun.step('duure', 5).packs, then: window.MosjesAutoRun.step('duure', 5).stop, left: coins() === before };
    });
    expect(r).toEqual({ buy: 'That pack isn’t for sale.', same: true, cards: 5, auto: 1, then: 'gone', left: true });
    expect(bad).toEqual([]);
  });

  test('the Shop sells it in the place of Duure; its list starts with the Alt Arts', async ({ page }) => {
    await start(page, '#store');
    await expect(page.locator('.shop-packs .booster')).toHaveCount(3);
    await expect(page.locator('.booster[data-pack=alt-art] .ep-name')).toHaveText('ALT ART');
    const boxes = await page.locator('.shop-packs .packbtn .tag').evaluateAll((l) => l.map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.right]; }));
    for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1]);
    await fits(page);
    await shot(page, 'shop');
    await page.locator('.booster[data-pack=alt-art] [data-do=buy]').click();
    await page.locator('.buy-pop .see-cards').click();
    await expect(page.locator('.pc-list h4').first()).toHaveText('Alt Arts');
    await expect(page.locator('.pc-list ul').first().locator('li')).toHaveCount(await page.evaluate(() => MOSJES_DECK.cards.filter((c) => c.altOf).length));
    await shot(page, 'shop-list');
    expect(bad).toEqual([]);
  });

  test('opened: 4 normal cards, the Alt Art last, Trippy and Grinna with their own look', async ({ page }) => {
    await start(page, '#packs', () => window.MosjesSave.changeMe((p) => { p.packs = { 'alt-art': 1 }; }));
    await shot(page, 'pack');
    await page.evaluate(() => { window.MosjesStore.roll = () => [{ id: 'de-belt', finish: 'normal' }, { id: 'mouse', finish: 'normal' }, { id: 'gym', finish: 'normal' }, { id: 'straffoe-alt', finish: 'woozy' }, { id: 'ronnies-kitchen-alt', finish: 'grinna' }]; });
    await page.locator('#screen [data-do=rip]').click();
    await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('reveal');
    for (let i = 0; i < 5; i++) { await page.locator('.rcard[data-flip="' + i + '"]').click(); await expect(page.locator('.rcard[data-flip="' + i + '"]')).toHaveClass(/up/, { timeout: 8000 }); }
    await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('summary');
    await expect(page.locator('.rslot .r-woozy')).toHaveText(/Trippy/);
    await expect(page.locator('.rslot .r-grinna')).toHaveText(/Grinna/);
    await expect(page.locator('.rcard .mc.fin-woozy .gf b')).toHaveCount(1);
    await drawn(page.locator('.rcard .mc.fin-grinna canvas.fxc'));
    await expect(page.locator('.pull-aura.pull-woozy')).toHaveCount(1);
    await fits(page);
    await shot(page, 'haul');
    expect(await page.evaluate(() => { const p = window.MosjesSave.me(); return [p.collection['straffoe-alt'], p.collection.straffoe || 0, p.copies['ronnies-kitchen-alt'][0].finish]; })).toEqual([1, 0, 'grinna']);
    expect(bad).toEqual([]);
  });

  test('Collection and Vault: its card\'s number with the Alt mark, and slabs in both foils', async ({ page }) => {
    await start(page, '#collection', (TEN) => window.MosjesSave.changeMe((p) => {
      const C = window.MosjesCopies;
      C.put(p, 'affoe', { finish: 'normal', scores: TEN, got: 1 }); C.put(p, 'affoe-alt', { finish: 'grinna', scores: TEN, got: 2 }); C.put(p, 'dikke-jonko-alt', { finish: 'woozy', scores: TEN, got: 3 });
      p.slabs = ['woozy', 'grinna'].flatMap((finish, i) => [10, 9].map((grade, j) => ({ id: 's' + i + j, cardId: ['straffoe-alt', 'ronnies-kitchen-alt'][i], grade, finish, holo: true, cert: 100 + i * 2 + j, at: 1, scores: grade === 10 ? TEN : { centering: 9, corners: 10, surface: 9, print: 10, v: 3 }, topper: grade === 10 ? { no: 1, of: 1 } : undefined })));
    }), TEN);
    await expect(page.locator('.coll-grid .mc').first()).toBeVisible();
    await shot(page, 'collection');
    const cell = page.locator('.coll-grid [data-card="affoe-alt"], .coll-grid [data-id="affoe-alt"]').first();
    await cell.scrollIntoViewIfNeeded(); await cell.click();
    await expect(page.locator('.coll-view')).toContainText(await page.evaluate(() => '#' + window.MOSJES_DECK.cards.find((c) => c.id === 'affoe').number + ' Alt'));
    await expect(page.locator('.coll-view .mc .altm')).toBeVisible();
    /* 30 Dec 2026, Gandalf: "exact same" look as the words in front of it, no rainbow. */
    const looks = await page.locator('.coll-view .mc .altm').first().evaluate((b) => [b, b.parentNode].map((e) => { const c = getComputedStyle(e); return [c.color, c.fontWeight, c.fontSize, c.backgroundImage, c.opacity === '1' || e !== b].join('|'); }));
    expect(looks[0]).toBe(looks[1]);
    await expect(page.locator('.coll-view')).toContainText('Grinna');
    await drawn(page.locator('.coll-view canvas.fxc').first());
    await shot(page, 'viewer');
    await page.goto(URL + '#slabs'); await page.reload();
    await page.evaluate(() => window.Shell.go('slabs'));
    await expect(page.locator('.lk-woozy-10').first()).toBeAttached();
    await expect(page.locator('.lk-grinna-10').first()).toBeAttached();
    await fits(page);
    await shot(page, 'vault');
    expect(bad).toEqual([]);
  });

  test('in a battle it shows its own picture and does what its card does', async ({ page }) => {
    await start(page, '#dashboard');
    await page.evaluate(() => {
      const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
      window.__bench.start('altart', 'bot');
      for (let i = 0; i < 400; i++) {
        const s = UI.st.g;
        if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
        UI.closeSheet();
        const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
        if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
      }
      const s = UI.st.g, me = s.players[0], opp = s.players[1];
      me.active = E.toPlay({ uid: 'act', id: 'ming-natural' }); me.active.damage = 60; me.bench = [E.toPlay({ uid: 'b1', id: 'gandoe-destroyer', alt: 'gandoe-destroyer-alt' }), E.toPlay({ uid: 'b2', id: 'gandoe-destroyer' })];
      opp.active = E.toPlay({ uid: 'opp', id: 'jeffrey-strongman' }); opp.hand = [];
      me.hand = [{ uid: 'h1', id: 'affoe', alt: 'affoe-alt' }, { uid: 'h2', id: 'affoe' }, { uid: 'h3', id: 'ronnies-kitchen', alt: 'ronnies-kitchen-alt' }];
      s.place = null; UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
    });
    for (let i = 0; i < 40 && await page.locator('#popup .popup').count(); i++) { await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(30); }
    const src = (uid) => page.locator('#app .handbtn[data-uid="' + uid + '"] .art img').first().evaluate((i) => decodeURIComponent(i.src).split('/').pop());
    const tile = (uid) => page.locator('#app .tile[data-mos="' + uid + '"] .tart img').first().evaluate((i) => decodeURIComponent(i.src).split('/').pop());
    expect(await tile('b1')).toBe('Gandoe The Destroyer Back Kick.webp');
    expect(await tile('b2')).toBe('gandoe-the-destroyer.jpg');
    expect(await src('h1')).toBe('Affoe Blunt.webp');
    expect(await src('h2')).toBe('affoe.jpeg');
    await expect(page.locator('#app .handbtn[data-uid="h1"] .altm')).toHaveCount(1);
    await expect(page.locator('#app .handbtn[data-uid="h2"] .altm')).toHaveCount(0);
    expect(await src('h3')).toMatch(/Ronnies.*Kitchen.*Chef/);
    await shot(page, 'battle');
    await page.locator('#app .handbtn[data-uid="h1"]').click({ position: { x: 20, y: 40 } });
    await expect(page.locator('#layer .panel').first()).toContainText('Affoe');
    await shot(page, 'battle-card');
    expect(bad).toEqual([]);
  });

  test('an Alt Art Basic Energy shows its own picture in the hand and pays like its card', async ({ page }) => {
    await start(page, '#dashboard');
    const before = await page.evaluate(() => {
      const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
      window.__bench.start('altenergy', 'bot');
      for (let i = 0; i < 400; i++) {
        const s = UI.st.g;
        if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
        UI.closeSheet();
        const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
        if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
      }
      const s = UI.st.g, me = s.players[0];
      me.active = E.toPlay({ uid: 'act', id: 'gandoe-destroyer' }); me.bench = [];
      me.hand = ['physical', 'digital', 'creative'].map((t, i) => ({ uid: 'n' + i, id: 'energy-' + t, alt: 'energy-' + t + '-alt' })).concat([{ uid: 'n3', id: 'energy-physical' }]);
      s.place = null; UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
      const legal = E.legal ? JSON.stringify(E.legal(s, 0) || []) : '';
      return { pays: E.canPayAttack([me.hand[0]], ['P']) === E.canPayAttack([me.hand[3]], ['P']), legal: legal.length };
    });
    expect(before.pays).toBe(true);
    for (let i = 0; i < 40 && await page.locator('#popup .popup').count(); i++) { await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(30); }
    const src = (uid) => page.locator('#app .handbtn[data-uid="' + uid + '"] .art img').first().evaluate((i) => decodeURIComponent(i.src).split('/').pop());
    expect(await src('n0')).toBe('Physical Nebula.webp');
    expect(await src('n1')).toBe('Digital Nebula.webp');
    expect(await src('n2')).toBe('Creative Nebula.webp');
    expect(await src('n3')).not.toContain('Nebula');
    await shot(page, 'battle-energies');
    const energy = await page.evaluate(() => {
      const UI = window.UI, E = window.__bench.E, me = () => UI.st.g.players[0];
      const types = ['attachEnergy', 'energy', 'attach'];
      const ok = types.some((type) => { try { return UI.dispatch({ type, uid: 'n0', target: 'act' }); } catch (e) { return false; } });
      return { ok, on: me().active.energy.map((x) => [x.id, x.alt]), actions: Object.keys(E.actions || {}) };
    });
    expect(energy.on, JSON.stringify(energy)).toContainEqual(['energy-physical', 'energy-physical-alt']);
    await shot(page, 'battle-energy-on');
    expect(bad).toEqual([]);
  });
});
