// Battle tracking online (9 Dec 2026): real fights on the Firebase emulator, through the real game code and the real rules.
// A friend's finished fights land in benchBattles; the owner (allowlist) reads and sees them on #battles; a friend sees nothing,
// not even their own; a planted record with page content shows as plain text. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { openAdmin } from '../helpers-me-menu.js';
import { wipe, plant, join, go, pwned, bad } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });

const fights = (page) => page.evaluate(async () => { const a = MosjesSave.cloud.api(); const s = await a.fs.getDocsFromServer(a.fs.collection(a.db, 'benchBattles')); return s.size; });

test('a friend’s fights are recorded; only the owner reads them, and sees them on the Battles page', async ({ browser, request }) => {
  await plant(request, 'allowlist/boss@test.com', { admin: false });
  const anna = await join(browser, open, 'anna@test.nl', 'Anna'), boss = await join(browser, open, 'boss@test.com', 'Boss');
  await anna.evaluate(() => { __bench.anim('off'); __bench.start('live1', 'watch'); });
  await anna.evaluate(() => UI.skipToEnd());
  await anna.evaluate(() => { UI.leaveGame(); __bench.start('live2', 'bot'); });
  await anna.evaluate(() => {
    for (let i = 0; i < 20000 && UI.st.g.phase !== 'over'; i++) { const s = UI.st.g, a = MosjesBot.next(s, MosjesEngine.actor(s)) || { type: 'endTurn' }; if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' }); }
    UI.clearPopups(); UI.clearFx(); UI.tick();   // skip the last pop-ups so the end comes at once
  });
  await anna.waitForFunction(() => MosjesSave.cloud.saving() === 0);

  /* the owner reads both, as written by the real game (so the rules accepted real records) */
  await expect.poll(() => fights(boss)).toBe(2);
  const rows = await boss.evaluate(() => MosjesBattles.all());
  expect(rows.map((r) => r.mode).sort()).toEqual(['bot', 'watch']);
  expect(rows.every((r) => r.name === 'Anna' && /^[a-z0-9:,-]+$/.test(r.d0))).toBe(true);
  await openAdmin(boss, 'Battles');
  await expect(boss.locator('.bt-sum')).toContainText('2 fights');

  /* a friend: no link, not even their own records, and the page sends them Home */
  await anna.locator('[data-me-menu]:visible').first().click();
  await expect(anna.locator('#me-menu [data-me=admin]')).toHaveCount(0);
  await expect(anna.evaluate(() => MosjesBattles.all().then(() => 'read', () => 'refused'))).resolves.toBe('refused');
  await anna.evaluate(() => { location.hash = '#battles'; });
  await expect(anna.locator('body')).toHaveAttribute('data-route', 'dashboard');
  expect(anna.errors).toEqual([]);
  expect(boss.errors).toEqual([]);
});

test('a fight is only written once, and a failing write never touches the game', async ({ browser, request }) => {
  const anna = await join(browser, open, 'anna@test.nl', 'Anna');
  await anna.evaluate(() => { __bench.anim('off'); __bench.start('once', 'watch'); return UI.skipToEnd(); });
  await anna.waitForFunction(() => MosjesSave.cloud.saving() === 0);
  /* the same record again is refused by the rules (create only), quietly */
  const again = await anna.evaluate(async () => {
    const a = MosjesSave.cloud.api(), uid = a.uid();
    const mine = MosjesBattleRecord.build(UI.st.g, { mode: 'watch', auto: null, decks: UI.st.decksUsed, uid, name: 'Anna' });
    try { await a.fs.setDoc(a.fs.doc(a.db, 'benchBattles', uid + '_' + mine.at), mine); return 'written'; } catch (e) { return e.code; }
  });
  expect(again).toBe('permission-denied');
  /* a record with the wrong shape is refused quietly by save() (a console warning, no error page) */
  await anna.evaluate(() => MosjesBattles.save({ v: 1, uid: MosjesSave.cloud.uid(), at: Date.now(), mode: 'hot' }));
  await anna.waitForTimeout(500);
  expect(anna.errors).toEqual([]);
});

test('a planted record with page content shows as plain text on the Battles page', async ({ browser, request }) => {
  await plant(request, 'allowlist/boss@test.com', { admin: false });
  const at = Date.now() - 1000;
  await plant(request, 'benchBattles/evil_' + at, { v: 1, uid: 'evil', name: 'Evil', at, mode: 'watch', seed: 's', n0: bad('n0'), n1: bad('n1'), l0: bad('l0'), l1: 'gamekamer',
    d0: bad('d0'), d1: 'gym:30', winner: 0, end: bad('end'), turns: 10, ko: [3, 0], first: 0, p0: '', p1: '' });
  const boss = await join(browser, open, 'boss@test.com', 'Boss');
  await go(boss, 'battles');
  await expect(boss.locator('.bt-sum')).toContainText('1 fight ·');
  await boss.waitForTimeout(300);
  expect(await pwned(boss)).toEqual([]);
  expect(boss.errors).toEqual([]);
});
