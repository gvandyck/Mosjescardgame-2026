// The Animations setting is for the wheel of fortune, screen transitions and battles, not for the Shop and pack opening
// (Gandalf, 30 Dec 2026). And no motion setting, the device's own reduced motion included, opens packs faster.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

async function start(page, anim, route) {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((a) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 9 }; p.coins = 5000; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    localStorage.setItem('mosjes.bench.anim', a);
  }, anim);
  await page.goto(URL + '#' + route);
  await page.reload();
  await expect.poll(() => page.evaluate(() => document.body.dataset.route)).toBe(route);
  await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; });
}
const mode = (page) => page.evaluate(() => [window.UI.animMode(), document.documentElement.dataset.anim, document.documentElement.style.getPropertyValue('--fx-k')]);
const go = (page, r) => page.evaluate((x) => { window.Shell.go(x); }, r);

for (const [anim, k] of [['off', '0'], ['fast', '0.5']]) {
  test('Animations ' + anim + ': the Shop and packs play in full, other screens follow the setting', async ({ page }) => {
    await start(page, anim, 'dashboard');
    expect(await mode(page)).toEqual([anim, anim, k]);
    for (const r of ['store', 'packs']) {
      await go(page, r);
      await expect.poll(() => mode(page)).toEqual(['normal', 'normal', '1']);
      expect(await page.evaluate(() => [window.UI.animMode(true), window.UI.animSetting()])).toEqual([anim, anim]);   // the slide, and the pick itself
    }
    await page.locator('#screen .ripgo').click();
    await expect(page.locator('#screen .rcard')).toHaveCount(5);
    expect(await page.locator('#screen .rcard .flip').first().evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0.7s');
    await go(page, 'dashboard');
    await expect.poll(() => mode(page)).toEqual([anim, anim, k]);
    expect(page.errors).toEqual([]);
  });
}

test('a pack takes as long with reduced motion as without, with quick hands and with Auto', async ({ page }) => {
  const pace = async (auto) => page.evaluate(async (a) => {
    const o = window.MosjesStore.open, t = [];
    window.MosjesStore.open = (id) => { t.push(performance.now()); return o(id); };
    if (a) document.querySelector('[data-do=auto]').click();
    const h = a ? 0 : setInterval(() => { for (const [key, code] of [[' ', 'Space'], ['a', 'KeyA']]) document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true })); }, 30);
    while (t.length < 4) await new Promise((r) => setTimeout(r, 20));
    clearInterval(h);
    return (t[3] - t[0]) / 3;
  }, auto);
  const got = {};
  for (const motion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion: motion });
    for (const auto of [false, true]) { await start(page, 'normal', 'packs'); got[motion + auto] = await pace(auto); }
  }
  console.log(got);
  for (const auto of [false, true]) expect(Math.abs(got['reduce' + auto] - got['no-preference' + auto])).toBeLessThan(200);
  expect(page.errors).toEqual([]);
});

for (const [anim, min, max] of [['normal', 1900, 3500], ['fast', 900, 1900], ['off', 0, 900]]) {
  test('the wheel of fortune follows Animations ' + anim, async ({ page }) => {
    await start(page, anim, 'dashboard');
    await page.evaluate(() => {
      window.MosjesWheel.SPIN_MS = 1500;
      const roll = window.MosjesWheel.roll;
      window.MosjesWheel.roll = () => { let r; do { window.MosjesWheel.rng = Math.random; r = roll(); } while (r.prize.kind === 'bonus'); return r; };   // the outer wheel only
    });
    await page.locator('#screen [data-wheel-spin]:visible').first().click();
    const ms = await page.evaluate(() => new Promise((done) => {
      const el = document.querySelector('.wspin'); let t0 = 0;
      new MutationObserver(() => { if (el.dataset.state === 'spinning') t0 = performance.now(); if (el.dataset.state === 'won') done(performance.now() - t0); }).observe(el, { attributes: true, attributeFilter: ['data-state'] });
      el.querySelector('[data-wspin=spin]').click();
    }));
    expect(ms).toBeGreaterThan(min); expect(ms).toBeLessThan(max);
    expect(page.errors).toEqual([]);
  });
}
