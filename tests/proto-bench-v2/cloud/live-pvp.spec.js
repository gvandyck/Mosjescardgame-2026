// Bench v2 friend matches: two players in two browsers against the Firebase emulator (14 Dec 2026).
// Invite link → join → a whole match, leaving and coming back, a lost connection, both acting at once, giving up,
// and two phones on different versions of the game. Run: npm run test:bench-cloud
// Screenshots: SHOT_DIR=<folder>.
import { test, expect } from '@playwright/test';
import { URL, wipe, saved, go, AUTH, FS } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { while (open.length) await open.pop().close(); });

const PHONE = { width: 390, height: 844 }, DESK = { width: 1920, height: 1080 };
const shot = (page, name) => (process.env.SHOT_DIR ? page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }) : null);

async function device(browser, viewport) {
  const ctx = await browser.newContext({ viewport });
  open.push(ctx);
  await ctx.route('**/js/app/cloud/cloud.js*', async (r) => {
    const res = await r.fetch();
    const fs = new globalThis.URL(FS).port, auth = new globalThis.URL(AUTH).port;
    await r.fulfill({ response: res, body: (await res.text()).replace('http://127.0.0.1:9099', 'http://127.0.0.1:' + auth).replace("'127.0.0.1', 8080", "'127.0.0.1', " + fs) });
  });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
const route = (page, name) => expect(page.locator('body')).toHaveAttribute('data-route', name);

/* Sign in as this person on whatever page is open; a first time also picks a name and a starter deck. */
async function signIn(page, email, name) {
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.evaluate((e) => MosjesSave.cloud.testSignIn(e), email);
  await page.fill('#name', name);
  await page.getByRole('button', { name: 'Let’s go' }).click();
  await page.locator('#screen [data-do=pick][data-deck=sterke-jongens]').click();
  await page.locator('#screen [data-do=yes]').click();
}
async function player(browser, email, name, viewport = DESK) {
  const page = await device(browser, viewport);
  await page.goto(URL);
  await signIn(page, email, name);
  await route(page, 'dashboard');
  return page;
}

/* The invite: made on Gandalf's screen, its link opened by Sander. → the match id */
async function invite(a) {
  await a.locator('#screen [data-do=play]').click();   // Home's Play button
  await route(a, 'play');
  await a.getByRole('button', { name: 'Invite a friend' }).click();
  const link = await a.locator('.live-share input').inputValue();
  expect(link).toContain('play=');
  return link;
}
async function started(browser, sanderView = PHONE) {
  const a = await player(browser, 'gandalf@test.nl', 'Gandalf');
  const b = await player(browser, 'sander@test.nl', 'Sander', sanderView);
  const link = await invite(a);
  await b.goto(link);
  await route(b, 'play');
  await shot(b, 'invite-phone');
  await b.getByRole('button', { name: 'Play', exact: true }).click();
  await route(b, 'game');
  await route(a, 'game');
  return { a, b, link };
}

/* One move by this phone, chosen by the bot, through the same UI.dispatch a tap uses. → 'moved' | 'wait' | 'over' | 'none' */
const step = (page) => page.evaluate(() => {
  const UI = window.UI, E = __bench.E, st = UI.st;
  if (!st.g || st.mode !== 'live') return 'none';
  UI.clearPopups(); UI.clearFx(); UI.tick();
  if (st.g.phase === 'over') return 'over';
  if (E.actor(st.g) !== st.viewer) return 'wait';
  if (st.sheetOpen) UI.closeSheet();
  const a = MosjesBot.next(st.g, st.viewer) || { type: 'endTurn' };
  return UI.dispatch(a) || UI.dispatch({ type: 'endTurn' }) ? 'moved' : 'wait';
});
async function playOn(a, b, moves) {
  let made = 0;
  for (let i = 0; i < moves * 40 && made < moves; i++) {
    const x = await step(a), y = await step(b);
    made += (x === 'moved') + (y === 'moved');
    if (x === 'over' && y === 'over') break;
    if (x !== 'moved' && y !== 'moved') await a.waitForTimeout(60);
  }
  return made;
}
const board = (page) => page.evaluate(() => JSON.stringify(window.UI.st.g));
/* Both phones show the same board (after the last move has travelled). */
async function same(a, b) {
  await expect.poll(async () => { await a.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); }); await b.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); }); return (await board(a)) === (await board(b)); }, { timeout: 15000 }).toBe(true);
}
const calm = (page) => page.evaluate(() => { UI.animSetting('off'); UI.popWait('auto'); });

test('invite link, join, a whole match on two phones', async ({ browser }) => {
  test.setTimeout(240000);
  const { a, b } = await started(browser);
  // each sees their own hand only, and the other's name
  const seats = await Promise.all([a, b].map((p) => p.evaluate(() => ({ v: UI.st.viewer, names: UI.st.g.players.map((x) => x.name), seed: UI.st.g.seed }))));
  expect(seats[0].v).toBe(0);
  expect(seats[1].v).toBe(1);
  expect(seats[0].names).toEqual(['Gandalf', 'Sander']);
  expect(seats[0].seed).toBe(seats[1].seed);
  // the first choice by real taps, on whichever phone has to make it
  for (let i = 0; i < 2; i++) {
    const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
    const who = actor === 0 ? a : b;
    await who.locator('#layer .pickbtn').first().click();
    await same(a, b);
  }
  await shot(a, 'board-desktop');
  await shot(b, 'board-phone');
  // End turn by a real tap, on both phones in turn (the waiting one can't)
  for (let i = 0; i < 2; i++) {
    const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
    const [who, waiter] = actor === 0 ? [a, b] : [b, a];
    await expect(waiter.locator('#app [data-do=endTurn]:enabled')).toHaveCount(0);
    await who.locator('#app [data-do=endTurn]').first().click();
    await expect.poll(() => a.evaluate(() => UI.st.g.turn)).toBe(i + 2);
    await same(a, b);
  }
  await calm(a); await calm(b);
  await playOn(a, b, 2000);
  await same(a, b);
  const end = await a.evaluate(() => ({ phase: UI.st.g.phase, winner: UI.st.g.winner }));
  expect(end.phase).toBe('over');
  const [w, l] = end.winner === 0 ? [a, b] : [b, a];
  await expect(w.locator('.panel.end h2')).toHaveText('You win!');
  await expect(l.locator('.panel.end h2')).toContainText('wins');
  await shot(l, 'end-lost');
  await w.getByRole('button', { name: 'Friend games' }).click();
  await expect(w.locator('.live-row[data-kind=won]')).toHaveCount(1);
  await l.getByRole('button', { name: 'Friend games' }).click();
  await expect(l.locator('.live-row[data-kind=lost]')).toHaveCount(1);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('leaving, coming back and a reload: the game waits', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 8);
  await same(a, b);
  // Sander leaves through the menu; Gandalf plays on until it is Sander's turn
  await b.locator('#app [data-do=menu]').first().click();
  await shot(b, 'menu-phone');
  await b.getByRole('button', { name: 'Leave: the game waits for you' }).click();
  await route(b, 'play');
  for (let i = 0; i < 40 && (await step(a)) !== 'wait'; i++) await a.waitForTimeout(50);
  await expect(b.locator('.live-row[data-kind=yours]')).toContainText('Your turn');
  await shot(b, 'list-phone');
  await b.locator('.live-row [data-do=open]').click();
  await route(b, 'game');
  await same(a, b);
  // a reload (a closed tab): the game is in the list again
  await a.reload();
  await expect.poll(() => a.evaluate(() => window.MosjesSave && !!MosjesSave.current())).toBe(true);
  await go(a, 'play');
  await a.locator('.live-row [data-do=open]').click();
  await route(a, 'game');
  await calm(a);
  await same(a, b);
  expect(await playOn(a, b, 6)).toBeGreaterThan(0);
  await same(a, b);
  // and it doesn't stand in the way of another mode
  await a.evaluate(() => Shell.go('dashboard'));
  await route(a, 'dashboard');
  await a.evaluate(() => Shell.go('game/bot'));
  await expect.poll(() => a.evaluate(() => UI.st.mode + ' ' + !!UI.st.g)).toBe('bot true');
  expect(await a.evaluate(() => MosjesLiveGame.current())).toBeNull();
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('a move made without a connection arrives when it is back', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 6);
  await same(a, b);
  const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
  const [mover, waiter] = actor === 0 ? [a, b] : [b, a];
  const before = await board(waiter);
  await mover.context().setOffline(true);
  expect(await step(mover)).toBe('moved');
  await mover.waitForTimeout(1500);
  expect(await board(waiter)).toBe(before);
  await mover.context().setOffline(false);
  await same(a, b);
  expect(await board(waiter)).not.toBe(before);
});

test('both acting at once: the same account on two devices, and giving up during a move', async ({ browser }) => {
  const { a, b } = await started(browser);
  await calm(a); await calm(b);
  await playOn(a, b, 6);
  await same(a, b);
  // Gandalf also opens the game on a second device
  const a2 = await device(browser, PHONE);
  await a2.goto(URL);
  await expect(a2.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await a2.evaluate(() => MosjesSave.cloud.testSignIn('gandalf@test.nl'));
  await route(a2, 'dashboard');
  await go(a2, 'play');
  await a2.locator('.live-row [data-do=open]').click();
  await route(a2, 'game');
  await calm(a2);
  for (let i = 0; i < 60 && (await a.evaluate(() => __bench.E.actor(UI.st.g))) !== 0; i++) { await step(b); await a.waitForTimeout(50); }
  await same(a, a2);
  await Promise.all([step(a), step(a2)]);   // both devices move at once: one of the two counts
  await same(a, a2);
  await same(a, b);
  await playOn(a, b, 4);
  await same(a, b);
  // giving up while the other one moves
  const actor = await a.evaluate(() => __bench.E.actor(UI.st.g));
  const [mover, quitter] = actor === 0 ? [a, b] : [b, a];
  await quitter.locator('#app [data-do=menu]').first().click();
  await quitter.getByRole('button', { name: 'Give up' }).click();
  await Promise.all([step(mover), quitter.locator('#layer [data-do=yes]').click()]);
  await expect(quitter.locator('.panel.end h2')).toHaveText('You gave up');
  await mover.evaluate(() => { UI.clearPopups(); UI.clearFx(); UI.tick(); });
  await expect(mover.locator('.panel.end h2')).toHaveText('You win!');
  await shot(mover, 'gave-up');
  expect(a.errors.concat(b.errors, a2.errors)).toEqual([]);
});

test('two versions of the game: the board is taken over, and both stay the same', async ({ browser }) => {
  const { a, b } = await started(browser);
  await b.evaluate(() => { window.__liveVersion = 'other'; });
  await calm(a); await calm(b);
  expect(await playOn(a, b, 12)).toBeGreaterThan(8);
  await same(a, b);
  expect(a.errors.concat(b.errors)).toEqual([]);
});

test('a friend without an account opens the link, signs up and lands on the invite; a third person can’t get in', async ({ browser }) => {
  const a = await player(browser, 'gandalf@test.nl', 'Gandalf');
  const link = await invite(a);
  await shot(a, 'invite-made');
  const b = await device(browser, PHONE);
  await b.goto(link);
  await signIn(b, 'nieuw@test.nl', 'Nieuw');
  await route(b, 'play');
  await b.getByRole('button', { name: 'Play', exact: true }).click();
  await route(b, 'game');
  await route(a, 'game');
  const c = await player(browser, 'derde@test.nl', 'Derde');
  await c.goto(link);
  await route(c, 'play');
  await expect(c.locator('.live-invite')).toContainText('isn’t open any more');
  await saved(a);
});
