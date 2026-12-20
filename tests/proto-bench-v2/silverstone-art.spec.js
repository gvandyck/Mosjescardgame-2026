// Bench v2: Silverstone (#145, arcade hall) and Those Eyelashes Tho... (#90, green eye) have new art (Gandalf, 19 Dec): new file
// names, so week-cached copies of the old pictures are never shown. Hand pop-up + the Place in play. SHOT_DIR=<folder> saves shots.
// Run: BENCH_PORT=5539 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/silverstone-art.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ART = 'assets/place-art/Silverstone arcade.jpeg';
test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

const loaded = (loc) => expect.poll(() => loc.evaluate((el) => {
  const imgs = [...el.querySelectorAll('img[src*="Silverstone"]')];
  return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0 && decodeURI(i.src).includes('Silverstone arcade.jpeg'));
}), { timeout: 15000 }).toBe(true);

test('Silverstone shows its new arcade art in the pop-up and as the Place', async ({ page }) => {
  const bad = [];
  page.on('pageerror', (e) => bad.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400 && /assets\//.test(r.url())) bad.push(r.url()); });
  await page.goto(URL);
  expect(await page.evaluate(() => window.MOSJES_DECK.cards.find((c) => c.id === 'silverstone'))).toMatchObject(
    { name: 'Silverstone', number: 145, art: ART, text: 'Attacks by a Chris, Cless, West, Gandoe or Ronald do +30.' });
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('silverstone', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g;
    s.players[0].hand = [{ uid: 'h-ss', id: 'silverstone' }];
    s.place = { uid: 'pl', id: 'silverstone' };
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
  for (let i = 0; i < 40 && await page.locator('#popup .popup').count(); i++) {
    await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
  await loaded(page.locator('#app .place, #app .dplacecard').first());
  await page.locator('#app .handbtn[data-uid="h-ss"]').click();
  await loaded(page.locator('#layer .panel').first());
  if (SHOTS) await page.screenshot({ path: SHOTS + '/silverstone-card.png' });
  await page.evaluate(() => window.UI.closeSheet());

  /* Those Eyelashes Tho... (#90), the same day: the green eye. */
  expect(await page.evaluate(() => window.MOSJES_DECK.cards.find((c) => c.id === 'those-eyelashes-tho'))).toMatchObject(
    { name: 'Those Eyelashes Tho...', number: 90, art: 'assets/snelle-art/Those Eyelashes Tho eye.jpeg', artPos: '50% 40%' });
  await page.evaluate(() => { window.UI.st.g.players[0].hand = [{ uid: 'h-eye', id: 'those-eyelashes-tho' }]; window.UI.render(); });
  await page.locator('#app .handbtn[data-uid="h-eye"]').click();
  await expect.poll(() => page.locator('#layer .panel').first().evaluate((el) => {
    const imgs = [...el.querySelectorAll('img[src*="Eyelashes"]')];
    return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0 && decodeURI(i.src).includes('Those Eyelashes Tho eye.jpeg'));
  }), { timeout: 15000 }).toBe(true);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/those-eyelashes-card.png' });
  expect(bad).toEqual([]);
});
