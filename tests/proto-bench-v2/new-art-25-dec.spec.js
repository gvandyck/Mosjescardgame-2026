// Bench v2: the pictures Gandalf picked on 25 Dec 2026 (and the drieluik of 27 Dec: Dikke Jonko, Affoe, Straffoe; and Tikker; and four Special Energies in gold), in the real game: hand, pop-up, on a Mosje (tools) and as the Place.
// SHOT_DIR=<folder> saves screenshots for a look by eye.
// Run: BENCH_PORT=5538 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs new-art-25-dec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const PICKED = {
  'ff-haaltje-nemen': 'Ff Haaltje Nemen Lips.webp',
  'de-belt': 'De Belt.webp',
  'a-mili': 'Dobbeltje.webp',
  'je-weet-niet': 'Je Weet Niet.webp',
  'terras-aad': 'Terras Aad Woonkamer.webp',
  'shadowboxen': 'Shadowboxen Container.webp',
  'bowie-stormey': 'Bowie and Stormey.webp',
  'yoke-pedals': 'Yoke and Pedals.webp',
  'jantje-jantje': 'Jantje Jantje Whisper.webp',
  'slecht-gezet': 'Slecht Gezet.webp',
  'dikke-jonko': 'Dikke Jonko Drieluik.webp',
  'affoe': 'Affoe Drieluik.webp',
  'tikker': 'Tikker Tafel.webp',
  'straffoe': 'Straffoe Drieluik.webp',
  'varkenspootjes': 'Varkenspootjes Goud.webp',
  'ronald-kip': 'Ronald Kip Goud.webp',
  'late-night-clicks': 'Late Night clicks Pixie.webp',
  'perfect-stepchart': 'Perfect stepchart Goud.webp',
  'jammertje-gepakt': 'Jammertje Gepakt.webp',
  'perron': 'Perron Club.webp',
  'ronnies-kitchen': 'Ronnies Kitchen Chef.webp'
};
/* Since 29 Dec 2026 a picture that took an older one's place is on the Alt Art of its card. */
const ALT = ['ff-haaltje-nemen', 'a-mili', 'terras-aad', 'shadowboxen', 'bowie-stormey', 'dikke-jonko', 'affoe', 'tikker', 'straffoe', 'varkenspootjes', 'ronald-kip', 'late-night-clicks', 'perfect-stepchart', 'perron', 'ronnies-kitchen'];
const IDS = Object.keys(PICKED), inGame = (id) => (ALT.includes(id) ? { id, alt: id + '-alt' } : { id });

/* The picture with this file name is inside loc and has loaded. */
const shows = (loc, file) => expect.poll(() => loc.evaluate((el, file) =>
  [...el.querySelectorAll('img')].some((i) => decodeURIComponent(i.src).includes('/' + file) && i.complete && i.naturalWidth > 0), file), { timeout: 15000 }).toBe(true);

for (const [name, use] of [
  ['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }],
  ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]
]) test.describe(name, () => {
  test.use(use);
  test('the picked pictures show in the hand, the pop-up and as the Place', async ({ page }) => {
    const bad = [];
    page.on('pageerror', (e) => bad.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && /assets\//.test(r.url())) bad.push(r.url()); });
    const shot = async (what) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-' + what + '.png' }); };
    await page.goto(URL);
    await page.evaluate((ids) => {
      const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
      window.__bench.start('art25dec', 'bot');
      for (let i = 0; i < 400; i++) {
        const s = UI.st.g;
        if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
        UI.closeSheet();
        const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
        if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
      }
      const s = UI.st.g, me = s.players[0], opp = s.players[1];
      me.active = E.toPlay({ uid: 'act', id: 'flightsim-coert' }); me.bench = [];
      opp.active = E.toPlay({ uid: 'opp', id: 'jeffrey-strongman' }); opp.hand = [];
      me.hand = ids.map((c) => ({ uid: 'h-' + c.id, ...c }));
      s.place = { uid: 'pl', id: 'ronnies-kitchen', alt: 'ronnies-kitchen-alt', owner: 0 };
      UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
    }, IDS.map(inGame));
    for (let i = 0; i < 40 && await page.locator('#popup .popup').count(); i++) {
      await page.locator('#popup .popup').click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(30);
    }
    for (const id of IDS) await shows(page.locator('#app .handbtn[data-uid="h-' + id + '"]'), PICKED[id]);
    await expect.poll(() => page.locator('#app').evaluate((el, f) => [...el.querySelectorAll('.place img, .dplacecard img, [class*=place] img')].some((i) => decodeURIComponent(i.src).includes('/' + f) && i.naturalWidth > 0), PICKED['ronnies-kitchen'])).toBe(true);
    await shot('board');
    for (const id of IDS) {
      // One card in hand: in a full hand the cards overlap and the click lands on the neighbour.
      await page.evaluate((c) => { const UI = window.UI; UI.st.g.players[0].hand = [{ uid: 'h-' + c.id, ...c }]; UI.render(); }, inGame(id));
      await page.locator('#app .handbtn[data-uid="h-' + id + '"]').click();
      await shows(page.locator('#layer .panel').first(), PICKED[id]);
      await shot(id);
      await page.evaluate(() => window.UI.closeSheet());
    }
    expect(bad).toEqual([]);
  });
});
