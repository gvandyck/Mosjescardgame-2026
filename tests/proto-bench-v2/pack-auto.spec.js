// Bench v2: the Auto button on the pack opening, for every player (Gandalf, 15 Dec 2026). It plays the normal opening by itself:
// rip, Reveal all (16 Dec: card by card was too slow), next pack. Never buys, stops on Confetti / Wavey / Fuzzy, out of packs, a full save; one tap on Stop.
// A slow or failed online save: cloud/pack-auto.spec.js.
// Run: BENCH_PORT=5688 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs pack-auto
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const PLAIN = ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'energy-physical'];
const step = (page) => page.locator('#screen').getAttribute('data-step');
const auto = (page) => page.locator('#screen [data-do=auto]');
const status = (page) => page.locator('#screen .rip-status');
const up = (page) => page.locator('#screen .rcard.up');
const me = (page) => page.evaluate(() => {
  const p = window.MosjesSave.me();
  return { packs: p.packs, coins: p.coins, opened: p.stats.packsOpened || 0, cards: Object.values(p.copies).reduce((n, l) => n + l.length, 0) };
});

/* quick: short pauses (the order and the stops are what is tested). finishes: the last card of pack 1, 2, 3… */
async function start(page, packs, { quick = true, finishes = [], anim = 'off' } = {}) {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.addInitScript((a) => { localStorage.setItem('mosjes.bench.anim', a); }, anim);
  await page.goto(URL);
  await page.evaluate((pk) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Coert');
    S.changeMe((p) => { p.packs = pk; p.coins = 5000; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  }, packs);
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => step(page)).toBe('sealed');
  await page.evaluate(([ids, fin, q]) => {
    window.MosjesSinks.level.packEvery = 100000;   // no free level-up boosters in the middle of a count
    window.__opened = 0; window.__bought = 0;
    const St = window.MosjesStore, buy = St.buy;
    St.buy = (...a) => { window.__bought += 1; return buy(...a); };
    St.roll = () => { const f = fin[window.__opened++]; return ids.map((id, i) => ({ id, finish: f && i === 4 ? f : 'normal' })); };
    if (q) Object.assign(window.MosjesPackAuto.T, { sealed: 50, dealt: 50, card: 60, shiny: 60, haul: 60, still: 0, poll: 40 });
  }, [PLAIN, finishes, quick]);
}

for (const [name, viewport, mobile] of [['phone 412', { width: 412, height: 915 }, true], ['phone 360', { width: 360, height: 740 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    test('three packs without a tap, the button never moves, nothing is bought, then it stops', async ({ page }) => {
      await start(page, { 'obby-crew': 3 });
      await expect(auto(page)).toHaveText('Auto');
      const place = await auto(page).boundingBox();
      expect(place.height).toBeGreaterThanOrEqual(44);
      const seen = new Set();
      await auto(page).click();
      await expect(auto(page)).toHaveText('Stop');
      await expect.poll(async () => { seen.add(JSON.stringify(await auto(page).boundingBox())); return (await me(page)).opened; }, { timeout: 20000, intervals: [60] }).toBe(3);
      await expect(status(page)).toHaveText('That was your last Eclipse Booster.');
      expect([...seen]).toEqual([JSON.stringify(place)]);
      expect(await auto(page).boundingBox()).toEqual(place);
      await expect(auto(page)).toHaveText('Auto');
      await expect(auto(page)).toBeDisabled();
      await expect(up(page)).toHaveCount(5);
      expect(await me(page)).toEqual({ packs: {}, coins: 5000, opened: 3, cards: 15 });
      expect(await page.evaluate(() => window.__bought)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      expect(page.errors).toEqual([]);
    });
  });
}

test('stops on a Confetti, Wavey or Fuzzy but not on a Holo, and Auto goes on from there', async ({ page }) => {
  await start(page, { 'obby-crew': 5 }, { finishes: [null, 'holo', 'confetti', 'wavey', 'dubbel'], anim: 'fast' });
  await auto(page).click();
  for (const [n, f] of [[3, 'confetti'], [4, 'wavey'], [5, 'dubbel']]) {
    await expect(page.locator('#screen .rcard.up[data-finish=' + f + ']')).toBeVisible({ timeout: 30000 });
    await expect(auto(page)).toHaveText('Auto');
    await page.waitForTimeout(800);   // it really waits, and the tap guard is over
    expect((await me(page)).opened).toBe(n);
    if (n < 5) { await expect(page.locator('#screen [data-do=slabs]')).toBeVisible(); await auto(page).click(); }
  }
  expect(page.errors).toEqual([]);
});

test('a tap meant for Stop, just after it stopped by itself, does not start it again', async ({ page }) => {
  await start(page, { 'obby-crew': 2 }, { finishes: ['confetti'] });
  await page.evaluate(() => {   // tap in the same moment it stops
    const b = document.querySelector('[data-do=auto]');
    new MutationObserver(() => { if (b.textContent === 'Auto') b.click(); }).observe(b, { childList: true });
  });
  await auto(page).click();
  await expect(page.locator('#screen .rcard.up[data-finish=confetti]')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(500);
  expect((await me(page)).opened).toBe(1);
  await expect(auto(page)).toHaveText('Auto');
});

test('Stop during the rip keeps the pack shut; Stop between cards leaves the rest face down', async ({ page }) => {
  await start(page, { 'obby-crew': 2 });
  await auto(page).click();
  await page.waitForFunction(() => window.MosjesPacks.rip().mode() === 'auto');
  await auto(page).click();
  await page.waitForTimeout(900);
  expect((await me(page)).opened).toBe(0);
  expect(await page.evaluate(() => [window.MosjesPacks.rip().mode(), window.MosjesPacks.rip().p()])).toEqual(['idle', 0]);
  await page.evaluate(() => { window.MosjesReveal.T.allStagger = 400; window.MosjesPackAuto.T.card = 600; });
  await auto(page).click();
  await expect(up(page)).toHaveCount(2, { timeout: 15000 });
  await auto(page).click();   // halfway through Reveal all
  await page.waitForTimeout(1500);
  const turned = await up(page).count();
  expect(turned).toBeLessThan(5);
  expect((await me(page)).opened).toBe(1);
  await auto(page).click();   // and on: the same pack first, then the next
  await expect.poll(async () => (await me(page)).opened, { timeout: 15000 }).toBe(2);
});

test('a Confetti in the middle: it stops, and the cards after it are up too', async ({ page }) => {
  await start(page, { 'obby-crew': 2 }, { finishes: ['confetti'] });
  await page.evaluate(() => { const r = window.MosjesStore.roll; window.MosjesStore.roll = (id) => r(id).map((c, i) => Object.assign(c, i === 3 ? { finish: 'confetti' } : {})); });
  await auto(page).click();
  await expect(up(page)).toHaveCount(5, { timeout: 15000 });
  await page.waitForTimeout(900);
  await expect(auto(page)).toHaveText('Auto');
  expect((await me(page)).opened).toBe(1);
  await expect(page.locator('#screen [data-do=again]')).toBeVisible();
});

test('tapping along: every pack once, every card shown, no close-up by accident', async ({ page }) => {
  await start(page, { 'obby-crew': 4 }, { anim: 'fast' });
  await auto(page).click();
  await page.evaluate(() => {   // a very busy finger on the cards and the buttons, not on Stop
    window.__zoom = 0;
    window.__tap = setInterval(() => {
      const all = [...document.querySelectorAll('.rcard:not(.up), .ripgo, [data-do=all], [data-do=again]')].filter((b) => !b.disabled);
      if (all.length) all[Math.floor(Math.random() * all.length)].click();
      if (document.querySelector('[aria-modal="true"]')) window.__zoom += 1;
    }, 90);
  });
  await expect.poll(async () => (await me(page)).opened, { timeout: 30000 }).toBe(4);
  await expect.poll(() => step(page)).toBe('summary');
  await page.evaluate(() => clearInterval(window.__tap));
  expect(await me(page)).toEqual({ packs: {}, coins: 5000, opened: 4, cards: 20 });
  expect(await page.evaluate(() => [window.__opened, window.__zoom])).toEqual([4, 0]);
  await expect(up(page)).toHaveCount(5);
  expect(page.errors).toEqual([]);
});

test('a tap on a card Auto just turned does not open the close-up; later it does, and Auto waits for it', async ({ page }) => {
  await start(page, { 'obby-crew': 2 });
  await page.evaluate(() => { window.MosjesPackAuto.T.haul = 3000; });
  await auto(page).click();
  await expect(up(page)).toHaveCount(5, { timeout: 15000 });
  await page.evaluate(() => document.querySelector('.rcard.up').click());
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  await page.waitForTimeout(800);
  await up(page).first().click();
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(1);
  await page.waitForTimeout(3500);
  expect((await me(page)).opened).toBe(1);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await me(page)).opened, { timeout: 15000 }).toBe(2);
});

test('only that booster: the next one starts with a new tap on Auto', async ({ page }) => {
  await start(page, { 'obby-crew': 1, 'daily': 1 });
  const other = await page.evaluate(() => window.MosjesStore.data.packs.find((p) => !p.free && p.id !== 'obby-crew').id);
  await page.evaluate((o) => { window.MosjesSave.changeMe((p) => { p.packs = { 'obby-crew': 1, [o]: 1 }; }); window.MosjesPacks.want('obby-crew'); window.Shell.go('store'); }, other);
  await page.evaluate(() => window.Shell.go('packs'));
  await expect.poll(() => step(page)).toBe('sealed');
  await auto(page).click();
  await expect(status(page)).toHaveText(/^That was your last /, { timeout: 15000 });
  expect((await me(page)).packs).toEqual({ [other]: 1 });
  await page.waitForTimeout(800);
  await auto(page).click();
  await expect.poll(async () => (await me(page)).packs, { timeout: 15000 }).toEqual({});
});

test('a full save stops it before the next pack', async ({ page }) => {
  await start(page, { 'obby-crew': 3 });
  await auto(page).click();
  await expect(up(page).first()).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => { window.MosjesStore.saveMax = 0; });
  await expect(status(page)).toHaveText('Save almost full: sell some cards');
  await expect(auto(page)).toHaveText('Auto');
  expect((await me(page)).packs).toEqual({ 'obby-crew': 2 });
});

test('leaving the screen turns it off; a hidden page pauses it', async ({ page }) => {
  await start(page, { 'obby-crew': 4 });
  await auto(page).click();
  await expect.poll(async () => (await me(page)).opened, { timeout: 15000 }).toBe(1);
  const hide = (h) => page.evaluate((x) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => x });
    document.dispatchEvent(new Event('visibilitychange'));
  }, h);
  await hide(true);
  await page.waitForTimeout(2500);
  const cards = await up(page).count();
  await page.waitForTimeout(800);
  expect(await up(page).count()).toBe(cards);
  expect((await me(page)).opened).toBe(1);
  await hide(false);
  await expect.poll(async () => (await me(page)).opened, { timeout: 15000 }).toBe(2);
  await page.evaluate(() => window.Shell.go('dashboard'));
  const left = await me(page);
  await page.waitForTimeout(2500);
  expect(await me(page)).toEqual(left);
  await page.evaluate(() => window.Shell.go('packs'));
  await expect(auto(page)).toHaveText('Auto');
  await page.waitForTimeout(1500);
  expect(await me(page)).toEqual(left);
  expect(page.errors).toEqual([]);
});

test('no packs: no Auto button', async ({ page }) => {
  await start(page, {});
  await expect(auto(page)).toBeHidden();
});

for (const [mode, reduced] of [['normal', false], ['off', false], ['off', true]]) {
  test('the real pace over 10 packs, animations ' + mode + (reduced ? ' + reduced motion' : '') + ': about 4 seconds, with time to look', async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await start(page, { 'obby-crew': 11 }, { quick: false, anim: mode });
    await page.evaluate(() => {
      window.__packs = []; window.__last = [];
      const A = window.MosjesPackAuto, f = A.flipped, o = window.MosjesStore.open;
      A.flipped = (c) => { window.__last[window.__packs.length - 1] = performance.now(); f(c); };
      window.MosjesStore.open = (id) => { window.__packs.push(performance.now()); return o(id); };
    });
    await auto(page).click();
    await page.waitForFunction(() => window.__packs.length === 11, null, { timeout: 90000 });
    const { packs, last } = await page.evaluate(() => ({ packs: window.__packs, last: window.__last }));
    const perPack = (packs[10] - packs[0]) / 10 / 1000;
    console.log(mode, reduced, 'seconds per pack', perPack.toFixed(2));
    expect(perPack).toBeGreaterThan(3.7);
    expect(perPack).toBeLessThan(5);
    for (let i = 0; i < 10; i++) expect(packs[i + 1] - last[i]).toBeGreaterThan(1100);
  });
}
