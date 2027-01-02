// Bench v2 Auto battle (Gandalf, 3 Dec 2026): your deck vs a friend's deck or a bot deck, the bot plays both, coins for the result.
// ?local: the friends are the other players on this device. Desktop 1920x1080.
// Run: BENCH_PORT=5531 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs autobattle
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* Sander (Gamekamer) and Gandalf (Sterke Jongens) on this device; Gandalf is signed in. */
async function setup(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesAutoPool.reset();
    S.create('Sander'); window.MosjesCollection.giveStarter('gamekamer');
    S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
  });
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const opps = (page) => page.locator('#screen .ab-opp');

test('From the lobby: the opponent list, a fight against a friend, Skip, coins and records saved', async ({ page }) => {
  const errors = await setup(page);
  await page.locator('#screen [data-do=auto]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('autobattle');
  await expect(opps(page)).toHaveCount(1 + await page.evaluate(() => window.MosjesBotDecks.length));
  await expect(opps(page).nth(0)).toContainText('Sander’s deck');
  await expect(opps(page).nth(0)).toContainText('Gamekamer · 30 cards · No fights yet');
  await expect(opps(page).nth(1)).toContainText('Gandoe & Michelle');
  await expect(opps(page).nth(1)).toContainText('Bot · 30 cards');
  await expect(page.locator('#screen [data-k=left]')).toContainText('10 of 10');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/autobattle-list.png' });

  const before = (await me(page)).coins;
  await page.evaluate(() => { window.MosjesWear.rng = () => 0.99; });   // no wear in this test
  await opps(page).nth(0).click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  const names = await page.evaluate(() => window.UI.st.g.players.map((p) => p.name + '|' + p.deckId));
  expect(names).toEqual(['Gandalf|my-deck', 'Sander|opp:' + (await page.evaluate(() => window.MosjesSave.profiles().find((p) => p.name === 'Sander').id))]);
  expect(await page.evaluate(() => [window.UI.st.g.turnLimit, window.UI.st.g.tieBreak])).toEqual([30, 'ko']);
  if (SHOTS) { await page.waitForTimeout(2500); await page.screenshot({ path: SHOTS + '/autobattle-board.png' }); }
  await page.locator('#app [data-do=skip]').click();

  const end = page.locator('#layer .panel.end');
  await expect(end).toBeVisible();
  const r = await page.evaluate(() => window.UI.st.reward);
  expect(r.auto).toBe(true);
  expect(r.coins).toBe(r.result === 'win' ? 200 : 0);
  await expect(end.locator('.reward')).toContainText('+' + r.coins + ' coins');
  await expect(end.locator('.end-stats')).toContainText('Paid fights left 9');
  await expect(end.locator('h2')).toContainText(r.result === 'win' ? 'Your deck wins!' : r.result === 'loss' ? 'Your deck lost' : 'A draw');
  expect(await page.evaluate(() => window.UI.summaryText())).toContain('Mode: Auto battle ·');   // not "Bot vs Bot" (Gandalf, 3 Dec)
  const after = await me(page);
  expect(after.coins).toBe(before + r.coins);
  expect(after.daily.auto.paid).toBe(1);
  expect(after.stats.auto[r.result === 'win' ? 'wins' : r.result === 'loss' ? 'losses' : 'draws']).toBe(1);
  expect(after.stats.games).toBe(0);   // Vs bot record untouched
  if (r.result !== 'draw') {
    const recs = await page.evaluate(() => JSON.parse(localStorage.getItem('mosjes.benchv2.autobattle')));
    const sander = await page.evaluate(() => window.MosjesSave.profiles().find((p) => p.name === 'Sander').id);
    expect(recs[sander]).toEqual(r.result === 'win' ? { wins: 0, losses: 1 } : { wins: 1, losses: 0 });
    expect(recs[after.id]).toEqual(r.result === 'win' ? { wins: 1, losses: 0 } : { wins: 0, losses: 1 });
  }
  if (SHOTS) await page.screenshot({ path: SHOTS + '/autobattle-end.png' });

  // Home → dashboard; the Auto battle list shows the record
  await end.locator('[data-do=home]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe(await page.evaluate(() => window.Shell.home()));
  await page.evaluate(() => window.Shell.go('autobattle'));
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('autobattle');
  await expect(page.locator('#screen [data-k=left]')).toContainText('9 of 10');
  if (r.result !== 'draw') await expect(opps(page).nth(0)).toContainText(r.result === 'win' ? '0 W · 1 L' : '1 W · 0 L');
  expect(await page.evaluate(() => window.UI.st.auto)).toBe(null);
  expect(errors).toEqual([]);
});

test('After 10 paid fights a day a fight pays nothing; your cards can wear', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => {
    const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    window.MosjesSave.changeMe((p) => { p.daily.auto = { day, paid: 10 }; });
    window.MosjesWear.rng = () => 0;   // every played card wears
  });
  await page.goto(URL + '#autobattle');
  await expect(page.locator('#screen [data-k=left]')).toContainText('0 of 10');
  const before = (await me(page)).coins;
  await page.locator('#screen [data-do=random]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  await page.locator('#app [data-do=skip]').click();
  const end = page.locator('#layer .panel.end');
  await expect(end.locator('.reward')).toContainText('No coins: you had your 10 paid fights today.');
  expect((await me(page)).coins).toBe(before);
  await expect(end.locator('.wear-note')).toContainText('Wear');
  expect((await page.evaluate(() => window.UI.st.wear)).length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('A deck that can’t be played: say why, offer Fix my deck, no fights', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.deck = []; }));
  await page.goto(URL + '#autobattle');
  await expect(page.locator('#screen .deck-note')).toContainText('Your deck is empty');
  await expect(page.locator('#screen [data-do=random]')).toHaveCount(0);
  await expect(page.locator('#screen .ab-list ul.off')).toHaveCount(1);
  await page.locator('#screen [data-do=deck]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('deck');
  expect(errors).toEqual([]);
});

test('Your Holo copies show their foil in the big pop-up; the opponent’s cards don’t (Gandalf, 4 Dec)', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { Object.values(p.copies).forEach((l) => l.forEach((c) => { c.finish = 'holo'; })); }));
  expect(await page.evaluate(() => Object.values(window.MosjesDeck.finishes(window.MosjesSave.me())).flat().every((f) => f === 'holo'))).toBe(true);
  await page.goto(URL + '#autobattle');
  await page.locator('#screen .ab-opp').last().click();   // a starter deck: plain copies
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('game');
  expect(await page.evaluate(() => window.UI.st.g.players[0].deck.concat(window.UI.st.g.players[0].hand).every((c) => c.finish === 'holo'))).toBe(true);
  expect(await page.evaluate(() => window.UI.st.g.players[1].deck.concat(window.UI.st.g.players[1].hand).some((c) => c.finish))).toBe(false);
  /* Tap through the pop-ups (they wait for a tap) and look at one of yours and one of theirs. */
  const seen = { you: null, them: null };
  for (let i = 0; i < 80 && !(seen.you && seen.them); i++) {
    const pop = page.locator('#popup .popup');
    await expect(pop).toBeVisible({ timeout: 30000 });
    const side = (await pop.getAttribute('class')).includes(' you') ? 'you' : 'them';
    const mc = pop.locator('.pcard .mc');
    if (!seen[side] && await mc.count()) {
      seen[side] = await mc.first().getAttribute('class');
      if (side === 'you' && SHOTS) await page.screenshot({ path: SHOTS + '/autobattle-holo-popup.png' });
    }
    await pop.click();
  }
  expect(seen.you).toMatch(/fin-holo/);
  expect(seen.you.split(' ')).toContain('anim');
  expect(seen.them).not.toMatch(/fin-/);
  expect(errors).toEqual([]);
});
