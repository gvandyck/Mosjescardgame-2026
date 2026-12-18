// Bench v2: the 12 pictures linked on 14 Dec 2026 (+ TemPiecie, 18 Dec), in the real game: hand and pop-up (all 12), board tile (Chris), the Place
// strip (the 3 Places), the pack reveal with its close-up. SHOT_DIR=<folder> saves screenshots for a look by eye.
// Run: BENCH_PORT=5538 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs new-art-14-dec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
const NEW = ['chris-beatmaker', 'mings-daggoe', 'viannapoes', 'het-podium', 'keyboard', 'boxing-gloves', 'stookerino', 'malibu-cola',
  'nog-niet-klaar', 'ronnies-kitchen', 'dooie-boel', 'fles-fireman', 'tempiecie'];
const PLACES = ['het-podium', 'ronnies-kitchen', 'dooie-boel'];

const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };
/* Every card picture inside loc has loaded (and there is at least one). */
const artLoaded = (loc) => expect.poll(() => loc.evaluate((el) => {
  const imgs = [...el.querySelectorAll('img[src*="-art/"]')];
  return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0);
}), { timeout: 15000 }).toBe(true);

function watch(page) {
  const bad = [];
  page.on('pageerror', (e) => bad.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400 && /assets\//.test(r.url())) bad.push(r.url()); });
  return bad;
}

test('the new pictures show in the hand, the pop-up, on the board and as the Place', async ({ page }) => {
  const bad = watch(page);
  await page.goto(URL);
  /* A vs-bot game at our turn, then the board as we want it. */
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('art14dec', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, me = s.players[0], opp = s.players[1];
    me.active = E.toPlay({ uid: 'act', id: 'chris-beatmaker' });
    me.bench = [];
    opp.active = E.toPlay({ uid: 'opp', id: 'jeffrey-strongman' }); opp.hand = [];
    s.place = { uid: 'pl', id: 'het-podium' };
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
  for (let i = 0; i < 40 && await page.locator('#popup .popup').count(); i++) {
    await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
  await artLoaded(page.locator('#app [data-mos="act"]'));
  /* Six in hand at a time: more would not fit on the screen. */
  for (const six of [NEW.slice(0, 6), NEW.slice(6, 12), NEW.slice(12)]) {
    await page.evaluate((six) => {
      const UI = window.UI;
      UI.st.g.players[0].hand = six.map((id) => ({ uid: 'h-' + id, id }));
      UI.closeSheet(); UI.render();
    }, six);
    for (const id of six) await artLoaded(page.locator('#app .handbtn[data-uid="h-' + id + '"]'));
    await shot(page, 'game-' + six[0]);
    for (const id of six) {
      await page.locator('#app .handbtn[data-uid="h-' + id + '"]').click();
      await artLoaded(page.locator('#layer .panel').first());
      await page.evaluate(() => window.UI.closeSheet());
    }
  }
  for (const id of PLACES) {
    await page.evaluate((id) => { window.UI.st.g.place = { uid: 'pl', id }; window.UI.render(); }, id);
    await artLoaded(page.locator('#app .place, #app .dplacecard'));
  }
  expect(bad).toEqual([]);
});

test('the new pictures show on the pack reveal and in its close-up', async ({ page }) => {
  const bad = watch(page);
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 1 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await page.evaluate(() => { window.MosjesStore.roll = () => ['mings-daggoe', 'keyboard', 'tempiecie', 'het-podium', 'chris-beatmaker'].map((id) => ({ id, finish: 'normal' })); });
  await page.locator('#screen [data-do=rip]').click();
  const cards = page.locator('#screen .rcard');
  await expect(cards).toHaveCount(5);
  for (let i = 0; i < 5; i++) { await cards.nth(i).click(); await page.waitForTimeout(400); }
  await expect.poll(() => page.locator('#screen').getAttribute('data-step'), { timeout: 30000 }).toBe('summary');
  for (let i = 0; i < 5; i++) await artLoaded(cards.nth(i));
  await page.waitForTimeout(800);
  await shot(page, 'pack');
  await cards.nth(1).click();
  await artLoaded(page.locator('.cond-zoom .cz-card'));
  await shot(page, 'closeup');
  expect(bad).toEqual([]);
});
