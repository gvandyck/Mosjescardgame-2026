// Bench v2: pulls are 7+, and played cards can wear (Gandalf, 2 Dec 2026; js/app/wear.js, js/app/copies.js).
// Each card of yours that went onto the table has a 1 in 10 chance to lose half a point on one part (26 Dec; was 1); cards you didn't play stay as they were.
// Run: BENCH_PORT=5527 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs wear
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function login(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#game/bot');
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  return errors;
}
/* Play the game to the end: both sides by the bot's choices, through the real UI.dispatch (so wear tracking sees every move). */
const finish = (page) => page.evaluate(() => {
  const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
  for (let i = 0; i < 4000 && UI.st.g.phase !== 'over'; i++) {
    UI.closeSheet();
    const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' };
    if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
  }
  UI.clearPopups(); UI.closeSheet(); UI.tick();
});
const copies = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.MosjesSave.me().copies)));

test('A starter deck and pack pulls are always a 7 or better', async ({ page }) => {
  const errors = await login(page);
  const grades = await page.evaluate(() => {
    const p = window.MosjesSave.me(), C = window.MosjesCopies;
    const out = Object.values(p.copies).flat().map((c) => C.gradeOf(c.scores));
    for (let i = 0; i < 3000; i++) out.push(C.gradeOf(C.rollScores(Math.random)));
    return out;
  });
  expect(grades.length).toBe(3030);
  expect(Math.min(...grades)).toBeGreaterThanOrEqual(7);
  expect(errors).toEqual([]);
});

test('Every played card gets hurt when the dice say so; cards not played keep their condition; the end screen lists it', async ({ page }) => {
  const errors = await login(page);
  await page.evaluate(() => { window.MosjesWear.rng = () => 0; });   // the 1-in-10 always hits, part = corners (centering never wears, 19 Dec)
  await page.evaluate(() => window.__bench.start('wear-1', 'bot'));
  const before = await copies(page);
  await finish(page);
  const played = await page.evaluate(() => window.MosjesWear.played());
  const ids = Object.values(played);
  expect(ids.length).toBeGreaterThan(5);
  const after = await copies(page);
  const wear = await page.evaluate(() => window.UI.st.wear);
  // every played card instance wore exactly half a corners point on one copy (Gandalf, 26 Dec: a whole point was too much); nothing else changed
  const n = {};
  ids.forEach((id) => { n[id] = (n[id] || 0) + 1; });
  expect(wear.length).toBe(ids.length);
  Object.keys(before).forEach((id) => {
    const lost = before[id].reduce((sum, c, i) => sum + (c.scores.corners - after[id][i].scores.corners), 0);
    expect(lost).toBe((n[id] || 0) / 2);
    before[id].forEach((c, i) => ['centering', 'surface', 'print'].forEach((k) => expect(after[id][i].scores[k]).toBe(c.scores[k])));
  });
  // the most worn copy was the one that played
  const al = wear.find((x) => x.id === 'alyssa-bulldozer');
  if (al) {
    const g = (s) => Math.min(s.centering, s.corners, s.surface, s.print);
    const grades = before['alyssa-bulldozer'].map((c) => g(c.scores));
    expect(grades[al.copy]).toBe(Math.min(...grades));
  }
  const note = page.locator('#layer .panel.end .wear-note');
  await expect(note).toContainText('Wear');
  await expect(note).toContainText('corners');
  expect(errors).toEqual([]);
});

test('Centering never drops from play: every hit lands on corners, surface or print (card wear v4, 19 Dec)', async ({ page }) => {
  const errors = await login(page);
  const res = await page.evaluate(() => {
    const p = window.MosjesSave.me(), W = window.MosjesWear, cards = {}, ids = Object.keys(p.copies);
    ids.forEach((id, i) => { cards['u' + i] = id; });
    const before = JSON.stringify(Object.values(p.copies).flat().map((c) => c.scores.centering));
    // every other draw: 0 = the 1-in-10 hits, then the part draw walks through low, middle and high values
    let n = 0, k = 0;
    const rng = () => (n++ % 2 === 0 ? 0 : [0.05, 0.4, 0.75, 0.99][k++ % 4]);
    const hits = W.apply(p, rng, false, cards);
    return { hits: hits.map((h) => h.part), before, after: JSON.stringify(Object.values(p.copies).flat().map((c) => c.scores.centering)) };
  });
  expect(res.hits.length).toBeGreaterThan(5);
  expect(res.hits).not.toContain('centering');
  expect([...new Set(res.hits)].sort()).toEqual(['corners', 'print', 'surface']);
  expect(res.after).toBe(res.before);
  expect(errors).toEqual([]);
});

test('An old copy (whole scores) also drops half a grade per hit, never a whole one (26 Dec)', async ({ page }) => {
  const errors = await login(page);
  const res = await page.evaluate(() => {
    const p = window.MosjesSave.me(), C = window.MosjesCopies, id = 'alyssa-bulldozer';
    // [corners, the other three]: the grades before are 10, 8.5 (one low part), 8 (all low) and 1 (can't get worse)
    return [[10, 10], [8, 9], [8, 8], [1, 1]].map(([low, rest]) => {
      p.copies[id] = [{ uid: 'old', finish: 'normal', scores: { centering: rest, corners: low, surface: rest, print: rest, v: 2 } }];
      const grades = [C.gradeOf(p.copies[id][0].scores)];
      for (let i = 0; i < 2; i++) { window.MosjesWear.apply(p, () => 0, false, { u: id }); grades.push(C.gradeOf(p.copies[id][0].scores)); }
      return grades;
    });
  });
  expect(res).toEqual([[10, 9.5, 9], [8.5, 8, 7.5], [8, 7.5, 7], [1, 1, 1]]);
  expect(errors).toEqual([]);
});

test('No hit: nothing changes and the end screen says so; Bot vs Bot never wears your cards', async ({ page }) => {
  const errors = await login(page);
  await page.evaluate(() => { window.MosjesWear.rng = () => 0.99; });
  await page.evaluate(() => window.__bench.start('wear-2', 'bot'));
  const before = await copies(page);
  await finish(page);
  expect(await copies(page)).toEqual(before);
  await expect(page.locator('#layer .panel.end .wear-note')).toContainText('without a scratch');
  await page.evaluate(() => { window.MosjesWear.rng = () => 0; });
  await page.evaluate(() => window.__bench.start('wear-3', 'watch'));
  await finish(page);
  expect(await copies(page)).toEqual(before);
  await expect(page.locator('#layer .panel.end .wear-note')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Wear hits the copies in your deck, never a spare copy (deck-builder, 2 Dec)', async ({ page }) => {
  const errors = await login(page);
  // A spare Alyssa, more worn than the two in the deck: the old rule (most worn copy) would pick it.
  await page.evaluate(() => window.MosjesSave.changeMe((p) => {
    window.MosjesCopies.add(p, 'alyssa-bulldozer', 'normal');
    const l = p.copies['alyssa-bulldozer']; l[l.length - 1].scores = { centering: 7, corners: 10, surface: 10, print: 10, v: 2 };   // 3 flaws on one part = a 7.5 (half grades)
  }));
  const spare = await page.evaluate(() => { const p = window.MosjesSave.me(); return p.copies['alyssa-bulldozer'].find((c) => !window.MosjesDeck.inDeck(p, c.uid)).uid; });
  await page.evaluate(() => { window.MosjesWear.rng = () => 0; });
  await page.evaluate(() => window.__bench.start('wear-1', 'bot'));
  expect(await page.evaluate(() => window.UI.st.g.players[0].deckId)).toBe('my-deck');
  await finish(page);
  const after = await page.evaluate((u) => window.MosjesSave.me().copies['alyssa-bulldozer'].find((c) => c.uid === u).scores, spare);
  expect(after).toEqual({ centering: 7, corners: 10, surface: 10, print: 10, v: 2 });
  const wore = await page.evaluate(() => (window.UI.st.wear || []).filter((x) => x.id === 'alyssa-bulldozer').length);
  expect(wore).toBeGreaterThan(0);   // seed wear-1 plays Alyssa (see the test above)
  expect(errors).toEqual([]);
});
